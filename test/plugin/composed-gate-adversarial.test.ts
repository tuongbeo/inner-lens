import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterAll, describe, expect, it } from "vitest";

const root = process.cwd();
const temporaryDirectories: string[] = [];
const credentialMarker = "composed-gate-credential-marker";
const htmlMarker = "composed-gate-html-marker";
const runtimeManifestProseMarker = "composed-gate-runtime-manifest-prose-marker";
const runtimeManifestMethodProse = "Read context.question exactly as supplied";
const oneReviewMarker = "composed-gate-one-review-marker";
const displayEvidenceMarker = "composed-gate-display-evidence-marker";

afterAll(() => {
  for (const directory of temporaryDirectories) rmSync(directory, { recursive: true, force: true });
});

function run(command: string, args: string[], cwd: string, extraEnv: Record<string, string> = {}) {
  return spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, ...extraEnv },
  });
}

function createCleanCommittedFixture(): string {
  const directory = mkdtempSync(join(tmpdir(), "inner-lens-composed-gate-"));
  temporaryDirectories.push(directory);
  const listed = run("git", ["ls-files", "-z"], root);
  expect(listed.status, listed.stderr).toBe(0);
  for (const relativePath of listed.stdout.split("\0").filter(Boolean)) {
    const target = join(directory, relativePath);
    mkdirSync(dirname(target), { recursive: true });
    cpSync(join(root, relativePath), target);
  }
  for (const args of [
    ["init", "-q"],
    ["config", "user.name", "Inner Lens test"],
    ["config", "user.email", "inner-lens-test@example.invalid"],
    ["add", "."],
    ["commit", "-qm", "baseline"],
  ]) {
    const result = run("git", args, directory);
    expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
  }
  symlinkSync(join(root, "node_modules"), join(directory, "node_modules"), "dir");
  return directory;
}

function commitMutation(directory: string, message: string): void {
  expect(run("git", ["add", "."], directory).status).toBe(0);
  const commit = run("git", ["commit", "-qm", message], directory);
  expect(commit.status, `${commit.stdout}\n${commit.stderr}`).toBe(0);
  expect(run("git", ["diff", "--exit-code"], directory).status).toBe(0);
}

function expectConformanceRejection(
  directory: string,
  expectedMessage: string,
  hiddenMarker: string,
): void {
  const gate = run(
    "npm",
    ["run", "check:conformance"],
    directory,
    { INNER_LENS_COMPOSED_GATE_CHILD: "1" },
  );
  const output = `${gate.stdout}${gate.stderr}`;
  expect(gate.status).not.toBe(0);
  expect(output).toContain(expectedMessage);
  expect(output).not.toContain(hiddenMarker);
  expect(run("git", ["diff", "--exit-code"], directory).status).toBe(0);
}

