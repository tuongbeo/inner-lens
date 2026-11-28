import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const root = process.cwd();
const PLUGIN_DIR = "plugins/inner-lens";
const readJson = (path: string): any => JSON.parse(readFileSync(resolve(root, path), "utf8"));
const readText = (path: string): string => readFileSync(resolve(root, path), "utf8");

describe("claude plugin manifest", () => {
  const manifestPath = `${PLUGIN_DIR}/.claude-plugin/plugin.json`;

  it("manifest has required fields", () => {
    const manifest = readJson(manifestPath);
    expect(manifest.name).toBe("inner-lens");
    expect(manifest.license).toBe("MIT");
    expect(typeof manifest.description).toBe("string");
    expect(manifest.description.length).toBeGreaterThan(0);
    expect(manifest.author.name).toBe("Inner Lens");
    expect(manifest.repository).toBe("https://github.com/tuongbeo/inner-lens");
    expect(Array.isArray(manifest.keywords)).toBe(true);
  });

  it("version matches package.json and codex manifest", () => {
    const manifest = readJson(manifestPath);
    expect(manifest.version).toBe(readJson("package.json").version);
    expect(manifest.version).toBe(readJson(".codex-plugin/plugin.json").version);
  });

  it(".claude-plugin holds only plugin.json", () => {
    expect(readdirSync(resolve(root, `${PLUGIN_DIR}/.claude-plugin`))).toEqual(["plugin.json"]);
  });

  it("mcp config matches the root server entry", () => {
    const pluginMcp = readJson(`${PLUGIN_DIR}/.mcp.json`);
    expect(pluginMcp).toEqual(readJson(".mcp.json"));
    const entry = pluginMcp.mcpServers["inner-lens"];
    expect(entry.type).toBe("http");
    expect(entry.url.startsWith("https://")).toBe(true);
  });

  it("license file is MIT for Inner Lens contributors", () => {
    expect(existsSync(resolve(root, "LICENSE"))).toBe(true);
    expect(existsSync(resolve(root, `${PLUGIN_DIR}/LICENSE`))).toBe(true);
    const rootLicense = readText("LICENSE");
    expect(readText(`${PLUGIN_DIR}/LICENSE`)).toBe(rootLicense);
    expect(rootLicense.startsWith("MIT License")).toBe(true);
    expect(rootLicense).toContain("Copyright (c) 2026 Inner Lens contributors");
  });
});
