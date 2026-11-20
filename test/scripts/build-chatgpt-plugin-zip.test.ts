import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const SCRIPT = "scripts/build-chatgpt-plugin-zip.py";

function crc32(buffer: Buffer): number {
  let crc = ~0;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return ~crc >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

/** Opaque RGB PNG, so the script needs no Pillow. */
function rgbPng(size: number): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 2;
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(size * 3, 0x80)]);
  const raw = Buffer.concat(Array.from({ length: size }, () => row));
  return Buffer.concat([
    Buffer.from("\x89PNG\r\n\x1a\n", "binary"),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const manifest = () => ({
  name: "app-test",
  version: "1.0.0",
  author: { name: "Tester" },
  description: "Test plugin.",
  interface: {
    displayName: "Inner Lens",
    shortDescription: "Bazi, Ziwei & Liuyao readings",
    longDescription: "Test plugin.",
    developerName: "Tester",
    category: "Other",
    capabilities: [],
    defaultPrompt: ["One"],
    privacyPolicyURL: "https://example.com/privacy",
    supportURL: "https://example.com/support",
    termsOfServiceURL: "https://example.com/terms",
    websiteURL: "https://example.com/",
  },
  skills: "./skills",
});

let work: string;
let icon: string;
beforeAll(() => {
  work = mkdtempSync(join(tmpdir(), "plugin-zip-"));
  icon = join(work, "icon.png");
  writeFileSync(icon, rgbPng(64));
});
afterAll(() => rmSync(work, { recursive: true, force: true }));

function run(edit: (m: ReturnType<typeof manifest>) => void, version = "1.0.1") {
  const path = join(work, `manifest-${Math.random().toString(36).slice(2)}.json`);
  const m = manifest();
  edit(m);
  writeFileSync(path, JSON.stringify(m));
  return spawnSync("python3", [SCRIPT, "--manifest", path, "--version", version, "--icon", icon, "--out", join(work, "out")], { encoding: "utf8" });
}

describe("build-chatgpt-plugin-zip.py", () => {
  it("builds the dashboard package with the required manifest fields and no repository-only files", () => {
    const result = run(() => {});
    expect(result.status, result.stderr).toBe(0);
    const zip = join(work, "out", "inner-lens-app-test-1.0.1.zip");
    expect(existsSync(zip)).toBe(true);
    const extracted = join(work, "extracted");
    execFileSync("python3", ["-m", "zipfile", "-e", zip, extracted]);
    const files = readdirSync(extracted, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name).slice(extracted.length + 1)).sort();
    expect(files).toHaveLength(13);
    expect(files).toContain(".mcp.json");
    expect(files).toContain("assets/logo.png");
    expect(files).toContain("references/report-contract.md");
    expect(files).not.toContain(".app.json");
    expect(files).not.toContain("package.json");
    const plugin = JSON.parse(readFileSync(join(extracted, ".codex-plugin/plugin.json"), "utf8"));
    expect(plugin.version).toBe("1.0.1");
    expect(plugin.mcpServers).toBe("./.mcp.json");
    expect(plugin.interface.logo).toBe("./assets/logo.png");
    expect(plugin.interface.composerIcon).toBe("./assets/icon.png");
    expect(JSON.parse(readFileSync(join(extracted, ".mcp.json"), "utf8")).mcpServers["inner-lens"].url).toBe("https://inner.lens.io.vn/mcp");
  });

  it("refuses to reuse the manifest's version", () => {
    const result = run(() => {}, "1.0.0");
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("already the manifest version");
  });

  it("refuses a subtitle over 30 characters", () => {
    const result = run((m) => { m.interface.shortDescription = "Bazi, Ziwei & Liuyao chart readings for self-reflection"; });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("shortDescription");
  });

  it("refuses a manifest with no category or an http URL", () => {
    expect(run((m) => { m.interface.category = ""; }).stderr).toContain("category");
    expect(run((m) => { m.interface.websiteURL = "http://example.com"; }).stderr).toContain("websiteURL");
  });

  it("refuses a malformed version", () => {
    expect(run(() => {}, "v2").stderr).toContain("--version");
  });
});
