import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { checkPluginPackage } from "../../scripts/check-plugin-package.js";

const root = process.cwd();
const temporaryDirectories: string[] = [];
const secretMarker = "sk-proj-AAAAAAAAAAAAAAAAAAAAAAAA";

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
    "package-lock.json",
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

  it("rejects a hidden fifth Skill and secret-bearing non-Markdown content", async () => {
    const directory = createPackageFixture();
    const hiddenSkill = join(directory, "skills/.unreviewed");
    mkdirSync(hiddenSkill, { recursive: true });
    writeFileSync(join(hiddenSkill, "SKILL.md"), "---\nname: unreviewed\ndescription: hidden\n---\n");
    writeFileSync(join(hiddenSkill, "release.env"), `OPENAI_API_KEY=${secretMarker}\n`);

    const errors = await checkPluginPackage(directory);
    expectError(errors, /exactly four|unapproved.*skills/i);
    expect(errors.join("\n")).not.toContain(secretMarker);
  });

  it("rejects token-shaped content in approved non-Markdown package metadata", async () => {
    const directory = createPackageFixture();
    const packagePath = join(directory, "package.json");
    const packageJson = readJson(packagePath);
    packageJson.description = `leaked ${secretMarker}`;
    writeJson(packagePath, packageJson);

    const errors = await checkPluginPackage(directory);
    expectError(errors, /credential|secret/i);
    expect(errors.join("\n")).not.toContain(secretMarker);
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
    expectError(await checkPluginPackage(missingApp), /App surfaces.*not approved/i);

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
    expectError(await checkPluginPackage(invalidApp), /App surfaces.*not approved/i);

    const orphanApp = createPackageFixture();
    writeJson(join(orphanApp, ".app.json"), {
      apps: { "inner-lens": { id: "asdk_app_registered" } },
    });
    expectError(await checkPluginPackage(orphanApp), /App surfaces.*not approved/i);

    const fabricatedApp = createPackageFixture();
    const fabricatedPluginPath = join(fabricatedApp, ".codex-plugin/plugin.json");
    const fabricatedPlugin = readJson(fabricatedPluginPath);
    fabricatedPlugin.apps = "./.app.json";
    writeJson(fabricatedPluginPath, fabricatedPlugin);
    writeJson(join(fabricatedApp, ".app.json"), {
      apps: { "inner-lens": { id: "asdk_app_fabricated123" } },
    });
    expectError(await checkPluginPackage(fabricatedApp), /App surfaces.*not approved/i);
  });

  it.each([
    ["dependencies", "mariadb"],
    ["optionalDependencies", "@lancedb/lancedb"],
    ["peerDependencies", "unreviewed-runtime-client"],
  ] as const)("rejects unreviewed runtime dependency %s.%s", async (field, dependency) => {
    const directory = createPackageFixture();
    const packagePath = join(directory, "package.json");
    const packageJson = readJson(packagePath);
    packageJson[field] ??= {};
    packageJson[field][dependency] = "1.0.0";
    writeJson(packagePath, packageJson);

    expectError(await checkPluginPackage(directory), /unreviewed runtime dependency/i);
  });

  it("requires the exact current runtime dependencies and structural devDependencies", async () => {
    const missingRuntime = createPackageFixture();
    const runtimePath = join(missingRuntime, "package.json");
    const runtimePackage = readJson(runtimePath);
    delete runtimePackage.dependencies.zod;
    writeJson(runtimePath, runtimePackage);
    expectError(await checkPluginPackage(missingRuntime), /runtime dependencies.*exactly/i);

    const malformedDev = createPackageFixture();
    const devPath = join(malformedDev, "package.json");
    const devPackage = readJson(devPath);
    devPackage.devDependencies = [];
    writeJson(devPath, devPackage);
    expectError(await checkPluginPackage(malformedDev), /devDependencies.*object/i);
  });

  it("requires confined regular manifests and the exact MCP object", async () => {
    const symlinked = createPackageFixture();
    const outside = mkdtempSync(join(tmpdir(), "inner-lens-external-manifest-"));
    temporaryDirectories.push(outside);
    const outsideMcp = join(outside, ".mcp.json");
    cpSync(join(root, ".mcp.json"), outsideMcp);
    const symlinkPath = join(symlinked, ".mcp.json");
    rmSync(symlinkPath);
    symlinkSync(outsideMcp, symlinkPath);
    expectError(await checkPluginPackage(symlinked), /\.mcp\.json.*regular non-symlink.*inside/i);

    const credentialVariant = createPackageFixture();
    const mcpPath = join(credentialVariant, ".mcp.json");
    const mcp = readJson(mcpPath);
    mcp.mcpServers["inner-lens"].url = "https://inner.lens.io.vn/mcp?api_key=plain-credential#release";
    mcp.mcpServers["inner-lens"].headers = { "X-API-Key": "plain-credential" };
    writeJson(mcpPath, mcp);
    expectError(await checkPluginPackage(credentialVariant), /exact production MCP manifest/i);
  });

  it("redacts secret-shaped inline link targets from API and CLI diagnostics", async () => {
    const directory = createPackageFixture();
    const synthesisPath = join(directory, "skills/synthesize-metaphysics/SKILL.md");
    writeFileSync(
      synthesisPath,
      `${readFileSync(synthesisPath, "utf8")}\n[unsafe](https://example.test/${secretMarker})\n`,
    );

    const errors = await checkPluginPackage(directory);
    expectError(errors, /Markdown link/i);
    expect(errors.join("\n")).not.toContain(secretMarker);

    const cli = spawnSync(
      resolve(root, "node_modules/.bin/tsx"),
      [resolve(root, "scripts/check-plugin-package.ts")],
      { cwd: directory, encoding: "utf8" },
    );
    expect(cli.status).not.toBe(0);
    expect(`${cli.stdout}${cli.stderr}`).not.toContain(secretMarker);
  });
});
