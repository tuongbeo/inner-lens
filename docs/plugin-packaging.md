# Packaging Inner Lens for the ChatGPT plugin dashboard

How to build the ZIP that the ChatGPT plugin dashboard accepts, and why each rule exists.
Everything here was learned by uploading `app-6a932278a9f481919512c774ad64c358` (version `1.0.2`,
submitted successfully on 2026-11-20). Entries marked **(docs)** come from
<https://developers.openai.com/plugins/deploy/submission> and
<https://developers.openai.com/plugins/plugin-guidelines>; entries marked **(observed)** are
dashboard behaviour seen during that upload and not stated in the docs.

## Two different packages

| | Repository package | Dashboard package |
|---|---|---|
| Purpose | Personal marketplace, local install, conformance checks | Upload to the ChatGPT plugin dashboard |
| Built by | The repository root, verified by `npm run check:plugin` | Hand-assembled from the files below |
| Manifest | `.codex-plugin/plugin.json` with `apps`, `version` `1.3.x`, `name` `inner-lens` | `.codex-plugin/plugin.json` with `name` `app-<dashboard id>`, own version series (`1.0.x`) |
| `.app.json` | Present (`plugin_asdk_app_…`) | **Absent** |
| `package.json`, lockfile | Present | Absent |

Do not upload the repository package. Its `.app.json` id (`plugin_asdk_app_6a8c…`) is rejected by
the dashboard: *"`apps.inner-lens.id` must begin with `asdk_app_`, `connector_`, or
`templated_apps_`"* **(observed)**. The dashboard binds the app itself through the
`app-<id>` plugin name, so the dashboard package needs no `.app.json`. Do not "fix" the repository
id without the owner confirming the real app id; `scripts/check-plugin-package.ts` pins the
current value.

## Dashboard package layout

```
.codex-plugin/plugin.json
.mcp.json
assets/logo.png
assets/icon.png
references/report-contract.md
skills/interpret-bazi/SKILL.md
skills/interpret-bazi/references/method-pack.md
skills/interpret-liuyao/SKILL.md
skills/interpret-liuyao/references/method-pack.md
skills/interpret-ziwei/SKILL.md
skills/interpret-ziwei/references/method-pack.md
skills/synthesize-metaphysics/SKILL.md
skills/synthesize-metaphysics/references/synthesis-contract.md
```

- Files sit at the ZIP root, not inside a wrapper folder.
- `references/report-contract.md` is required: the three `interpret-*` skills link to
  `../../references/report-contract.md`. The first released package omitted it and shipped
  broken links.
- Skill content comes straight from the repository `skills/` directory. Run
  `npm run generate:skills` and `npm run check:skills` first so the ZIP matches the generated
  source.

## `.codex-plugin/plugin.json`

Start from the **Released** package the dashboard exports (download it from the dashboard) and
change only what you mean to change. Keep:

- `name`: `app-6a932278a9f481919512c774ad64c358` (stable identifier).
- `author`, `interface.developerName`, `interface.displayName`, and the four URLs
  (`privacyPolicyURL`, `supportURL`, `termsOfServiceURL`, `websiteURL`).
- `interface.defaultPrompt` (three prompts).
- `skills`: `./skills`.

Add or keep:

- `mcpServers`: `./.mcp.json`. The released export drops this, but the dashboard then refuses the
  upload with *"This package omits the plugin's existing MCP… Removing the MCP isn't
  supported."* **(observed)**
- `.mcp.json`, copied from the repository root (server `inner-lens`, `type: http`,
  `url: https://inner.lens.io.vn/mcp`).
- `interface.logo` = `./assets/logo.png` and `interface.composerIcon` = `./assets/icon.png`.
  Without them: *"app icon required"* **(observed)**; docs: include both **(docs)**.
- `version`: a new semantic version on every upload that changes metadata, assets, or skills
  **(docs)**. Re-uploading the same version after an icon change did not refresh the logo
  **(observed)**.

Limits **(docs, "Listing metadata")**: `displayName` and `shortDescription` (the subtitle) at
most 30 characters; `longDescription` and `description` at most 4000; `defaultPrompt` at most
three prompts of 128 characters; `developerName` at most 80.

Listing values that were accepted:

| Field | Value |
|---|---|
| `shortDescription` | `Bazi, Ziwei & Liuyao readings` (29 characters; a longer "…chart readings for self-reflection" was rejected for length) |
| `interface.category` | `Other` |
| `capabilities` | `[]` |

`longDescription` / `description` open with the plugin's main purpose: *"Inner Lens is a self-reflection
tool that calculates Bazi (Four Pillars), Ziwei Doushu, and Liuyao charts from your birth
details or a question, then explains them in plain language…"* followed by the deterministic
calculation and non-professional-advice paragraph. Reviewers asked that the listing clearly
explain the main purpose **(observed)**.

### Category

