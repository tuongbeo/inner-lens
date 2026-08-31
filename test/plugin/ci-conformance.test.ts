import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { parse } from "yaml";
import { describe, expect, it } from "vitest";

const root = process.cwd();

describe("plugin conformance CI", () => {
  it("composes every local release gate without replacing the Skill drift check", () => {
    const packageJson = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8")) as {
      scripts: Record<string, string>;
    };

    expect(packageJson.scripts["check:skills"]).toBe("tsx scripts/generate-plugin-skills.ts --check");
    expect(packageJson.scripts["check:plugin"]).toBe("tsx scripts/check-plugin-package.ts");
    expect(packageJson.scripts["check:conformance"]).toBe(
      "npm run check:omds && npm run check:skills && npm run check:plugin && npm run build && vitest run",
    );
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
});
