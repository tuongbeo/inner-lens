import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, rmdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

const PLUGIN_ROOT = "plugins/inner-lens";
// Skills link to `../../references/...`, so `references/` must sit beside `skills/` in the plugin
// folder for those relative links to resolve in both places.
const MIRRORED_DIRECTORIES = ["skills", "references"] as const;

// The generated interpret skills end with a step that promises an attached report widget. The server
// only attaches that widget through ChatGPT's `openai/outputTemplate` metadata, so on Claude the
// promise is false. The Claude plugin gets this step instead; every other byte is mirrored.
const CLAUDE_REPORT_STEP = "7. **present_report** Stop after the validator result. Then, without calling another tool, write the six-part answer from only the returned `validatedReport` or the attempt-two facts-only `fallback`. Do not tell the user a report widget is shown: this host may not display one, so the written answer must carry the whole report. Never render an invalid draft or summarize claims absent from `validatedReport`. Never substitute a chart or export tool for the validated report. If no validator result exists, follow the server's IF THE REPORT IS NOT VALIDATED rule.";
const WIDGET_STEP = /^7\. \*\*render_widget\*\*.*$/gm;
const INTERPRET_SKILL = /^skills\/interpret-[^/]+\/SKILL\.md$/;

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

function toClaudeSkill(sourcePath: string, markdown: string): string {
  if (!INTERPRET_SKILL.test(sourcePath)) return markdown;
  if ((markdown.match(WIDGET_STEP) ?? []).length !== 1) {
    throw new Error(`Expected exactly one report widget step 7 in ${sourcePath}; update scripts/sync-claude-plugin.ts to match the generated Skill`);
  }
  return markdown.replace(WIDGET_STEP, () => CLAUDE_REPORT_STEP);
}

/**
 * Every file under `skills/` and `references/` mapped to its place in the Claude plugin folder.
 * Keys are repo-root-relative. Values are the source file contents, except the interpret skills'
 * report step (see CLAUDE_REPORT_STEP).
 */
export function renderClaudePluginSkills(rootDir = process.cwd()): Map<string, string> {
  const outputs = new Map<string, string>();
  for (const directory of MIRRORED_DIRECTORIES) {
    for (const sourcePath of listFiles(rootDir, directory)) {
      const markdown = readFileSync(join(rootDir, sourcePath), "utf8");
      outputs.set(`${PLUGIN_ROOT}/${sourcePath}`, toClaudeSkill(sourcePath, markdown));
    }
  }
  return outputs;
}

function removeEmptyDirectories(rootDir: string, directory: string): void {
  const absolute = join(rootDir, directory);
  if (!existsSync(absolute)) return;
  for (const entry of readdirSync(absolute, { withFileTypes: true })) {
    if (entry.isDirectory()) removeEmptyDirectories(rootDir, `${directory}/${entry.name}`);
  }
  if (readdirSync(absolute).length === 0) rmdirSync(absolute);
}

export function syncClaudePlugin(rootDir: string, mode: "write" | "check"): void {
  const outputs = renderClaudePluginSkills(rootDir);
  const extras = MIRRORED_DIRECTORIES
    .flatMap((directory) => listFiles(rootDir, `${PLUGIN_ROOT}/${directory}`))
    .filter((path) => !outputs.has(path));

  if (mode === "write") {
    for (const [relativePath, content] of outputs) {
      const absolutePath = join(rootDir, relativePath);
      mkdirSync(dirname(absolutePath), { recursive: true });
      writeFileSync(absolutePath, content);
    }
    for (const extra of extras) rmSync(join(rootDir, extra));
    for (const directory of MIRRORED_DIRECTORIES) removeEmptyDirectories(rootDir, `${PLUGIN_ROOT}/${directory}`);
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

export function runCli(args: string[]): void {
  if (args.length !== 1 || (args[0] !== "--write" && args[0] !== "--check")) {
    throw new Error("Usage: tsx scripts/sync-claude-plugin.ts --write|--check");
  }
  syncClaudePlugin(process.cwd(), args[0] === "--write" ? "write" : "check");
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli(process.argv.slice(2));
}
