import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { parse } from "yaml";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const canonicalReadOnlyGate = [
  "npm ci",
  "npm run check:conformance",
  "npx tsx scripts/sync-liuyao-oracles.ts --check",
  "git diff --exit-code",
] as const;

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
    expect(packageJson.scripts["check:conformance"]).toBe(
      "npm run check:omds && npm run check:runtime-manifest && npm run check:compatibility && npm run check:report-browser-contract && npm run check:skills && npm run check:plugin && npm run check:foundation-release && npm run build && npm run typecheck:contracts && npm run test:interpretation-pipeline && npm run test",
    );
    expect(packageJson.scripts.check).toBe("npm run check:conformance");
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
      { run: "npm run check:conformance" },
      { run: "npx tsx scripts/sync-liuyao-oracles.ts --check" },
      { run: "git diff --exit-code" },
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
});
