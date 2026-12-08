import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const PLUGIN_DIR = "plugins/inner-lens";
const DEFAULT_BRANCH = "claude-plugin";
const DEFAULT_SOURCE = "origin/main";

export interface PublishOptions {
  repoDir: string;
  /** Ref whose `plugins/inner-lens` folder is published. */
  source: string;
  /** Local branch that receives the plugin folder as its root. */
  branch: string;
  /** Ref to continue from when the local branch does not exist yet (for example `origin/claude-plugin`). */
  parentRef?: string;
}

export interface PublishResult {
  status: "created" | "updated" | "unchanged";
  commit: string;
}

/**
 * `git commit-tree` refuses to run without an identity, and clean CI builders (for example
 * Cloudflare Workers Builds) have none. These defaults apply only when the environment does not
 * set its own GIT_AUTHOR_* / GIT_COMMITTER_* values, so the GitHub Actions workflow still wins.
 */
const DEFAULT_IDENTITY = {
  GIT_AUTHOR_NAME: "inner-lens-sync",
  GIT_AUTHOR_EMAIL: "noreply@inner.lens.io.vn",
  GIT_COMMITTER_NAME: "inner-lens-sync",
  GIT_COMMITTER_EMAIL: "noreply@inner.lens.io.vn",
};

function git(repoDir: string, args: string[]): string {
  return execFileSync("git", args, {
    cwd: repoDir,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...DEFAULT_IDENTITY, ...process.env },
  }).trim();
}

function tryGit(repoDir: string, args: string[]): string | undefined {
  try {
    return git(repoDir, args);
  } catch {
    return undefined;
  }
}

/**
 * Point `branch` at a commit whose tree is exactly `plugins/inner-lens` of `source`, so the Claude
 * plugin directory scans a folder of a dozen files instead of the whole repository. Uses git
 * plumbing only: the working tree, the index and the checked-out branch are never touched, and the
 * branch only ever moves forward (each sync is a commit on top of the previous tip).
 */
export function publishPluginBranch({ repoDir, source, branch, parentRef }: PublishOptions): PublishResult {
  const tree = tryGit(repoDir, ["rev-parse", "--verify", `${source}:${PLUGIN_DIR}`]);
  if (tree === undefined) throw new Error(`${source} has no ${PLUGIN_DIR} folder to publish`);

  const parent = tryGit(repoDir, ["rev-parse", "--verify", `refs/heads/${branch}^{commit}`])
    ?? (parentRef === undefined ? undefined : tryGit(repoDir, ["rev-parse", "--verify", `${parentRef}^{commit}`]));

  if (parent !== undefined && git(repoDir, ["rev-parse", `${parent}^{tree}`]) === tree) {
    if (tryGit(repoDir, ["rev-parse", "--verify", `refs/heads/${branch}`]) === undefined) {
      git(repoDir, ["update-ref", `refs/heads/${branch}`, parent]);
    }
    return { status: "unchanged", commit: parent };
  }

  const sourceCommit = git(repoDir, ["rev-parse", "--short", `${source}^{commit}`]);
  const args = ["commit-tree", tree, "-m", `sync: ${PLUGIN_DIR} from ${sourceCommit}`];
  if (parent !== undefined) args.push("-p", parent);
  const commit = git(repoDir, args);
  git(repoDir, ["update-ref", `refs/heads/${branch}`, commit]);
  return { status: parent === undefined ? "created" : "updated", commit };
}

export function runCli(args: string[]): void {
  const push = args.includes("--push");
  const rest = args.filter((arg) => arg !== "--push");
  if (rest.length > 2) throw new Error("Usage: tsx scripts/publish-claude-plugin-branch.ts [source-ref] [branch] [--push]");
  const source = rest[0] ?? DEFAULT_SOURCE;
  const branch = rest[1] ?? DEFAULT_BRANCH;
  const repoDir = process.cwd();

  // Separate fetches: one failing (for example a branch not on the remote yet) must not skip the other.
  tryGit(repoDir, ["fetch", "-q", "origin", source.replace(/^origin\//, "")]);
  tryGit(repoDir, ["fetch", "-q", "origin", branch]);
  const result = publishPluginBranch({ repoDir, source, branch, parentRef: `origin/${branch}` });
  console.log(`${branch}: ${result.status} (${result.commit.slice(0, 7)}) from ${source}`);
  if (push) {
    git(repoDir, ["push", "origin", `${branch}:${branch}`]);
    console.log(`Pushed ${branch} to origin.`);
  } else {
    console.log(`Not pushed. Run again with --push, or: git push origin ${branch}`);
  }
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli(process.argv.slice(2));
}
