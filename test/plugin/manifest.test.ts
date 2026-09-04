import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";
import { parse } from "yaml";

const root = process.cwd();
const readJson = (path: string): Record<string, unknown> =>
  JSON.parse(readFileSync(resolve(root, path), "utf8")) as Record<string, unknown>;
const plugin = readJson(".codex-plugin/plugin.json") as any;
const mcp = readJson(".mcp.json") as any;
const packageJson = readJson("package.json") as any;
const app = existsSync(resolve(root, ".app.json")) ? readJson(".app.json") as any : undefined;
const compatibility = parse(
  readFileSync(resolve(root, "compatibility/inner-lens-compatibility.yaml"), "utf8"),
) as any;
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

function assertRegisteredAppDependency(candidate: Record<string, unknown>, appOverride?: unknown): void {
  const appsPath = candidate.apps;
  if (appsPath === undefined) return;
  if (appsPath !== "./.app.json") throw new Error("unexpected App companion path");
  if (appOverride === undefined && !existsSync(resolve(root, ".app.json"))) {
    throw new Error("App dependency must use a registered App or connector ID");
  }
  const app = (appOverride ?? readJson(".app.json")) as any;
  const ids = Object.values(app.apps ?? {}).map((entry: any) => entry.id);
  if (ids.length === 0 || ids.some((id) => !/^(?:plugin_asdk_app_|asdk_app_|connector_|templated_apps_)[A-Za-z0-9_-]+$/.test(id))) {
    throw new Error("App dependency must use a registered App or connector ID");
  }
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
    expect(existsSync(resolve(root, ".app.json"))).toBe(true);

    for (const path of [plugin.skills, plugin.mcpServers, plugin.apps]) {
      expect(path).toMatch(/^\.\//);
      expect(existsSync(resolve(root, path))).toBe(true);
    }
  });

  it("maps the existing App connection without changing the endpoint", () => {
    expect(app?.apps["inner-lens"]).toEqual({
      id: "plugin_asdk_app_6a8cf17622b081919d6a8b27deed4004",
      category: "Lifestyle",
      required: true,
    });
    expect(plugin.apps).toBe("./.app.json");
    expect(mcp.mcpServers["inner-lens"].url).toBe("https://inner.lens.io.vn/mcp");
  });

  it("pins version 1.0.0 across package, plugin, and compatibility", () => {
    expect(new Set([
      packageJson.version,
      plugin.version,
      compatibility.worker.version,
      compatibility.plugin.version,
    ])).toEqual(new Set(["1.0.0"]));
  });

  it("advertises the active generated-Skill report pipeline with honest current limitations", () => {
    expect(plugin.interface.capabilities).toEqual(["Read"]);
    expect(plugin.interface.defaultPrompt).toHaveLength(3);
    for (const prompt of plugin.interface.defaultPrompt) {
      expect(typeof prompt).toBe("string");
      expect(prompt.length).toBeLessThanOrEqual(128);
      expect(prompt).toMatch(/generated Skill/i);
      expect(prompt).toMatch(/report-v2 validator/i);
      // Plan 5 final-review finding I-1: this required "authoritative limitations-only widget",
      // the retired foundation-private-beta copy. The widget renders a validated report on this
      // channel, so a limitations-only prompt understated what the release actually does.
      expect(prompt).toMatch(/authoritative validated report widget/i);
      expect(prompt).not.toMatch(/limitations-only/i);
      expect(prompt).not.toMatch(/future|unreleased|until .* released|interpretation unavailable|pipeline unavailable/i);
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
    expect(presentation).toMatch(/generated Skills/i);
    expect(presentation).toMatch(/report v2/i);
    expect(presentation).toMatch(/validator/i);
    expect(presentation).toMatch(/authoritative widget/i);
    // Plan 5 final-review finding I-1. These three used to require the manifest to say "All
    // production interpretation methods and rich temporal schemas are unavailable, so current
    // outputs are limitations-only" -- the retired `foundation-private-beta` copy, left untouched
    // by Task 1's version bump. The presentation must now state the channel and the real active
    // capability, while still stating what stays unavailable.
    expect(presentation).toMatch(/full-interpretation/i);
    expect(presentation).toMatch(/reviewed method cards are active/i);
    expect(presentation).toMatch(/rich temporal schemas/i);
    expect(presentation).toMatch(/stay unavailable/i);
    expect(presentation).not.toMatch(/limitations-only/i);
    expect(presentation).not.toMatch(/Foundation Private Beta/i);
    expect(presentation).not.toMatch(/future|unreleased|until .* released|interpretation unavailable|pipeline unavailable/i);
    expect(presentation).toMatch(/non-guaranteed/i);
    expect(presentation).toMatch(/non-professional/i);
  });

  it("declares one credential-free production MCP server with its registered App mapping", () => {
    expect(mcp).toEqual({
      mcpServers: {
        "inner-lens": {
          type: "http",
          url: "https://inner.lens.io.vn/mcp",
        },
      },
    });
    expect(() => assertRegisteredAppDependency(plugin)).not.toThrow();
    expect(() => assertRegisteredAppDependency(
      { ...plugin, apps: "./.app.json" },
      { apps: { "inner-lens": { id: "inner-lens", category: "Lifestyle" } } },
    )).toThrow(/registered App or connector ID/);
    expect(strings([plugin, mcp]).join("\n")).not.toMatch(
      /localhost|plugin_asdk_app|authorization|bearer|api[_-]?key|secret|password|token|\/Users\/|[A-Z]:\\/i,
    );
  });

  it("packages exactly four Skill directories including hidden entries", () => {
    const discoverableDirectories = readdirSync(resolve(root, "skills"), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
    expect(discoverableDirectories).toEqual([...skillNames].sort());

    for (const skillName of skillNames) {
      const skill = readFileSync(resolve(root, `skills/${skillName}/SKILL.md`), "utf8");
      expect(skill).toMatch(new RegExp(`^---\\nname: ${skillName}\\n`));
      expect(skill).toMatch(/\ndescription: .+\n---\n/);
    }
  });

  it("packages the confirmation handshake required by the current tool contracts", () => {
    const bazi = readFileSync(resolve(root, "skills/interpret-bazi/SKILL.md"), "utf8");
    const ziwei = readFileSync(resolve(root, "skills/interpret-ziwei/SKILL.md"), "utf8");
    const liuyao = readFileSync(resolve(root, "skills/interpret-liuyao/SKILL.md"), "utf8");
    for (const natal of [bazi, ziwei]) {
      expect(natal).toContain("confirm_birth_details");
      expect(natal).toContain("complete summary");
      expect(natal).toContain("generate_personal_profile");
      expect(natal).toContain("confirmationToken");
    }
    expect(liuyao).toMatch(/confirmedQuestion: true/);
    expect(liuyao).toContain("confirm_casting_details");
    expect(liuyao).toContain("complete summary");
    expect(liuyao).toContain("cast_liuyao");
    expect(liuyao).toContain("confirmationToken");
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
    expect(documentation).toMatch(/registered (?:App|connector).+ID/i);
    expect(documentation).toMatch(/\.app\.json.+only after/i);
    expect(documentation).toMatch(/stateless/i);
    expect(documentation).toMatch(/no credentials/i);
    expect(documentation).not.toMatch(/has been deployed|accepted by ChatGPT|approved by OpenAI/i);
    expect(JSON.stringify(mcp)).not.toContain("http://localhost:8787/mcp");
  });
});
