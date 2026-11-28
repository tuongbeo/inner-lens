import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";
import { parse } from "yaml";

const root = process.cwd();
const WORKFLOW = ".github/workflows/sync-claude-plugin-branch.yml";

describe("sync claude-plugin branch workflow", () => {
  const exists = existsSync(resolve(root, WORKFLOW));
  const text = exists ? readFileSync(resolve(root, WORKFLOW), "utf8") : "";
  const workflow = exists ? (parse(text) as any) : undefined;
  const steps: any[] = workflow?.jobs?.sync?.steps ?? [];
  const runs = steps.map((step) => step.run).filter((run): run is string => typeof run === "string");

  it("exists and parses", () => {
    expect(exists, `${WORKFLOW} must exist`).toBe(true);
    expect(workflow.jobs.sync).toBeDefined();
  });

  it("runs on pushes to main that touch the plugin, the publisher or the workflow, and on demand", () => {
    expect(workflow.on.push.branches).toEqual(["main"]);
    expect(workflow.on.push.paths).toEqual(expect.arrayContaining([
      "plugins/inner-lens/**",
      "scripts/publish-claude-plugin-branch.ts",
      WORKFLOW,
    ]));
    expect(Object.keys(workflow.on)).toContain("workflow_dispatch");
  });

  it("never triggers on the branch it writes, so it cannot loop", () => {
    expect(workflow.on.push.branches).not.toContain("claude-plugin");
  });

  it("has least privilege: contents write only, one run at a time, bounded time, this repository only", () => {
    expect(workflow.permissions).toEqual({ contents: "write" });
    expect(workflow.jobs.sync.permissions).toBeUndefined();
    expect(workflow.concurrency).toMatchObject({ group: "sync-claude-plugin-branch", "cancel-in-progress": false });
    expect(workflow.jobs.sync["timeout-minutes"]).toBeLessThanOrEqual(15);
    expect(workflow.jobs.sync.if).toContain("tuongbeo/inner-lens");
  });

  it("checks out full history so origin/main and origin/claude-plugin exist", () => {
    const checkout = steps.find((step) => typeof step.uses === "string" && step.uses.startsWith("actions/checkout@"));
    expect(checkout?.with?.["fetch-depth"]).toBe(0);
  });

  it("installs without lifecycle scripts, checks the skills copy, then publishes with --push, in that order", () => {
    const install = runs.findIndex((run) => run.includes("npm ci"));
    const check = runs.findIndex((run) => run.includes("npm run check:claude-plugin"));
    const publish = runs.findIndex((run) => run.includes("npm run publish:claude-plugin-branch") && run.includes("--push"));
    expect(runs[install]).toContain("--ignore-scripts");
    expect(install).toBeGreaterThanOrEqual(0);
    expect(check).toBeGreaterThan(install);
    expect(publish).toBeGreaterThan(check);
  });

  it("commits as the bot identity and uses no secret other than the default token", () => {
    const publishStep = steps.find((step) => typeof step.run === "string" && step.run.includes("publish:claude-plugin-branch"));
    expect(publishStep.env.GIT_AUTHOR_NAME).toBe("github-actions[bot]");
    expect(publishStep.env.GIT_COMMITTER_NAME).toBe("github-actions[bot]");
    const secrets = [...text.matchAll(/secrets\.([A-Za-z0-9_]+)/g)].map((match) => match[1]);
    expect(secrets.filter((name) => name !== "GITHUB_TOKEN")).toEqual([]);
  });

  it("does not interpolate untrusted event data into shell commands", () => {
    for (const run of runs) expect(run).not.toMatch(/\$\{\{\s*github\.(event|head_ref)/);
  });
});
