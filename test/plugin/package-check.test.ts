import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { checkPluginPackage } from "../../scripts/check-plugin-package.js";
import { compatibilityManifest } from "../../src/standards/generated/compatibility-manifest.js";
import { omdsCatalogData } from "../../src/standards/generated/omds-catalog.js";

const root = process.cwd();
const temporaryDirectories: string[] = [];
const secretMarker = "sk-proj-AAAAAAAAAAAAAAAAAAAAAAAA";
const approvedMarkdownPaths = [
  "references/report-contract.md",
  "skills/interpret-bazi/SKILL.md",
  "skills/interpret-bazi/references/method-pack.md",
  "skills/interpret-liuyao/SKILL.md",
  "skills/interpret-liuyao/references/method-pack.md",
  "skills/interpret-ziwei/SKILL.md",
  "skills/interpret-ziwei/references/method-pack.md",
  "skills/synthesize-metaphysics/SKILL.md",
  "skills/synthesize-metaphysics/references/synthesis-contract.md",
] as const;

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function createPackageFixture(): string {
  const directory = mkdtempSync(join(tmpdir(), "inner-lens-plugin-package-"));
  temporaryDirectories.push(directory);
  for (const relativePath of [
    ".app.json",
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

function createWorkerFixture(): string {
  const directory = createPackageFixture();
  cpSync(join(root, "src"), join(directory, "src"), { recursive: true });
  return directory;
}

function addNestedWorkerChunk(directory: string, specifier: string, marker: string): void {
  const entrypoint = join(directory, "src/index.ts");
  const nestedChunk = join(directory, "src/runtime/transitive-check.ts");
  mkdirSync(join(nestedChunk, ".."), { recursive: true });
  writeFileSync(
    entrypoint,
    `${readFileSync(entrypoint, "utf8")}\nimport "./runtime/transitive-check.js";\n`,
  );
  writeFileSync(
    nestedChunk,
    `import ${JSON.stringify(specifier)};\nconst transitiveMarker = ${JSON.stringify(marker)};\n`,
  );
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

function expectCategory(errors: string[], category: string): void {
  expect(errors.some((error) => error.includes(category)), errors.join("\n")).toBe(true);
}

// Mirrors STATIC_IMPORT/DYNAMIC_IMPORT and workerModulePath/workerImportSpecifiers in
// scripts/check-plugin-package.ts (the real import-walking logic under test here). Keep
// this regex pair and resolution logic in sync if that file's import-walking changes.
const BUNDLE_STATIC_IMPORT = /\b(?:import|export)(?:\s+type)?(?:\s+[\s\S]*?\s+from)?\s*["']([^"']+)["']/g;
const BUNDLE_DYNAMIC_IMPORT = /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g;

function bundleImportSpecifiers(source: string): string[] {
  const specifiers = new Set<string>();
  for (const expression of [BUNDLE_STATIC_IMPORT, BUNDLE_DYNAMIC_IMPORT]) {
    expression.lastIndex = 0;
    for (const match of source.matchAll(expression)) specifiers.add(match[1]!);
  }
  return [...specifiers];
}

function bundleModulePath(currentPath: string, specifier: string): string | undefined {
  if (!specifier.startsWith(".")) return undefined;
  const imported = resolve(dirname(currentPath), specifier);
  const candidates = specifier.endsWith(".js")
    ? [`${imported.slice(0, -3)}.ts`, imported]
    : [imported, `${imported}.ts`, join(imported, "index.ts")];
  return candidates.find((candidate) => existsSync(candidate));
}

/** Concatenates the real Worker entrypoint's transitive import graph, matching what check-plugin-package.ts's Worker-chunk walk considers "the Worker bundle". */
function workerBundleText(): string {
  const pending = [join(root, "src/index.ts")];
  const visited = new Set<string>();
  const chunks: string[] = [];
  while (pending.length > 0) {
    const chunk = pending.pop()!;
    if (visited.has(chunk)) continue;
    visited.add(chunk);
    const content = readFileSync(chunk, "utf8");
    chunks.push(content);
    for (const specifier of bundleImportSpecifiers(content)) {
      const imported = bundleModulePath(chunk, specifier);
      if (imported !== undefined) pending.push(imported);
    }
  }
  return chunks.join("\n");
}

function generatedSkillText(): string {
  return approvedMarkdownPaths
    .filter((relativePath) => relativePath.startsWith("skills/"))
    .map((relativePath) => readFileSync(join(root, relativePath), "utf8"))
    .join("\n");
}

/**
 * `validateReleaseBundleDigests` (scripts/check-plugin-package.ts) only applies once the full
 * standards source graph `loadReleaseBundle()` needs (`standards/activation/`,
 * `standards/sources/`) is present under the checked root -- that graph is deliberately never
 * part of the distributed Plugin package (see `PROHIBITED_ATTESTATION_PATHS` and
 * `STANDARDS_SURFACE_CATEGORIES` in the script under test), so `createPackageFixture()` alone
 * never exercises it. This helper opts a fixture in.
 */
function addReleaseBundleSourceGraph(directory: string): void {
  cpSync(join(root, "standards/activation"), join(directory, "standards/activation"), { recursive: true });
  cpSync(join(root, "standards/sources"), join(directory, "standards/sources"), { recursive: true });
  // `assertCrossValidatedEvidence` resolves each cross-validated source's differential-evidence
  // fixture(s) relative to rootDir under conformance/, independent of standards/.
  cpSync(join(root, "conformance"), join(directory, "conformance"), { recursive: true });
}

describe("plugin package", () => {
  it("contains only referenced, valid release surfaces", async () => {
    expect(await checkPluginPackage(process.cwd())).toEqual([]);
  });

  it("passes a package-only fixture with no release-bundle source graph (the shape actually shipped)", async () => {
    expect(await checkPluginPackage(createPackageFixture())).toEqual([]);
  });

  it("cross-checks real release-bundle digests once the full standards source graph is present", async () => {
    const directory = createPackageFixture();
    addReleaseBundleSourceGraph(directory);

    expect(await checkPluginPackage(directory)).toEqual([]);
  });

  it("rejects a release-bundle Skill digest mismatch caused by an unapproved extra file in the packaged Skill", async () => {
    const directory = createPackageFixture();
    addReleaseBundleSourceGraph(directory);
    writeFileSync(join(directory, "skills/interpret-bazi/references/extra.md"), "unreviewed extra content\n");

    const errors = await checkPluginPackage(directory);
    expectCategory(errors, "contains unapproved regular file");
    expectError(errors, /Release bundle digest for Skill interpret-bazi does not match the packaged Skill content/i);
  });

  it("reports a release-bundle build failure rather than silently skipping validation", async () => {
    const directory = createPackageFixture();
    cpSync(join(root, "standards/activation"), join(directory, "standards/activation"), { recursive: true });
    // Deliberately omit standards/sources: loadMethodActivationRegistry must fail closed.

    const errors = await checkPluginPackage(directory);
    expectError(errors, /Release bundle failed to build for the packaged surface/i);
  });

  it("keeps attestation metadata out of Worker and Plugin generated output", () => {
    expect(workerBundleText()).not.toMatch(/evidenceCustodian|repository-content-owner-confirmed/);
    expect(generatedSkillText()).not.toMatch(/evidenceCustodian|repository-content-owner-confirmed/);
  });

  it.each([
    ["private owner attestation register", "../../standards/sources/private-owner-attestations.yaml"],
    ["private owner attestation schema", "../../standards/schemas/private-owner-attestation.schema.json"],
  ])("rejects a Worker chunk that imports the %s", async (_label, specifier) => {
    const directory = createWorkerFixture();
    cpSync(join(root, "standards/sources"), join(directory, "standards/sources"), { recursive: true });
    const marker = "attestation-worker-import-marker";
    addNestedWorkerChunk(directory, specifier, marker);

    const errors = await checkPluginPackage(directory);
    expectError(errors, /private owner attestation material/i);
    expect(errors.join("\n")).not.toContain(marker);
  });

  it("rejects a private owner attestation field name embedded directly in a Worker chunk", async () => {
    const directory = createWorkerFixture();
    const entrypoint = join(directory, "src/index.ts");
    writeFileSync(
      entrypoint,
      `${readFileSync(entrypoint, "utf8")}\nconst leakedAttestationField = "evidenceCustodian";\n`,
    );

    expectError(await checkPluginPackage(directory), /private owner attestation field evidenceCustodian/i);
  });

  it("rejects a private owner attestation field name leaked into approved Plugin content", async () => {
    const directory = createPackageFixture();
    const referencePath = join(directory, "skills/interpret-bazi/references/method-pack.md");
    writeFileSync(referencePath, `${readFileSync(referencePath, "utf8")}\nevidenceCustodian: leaked\n`);

    expectError(
      await checkPluginPackage(directory),
      /private owner attestation field evidenceCustodian in skills\/interpret-bazi\/references\/method-pack\.md/i,
    );
  });

  it("allows exactly the generated runtime and compatibility manifests in the Worker standards graph", async () => {
    const directory = createWorkerFixture();
    const entrypoint = join(directory, "src/index.ts");
    writeFileSync(
      entrypoint,
      `${readFileSync(entrypoint, "utf8")}\nimport "./standards/generated/runtime-validation-manifest.js";\nimport "./standards/generated/compatibility-manifest.js";\n`,
    );

    expect(await checkPluginPackage(directory)).toEqual([]);
  });

  it("keeps the compatibility runtime artifact to structural version, state, and impact records", () => {
    const serialized = JSON.stringify(compatibilityManifest);
    for (const forbidden of ["workflow", "source", "locator", "narrative", "prose", "referenceText"]) {
      expect(serialized).not.toContain(forbidden);
    }

    const visit = (value: unknown): void => {
      if (value === null || typeof value !== "object") return;
      const record = value as Record<string, unknown>;
      if (typeof record.state === "string") {
        expect(Object.keys(record).sort()).toEqual(
          Object.hasOwn(record, "version") ? ["impact", "state", "version"] : ["impact", "state"],
        );
        return;
      }
      for (const child of Object.values(record)) visit(child);
    };
    visit(compatibilityManifest);
  });

  it("allows a runtime validation schema through a nested Worker import", async () => {
    const directory = createWorkerFixture();
    addNestedWorkerChunk(
      directory,
      "../../standards/schemas/runtime-validation-manifest.schema.json",
      "allowed-runtime-schema-marker",
    );

    expect(await checkPluginPackage(directory)).toEqual([]);
  });

  it.each([
    ["source narrative", "../../standards/sources/source-register.yaml", "transitive-source-narrative-marker", /standards source narratives/i],
    ["project example", "../../examples/runtime-example.ts", secretMarker, /project example material/i],
  ])("rejects transitive %s imports without echoing their content", async (_label, specifier, marker, pattern) => {
    const directory = createWorkerFixture();
    if (specifier.includes("standards/sources")) {
      cpSync(join(root, "standards/sources"), join(directory, "standards/sources"), { recursive: true });
    } else {
      mkdirSync(join(directory, "examples"), { recursive: true });
      writeFileSync(join(directory, "examples/runtime-example.ts"), `const exampleMarker = ${JSON.stringify(marker)};\n`);
    }
    addNestedWorkerChunk(directory, specifier, marker);

    const errors = await checkPluginPackage(directory);
    expectError(errors, pattern);
    expect(errors.join("\n")).not.toContain(marker);
  });

  it.each([
    ["method-card workflow text", omdsCatalogData.methodCards[0]!.workflow[0]!, /method-card workflow text/i],
    ["reference path", "standards/references", /prohibited standards\/references path/i],
    ["vendor path", "standards/vendor", /prohibited standards\/vendor path/i],
    ["unapproved generated OMDS data", 'import "./standards/generated/omds-catalog.js";', /unapproved generated standards data/i],
  ])("rejects %s in every Worker chunk", async (_label, forbidden, pattern) => {
    const directory = createWorkerFixture();
    const entrypoint = join(directory, "src/index.ts");
    const appended = forbidden.startsWith("import ")
      ? forbidden
      : `const forbiddenChunkText = ${JSON.stringify(forbidden)};`;
    writeFileSync(entrypoint, `${readFileSync(entrypoint, "utf8")}\n${appended}\n`);

    expectError(await checkPluginPackage(directory), pattern);
  });

  it("rejects and redacts any other generated standards artifact", async () => {
    const directory = createWorkerFixture();
    const marker = "unapproved-generated-standard-marker";
    const generated = join(directory, "src/standards/generated/unapproved.ts");
    writeFileSync(generated, `export const marker = ${JSON.stringify(marker)};\n`);
    const entrypoint = join(directory, "src/index.ts");
    writeFileSync(entrypoint, `${readFileSync(entrypoint, "utf8")}\nimport "./standards/generated/unapproved.js";\n`);

    const errors = await checkPluginPackage(directory);
    expectError(errors, /unapproved generated standards data/i);
    expect(errors.join("\n")).not.toContain(marker);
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

  it("rejects an exact-four inventory violation through the inventory branch", async () => {
    const directory = createPackageFixture();
    cpSync(
      join(directory, "skills/interpret-liuyao"),
      join(directory, "skills/unreviewed-skill"),
      { recursive: true },
    );

    const errors = await checkPluginPackage(directory);
    expectCategory(errors, "Plugin package must contain exactly four reviewed Skills");
  });

  it("rejects an extra regular file within an approved Skill through the regular-file branch", async () => {
    const directory = createPackageFixture();
    writeFileSync(join(directory, "skills/interpret-bazi/extra.txt"), "unreviewed\n");

    expectCategory(await checkPluginPackage(directory), "contains unapproved regular file");
  });

  it("rejects a hidden dot file through the hidden-file branch", async () => {
    const directory = createPackageFixture();
    writeFileSync(join(directory, "skills/interpret-bazi/.release.env"), `OPENAI_API_KEY=${secretMarker}\n`);

    const errors = await checkPluginPackage(directory);
    expectCategory(errors, "contains hidden dot file");
    expect(errors.join("\n")).not.toContain(secretMarker);
  });

  it("rejects a hidden directory through the hidden-directory branch", async () => {
    const directory = createPackageFixture();
    mkdirSync(join(directory, "skills/.unreviewed"));

    expectCategory(await checkPluginPackage(directory), "contains hidden directory");
  });

  it("rejects a nested symlink through the symbolic-link branch", async () => {
    const directory = createPackageFixture();
    symlinkSync(
      join(directory, "skills/interpret-bazi/SKILL.md"),
      join(directory, "skills/interpret-bazi/references/linked.md"),
    );

    expectCategory(await checkPluginPackage(directory), "contains symbolic link entry");
  });

  it("rejects a symlinked package root directory through the package-root branch", async () => {
    const directory = createPackageFixture();
    const outside = mkdtempSync(join(tmpdir(), "inner-lens-external-skills-"));
    temporaryDirectories.push(outside);
    cpSync(join(directory, "skills"), join(outside, "skills"), { recursive: true });
    rmSync(join(directory, "skills"), { recursive: true });
    symlinkSync(join(outside, "skills"), join(directory, "skills"));

    expectCategory(
      await checkPluginPackage(directory),
      "Required package directory skills must be a regular non-symlink directory inside the package root",
    );
  });

  it("rejects a required manifest symlink through the manifest branch", async () => {
    const directory = createPackageFixture();
    const outside = mkdtempSync(join(tmpdir(), "inner-lens-external-manifest-"));
    temporaryDirectories.push(outside);
    const outsideMcp = join(outside, ".mcp.json");
    cpSync(join(root, ".mcp.json"), outsideMcp);
    rmSync(join(directory, ".mcp.json"));
    symlinkSync(outsideMcp, join(directory, ".mcp.json"));

    expectCategory(
      await checkPluginPackage(directory),
      "Required package file .mcp.json must be a regular non-symlink file inside the package root",
    );
  });

  it.skipIf(process.platform === "win32")(
    "rejects a special file through the special-entry branch on supported Unix platforms",
    async () => {
      const directory = createPackageFixture();
      const fifoPath = join(directory, "skills/interpret-bazi/references/release.pipe");
      const mkfifo = spawnSync("mkfifo", [fifoPath], { encoding: "utf8" });
      expect(mkfifo.status, `${mkfifo.stdout}\n${mkfifo.stderr}`).toBe(0);

      expectCategory(await checkPluginPackage(directory), "contains unapproved special entry");
    },
  );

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

  it("requires the exact registered App mapping and reference", async () => {
    const missingApp = createPackageFixture();
    rmSync(join(missingApp, ".app.json"));
    const missingPluginPath = join(missingApp, ".codex-plugin/plugin.json");
    const missingPlugin = readJson(missingPluginPath);
    delete missingPlugin.apps;
    writeJson(missingPluginPath, missingPlugin);
    expectError(await checkPluginPackage(missingApp), /\.app\.json/i);

    const invalidApp = createPackageFixture();
    writeJson(join(invalidApp, ".app.json"), {
      apps: {
        "inner-lens": { id: "asdk_app_registered", category: "Lifestyle", required: true },
      },
    });
    expectError(await checkPluginPackage(invalidApp), /registered App mapping/i);

    const orphanApp = createPackageFixture();
    const orphanPluginPath = join(orphanApp, ".codex-plugin/plugin.json");
    const orphanPlugin = readJson(orphanPluginPath);
    delete orphanPlugin.apps;
    writeJson(orphanPluginPath, orphanPlugin);
    expectError(await checkPluginPackage(orphanApp), /\.app\.json/i);

    const fabricatedApp = createPackageFixture();
    writeJson(join(fabricatedApp, ".app.json"), {
      apps: { "inner-lens": { id: "asdk_app_fabricated123", category: "Lifestyle", required: true } },
    });
    expectError(await checkPluginPackage(fabricatedApp), /registered App mapping/i);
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

  it.each([
    ["npm alias", "npm:mariadb@3.4.5"],
    ["local file", "file:../substituted-zod"],
  ])("rejects an approved dependency name with a %s source substitution", async (_label, specifier) => {
    const directory = createPackageFixture();
    const packagePath = join(directory, "package.json");
    const packageJson = readJson(packagePath);
    packageJson.dependencies.zod = specifier;
    writeJson(packagePath, packageJson);

    expectCategory(await checkPluginPackage(directory), "must use its exact reviewed version specifier");
  });

  it("validates package-lock root specs and direct registry resolutions", async () => {
    const rootSubstitution = createPackageFixture();
    const rootLockPath = join(rootSubstitution, "package-lock.json");
    const rootLock = readJson(rootLockPath);
    rootLock.packages[""].dependencies.zod = "file:../substituted-zod";
    writeJson(rootLockPath, rootLock);
    expectCategory(await checkPluginPackage(rootSubstitution), "package-lock root runtime dependency map");

    const resolutionSubstitution = createPackageFixture();
    const resolutionLockPath = join(resolutionSubstitution, "package-lock.json");
    const resolutionLock = readJson(resolutionLockPath);
    resolutionLock.packages["node_modules/zod"].resolved = "file:../substituted-zod";
    writeJson(resolutionLockPath, resolutionLock);
    expectCategory(await checkPluginPackage(resolutionSubstitution), "registry resolution for approved runtime dependency");
  });

  it.each([
    ["empty", "sha512-"],
    ["malformed", "sha512-%%%not-base64%%%"],
    ["wrong-length", "sha512-YQ=="],
    ["missing-padding", `sha512-${Buffer.alloc(64).toString("base64").replace(/==$/, "")}`],
  ])("rejects a %s direct-lock SHA-512 integrity digest", async (_label, integrity) => {
    const directory = createPackageFixture();
    const lockPath = join(directory, "package-lock.json");
    const packageLock = readJson(lockPath);
    packageLock.packages["node_modules/zod"].integrity = integrity;
    writeJson(lockPath, packageLock);

    expectCategory(
      await checkPluginPackage(directory),
      "registry resolution for approved runtime dependency",
    );
  });

  it.each(["accessToken", "access_token", "privateKey", "private-key", "X-API-Key"])(
    "rejects canonical credential field %s with a plain value",
    async (field) => {
      const directory = createPackageFixture();
      const pluginPath = join(directory, ".codex-plugin/plugin.json");
      const plugin = readJson(pluginPath);
      plugin.interface[field] = "plain-release-value";
      writeJson(pluginPath, plugin);

      expectCategory(await checkPluginPackage(directory), "credential or secret field");
    },
  );

  it("does not reject ordinary metadata whose key merely contains a credential word", async () => {
    const directory = createPackageFixture();
    const pluginPath = join(directory, ".codex-plugin/plugin.json");
    const plugin = readJson(pluginPath);
    plugin.interface.tokenBudgetDescription = "No language-model budget is used.";
    writeJson(pluginPath, plugin);

    const errors = await checkPluginPackage(directory);
    expect(errors.some((error) => /credential or secret field/i.test(error)), errors.join("\n")).toBe(false);
  });

  it.each([
    ["manual synthesis Skill frontmatter", "skills/synthesize-metaphysics/SKILL.md", "accessToken: plain-markdown-review-credential", true],
    ["manual synthesis reference", "skills/synthesize-metaphysics/references/synthesis-contract.md", "clientSecret: plain-synthesis-review-credential", false],
    ["generated Bazi Skill", "skills/interpret-bazi/SKILL.md", "access_token=plain-bazi-review-credential", false],
    ["generated Ziwei reference", "skills/interpret-ziwei/references/method-pack.md", "privateKey: plain-ziwei-review-credential", false],
    ["shared report reference", "references/report-contract.md", "X-API-Key: plain-report-review-credential", false],
    ["generated Liuyao reference", "skills/interpret-liuyao/references/method-pack.md", "OPENAI_API_KEY=plain-liuyao-review-credential", false],
  ])("rejects and redacts a credential declaration in the %s", async (_label, relativePath, declaration, inFrontmatter) => {
    const directory = createPackageFixture();
    const markdownPath = join(directory, relativePath);
    const original = readFileSync(markdownPath, "utf8");
    writeFileSync(
      markdownPath,
      inFrontmatter
        ? original.replace("---\n", `---\n${declaration}\n`)
        : `${original}\n${declaration}\n`,
    );

    const errors = await checkPluginPackage(directory);
    expectCategory(errors, `credential or secret declaration in ${relativePath}`);
    expect(errors.join("\n")).not.toContain(declaration);

    const cli = spawnSync(
      resolve(root, "node_modules/.bin/tsx"),
      [resolve(root, "scripts/check-plugin-package.ts")],
      { cwd: directory, encoding: "utf8" },
    );
    expect(cli.status).not.toBe(0);
    expect(`${cli.stdout}${cli.stderr}`).not.toContain(declaration);
  });

  it.each([
    ["double-quoted YAML key", `"accessToken": plain`, true],
    ["single-quoted YAML key", `'privateKey': plain-single-quoted-marker`, true],
    ["nested YAML map key", `metadata:\n  "clientSecret": plain-nested-yaml-marker`, true],
    ["YAML list-map key", `metadata:\n  - 'X-API-Key': plain-list-yaml-marker`, true],
    ["inline YAML map key", `metadata: { "accessToken": plain-inline-yaml-marker }`, true],
    ["export assignment", `export OPENAI_API_KEY=plain`, false],
    ["env assignment", `env OPENAI_API_KEY=plain-env-marker`, false],
    ["spaced export assignment", `  export   OPENAI_API_KEY = plain-spaced-export-marker`, false],
  ])("rejects and redacts the adjacent %s grammar", async (_label, declaration, inFrontmatter) => {
    const directory = createPackageFixture();
    const relativePath = "skills/synthesize-metaphysics/SKILL.md";
    const markdownPath = join(directory, relativePath);
    const original = readFileSync(markdownPath, "utf8");
    writeFileSync(
      markdownPath,
      inFrontmatter
        ? original.replace("---\n", `---\n${declaration}\n`)
        : `${original}\n${declaration}\n`,
    );

    const errors = await checkPluginPackage(directory);
    expectCategory(errors, `credential or secret declaration in ${relativePath}`);
    expect(errors.join("\n")).not.toContain(declaration);
    const injectedValue = declaration.match(/plain(?:-[a-z-]+)?/)?.[0];
    expect(injectedValue).toBeDefined();
    expect(errors.join("\n")).not.toContain(injectedValue);

    const cli = spawnSync(
      resolve(root, "node_modules/.bin/tsx"),
      [resolve(root, "scripts/check-plugin-package.ts")],
      { cwd: directory, encoding: "utf8" },
    );
    expect(cli.status).not.toBe(0);
    expect(`${cli.stdout}${cli.stderr}`).not.toContain(declaration);
    expect(`${cli.stdout}${cli.stderr}`).not.toContain(injectedValue);
  });

  it.each([
    ["block mapping", "accessToken:\n  value: package-wide-block-map-marker", "accessToken", true],
    ["following-line sequence", "privateKey:\n  - package-wide-sequence-marker", "privateKey", true],
    ["block scalar", "clientSecret: |\n  package-wide-block-scalar-marker", "clientSecret", true],
    ["explicit null", "X-API-Key: null", "X-API-Key", true],
    ["empty quoted key", "\"accessToken\":", "accessToken", true],
    ["empty shell assignment", "OPENAI_API_KEY=", "OPENAI_API_KEY", false],
  ] as const)("rejects and redacts a credential declaration with a %s value form", async (_label, declaration, credentialKey, inFrontmatter) => {
    const directory = createPackageFixture();
    const relativePath = "skills/synthesize-metaphysics/SKILL.md";
    const markdownPath = join(directory, relativePath);
    const original = readFileSync(markdownPath, "utf8");
    writeFileSync(
      markdownPath,
      inFrontmatter
        ? original.replace("---\n", `---\n${declaration}\n`)
        : `${original}\n${declaration}\n`,
    );

    const errors = await checkPluginPackage(directory);
    expectCategory(errors, `credential or secret`);
    expect(errors.join("\n")).not.toContain(credentialKey);
    expect(errors.join("\n")).not.toContain(declaration);
    expect(errors.join("\n")).not.toContain("package-wide-");

    const cli = spawnSync(
      resolve(root, "node_modules/.bin/tsx"),
      [resolve(root, "scripts/check-plugin-package.ts")],
      { cwd: directory, encoding: "utf8" },
    );
    const output = `${cli.stdout}${cli.stderr}`;
    expect(cli.status).not.toBe(0);
    expect(output).not.toContain(credentialKey);
    expect(output).not.toContain(declaration);
    expect(output).not.toContain("package-wide-");
  });

  it("rejects following-line credential mappings in every approved Markdown surface", async () => {
    for (const relativePath of approvedMarkdownPaths) {
      const directory = createPackageFixture();
      const markdownPath = join(directory, relativePath);
      writeFileSync(
        markdownPath,
        `${readFileSync(markdownPath, "utf8")}\naccessToken:\n  value: every-surface-marker\n`,
      );

      const errors = await checkPluginPackage(directory);
      expectCategory(errors, `credential or secret declaration in ${relativePath}`);
      expect(errors.join("\n")).not.toContain("accessToken");
      expect(errors.join("\n")).not.toContain("every-surface-marker");
    }
  });

  it("does not misclassify ordinary Markdown metadata and prose as credential declarations", async () => {
    const directory = createPackageFixture();
    const synthesisPath = join(directory, "skills/synthesize-metaphysics/SKILL.md");
    writeFileSync(
      synthesisPath,
      `${readFileSync(synthesisPath, "utf8")}\ntokenBudgetDescription: No language-model budget is used.\n"tokenBudgetDescription": Quoted benign metadata.\nexport tokenBudgetDescription=benign-metadata\nThe access token budget is discussed only as ordinary prose.\n`,
    );

    const errors = await checkPluginPackage(directory);
    expect(errors).toContain("Generated Plugin Skills are stale: skills/synthesize-metaphysics/SKILL.md");
    expect(errors.some((error) => /credential or secret/i.test(error)), errors.join("\n")).toBe(false);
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

  it.each([
    ["URI autolink", `<https://example.test/${secretMarker}>`],
    ["mailto autolink", `<mailto:${secretMarker}@example.test>`],
    ["email autolink", `<${secretMarker}@example.test>`],
  ])("rejects and redacts a CommonMark %s", async (_label, autolink) => {
    const directory = createPackageFixture();
    const synthesisPath = join(directory, "skills/synthesize-metaphysics/SKILL.md");
    writeFileSync(synthesisPath, `${readFileSync(synthesisPath, "utf8")}\n${autolink}\n`);

    const errors = await checkPluginPackage(directory);
    expectCategory(errors, "CommonMark autolink #1");
    expect(errors.join("\n")).not.toContain(secretMarker);

    const cli = spawnSync(
      resolve(root, "node_modules/.bin/tsx"),
      [resolve(root, "scripts/check-plugin-package.ts")],
      { cwd: directory, encoding: "utf8" },
    );
    expect(cli.status).not.toBe(0);
    expect(`${cli.stdout}${cli.stderr}`).not.toContain(secretMarker);
  });

  it.each([
    ["external href", `<a href="https://example.test/${secretMarker}">external</a>`],
    ["escaping href", `<a href="../../../${secretMarker}.md">escape</a>`],
    ["local href", `<a href="references/${secretMarker}.md">local</a>`],
    ["external src", `<img src="https://example.test/${secretMarker}.png">`],
  ])("forbids and redacts raw HTML with an %s", async (_label, html) => {
    const directory = createPackageFixture();
    const relativePath = "skills/synthesize-metaphysics/references/synthesis-contract.md";
    const referencePath = join(directory, relativePath);
    writeFileSync(referencePath, `${readFileSync(referencePath, "utf8")}\n${html}\n`);

    const errors = await checkPluginPackage(directory);
    expectCategory(errors, `Raw HTML #1 in ${relativePath}`);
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
