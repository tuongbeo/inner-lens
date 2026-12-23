# Claude Directory Policy Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the text in `plugins/inner-lens/` that most plausibly fails the Claude directory policy check, and keep it from returning.

**Architecture:** `scripts/sync-claude-plugin.ts` already mirrors `skills/` and `references/` into the plugin folder with one Claude-only rewrite. Add two more rewrites there, hand-edit the plugin README, and add a scan test over the whole plugin folder.

**Tech Stack:** TypeScript, `tsx`, vitest. Install first with `npm ci --ignore-scripts` (no `node_modules` in a fresh container).

**Spec:** `docs/superpowers/specs/2026-12-23-claude-directory-policy-design.md`

## Global Constraints

- Do not change `skills/`, `references/`, `scripts/generate-plugin-skills.ts`, the MCP server, the ChatGPT/Codex packaging or any version number.
- Method cards, canonical IDs, claim rules and schema constraints keep their meaning; `$` regex anchors inside `pattern` values stay.
- Files under `plugins/inner-lens/skills/` and `plugins/inner-lens/references/` are written only by `npm run sync:claude-plugin`.
- Work and push on branch `claude/upbeat-gates-ftlqls`.
- Commit messages end with the session's `Co-Authored-By` and `Claude-Session` lines.

## Review Focus

- A generator change writes `Locator` in another form (indent, casing): the sync fails instead of publishing it (Task 1).
- A schema update adds a new `$` keyword such as `$anchor` to the contract: the folder scan fails (Task 2).
- The rewrite damages a regex anchor or a JSON row in the contract: every row still parses and matches the source row apart from the dropped and renamed keys (Task 1).
- The rewrite drops a method card or canonical ID: non-`Locator` lines equal the source exactly (Task 1).

---

### Task 1: Claude-only rewrites for the report contract and method packs

**Files:**
- Modify: `scripts/sync-claude-plugin.ts`
- Modify (generated): `plugins/inner-lens/references/report-contract.md`, `plugins/inner-lens/skills/interpret-{bazi,liuyao,ziwei}/references/method-pack.md`
- Test: `test/plugin/claude-plugin.test.ts`

**Interfaces:**
- Produces: `renderClaudePluginSkills(rootDir?: string): Map<string, string>`, signature unchanged; the per-file rewrite `toClaudeSkill` is renamed `toClaudeFile(sourcePath: string, markdown: string): string`.

- [ ] **Step 1: Write the failing tests** in the `describe` block that holds "only step 7 of the interpret skills differs from the source skills". In that test, remove `"references/report-contract.md"` from the byte-identical list. Add:

```ts
it("claude method packs differ from the source only by the removed Locator lines", () => {
  for (const system of ["bazi", "liuyao", "ziwei"]) {
    const rel = `skills/interpret-${system}/references/method-pack.md`;
    const expected = readText(rel).split("\n").filter((line) => !line.startsWith("  - Locator: "));
    expect(readText(`${PLUGIN_DIR}/${rel}`).split("\n"), system).toEqual(expected);
  }
});

it("claude report contract keeps every constraint row without $ keywords", () => {
  const rel = "references/report-contract.md";
  const rename = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(rename);
    if (value === null || typeof value !== "object") return value;
    return Object.fromEntries(Object.entries(value)
      .filter(([key]) => key !== "$id" && key !== "$schema")
      .map(([key, inner]) => [key.replace(/^\$(defs|ref|comment)$/, "$1"), rename(inner)]));
  };
  const ROW = /^- `(#[^`]*)`: `(.*)`$/;
  const source = readText(rel).split("\n");
  const plugin = readText(`${PLUGIN_DIR}/${rel}`).split("\n");
  expect(plugin.length).toBe(source.length);
  source.forEach((line, index) => {
    const row = ROW.exec(line);
    if (row === null) return expect(plugin[index]).toBe(line);
    const actual = ROW.exec(plugin[index]!)!;
    expect(actual[1]).toBe(row[1]!.replace("#/$defs", "#/defs"));
    expect(JSON.parse(actual[2]!)).toEqual(rename(JSON.parse(row[2]!)));
  });
});

