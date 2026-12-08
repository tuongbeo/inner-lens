import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { publishPluginBranch } from "../../scripts/publish-claude-plugin-branch.js";

const identity = {
  GIT_AUTHOR_NAME: "Test", GIT_AUTHOR_EMAIL: "test@example.com",
  GIT_COMMITTER_NAME: "Test", GIT_COMMITTER_EMAIL: "test@example.com",
};

describe("publishPluginBranch", () => {
  let repo: string;
  const git = (...args: string[]): string =>
    execFileSync("git", args, { cwd: repo, encoding: "utf8", env: { ...process.env, ...identity } }).trim();
  const write = (path: string, content: string): void => {
    mkdirSync(dirname(join(repo, path)), { recursive: true });
    writeFileSync(join(repo, path), content);
  };
  const commitAll = (message: string): void => {
    git("add", "-A");
    git("commit", "-q", "-m", message);
  };

  beforeEach(() => {
    // Reproduce a clean CI builder (Cloudflare Workers Builds): no global/system git config and no
    // identity in the environment. The helper above passes its own identity explicitly, so only the
    // script under test runs without one.
    vi.stubEnv("HOME", mkdtempSync(join(tmpdir(), "plugin-branch-home-")));
    vi.stubEnv("GIT_CONFIG_GLOBAL", "/dev/null");
    vi.stubEnv("GIT_CONFIG_SYSTEM", "/dev/null");
    vi.stubEnv("EMAIL", undefined);
    for (const name of Object.keys(identity)) vi.stubEnv(name, undefined);
    repo = mkdtempSync(join(tmpdir(), "plugin-branch-"));
    git("init", "-q", "-b", "main");
    write("package.json", "{}\n");
    write("plugins/inner-lens/.claude-plugin/plugin.json", '{"name":"inner-lens"}\n');
    write("plugins/inner-lens/README.md", "hello\n");
    write("plugins/inner-lens/skills/a/SKILL.md", "skill\n");
    commitAll("initial");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    rmSync(repo, { recursive: true, force: true });
  });

  it("commits with a default noreply identity when the environment has none", () => {
    const result = publishPluginBranch({ repoDir: repo, source: "main", branch: "claude-plugin" });
    expect(git("log", "-1", "--format=%an <%ae>|%cn <%ce>", result.commit)).toBe(
      "inner-lens-sync <noreply@inner.lens.io.vn>|inner-lens-sync <noreply@inner.lens.io.vn>",
    );
  });

  it("lets an identity from the environment override the default", () => {
    vi.stubEnv("GIT_AUTHOR_NAME", "Custom");
    vi.stubEnv("GIT_AUTHOR_EMAIL", "custom@example.com");
    const result = publishPluginBranch({ repoDir: repo, source: "main", branch: "claude-plugin" });
    expect(git("log", "-1", "--format=%an <%ae>|%cn", result.commit)).toBe("Custom <custom@example.com>|inner-lens-sync");
  });

  it("publishes only the plugin folder, at the root of the branch", () => {
    const result = publishPluginBranch({ repoDir: repo, source: "main", branch: "claude-plugin" });
    expect(result.status).toBe("created");
    const files = git("ls-tree", "-r", "--name-only", "claude-plugin").split("\n");
    expect(files).toEqual([".claude-plugin/plugin.json", "README.md", "skills/a/SKILL.md"]);
    expect(git("rev-parse", "claude-plugin")).toBe(result.commit);
  });

  it("is idempotent when the plugin folder has not changed", () => {
    const first = publishPluginBranch({ repoDir: repo, source: "main", branch: "claude-plugin" });
    write("package.json", '{"unrelated":true}\n');
    commitAll("unrelated change");
    const second = publishPluginBranch({ repoDir: repo, source: "main", branch: "claude-plugin" });
    expect(second.status).toBe("unchanged");
    expect(second.commit).toBe(first.commit);
  });

  it("adds a commit on top of the previous tip when the plugin folder changes", () => {
    const first = publishPluginBranch({ repoDir: repo, source: "main", branch: "claude-plugin" });
    write("plugins/inner-lens/README.md", "changed\n");
    write("plugins/inner-lens/skills/b/SKILL.md", "new skill\n");
    commitAll("plugin change");
    const second = publishPluginBranch({ repoDir: repo, source: "main", branch: "claude-plugin" });
    expect(second.status).toBe("updated");
    expect(git("rev-parse", `${second.commit}^`)).toBe(first.commit);
    expect(git("show", "claude-plugin:README.md")).toBe("changed");
    expect(git("ls-tree", "-r", "--name-only", "claude-plugin")).toContain("skills/b/SKILL.md");
  });

  it("leaves the current branch and working tree alone", () => {
    const head = git("rev-parse", "HEAD");
    publishPluginBranch({ repoDir: repo, source: "main", branch: "claude-plugin" });
    expect(git("rev-parse", "HEAD")).toBe(head);
    expect(git("branch", "--show-current")).toBe("main");
    expect(git("status", "--porcelain")).toBe("");
  });

  it("fails when the source has no plugin folder", () => {
    git("rm", "-r", "-q", "plugins");
    commitAll("remove plugin");
    expect(() => publishPluginBranch({ repoDir: repo, source: "main", branch: "claude-plugin" })).toThrow(/plugins\/inner-lens/);
  });
});