The docs give no list of valid values; the `category` row only says *"Required category title
from the dashboard, such as Productivity or Developer Tools."* The category is chosen in the
dashboard. `Lifestyle` (used by the repository package) was reported invalid, and an earlier
`Other` produced *"We couldn't confirm the selected category"* alongside a vague description.
`Other` with the clearer description was accepted in the final submission **(observed)**. If a
future upload complains, pick from the dashboard dropdown instead of guessing in the manifest.

## Icon

**(docs)** PNG, JPEG, WebP or SVG, at most 5 MiB, square, at least 48×48 px, raster at most
4096 px per side; paths are `./`-relative and every file must be in the ZIP. Dark variants
(`logoDark`, `composerIconDark`) are optional and not shipped.

The shipped icon is the web brand mark `web/public/icon-512.png` (dashed gradient ring with 內),
flattened onto an opaque white background and saved as RGB 512×512 (about 32 KB). The source PNG
has a transparent background and the repository's earlier app-mark notes say a submitted mark
should not be transparent, so it is flattened. The same file is used for both `logo.png` and
`icon.png`.

`scripts/export-app-icon.mjs` renders a different, dark gold mark
(`assets/app-directory/inner-lens-mark.svg`). It was the first icon tried and was replaced by the
brand mark; use the brand mark for the dashboard.

```python
from PIL import Image
im = Image.open("web/public/icon-512.png").convert("RGBA")
bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
bg.alpha_composite(im)
bg.convert("RGB").save("assets/logo.png")
bg.convert("RGB").save("assets/icon.png")
```

## Build steps

1. `npm run generate:skills && npm run check:skills && npm run check:plugin`.
2. Download the current Released package from the dashboard and copy its
   `.codex-plugin/plugin.json`.
3. Edit that manifest: bump `version`, add `mcpServers`, `interface.logo`, and
   `interface.composerIcon`, and update listing text if needed. Check the 30-character limits.
4. Assemble the layout above and zip it. A reproducible builder:

```python
import json, zipfile

FILES = """references/report-contract.md
skills/interpret-bazi/SKILL.md
skills/interpret-bazi/references/method-pack.md
skills/interpret-liuyao/SKILL.md
skills/interpret-liuyao/references/method-pack.md
skills/interpret-ziwei/SKILL.md
skills/interpret-ziwei/references/method-pack.md
skills/synthesize-metaphysics/SKILL.md
skills/synthesize-metaphysics/references/synthesis-contract.md""".split()

def add(z, name, data):
    info = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0))
    info.compress_type = zipfile.ZIP_DEFLATED
    info.external_attr = 0o644 << 16
    z.writestr(info, data)

manifest = json.load(open("dashboard/plugin.json", encoding="utf-8"))  # edited released manifest
with zipfile.ZipFile("inner-lens-app-6a932278-X.Y.Z.zip", "w", zipfile.ZIP_DEFLATED) as z:
    add(z, ".codex-plugin/plugin.json", (json.dumps(manifest, indent=2, ensure_ascii=False) + "\n").encode())
    add(z, ".mcp.json", open(".mcp.json", "rb").read())
    add(z, "assets/logo.png", open("assets/logo.png", "rb").read())
    add(z, "assets/icon.png", open("assets/icon.png", "rb").read())
    for f in FILES:
        add(z, f, open(f, "rb").read())
```

5. Check before upload: `unzip -l` shows the 13 files at the root; `plugin.json` parses and has
   the expected `version`, `mcpServers`, `logo`, `composerIcon`; every skill link resolves.
6. Upload to the existing plugin. Each upload creates a package version with its own checks and
   review **(docs)**.

## Upload errors seen and their fixes

| Message | Cause | Fix |
|---|---|---|
| `apps.inner-lens.id` must begin with `asdk_app_`, `connector_`, or `templated_apps_` | Repository `.app.json` id has a `plugin_` prefix | Do not ship `.app.json` in the dashboard package |
| This plugin changed while the ZIP was uploading. Refresh it and try again. | Plugin state changed during upload (a version conflict on the dashboard side) | Refresh the dashboard page and upload again |
| Keep the existing MCP connection | `plugin.json` had no `mcpServers` | Add `mcpServers` and `.mcp.json` |
| app icon required | No `logo` / `composerIcon` | Add icon files and manifest fields |
| Subtitle must be 30 characters or fewer | `shortDescription` too long | Shorten to 30 characters or fewer |
| We couldn't confirm the selected category / Select a valid category | Category not recognised by the dashboard | Use a value from the dashboard dropdown; `Other` was accepted |
| Logo unchanged after re-upload | Version not bumped | Bump `version` |

## What this guide does not cover

- Server-side changes (tool schemas, instructions, behaviour): the dashboard rescans the MCP
  server, and eligible updates need no new package **(docs)**. Deploy the Worker first so the
  skills and the server agree. A new skill text that refers to tool output the deployed Worker
  does not yet produce will mislead the model.
- The submitted version's review outcome. This guide records that the upload succeeded, not that
  the listing was approved.
- The repository package's app id. It still carries the `plugin_asdk_app_…` value that the
  dashboard rejects; the owner needs to confirm the correct id before it changes.
