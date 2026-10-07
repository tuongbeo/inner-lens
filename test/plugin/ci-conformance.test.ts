import {
  cpSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { parse } from "yaml";
import { afterEach, describe, expect, it } from "vitest";

const root = process.cwd();
const canonicalReadOnlyGate = [
  "npm ci",
  "npx tsx scripts/check-private-owner-attestations.ts",
  "npm run check:full-release",
] as const;
const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

const DRIFT_OLD_REVISION = "53291663a4c733c4cbdfa174a8d3075475c07fd3";
const DRIFT_NEW_REVISION = "deadbeefdeadbeefdeadbeefdeadbeefdeadbeef";

function walkFilesRecursive(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walkFilesRecursive(path) : [path];
  });
}

/**
 * Copies the real standards tree, then bumps every pinned reference to one
 * upstream source's revision — everywhere except the private owner
 * attestation register, which is left pinned to the old revision. This
 * mirrors a real upstream revision bump that the source register and its
 * consumers all picked up consistently but nobody re-attested, so the
 * attestation gate is the only check that can catch the drift.
 */
function fixtureWithUpstreamRevisionDrift(): string {
  const directory = mkdtempSync(join(tmpdir(), "inner-lens-attestation-drift-"));
  temporaryDirectories.push(directory);
  cpSync(resolve(root, "standards"), join(directory, "standards"), { recursive: true });
  // Also needed by loadMethodActivationRegistry's assertCrossValidatedEvidence: every
  // reviewStatus: cross-validated source must resolve a real differentialEvidence file under
  // conformance/.
  cpSync(resolve(root, "conformance"), join(directory, "conformance"), { recursive: true });

  const attestationsPath = join(directory, "standards/sources/private-owner-attestations.yaml");
  for (const file of walkFilesRecursive(join(directory, "standards"))) {
    if (file === attestationsPath) continue;
    const content = readFileSync(file, "utf8");
    if (content.includes(DRIFT_OLD_REVISION)) {
      writeFileSync(file, content.split(DRIFT_OLD_REVISION).join(DRIFT_NEW_REVISION));
    }
  }

  return directory;
}

/**
 * Copies the real standards tree, then bumps only the *derived*
 * `johnson-liuyao-method-authority` record's own `revision` field in
 * `source-register.yaml` — leaving the base `johnson-liuyao-divination`
 * record and the attestation register untouched. Both records share the
 * same commit hash in the real data, so a whole-file string replace (as
 * `fixtureWithUpstreamRevisionDrift` does) would bump both at once and the
 * base-record check alone would already catch the drift. This fixture
 * isolates the gap `assertOwnerAttestedSourcesMatchAttestations` closes: a
 * derived method-authority record whose own revision no longer matches its
 * attestation, while its base record still matches.
 */
function fixtureWithDerivedMethodAuthorityRevisionDrift(): string {
  const directory = mkdtempSync(join(tmpdir(), "inner-lens-derived-attestation-drift-"));
  temporaryDirectories.push(directory);
  cpSync(resolve(root, "standards"), join(directory, "standards"), { recursive: true });
  // Also needed by loadMethodActivationRegistry's assertCrossValidatedEvidence: every
  // reviewStatus: cross-validated source must resolve a real differentialEvidence file under
  // conformance/.
  cpSync(resolve(root, "conformance"), join(directory, "conformance"), { recursive: true });

  const sourceRegisterPath = join(directory, "standards/sources/source-register.yaml");
  const content = readFileSync(sourceRegisterPath, "utf8");
  const derivedRevisionLine = /(  - sourceId: johnson-liuyao-method-authority\n(?:.*\n)*?    revision: )[0-9a-f]{40}/;
  if (!derivedRevisionLine.test(content)) {
    throw new Error("Fixture setup could not find johnson-liuyao-method-authority's revision line");
  }
  writeFileSync(sourceRegisterPath, content.replace(derivedRevisionLine, `$1${DRIFT_NEW_REVISION}`));

  return directory;
}

/**
 * Runs OMDS generation against a fixture rootDir with `--write`, not
 * `--check`: `--check` would also fail on a fresh fixture that has no
 * pre-existing generated catalog to compare against (a false positive
 * unrelated to attestation drift), masking whether the attestation gate
 * itself caught anything. `--write` still runs the identical
 * `generateCatalog()` validation path and fails for the same reason;
 * it only additionally succeeds-and-writes when generation is clean.
 */
