import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { assertLocalMarkdownLinks } from "../../scripts/generate-plugin-skills.js";
import { renderClaudePluginSkills, syncClaudePlugin } from "../../scripts/sync-claude-plugin.js";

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

  it(".claude-plugin holds only plugin.json and the icon the manifest declares", () => {
    const { icon } = readJson(manifestPath);
    const expected = ["plugin.json", ...(typeof icon === "string" ? [icon.split("/").at(-1) as string] : [])].sort();
    expect(readdirSync(resolve(root, `${PLUGIN_DIR}/.claude-plugin`)).sort()).toEqual(expected);
    if (typeof icon === "string") {
      expect(icon.startsWith("./.claude-plugin/"), "icon path stays inside .claude-plugin").toBe(true);
      expect(existsSync(resolve(root, PLUGIN_DIR, icon)), "declared icon exists").toBe(true);
    }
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

/** Every path under `dir`, relative to it, files and directories alike, without following symlinks. */
function walkEntries(dir: string, prefix = ""): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(join(dir, prefix), { withFileTypes: true })) {
    const rel = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
    out.push(rel);
    if (entry.isDirectory()) out.push(...walkEntries(dir, rel));
  }
  return out;
}

describe("claude plugin skills and folder limits", () => {
  const pluginAbs = resolve(root, PLUGIN_DIR);
  const entries = walkEntries(pluginAbs);
  const files = entries.filter((rel) => !lstatSync(join(pluginAbs, rel)).isDirectory());

  it("renderClaudePluginSkills mirrors every file under skills/ and the references/ they link to", () => {
    const rendered = renderClaudePluginSkills(root);
    const tracked = execFileSync("git", ["ls-files", "skills", "references"], { cwd: root, encoding: "utf8" })
      .split("\n")
      .filter(Boolean);
    expect(rendered.size).toBe(tracked.length);
    for (const key of rendered.keys()) {
      expect(key.startsWith(`${PLUGIN_DIR}/skills/`) || key.startsWith(`${PLUGIN_DIR}/references/`), key).toBe(true);
    }
  });

  it("plugin files on disk equal the rendered output and nothing else exists", () => {
    const rendered = renderClaudePluginSkills(root);
    for (const [key, value] of rendered) expect(readText(key)).toBe(value);
    const onDisk = files.filter((rel) => rel.startsWith("skills/") || rel.startsWith("references/")).map((rel) => `${PLUGIN_DIR}/${rel}`);
    expect(onDisk.sort()).toEqual([...rendered.keys()].sort());
  });

  it("only step 7 of the interpret skills differs from the source skills", () => {
    for (const system of ["bazi", "liuyao", "ziwei"]) {
      const source = readText(`skills/interpret-${system}/SKILL.md`).split("\n");
      const plugin = readText(`${PLUGIN_DIR}/skills/interpret-${system}/SKILL.md`).split("\n");
      expect(plugin.length).toBe(source.length);
      const changed = source.flatMap((line, index) => (line === plugin[index] ? [] : [index]));
      expect(changed.length, system).toBe(1);
      expect(source[changed[0]!]!.startsWith("7. ")).toBe(true);
      expect(plugin[changed[0]!]!.startsWith("7. ")).toBe(true);
    }
    for (const rel of ["skills/synthesize-metaphysics/SKILL.md"]) {
      expect(readText(`${PLUGIN_DIR}/${rel}`)).toBe(readText(rel));
    }
  });

  it("claude method packs differ from the source only by removed Locator lines and line anchors", () => {
    for (const system of ["bazi", "liuyao", "ziwei"]) {
      const rel = `skills/interpret-${system}/references/method-pack.md`;
      const expected = readText(rel).split("\n").filter((line) => !line.startsWith("  - Locator: "))
        .map((line) => line.replace(/\.md#L\d+(?:-L\d+)?/g, ".md"));
      expect(readText(`${PLUGIN_DIR}/${rel}`).split("\n"), system).toEqual(expected);
    }
  });

  it("claude report contract keeps every constraint row without $ keywords", () => {
    const rel = "references/report-contract.md";
    const rename = (value: unknown): unknown => {
      if (Array.isArray(value)) return value.map(rename);
      if (typeof value === "string") return value.replace(/^\$(defs|ref|comment)$/, "$1").replace(/^#\/\$defs/, "#/defs");
      if (value === null || typeof value !== "object") return value;
      return Object.fromEntries(Object.entries(value)
        .filter(([key]) => key !== "$id" && key !== "$schema")
        .map(([key, inner]) => [key.replace(/^\$(defs|ref|comment)$/, "$1"), rename(inner)]));
    };
    const ROW = /^- `(#[^`]*)`: `(.*)`$/;
    const source = readText(rel).split("\n");
    const plugin = readText(`${PLUGIN_DIR}/${rel}`).split("\n");
    expect(plugin.length).toBe(source.length);
    source.forEach((line, index) => {
      const row = ROW.exec(line);
      if (row === null) return expect(plugin[index]).toBe(line);
      const actual = ROW.exec(plugin[index]!)!;
      expect(actual[1]).toBe(row[1]!.replace("#/$defs", "#/defs"));
      expect(JSON.parse(actual[2]!)).toEqual(rename(JSON.parse(row[2]!)));
    });
  });

  it("renderClaudePluginSkills fails loudly when a rewrite finds nothing or leaves a Locator", () => {
    const tmp = mkdtempSync(join(tmpdir(), "claude-plugin-"));
    const write = (rel: string, text: string): void => {
      mkdirSync(dirname(join(tmp, rel)), { recursive: true });
      writeFileSync(join(tmp, rel), text);
    };
    const pack = "skills/interpret-x/references/method-pack.md";
    try {
      write(pack, "# pack\n");
      expect(() => renderClaudePluginSkills(tmp)).toThrow(/Locator/);
      write(pack, "  - Locator: `a.md#L1`\n    * Locator: `b.md#L2`\n");
      expect(() => renderClaudePluginSkills(tmp)).toThrow(/Locator/);
      rmSync(join(tmp, pack));
      write("references/report-contract.md", "# contract\n");
      expect(() => renderClaudePluginSkills(tmp)).toThrow(/report contract/);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("holds no text the directory policy check is known to flag", () => {
    const LINKS_ALLOWED = ["README.md", ".claude-plugin/plugin.json", ".mcp.json"];
    for (const rel of files.filter((path) => !path.endsWith(".png"))) {
      const text = readText(`${PLUGIN_DIR}/${rel}`);
      expect(text, rel).not.toMatch(/\$[A-Za-z_{]/);
      expect(text, rel).not.toMatch(/Locator:|#L\d|--plugin-dir|\bhooks\b/i);
      if (!LINKS_ALLOWED.includes(rel)) expect(text, rel).not.toMatch(/https?:\/\//);
    }
  });

  it("claude skills never promise a report widget", () => {
    for (const system of ["bazi", "liuyao", "ziwei"]) {
      const text = readText(`${PLUGIN_DIR}/skills/interpret-${system}/SKILL.md`);
      expect(text, system).not.toContain("render_widget");
      expect(text, system).not.toContain("renders automatically");
      expect(text, system).toContain("written answer");
      expect(text, system).toContain("Do not tell the user a report widget is shown");
    }
  });

  it("renderClaudePluginSkills fails loudly when step 7 is missing or duplicated", () => {
    const tmp = mkdtempSync(join(tmpdir(), "claude-plugin-"));
    try {
      const source = join(tmp, "skills/interpret-x/SKILL.md");
      mkdirSync(dirname(source), { recursive: true });
      writeFileSync(source, "# x\n\n1. one\n");
      expect(() => renderClaudePluginSkills(tmp)).toThrow(/step 7/);
      const step = "7. **render_widget** Stop after the validator result. The attached report widget renders automatically.";
      writeFileSync(source, `${step}\n${step}\n`);
      expect(() => renderClaudePluginSkills(tmp)).toThrow(/step 7/);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("syncClaudePlugin --write removes stale files and their empty folders; --check reports drift", () => {
    const tmp = mkdtempSync(join(tmpdir(), "claude-plugin-"));
    try {
      const write = (path: string, content: string) => {
        mkdirSync(dirname(join(tmp, path)), { recursive: true });
        writeFileSync(join(tmp, path), content);
      };
      write("skills/a/SKILL.md", "a\n");
      write(`${PLUGIN_DIR}/skills/old/SKILL.md`, "stale\n");
      expect(() => syncClaudePlugin(tmp, "check")).toThrow(/stale.*old\/SKILL\.md/);
      syncClaudePlugin(tmp, "write");
      expect(existsSync(join(tmp, `${PLUGIN_DIR}/skills/old`))).toBe(false);
      expect(readFileSync(join(tmp, `${PLUGIN_DIR}/skills/a/SKILL.md`), "utf8")).toBe("a\n");
      expect(() => syncClaudePlugin(tmp, "check")).not.toThrow();
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("renderClaudePluginSkills follows the source tree, including a deleted source file", () => {
    const tmp = mkdtempSync(join(tmpdir(), "claude-plugin-"));
    try {
      const source = join(tmp, "skills/a/SKILL.md");
      mkdirSync(dirname(source), { recursive: true });
      writeFileSync(source, "---\nname: a\ndescription: x\n---\n");
      expect([...renderClaudePluginSkills(tmp).keys()]).toEqual([`${PLUGIN_DIR}/skills/a/SKILL.md`]);
      rmSync(source);
      expect(renderClaudePluginSkills(tmp).size).toBe(0);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("folder limits", () => {
    expect(files.length).toBeLessThanOrEqual(512);
    const allowed = new Set([".md", ".json", ".svg", ".txt", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".woff", ".woff2", ".ttf", ".otf"]);
    const media = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".woff", ".woff2", ".ttf", ".otf"]);
    for (const rel of files) {
      const absolute = join(pluginAbs, rel);
      expect(lstatSync(absolute).isSymbolicLink(), `${rel} is a symlink`).toBe(false);
      const name = rel.split("/").at(-1) as string;
      const ext = name.includes(".") ? name.slice(name.lastIndexOf(".")).toLowerCase() : "";
      if (name !== "LICENSE") expect(allowed.has(ext), `${rel} has a disallowed type`).toBe(true);
      if (!media.has(ext)) expect(statSync(absolute).size, `${rel} is 256 KiB or more`).toBeLessThan(262144);
    }
  });

  it("forbidden files", () => {
    const forbidden = new Set([
      "package.json", "package-lock.json", "npm-shrinkwrap.json", "bun.lock", "bun.lockb",
      ".npmrc", "bunfig.toml", "uv.toml", ".DS_Store", "Thumbs.db", "desktop.ini",
    ]);
    for (const rel of entries) {
      expect(forbidden.has(rel.split("/").at(-1) as string), `${rel} is forbidden`).toBe(false);
      expect(rel.split("/").includes("__MACOSX"), `${rel} is a macOS archive entry`).toBe(false);
    }
    expect(entries).not.toContain("hooks/hooks.json");
    expect(entries.filter((rel) => rel.split("/").includes(".claude")), ".claude dev config").toEqual([]);
    const byDirectory = new Map<string, string[]>();
    for (const rel of entries) {
      const parent = dirname(rel);
      byDirectory.set(parent, [...(byDirectory.get(parent) ?? []), (rel.split("/").at(-1) as string).toLowerCase()]);
    }
    for (const [parent, names] of byDirectory) expect(new Set(names).size, `case collision in ${parent}`).toBe(names.length);
  });

  it("markdown links stay inside the plugin", () => {
    const markdown = new Map(
      files.filter((rel) => rel.endsWith(".md") && (rel.startsWith("skills/") || rel.startsWith("references/"))).map((rel) => [rel, readFileSync(join(pluginAbs, rel), "utf8")]),
    );
    expect(markdown.size).toBeGreaterThan(0);
    expect(() => assertLocalMarkdownLinks(markdown, pluginAbs)).not.toThrow();
  });
});

describe("repository size limits for directory validation", () => {
  it("no tracked file reaches 5 MiB (the portal rejects the repository otherwise)", () => {
    const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
    const tooLarge = tracked.filter((rel) => existsSync(resolve(root, rel)) && statSync(resolve(root, rel)).size >= 5 * 1024 * 1024);
    expect(tooLarge).toEqual([]);
  });
});

describe("claude plugin readme", () => {
  const readme = (): string => readText(`${PLUGIN_DIR}/README.md`);
  const TOOLS = [...readText("src/server/create-server.ts").matchAll(/registerTool\(\s*"([a-z_]+)"/g)].map((match) => match[1]!);
  const proseWithoutCode = (markdown: string): string =>
    markdown
      .replace(/^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ {0,3}\1[ \t]*$/gm, " ")
      .split("\n")
      .filter((line) => !/^( {4}|\t)/.test(line))
      .join("\n");

  it("has at least 40 words outside code blocks", () => {
    expect(proseWithoutCode(readme()).split(/\s+/).filter(Boolean).length).toBeGreaterThanOrEqual(40);
  });

  it("word counting ignores backtick fences, tilde fences and indented code", () => {
    const sample = "one two\n\n```\nin backtick fence\n```\n\n~~~\nin tilde fence\n~~~\n\n    indented code line\nthree";
    expect(proseWithoutCode(sample).split(/\s+/).filter(Boolean)).toEqual(["one", "two", "three"]);
  });

  it("discloses the remote endpoint and data sent", () => {
    const text = readme().toLowerCase();
    expect(text).toContain("https://inner.lens.io.vn/mcp");
    for (const word of ["birth", "timezone", "question", "stateless", "no account"]) expect(text).toContain(word);
  });

  it("discloses every field class the tools accept and the log caveat", () => {
    const text = readme().toLowerCase();
    for (const word of ["name", "longitude", "casting", "second person", "interpretation report", "technical logs", "privacy"]) {
      expect(text, word).toContain(word);
    }
    expect(text).not.toContain("do not include anything else");
    expect(text).not.toContain("does not retain");
  });

  it("states limits", () => {
    const text = readme().toLowerCase();
    expect(text).toContain("not a prediction");
    expect(text).toContain("medical");
    expect(text).toContain("legal");
  });

  it("lists every skill and mcp tool", () => {
    const text = readme();
    expect(TOOLS.length).toBeGreaterThanOrEqual(16);
    for (const skill of readdirSync(resolve(root, `${PLUGIN_DIR}/skills`))) expect(text, skill).toContain(skill);
    for (const tool of TOOLS) expect(text, tool).toContain(tool);
  });
});