describe.skipIf(process.env.INNER_LENS_COMPOSED_GATE_CHILD === "1")(
  "adversarial composed conformance gate",
  () => {
    // Timeouts are sized from measurement. Alone on a 4-core machine the file takes ~215 s (identical on main
    // before and after the claim-rule audit changes). The display-only mutation is only rejected by a unit test, so its
    // nested `check:conformance` runs the suite until that test fails (~155 s of nested vitest alone). On GitHub's runner,
    // sharing CPU with the rest of the suite, the file took 447 s and the old 360 s limit failed.
    it("rejects every generated synthesis mutation before content-policy scanning", () => {
      const directory = createCleanCommittedFixture();
      const referencePath = join(
        directory,
        "skills/synthesize-metaphysics/references/synthesis-contract.md",
      );
      const baseline = readFileSync(referencePath, "utf8");

      writeFileSync(referencePath, `${baseline}\naccessToken:\n  value: ${credentialMarker}\n`);
      commitMutation(directory, "adversarial credential mutation");
      const credentialGate = run(
        "npm",
        ["run", "check:conformance"],
        directory,
        { INNER_LENS_COMPOSED_GATE_CHILD: "1" },
      );
      const credentialOutput = `${credentialGate.stdout}${credentialGate.stderr}`;
      expect(credentialGate.status).not.toBe(0);
      expect(credentialOutput).toContain(
        "Generated Plugin Skills are stale: skills/synthesize-metaphysics/references/synthesis-contract.md",
      );
      expect(credentialOutput).not.toContain("accessToken");
      expect(credentialOutput).not.toContain(credentialMarker);
      expect(run("git", ["diff", "--exit-code"], directory).status).toBe(0);

      writeFileSync(
        referencePath,
        `${baseline}\n<a href="https://example.invalid/${htmlMarker}">external</a>\n`,
      );
      commitMutation(directory, "adversarial raw HTML mutation");
      const htmlGate = run(
        "npm",
        ["run", "check:conformance"],
        directory,
        { INNER_LENS_COMPOSED_GATE_CHILD: "1" },
      );
      const htmlOutput = `${htmlGate.stdout}${htmlGate.stderr}`;
      expect(htmlGate.status).not.toBe(0);
      expect(htmlOutput).toContain(
        "Generated Plugin Skills are stale: skills/synthesize-metaphysics/references/synthesis-contract.md",
      );
      expect(htmlOutput).not.toContain(htmlMarker);
      expect(run("git", ["diff", "--exit-code"], directory).status).toBe(0);
    }, 300_000);

    it("rejects runtime prose, one-review activation, and display-only v2 evidence without echoing mutations", () => {
      const runtimeDirectory = createCleanCommittedFixture();
      const runtimeManifest = join(
        runtimeDirectory,
        "src/standards/generated/runtime-validation-manifest.ts",
      );
      writeFileSync(
        runtimeManifest,
        `${readFileSync(runtimeManifest, "utf8")}\n// ${runtimeManifestMethodProse}: ${runtimeManifestProseMarker}\n`,
      );
      commitMutation(runtimeDirectory, "adversarial runtime manifest prose mutation");
      expectConformanceRejection(
        runtimeDirectory,
        "Runtime validation manifest is stale",
        runtimeManifestProseMarker,
      );

      const activationDirectory = createCleanCommittedFixture();
      const activationPath = join(activationDirectory, "standards/activation/method-activation.yaml");
      const activationBaseline = readFileSync(activationPath, "utf8");
      const inactiveRecord = `  - methodCardId: bazi.method.domain-analysis.v1
    methodVersion: 1
    state: unavailable
    claimRules: []
    oracleRefs: []
    reviews: []`;
      const oneReviewRecord = `  - methodCardId: bazi.method.domain-analysis.v1
    methodVersion: 1
    state: active
    claimRules:
      - id: bazi.claim.composed-gate.v1
        claimType: structural
        temporalLayers: [natal]
        sourceIds: [linden-ziwei-doushu-skill]
    oracleRefs: []
    reviews:
      - role: normalization-safety-review
        reviewer: ${oneReviewMarker}
        revision: composed-gate-revision
        decision: rejected`;
      expect(activationBaseline).toContain(inactiveRecord);
      writeFileSync(activationPath, activationBaseline.replace(inactiveRecord, oneReviewRecord));
      commitMutation(activationDirectory, "adversarial one-review activation mutation");
      expectConformanceRejection(
        activationDirectory,
        "cannot include a rejected review",
        oneReviewMarker,
      );

      const evidenceDirectory = createCleanCommittedFixture();
      const v2TestPath = join(evidenceDirectory, "test/plugin/report-v2-schema.test.ts");
      const v2TestBaseline = readFileSync(v2TestPath, "utf8");
      const canonicalPath = 'factPath: "palaces[0].majorStarIds"';
      const displayPath = `factPath: "display.decadal.${displayEvidenceMarker}"`;
      expect(v2TestBaseline).toContain(canonicalPath);
      writeFileSync(v2TestPath, v2TestBaseline.replace(canonicalPath, displayPath));
      commitMutation(evidenceDirectory, "adversarial display-only v2 evidence mutation");
      expectConformanceRejection(
        evidenceDirectory,
        "rejects a material block without claim-rule ownership",
        displayEvidenceMarker,
      );
    }, 900_000);
  },
);
