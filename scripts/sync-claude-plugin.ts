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

// The Claude directory check reads source locators (`SKILL.md#L170`) as links and agent file names,
// and JSON Schema keywords such as `$defs` as shell variables. Neither changes what Claude must do,
// so the Claude copy drops the locators and spells the keywords without `$`. The `$` anchors inside
// `pattern` values stay, because removing them would change the constraint.
const METHOD_PACK = /^skills\/interpret-[^/]+\/references\/method-pack\.md$/;
const LOCATOR_LINE = /^  - Locator: .*\n/gm;
// Method text also cites a few source positions inline. The files are not shipped, so the line
// anchor goes and the sentence stays.
const LINE_ANCHOR = /(\.md)#L\d+(?:-L\d+)?/g;
const REPORT_CONTRACT = "references/report-contract.md";
const SCHEMA_IDENTITY_ENTRY = /"\$(?:id|schema)":"[^"]*",/g;
const SCHEMA_KEYWORD = /\$(defs|ref|comment)\b/g;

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

function toClaudeInterpretSkill(sourcePath: string, markdown: string): string {
  if ((markdown.match(WIDGET_STEP) ?? []).length !== 1) {
    throw new Error(`Expected exactly one report widget step 7 in ${sourcePath}; update scripts/sync-claude-plugin.ts to match the generated Skill`);
  }
  return markdown.replace(WIDGET_STEP, () => CLAUDE_REPORT_STEP);
}

function toClaudeMethodPack(sourcePath: string, markdown: string): string {
  const stripped = markdown.replace(LOCATOR_LINE, "");
  if (stripped === markdown || /Locator:/i.test(stripped)) {
    throw new Error(`Expected every Locator line in ${sourcePath} to be a "  - Locator: " line; update scripts/sync-claude-plugin.ts to match the generated method pack`);
  }
  return stripped.replace(LINE_ANCHOR, "$1");
}

function toClaudeReportContract(markdown: string): string {
  if (!['"$id"', '"$schema"', "$defs"].every((keyword) => markdown.includes(keyword))) {
    throw new Error("Expected $ keywords in the report contract; update scripts/sync-claude-plugin.ts to match the generated reference");
  }
  return markdown.replace(SCHEMA_IDENTITY_ENTRY, "").replace(SCHEMA_KEYWORD, "$1");
}

function toClaudeFile(sourcePath: string, markdown: string): string {
  if (INTERPRET_SKILL.test(sourcePath)) return toClaudeInterpretSkill(sourcePath, markdown);
  if (METHOD_PACK.test(sourcePath)) return toClaudeMethodPack(sourcePath, markdown);
  if (sourcePath === REPORT_CONTRACT) return toClaudeReportContract(markdown);
  return markdown;
}

/**
 * Every file under `skills/` and `references/` mapped to its place in the Claude plugin folder.
 * Keys are repo-root-relative. Values are the source file contents, except three Claude-only
 * rewrites: the interpret skills' report step (see CLAUDE_REPORT_STEP), the method packs' Locator
 * lines and inline line anchors, and the report contract's `$` schema keywords.
 */
export function renderClaudePluginSkills(rootDir = process.cwd()): Map<string, string> {
  const outputs = new Map<string, string>();
  for (const directory of MIRRORED_DIRECTORIES) {
    for (const sourcePath of listFiles(rootDir, directory)) {
      const markdown = readFileSync(join(rootDir, sourcePath), "utf8");
      outputs.set(`${PLUGIN_ROOT}/${sourcePath}`, toClaudeFile(sourcePath, markdown));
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