it("renderClaudePluginSkills fails loudly when a rewrite finds nothing or leaves a Locator", () => {
  const tmp = mkdtempSync(join(tmpdir(), "claude-plugin-"));
  const write = (rel: string, text: string): void => {
    mkdirSync(dirname(join(tmp, rel)), { recursive: true });
    writeFileSync(join(tmp, rel), text);
  };
  const pack = "skills/interpret-x/references/method-pack.md";
  try {
    write(pack, "# pack\n");
    expect(() => renderClaudePluginSkills(tmp)).toThrow(/Locator/);
    write(pack, "  - Locator: `a.md#L1`\n    * Locator: `b.md#L2`\n");
    expect(() => renderClaudePluginSkills(tmp)).toThrow(/Locator/);
    rmSync(join(tmp, pack));
    write("references/report-contract.md", "# contract\n");
    expect(() => renderClaudePluginSkills(tmp)).toThrow(/report contract/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
```

- [ ] **Step 2: Run** `npx vitest run test/plugin/claude-plugin.test.ts`. Expected: the three new tests FAIL.
- [ ] **Step 3: Implement** in `toClaudeFile`:
  - Paths matching `^skills/interpret-[^/]+/references/method-pack\.md$`: remove lines matching `^  - Locator: .*\n`. Throw an error naming `Locator` and the path if none was removed, or if `Locator:` still occurs (case-insensitive).
  - Path `references/report-contract.md`: remove the `"$id":"…",` and `"$schema":"…",` entries, then replace `$defs`, `$ref`, `$comment` with `defs`, `ref`, `comment` (in keys and pointers). Throw `Expected $ keywords in the report contract …` if the input has no `"$id"`, `"$schema"` or `$defs`.
  - Update the doc comment on `renderClaudePluginSkills` to name all three rewrites.
- [ ] **Step 4: Run** `npm run sync:claude-plugin && npm run check:claude-plugin && npx vitest run test/plugin/claude-plugin.test.ts`. Expected: all exit 0.
- [ ] **Step 5: Commit** the script, test and regenerated files: `fix(plugin): strip locators and $ keywords from the Claude copy`.

### Task 2: README and whole-folder scan

**Files:**
- Modify: `plugins/inner-lens/README.md`
- Test: `test/plugin/claude-plugin.test.ts`

**Interfaces:**
- Consumes: the regenerated files from Task 1 and the test file's existing `files` list (plugin-relative paths) and `PLUGIN_DIR`.

- [ ] **Step 1: Write the failing test**

```ts
it("holds no text the directory policy check is known to flag", () => {
  const LINKS_ALLOWED = ["README.md", ".claude-plugin/plugin.json", ".mcp.json"];
  for (const rel of files.filter((path) => !path.endsWith(".png"))) {
    const text = readText(`${PLUGIN_DIR}/${rel}`);
    expect(text, rel).not.toMatch(/\$[A-Za-z_{]/);
    expect(text, rel).not.toMatch(/Locator:|--plugin-dir|\bhooks\b/i);
    if (!LINKS_ALLOWED.includes(rel)) expect(text, rel).not.toMatch(/https?:\/\//);
  }
});
```

- [ ] **Step 2: Run** `npx vitest run test/plugin/claude-plugin.test.ts`. Expected: FAIL on `README.md`. A failure on any other file is a finding: report it before changing anything else.
- [ ] **Step 3: Edit the README.** Delete the `## Install` section. Replace the first paragraph under `## What is sent where` with: `The plugin is made of written skills and one remote connection, and it reads nothing from your computer. Its only network destination is the MCP server at` followed by the existing URL in backticks and a period.
- [ ] **Step 4: Run** `npm run check:claude-plugin && npm run check:skills && npm run check:plugin && npm run test:worker && claude plugin validate ./plugins/inner-lens`. Expected: all pass; validate may keep the `icon` and `privacyPolicyUrl` warnings.
- [ ] **Step 5: Commit** `fix(plugin): remove install command and flagged words from the README`, then push `claude/upbeat-gates-ftlqls` and open a draft pull request.

## After merge (owner)

The sync workflow updates the `claude-plugin` branch. Re-run the check in the directory portal. If canonical IDs (`liuyao.state.month`) or the word "credentials" are still flagged, appeal and say they are method vocabulary, not addresses or files.
