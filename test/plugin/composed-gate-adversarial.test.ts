import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterAll, describe, expect, it } from "vitest";

const root = process.cwd();
const temporaryDirectories: string[] = [];
const credentialMarker = "composed-gate-credential-marker";
const htmlMarker = "composed-gate-html-marker";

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
  const install = run("npm", ["ci"], directory);
  expect(install.status, `${install.stdout}\n${install.stderr}`).toBe(0);
  return directory;
}

function commitMutation(directory: string, message: string): void {
  expect(run("git", ["add", "."], directory).status).toBe(0);
  const commit = run("git", ["commit", "-qm", message], directory);
  expect(commit.status, `${commit.stdout}\n${commit.stderr}`).toBe(0);
  expect(run("git", ["diff", "--exit-code"], directory).status).toBe(0);
}

describe.skipIf(process.env.INNER_LENS_COMPOSED_GATE_CHILD === "1")(
  "adversarial composed conformance gate",
  () => {
    it("fails closed in a clean committed fixture for multiline credentials and raw HTML", () => {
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
      expect(credentialOutput).toContain("credential or secret declaration");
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
      expect(htmlOutput).toContain("Raw HTML #1");
      expect(htmlOutput).not.toContain(htmlMarker);
      expect(run("git", ["diff", "--exit-code"], directory).status).toBe(0);
    }, 120_000);
  },
);
