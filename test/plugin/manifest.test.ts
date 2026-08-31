import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const root = process.cwd();
const readJson = (path: string): Record<string, unknown> =>
  JSON.parse(readFileSync(resolve(root, path), "utf8")) as Record<string, unknown>;
const plugin = readJson(".codex-plugin/plugin.json") as any;
const app = readJson(".app.json") as any;
const mcp = readJson(".mcp.json") as any;
const packageJson = readJson("package.json") as any;
const documentation = readFileSync(resolve(root, "docs/connect-chatgpt.md"), "utf8");

const skillNames = [
  "interpret-liuyao",
  "interpret-bazi",
  "interpret-ziwei",
  "synthesize-metaphysics",
] as const;

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value !== null && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

describe("Inner Lens release manifests", () => {
  it("preserves package identity and references every real companion surface", () => {
    expect(Object.keys(plugin).sort()).toEqual([
      "apps",
      "author",
      "description",
      "interface",
      "keywords",
      "mcpServers",
      "name",
      "repository",
      "skills",
      "version",
    ]);
    expect(plugin.name).toBe("inner-lens");
    expect(plugin.version).toBe(packageJson.version);
    expect(plugin.repository).toBe("https://github.com/tuongbeo/inner-lens");
    expect(plugin.author).toEqual({ name: "Inner Lens" });
    expect(plugin.skills).toBe("./skills/");
    expect(plugin.mcpServers).toBe("./.mcp.json");
    expect(plugin.apps).toBe("./.app.json");

    for (const path of [plugin.skills, plugin.mcpServers, plugin.apps]) {
      expect(path).toMatch(/^\.\//);
      expect(existsSync(resolve(root, path))).toBe(true);
    }
  });

  it("advertises only read access and bounded reflective use for all three systems", () => {
    expect(plugin.interface.capabilities).toEqual(["Read"]);
    expect(plugin.interface.defaultPrompt).toHaveLength(3);
    for (const prompt of plugin.interface.defaultPrompt) {
      expect(typeof prompt).toBe("string");
      expect(prompt.length).toBeLessThanOrEqual(128);
      expect(prompt).not.toMatch(/predict|guarantee|diagnos|professional advice/i);
    }
    expect(plugin.interface.defaultPrompt[0]).toMatch(/Liuyao/i);
    expect(plugin.interface.defaultPrompt[1]).toMatch(/Bazi/i);
    expect(plugin.interface.defaultPrompt[2]).toMatch(/Ziwei/i);

    const presentation = [
      plugin.description,
      plugin.interface.shortDescription,
      plugin.interface.longDescription,
    ].join(" ");
    expect(presentation).toMatch(/deterministic/i);
    expect(presentation).toMatch(/Bazi/i);
    expect(presentation).toMatch(/Ziwei Doushu/i);
    expect(presentation).toMatch(/Liuyao/i);
    expect(presentation).toMatch(/Skill/i);
    expect(presentation).toMatch(/school-aware/i);
    expect(presentation).toMatch(/traceable/i);
    expect(presentation).toMatch(/reflective/i);
    expect(presentation).toMatch(/non-guaranteed/i);
    expect(presentation).toMatch(/non-professional/i);
  });

  it("declares one credential-free production MCP server and one portable app mapping", () => {
    expect(mcp).toEqual({
      mcpServers: {
        "inner-lens": {
          type: "http",
          url: "https://inner.lens.io.vn/mcp",
        },
      },
    });
    expect(app).toEqual({
      apps: {
        "inner-lens": {
          id: "inner-lens",
          category: "Lifestyle",
        },
      },
    });
    expect(strings([plugin, app, mcp]).join("\n")).not.toMatch(
      /localhost|plugin_asdk_app|authorization|bearer|api[_-]?key|secret|password|token|\/Users\/|[A-Z]:\\/i,
    );
  });

  it("packages exactly four discoverable Skill entrypoints", () => {
    const discoverableDirectories = readdirSync(resolve(root, "skills"), { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
      .map((entry) => entry.name)
      .sort();
    expect(discoverableDirectories).toEqual([...skillNames].sort());

    for (const skillName of skillNames) {
      const skill = readFileSync(resolve(root, `skills/${skillName}/SKILL.md`), "utf8");
      expect(skill).toMatch(new RegExp(`^---\\nname: ${skillName}\\n`));
      expect(skill).toMatch(/\ndescription: .+\n---\n/);
    }
  });

  it("documents production release, an isolated local override, and the real invocation gate", () => {
    expect(documentation).toContain("https://inner.lens.io.vn/mcp");
    expect(documentation).toContain("http://localhost:8787/mcp");
    expect(documentation).toMatch(/local-development override/i);
    expect(documentation).toMatch(/packaged Skills/i);
    expect(documentation).toMatch(/system and school/i);
    expect(documentation).toMatch(/deterministic facts only/i);
    expect(documentation).toMatch(/selected-app/i);
    expect(documentation).toMatch(/new-chat/i);
    expect(documentation).toMatch(/real tool invocation/i);
    expect(documentation).toMatch(/stateless/i);
    expect(documentation).toMatch(/no credentials/i);
    expect(documentation).not.toMatch(/has been deployed|accepted by ChatGPT|approved by OpenAI/i);
    expect(JSON.stringify(mcp)).not.toContain("http://localhost:8787/mcp");
  });
});