function runConformance(fixtureDir: string): { exitCode: number } {
  const result = spawnSync(
    resolve(root, "node_modules/.bin/tsx"),
    [resolve(root, "scripts/generate-omds.ts"), "--write"],
    { cwd: fixtureDir, encoding: "utf8" },
  );
  return { exitCode: result.status ?? 1 };
}

function shellBlockUnder(markdown: string, heading: string): string[] {
  const escapedHeading = heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const section = new RegExp(`^#{2,3} ${escapedHeading}\\n([\\s\\S]*?)(?=^#{2,3} |\\Z)`, "m").exec(markdown)?.[1];
  const block = section === undefined ? undefined : /```bash\n([\s\S]*?)\n```/.exec(section)?.[1];
  return block?.split(/\r?\n/).map((line) => line.trim()).filter(Boolean) ?? [];
}

describe("plugin conformance CI", () => {
  it("composes every local release gate without replacing the Skill drift check", () => {
    const packageJson = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8")) as {
      scripts: Record<string, string>;
    };

    expect(packageJson.scripts["check:skills"]).toBe("tsx scripts/generate-plugin-skills.ts --check");
    expect(packageJson.scripts["check:plugin"]).toBe("tsx scripts/check-plugin-package.ts");
    expect(packageJson.scripts["check:foundation-release"]).toBe(
      "tsx scripts/check-foundation-release.ts --phase current",
    );
    expect(packageJson.scripts["test:interpretation-pipeline"]).toBe(
      "vitest run test/e2e-interpretation-pipeline.test.ts",
    );
    // check:foundation-release is deliberately NOT chained into check:conformance right now: its
    // checked-in release record is pinned to the retired foundation-private-beta channel by
    // literal schema `const`s, and the live compatibility channel is full-interpretation as of
    // Task 1 of the integration-release plan -- see test/standards/tooling.test.ts for the full
    // reasoning. check:foundation-release stays directly runnable and independently tested.
    expect(packageJson.scripts["check:conformance"]).toBe(
      "npm run check:liuyao-validator && npm run check:omds && npm run check:attributions && npm run check:runtime-manifest && npm run check:compatibility && npm run check:report-browser-contract && npm run check:skills && npm run check:plugin && npm run check:chart-app && npm run typecheck:ui && npm run build && npm run typecheck:contracts && npm run test:interpretation-pipeline && npm run test",
    );
    expect(packageJson.scripts.check).toBe("npm run check:conformance");
    // Plan 5 Task 5: check:full-release layers the full-release conformance matrix, the
    // production smoke script's own unit tests, and the widget tests on top of check:conformance
    // and every oracle sync check, ending in the same git diff --exit-code drift gate. It never
    // names scripts/check-private-owner-attestations.ts's own path: that script's distributed-
    // Plugin-content leak scanner (check:plugin, above) rejects package.json itself if it ever
    // contains that path's "private-owner-attestation" marker substring, so the CI workflow runs
    // it as a separate step instead (see the "runs the reproducible Node 20 gate" test below).
    expect(packageJson.scripts["check:liuyao-oracles"]).toBe("tsx scripts/sync-liuyao-oracles.ts --check");
    expect(packageJson.scripts["check:bazi-temporal-oracles"]).toBe("tsx scripts/sync-bazi-temporal-oracles.ts --check");
    expect(packageJson.scripts["check:ziwei-temporal-oracle"]).toBe("tsx scripts/check-ziwei-temporal-oracle.ts");
    expect(packageJson.scripts["test:release-matrix"]).toBe(
      "vitest run test/conformance/full-release-matrix.test.ts test/conformance/full-release-adversarial.test.ts",
    );
    expect(packageJson.scripts["test:production-smoke-script"]).toBe(
      "vitest run test/release/production-smoke-script.test.ts",
    );
    expect(packageJson.scripts["test:widget"]).toBe(
      "vitest run test/presentation test/plugin/widget-contract.test.ts",
    );
    expect(packageJson.scripts["smoke:production"]).toBe("tsx scripts/smoke-production-mcp.ts");
    expect(packageJson.scripts["check:full-release"]).toBe(
      "npm run check:conformance && npm run check:liuyao-oracles && npm run check:bazi-temporal-oracles"
        + " && npm run check:ziwei-temporal-oracle && npm run test:release-matrix && npm run test:production-smoke-script"
        + " && npm run test:widget && git diff --exit-code",
    );
    expect(packageJson.scripts["check:full-release"]).not.toMatch(/private-owner-attestation/);
  });

  it("exact-pins the reviewed Node 20-compatible Wrangler release", () => {
    const packageJson = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8")) as {
      devDependencies: Record<string, string>;
    };
    const packageLock = JSON.parse(readFileSync(resolve(root, "package-lock.json"), "utf8")) as {
      packages: Record<string, {
        devDependencies?: Record<string, string>;
        engines?: Record<string, string>;
        version?: string;
      }>;
    };

    expect(packageJson.devDependencies.wrangler).toBe("4.86.0");
    expect(packageLock.packages[""].devDependencies?.wrangler).toBe("4.86.0");
    expect(packageLock.packages["node_modules/wrangler"]).toMatchObject({
      version: "4.86.0",
      engines: { node: ">=20.3.0" },
    });
  });

  it("runs the reproducible Node 20 gate with read-only repository permission and no secrets", () => {
    const workflowText = readFileSync(resolve(root, ".github/workflows/conformance.yml"), "utf8");
    const workflow = parse(workflowText) as {
      permissions: Record<string, string>;
      jobs: Record<string, {
        "runs-on": string;
        steps: Array<{
          uses?: string;
          run?: string;
          with?: Record<string, unknown>;
        }>;
      }>;
    };
    const job = workflow.jobs.conformance;

    expect(workflow.permissions).toEqual({ contents: "read" });
    expect(job["runs-on"]).toBe("ubuntu-latest");
    expect(job.steps).toEqual([
      { uses: "actions/checkout@v4" },
      {
        uses: "actions/setup-node@v4",
        with: { "node-version": 20, cache: "npm" },
      },
      { run: "npm ci" },
      { run: "npx tsx scripts/check-private-owner-attestations.ts" },
      { run: "npm run check:full-release" },
    ]);
    expect(workflowText).not.toMatch(/\bsecrets\b|api[_-]?key|authorization|bearer/i);
  });

  it.each([
    ["README.md", "Release verification"],
    ["docs/connect-chatgpt.md", "Automated repository gate"],
  ])("documents the canonical read-only release sequence in %s", (relativePath, heading) => {
    const markdown = readFileSync(resolve(root, relativePath), "utf8");
    expect(shellBlockUnder(markdown, heading)).toEqual(canonicalReadOnlyGate);
    const sectionStart = markdown.indexOf(heading);
    const following = markdown.slice(sectionStart + heading.length);
    const nextHeadingOffset = /\n#{2,3} /.exec(following)?.index;
    const section = markdown.slice(
      sectionStart,
      nextHeadingOffset === undefined
        ? undefined
        : sectionStart + heading.length + nextHeadingOffset,
    );
    expect(section).not.toMatch(/generate:omds|generate:skills|--write/);
  });

  it.each([
    ["README.md", ["npm run generate:omds", "npm run generate:skills"]],
    ["docs/connect-chatgpt.md", [
      "npm run generate:omds",
      "npm run generate:runtime-manifest",
      "npm run generate:compatibility",
      "npm run generate:skills",
    ]],
  ])("keeps write-mode maintenance separate from release verification in %s", (relativePath, commands) => {
    const markdown = readFileSync(resolve(root, relativePath), "utf8");
    expect(shellBlockUnder(markdown, "Generated-artifact maintenance")).toEqual(commands);
    expect(markdown).toMatch(/does not prove|cannot prove/i);
  });

  it("fails when a source revision changes without a new attestation", () => {
    expect(runConformance(fixtureWithUpstreamRevisionDrift())).toMatchObject({ exitCode: 1 });
  });

  it("fails when only a derived method-authority record's revision drifts from its attestation", () => {
    expect(runConformance(fixtureWithDerivedMethodAuthorityRevisionDrift())).toMatchObject({ exitCode: 1 });
  });

  it("passes generation on an undrifted copy of the same standards fixture", () => {
    const directory = mkdtempSync(join(tmpdir(), "inner-lens-attestation-clean-"));
    temporaryDirectories.push(directory);
    cpSync(resolve(root, "standards"), join(directory, "standards"), { recursive: true });
  // Also needed by loadMethodActivationRegistry's assertCrossValidatedEvidence: every
  // reviewStatus: cross-validated source must resolve a real differentialEvidence file under
  // conformance/.
  cpSync(resolve(root, "conformance"), join(directory, "conformance"), { recursive: true });

    expect(runConformance(directory)).toMatchObject({ exitCode: 0 });
  });
});
