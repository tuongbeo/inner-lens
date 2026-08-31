import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { checkPluginPackage } from "../../scripts/check-plugin-package.js";

const root = process.cwd();
const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function createPackageFixture(): string {
  const directory = mkdtempSync(join(tmpdir(), "inner-lens-plugin-package-"));
  temporaryDirectories.push(directory);
  for (const relativePath of [
    ".codex-plugin/plugin.json",
    ".mcp.json",
    "package.json",
  ]) {
    mkdirSync(join(directory, relativePath, ".."), { recursive: true });
    cpSync(join(root, relativePath), join(directory, relativePath));
  }
  for (const relativePath of ["skills", "references", "standards/schemas"]) {
    mkdirSync(join(directory, relativePath, ".."), { recursive: true });
    cpSync(join(root, relativePath), join(directory, relativePath), { recursive: true });
  }
  return directory;
}

function readJson(path: string): Record<string, any> {
  return JSON.parse(readFileSync(path, "utf8")) as Record<string, any>;
}

function writeJson(path: string, value: unknown): void {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

function expectError(errors: string[], pattern: RegExp): void {
  expect(errors.some((error) => pattern.test(error)), errors.join("\n")).toBe(true);
}

describe("plugin package", () => {
  it("contains only referenced, valid release surfaces", async () => {
    expect(await checkPluginPackage(process.cwd())).toEqual([]);
  });

  it("rejects malformed JSON and missing required plugin fields", async () => {
    const malformed = createPackageFixture();
    writeFileSync(join(malformed, ".mcp.json"), "{\n");
    expectError(await checkPluginPackage(malformed), /\.mcp\.json.*valid JSON/i);

    const missingField = createPackageFixture();
    const pluginPath = join(missingField, ".codex-plugin/plugin.json");
    const plugin = readJson(pluginPath);
    delete plugin.repository;
    writeJson(pluginPath, plugin);
    expectError(await checkPluginPackage(missingField), /plugin\.json.*repository/i);
  });

  it("requires one credential-free production HTTPS MCP server", async () => {
    const directory = createPackageFixture();
    const mcpPath = join(directory, ".mcp.json");
    const mcp = readJson(mcpPath);
    mcp.mcpServers["inner-lens"].url = "http://localhost:8787/mcp";
    mcp.mcpServers["inner-lens"].headers = { Authorization: "Bearer release-secret" };
    writeJson(mcpPath, mcp);

    const errors = await checkPluginPackage(directory);
    expectError(errors, /production HTTPS MCP URL/i);
    expectError(errors, /credential|secret/i);
  });

  it("requires exactly the four reviewed Skills with valid frontmatter", async () => {
    const extraSkill = createPackageFixture();
    cpSync(
      join(extraSkill, "skills/interpret-liuyao"),
      join(extraSkill, "skills/unreviewed-skill"),
      { recursive: true },
    );
    expectError(await checkPluginPackage(extraSkill), /exactly four.*Skill/i);

    const invalidFrontmatter = createPackageFixture();
    const skillPath = join(invalidFrontmatter, "skills/interpret-bazi/SKILL.md");
    writeFileSync(
      skillPath,
      readFileSync(skillPath, "utf8").replace("name: interpret-bazi", "name: wrong-name"),
    );
    expectError(await checkPluginPackage(invalidFrontmatter), /frontmatter.*interpret-bazi/i);
  });

  it("rejects broken local Skill links and generated-file drift", async () => {
    const brokenLink = createPackageFixture();
    const synthesisPath = join(brokenLink, "skills/synthesize-metaphysics/SKILL.md");
    writeFileSync(
      synthesisPath,
      readFileSync(synthesisPath, "utf8").replace(
        "references/synthesis-contract.md",
        "references/missing-contract.md",
      ),
    );
    expectError(await checkPluginPackage(brokenLink), /Markdown link/i);

    const staleGenerated = createPackageFixture();
    const generatedPath = join(staleGenerated, "skills/interpret-ziwei/SKILL.md");
    writeFileSync(generatedPath, `${readFileSync(generatedPath, "utf8")}\nStale generated text.\n`);
    expectError(await checkPluginPackage(staleGenerated), /generated Plugin Skill.*stale/i);
  });

  it("rejects App surfaces unless a real registered ID is present and referenced", async () => {
    const missingApp = createPackageFixture();
    const missingPluginPath = join(missingApp, ".codex-plugin/plugin.json");
    const missingPlugin = readJson(missingPluginPath);
    missingPlugin.apps = "./.app.json";
    writeJson(missingPluginPath, missingPlugin);
    expectError(await checkPluginPackage(missingApp), /\.app\.json.*registered.*ID/i);

    const invalidApp = createPackageFixture();
    const invalidPluginPath = join(invalidApp, ".codex-plugin/plugin.json");
    const invalidPlugin = readJson(invalidPluginPath);
    invalidPlugin.apps = "./.app.json";
    writeJson(invalidPluginPath, invalidPlugin);
    writeJson(join(invalidApp, ".app.json"), {
      apps: {
        "inner-lens": { id: "asdk_app_registered" },
        "missing-registration": { category: "Lifestyle" },
      },
    });
    expectError(await checkPluginPackage(invalidApp), /\.app\.json.*registered.*ID/i);

    const orphanApp = createPackageFixture();
    writeJson(join(orphanApp, ".app.json"), {
      apps: { "inner-lens": { id: "asdk_app_registered" } },
    });
    expectError(await checkPluginPackage(orphanApp), /\.app\.json.*referenced/i);
  });

  it.each([
    "openai",
    "@pinecone-database/pinecone",
    "pg",
  ])("rejects forbidden runtime dependency %s", async (dependency) => {
    const directory = createPackageFixture();
    const packagePath = join(directory, "package.json");
    const packageJson = readJson(packagePath);
    packageJson.dependencies[dependency] = "1.0.0";
    writeJson(packagePath, packageJson);

    expectError(await checkPluginPackage(directory), new RegExp(`forbidden runtime dependency.*${dependency.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i"));
  });
});
