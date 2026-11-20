#!/usr/bin/env python3
"""Build the ZIP for the ChatGPT plugin dashboard.

See docs/plugin-packaging.md. The dashboard package is not the repository package: it has no
.app.json or package.json, uses the dashboard's own `app-<id>` manifest and version series, and
must keep the MCP declaration and ship icons.

Usage:
  python3 scripts/build-chatgpt-plugin-zip.py \
      --manifest path/to/released/plugin.json --version 1.0.3 [--out dist-plugin] [--icon web/public/icon-512.png]

The manifest is the plugin.json exported by the dashboard (the "Released" package). Only
`version`, `mcpServers`, `interface.logo` and `interface.composerIcon` are set by this script;
edit the manifest first for any listing text change.
"""
from __future__ import annotations

import argparse
import json
import re
import struct
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

SKILL_FILES = [
    "references/report-contract.md",
    "skills/interpret-bazi/SKILL.md",
    "skills/interpret-bazi/references/method-pack.md",
    "skills/interpret-liuyao/SKILL.md",
    "skills/interpret-liuyao/references/method-pack.md",
    "skills/interpret-ziwei/SKILL.md",
    "skills/interpret-ziwei/references/method-pack.md",
    "skills/synthesize-metaphysics/SKILL.md",
    "skills/synthesize-metaphysics/references/synthesis-contract.md",
]
SEMVER = re.compile(r"^\d+\.\d+\.\d+$")
LINK = re.compile(r"\]\(((?!https?:|#)[^)\s]+)\)")
ZIP_TIME = (2026, 1, 1, 0, 0, 0)


def fail(message: str) -> "None":
    print(f"error: {message}", file=sys.stderr)
    raise SystemExit(1)


def png_has_alpha(data: bytes) -> bool:
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        fail("icon is not a PNG file")
    color_type = data[25]
    return color_type in (4, 6) or b"tRNS" in data[:2048]


def opaque_icon(path: Path) -> bytes:
    """Return PNG bytes with no transparency (flattened onto white when needed)."""
    data = path.read_bytes()
    width, height = struct.unpack(">II", data[16:24])
    if width != height or width < 48 or width > 4096:
        fail(f"icon must be square, 48-4096 px; got {width}x{height}")
    if not png_has_alpha(data):
        return data
    try:
        from PIL import Image
    except ImportError:
        fail("icon has transparency and Pillow is not installed (pip install pillow), or pass an opaque PNG")
    import io

    image = Image.open(path).convert("RGBA")
    background = Image.new("RGBA", image.size, (255, 255, 255, 255))
    background.alpha_composite(image)
    out = io.BytesIO()
    background.convert("RGB").save(out, "PNG")
    return out.getvalue()


def validate_manifest(manifest: dict) -> None:
    for key in ("name", "description", "interface", "author"):
        if key not in manifest:
            fail(f"manifest is missing `{key}`")
    interface = manifest["interface"]
    limits = {"displayName": 30, "shortDescription": 30, "longDescription": 4000, "developerName": 80}
    for key, limit in limits.items():
        value = interface.get(key)
        if not isinstance(value, str) or not value:
            fail(f"interface.{key} is required")
        if len(value) > limit:
            fail(f"interface.{key} is {len(value)} characters; the limit is {limit}")
    if len(manifest["description"]) > 4000:
        fail("description is longer than 4000 characters")
    prompts = interface.get("defaultPrompt", [])
    if len(prompts) > 3 or any(len(p) > 128 for p in prompts):
        fail("interface.defaultPrompt allows at most 3 prompts of 128 characters")
    if not interface.get("category"):
        fail("interface.category is required (choose from the dashboard dropdown; `Other` was accepted)")
    for key in ("privacyPolicyURL", "supportURL", "termsOfServiceURL", "websiteURL"):
        if not str(interface.get(key, "")).startswith("https://"):
            fail(f"interface.{key} must be an https URL")


def check_skill_links() -> None:
    """Every relative link in a packaged markdown file must resolve inside the package."""
    package = set(SKILL_FILES)
    for name in SKILL_FILES:
        if not name.endswith(".md"):
            continue
        base = (ROOT / name).parent
        for target in LINK.findall((ROOT / name).read_text(encoding="utf-8")):
            resolved = (base / target.split("#")[0]).resolve()
            relative = resolved.relative_to(ROOT).as_posix() if ROOT in resolved.parents else None
            if relative not in package:
                fail(f"{name} links to {target}, which is not part of the package")


def add(archive: zipfile.ZipFile, name: str, data: bytes) -> None:
    info = zipfile.ZipInfo(name, ZIP_TIME)
    info.compress_type = zipfile.ZIP_DEFLATED
    info.external_attr = 0o644 << 16
    archive.writestr(info, data)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--manifest", required=True, type=Path, help="plugin.json exported by the dashboard")
    parser.add_argument("--version", required=True, help="new semantic version, e.g. 1.0.3")
    parser.add_argument("--icon", type=Path, default=ROOT / "web/public/icon-512.png")
    parser.add_argument("--out", type=Path, default=ROOT / "dist-plugin", help="output directory")
    args = parser.parse_args()

    if not SEMVER.match(args.version):
        fail("--version must look like 1.0.3")
    manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
    if manifest.get("version") == args.version:
        fail(f"version {args.version} is already the manifest version; bump it so the dashboard refreshes assets")

    manifest["version"] = args.version
    manifest["mcpServers"] = "./.mcp.json"
    manifest["interface"]["logo"] = "./assets/logo.png"
    manifest["interface"]["composerIcon"] = "./assets/icon.png"
    validate_manifest(manifest)

    missing = [f for f in [*SKILL_FILES, ".mcp.json"] if not (ROOT / f).is_file()]
    if missing:
        fail("missing repository files: " + ", ".join(missing))
    check_skill_links()
    icon = opaque_icon(args.icon)

    args.out.mkdir(parents=True, exist_ok=True)
    target = args.out / f"inner-lens-{manifest['name']}-{args.version}.zip"
    with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as archive:
        add(archive, ".codex-plugin/plugin.json", (json.dumps(manifest, indent=2, ensure_ascii=False) + "\n").encode())
        add(archive, ".mcp.json", (ROOT / ".mcp.json").read_bytes())
        add(archive, "assets/logo.png", icon)
        add(archive, "assets/icon.png", icon)
        for name in SKILL_FILES:
            add(archive, name, (ROOT / name).read_bytes())

    with zipfile.ZipFile(target) as archive:
        names = archive.namelist()
    print(f"wrote {target} ({target.stat().st_size} bytes, {len(names)} files)")
    for name in names:
        print(f"  {name}")


if __name__ == "__main__":
    main()
