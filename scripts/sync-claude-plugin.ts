import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

const PLUGIN_ROOT = "plugins/inner-lens";
// Skills link to `../../references/...`, so `references/` must sit beside `skills/` in the plugin
// folder for those relative links to resolve in both places.
const MIRRORED_DIRECTORIES = ["skills", "references"] as const;

function listFiles(rootDir: string, directory: string): string[] {
  const absolute = join(rootDir, directory);
  if (!existsSync(absolute)) return [];
  return readdirSync(absolute, { withFileTypes: true })
    .flatMap((entry) => {
      const relative = `${directory}/${entry.name}`;
      return entry.isDirectory() ? listFiles(rootDir, relative) : [relative];
    })
    .sort();
}

/**
 * Every file under `skills/` and `references/` mapped to its place in the Claude plugin folder.
 * Keys are repo-root-relative; values are the source file contents, byte for byte.
 */
export function renderClaudePluginSkills(rootDir = process.cwd()): Map<string, string> {
  const outputs = new Map<string, string>();
  for (const directory of MIRRORED_DIRECTORIES) {
    for (const sourcePath of listFiles(rootDir, directory)) {
      outputs.set(`${PLUGIN_ROOT}/${sourcePath}`, readFileSync(join(rootDir, sourcePath), "utf8"));
    }
  }
  return outputs;
}

export function runCli(args: string[]): void {
  if (args.length !== 1 || (args[0] !== "--write" && args[0] !== "--check")) {
    throw new Error("Usage: tsx scripts/sync-claude-plugin.ts --write|--check");
  }
  const rootDir = process.cwd();
  const outputs = renderClaudePluginSkills(rootDir);
  const extras = MIRRORED_DIRECTORIES
    .flatMap((directory) => listFiles(rootDir, `${PLUGIN_ROOT}/${directory}`))
    .filter((path) => !outputs.has(path));

  if (args[0] === "--write") {
    for (const [relativePath, content] of outputs) {
      const absolutePath = join(rootDir, relativePath);
      mkdirSync(dirname(absolutePath), { recursive: true });
      writeFileSync(absolutePath, content);
    }
    for (const extra of extras) rmSync(join(rootDir, extra));
    return;
  }

  const stale = [...outputs]
    .filter(([relativePath, content]) => {
      const absolutePath = join(rootDir, relativePath);
      return !existsSync(absolutePath) || readFileSync(absolutePath, "utf8") !== content;
    })
    .map(([relativePath]) => relativePath);
  const drift = [...stale, ...extras];
  if (drift.length > 0) throw new Error(`Claude plugin skills are stale: ${drift.join(", ")}`);
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli(process.argv.slice(2));
}
