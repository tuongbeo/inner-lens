# Claude Plugin Submission Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a self-contained `plugins/inner-lens/` Claude plugin folder that passes `claude plugin validate` and the directory checklist's Blocks rules, without touching the Codex/ChatGPT packaging.

**Architecture:** A static plugin folder (manifest, `.mcp.json`, README, LICENSE) plus a byte-identical copy of the repo's generated `skills/` kept in sync by a `--write|--check` script that follows the existing `generate-plugin-skills.ts` CLI convention. A vitest file enforces the checklist constraints so regressions fail `npm run test:worker`.

**Tech Stack:** TypeScript, `tsx` scripts, vitest (`test/**/*.test.ts`, run by `npm run test:worker`), Node `fs`.

**Spec:** `docs/superpowers/specs/2026-11-28-claude-plugin-submission-design.md`

## Global Constraints

- Plugin folder is `plugins/inner-lens/`; nothing from repo root (`package.json`, lockfile, `standards/`, `.claude/`, `.codex-plugin/`, `.app.json`) goes inside it.
- Plugin folder: <=512 files; every non-image file <256 KiB; only text/SVG/PNG/JPEG/GIF/WebP/font files; no symlinks; no `package.json`, lockfile, `.npmrc`, `bunfig.toml`, `uv.toml`; no `.DS_Store`/`Thumbs.db`/`desktop.ini`/`__MACOSX`.
- Manifest `name` is `inner-lens` (lowercase, <=64 chars); set `description`, `author`, `version`; `license` is `MIT`; component dirs use exact names `skills/`, `SKILL.md`; `hooks/hooks.json` is not created.
- `.mcp.json`: server `inner-lens`, `type: "http"`, `url: "https://inner.lens.io.vn/mcp"` (unchanged from the repo root `.mcp.json`).
- README: >=40 words outside code blocks, in the plugin folder.
- LICENSE: MIT, holder "Inner Lens contributors", year 2026.
- Skills in the plugin are byte-identical to `./skills` (no Claude-specific rewording in this plan; wording changes would go through `scripts/generate-plugin-skills.ts` and are out of scope).
- Do not modify `.codex-plugin/plugin.json`, `.app.json`, or the root `.mcp.json`.

## Review Focus

- `.claude-plugin/` holding anything besides `plugin.json` (skills, `.mcp.json` placed inside it are not loaded): test asserts only `plugin.json` lives there.
- Skills copy goes stale after `npm run generate:skills`: `check:claude-plugin` and a vitest drift test fail on any difference, including a deleted source file.
- README passes by raw word count but the prose is under 40 words because the tool list sits in a code block: test counts words outside fenced blocks.
- A `package.json`, lockfile or `.npmrc` creeping into the plugin folder (a reviewer hold): test forbids them.
- Manifest `version` drifts from `package.json`/`.codex-plugin` version on release: test asserts all three equal.

---

### Task 1: Plugin manifest, MCP config, LICENSE

**Files:**
- Create: `plugins/inner-lens/.claude-plugin/plugin.json`
- Create: `plugins/inner-lens/.mcp.json`
- Create: `plugins/inner-lens/LICENSE`
- Create: `LICENSE` (identical MIT text at repo root)
- Test: `test/plugin/claude-plugin.test.ts`

**Interfaces:**
- Produces: constant `PLUGIN_DIR = "plugins/inner-lens"` defined at top of `test/plugin/claude-plugin.test.ts` and a helper `readJson(path: string): any` in the same file; later tasks add `describe` blocks to this file.

- [ ] **Step 1: Write the failing tests** in `test/plugin/claude-plugin.test.ts`, `describe("claude plugin manifest")`:
  - `"manifest has required fields"`: parse `plugins/inner-lens/.claude-plugin/plugin.json`; expect `name === "inner-lens"`, `license === "MIT"`, `typeof description === "string"` and non-empty, `author.name === "Inner Lens"`, `repository === "https://github.com/tuongbeo/inner-lens"`, and `Array.isArray(keywords)`.
  - `"version matches package.json and codex manifest"`: manifest `version` equals root `package.json` `version` and `.codex-plugin/plugin.json` `version`.
  - `".claude-plugin holds only plugin.json"`: `readdirSync` of that dir equals `["plugin.json"]`.
  - `"mcp config matches the root server entry"`: `plugins/inner-lens/.mcp.json` deep-equals root `.mcp.json`; the `inner-lens` entry has `type === "http"` and a `url` starting with `https://`.
  - `"license file is MIT for Inner Lens contributors"`: both `LICENSE` files (plugin and root) exist, are identical, start with `MIT License`, and contain `Copyright (c) 2026 Inner Lens contributors`.
- [ ] **Step 2: Run** `npx vitest run test/plugin/claude-plugin.test.ts` — Expected: FAIL (files missing).
- [ ] **Step 3: Create the files.** `plugin.json`: `name`, `version` (copy from `package.json`), `description` (one sentence: deterministic Bazi, Ziwei Doushu and Liuyao calculations plus guided, validated reflection reports; not predictions), `author: { "name": "Inner Lens" }`, `license: "MIT"`, `repository` string, `keywords` (copy from `.codex-plugin/plugin.json`). Do not add `skills`/`mcpServers`/`interface`/`apps` keys (defaults are auto-discovered). `.mcp.json`: copy of the root file. LICENSE: standard MIT text.
- [ ] **Step 4: Run** the test file — Expected: PASS. Then `claude plugin validate ./plugins/inner-lens` — Expected: no errors (warnings about missing skills dir are acceptable at this stage).
- [ ] **Step 5: Commit**
```bash
git add LICENSE plugins/inner-lens test/plugin/claude-plugin.test.ts
git commit -m "feat(plugin): add Claude plugin manifest, MCP config and MIT license"
```

---

### Task 2: Skills sync and folder-limit tests

**Files:**
- Create: `scripts/sync-claude-plugin.ts`
- Create: `plugins/inner-lens/skills/**` (generated by the script)
- Modify: `package.json` (scripts block, after `check:plugin`)
- Test: `test/plugin/claude-plugin.test.ts`

**Interfaces:**
- Consumes: `PLUGIN_DIR`, `readJson` from Task 1.
- Produces: `renderClaudePluginSkills(rootDir: string): Map<string, string>` exported from `scripts/sync-claude-plugin.ts`. Keys are repo-root-relative paths `plugins/inner-lens/skills/<rest>`; values are file contents read from `<rootDir>/skills/<rest>` for every file under `skills/` (utf8, recursive, sorted). CLI: `tsx scripts/sync-claude-plugin.ts --write|--check`, same usage-error style as `generate-plugin-skills.ts`. `--write` writes every output and deletes files under `plugins/inner-lens/skills/` that are not in the map; `--check` throws `Claude plugin skills are stale: <paths>` listing missing, differing, and extra files.
- npm scripts: `"sync:claude-plugin": "tsx scripts/sync-claude-plugin.ts --write"`, `"check:claude-plugin": "tsx scripts/sync-claude-plugin.ts --check"`.

- [ ] **Step 1: Write the failing tests**, `describe("claude plugin skills and folder limits")`:
  - `"renderClaudePluginSkills mirrors every file under skills/"`: for the real repo, every key starts with `plugins/inner-lens/skills/` and the key count equals `git ls-files skills` count (8).
  - `"plugin skills are byte-identical to source skills"`: for each entry of the map, `readFileSync(key, "utf8") === value`; and walking `plugins/inner-lens/skills` yields no path outside the map's keys.
  - `"drift in a temp copy is reported by --check"`: create a temp dir with `skills/a/SKILL.md`, call `renderClaudePluginSkills(tmp)`, assert the map has `plugins/inner-lens/skills/a/SKILL.md`; then delete the source file and assert the map is empty (guards the deleted-source case).
  - `"folder limits"` using a local `walkFiles(dir)` helper over `plugins/inner-lens`: count <= 512; every non-image/font file `statSync().size < 262144`; every extension is in the allowed set (`.md .json .svg .txt .png .jpg .jpeg .gif .webp .woff .woff2 .ttf .otf`) or the file is named `LICENSE`; no entry is a symlink (`lstatSync().isSymbolicLink()`).
  - `"forbidden files"`: no file named `package.json`, `package-lock.json`, `npm-shrinkwrap.json`, `bun.lock`, `bun.lockb`, `.npmrc`, `bunfig.toml`, `uv.toml`, `.DS_Store`, `Thumbs.db`, `desktop.ini`; no path segment `__MACOSX`; no `hooks/hooks.json`; no case-insensitive duplicate sibling names.
  - `"markdown links stay inside the plugin"`: call `assertLocalMarkdownLinks` (exported by `scripts/generate-plugin-skills.ts`) with the plugin's skill markdown files keyed by plugin-relative path and `rootDir = plugins/inner-lens`; expect no throw.
- [ ] **Step 2: Run** `npx vitest run test/plugin/claude-plugin.test.ts` — Expected: FAIL (module/script missing).
- [ ] **Step 3: Implement** `renderClaudePluginSkills` and the CLI in `scripts/sync-claude-plugin.ts` (use `readdirSync(..., { recursive: true, withFileTypes: true })`; add the two npm scripts).
- [ ] **Step 4: Run** `npm run sync:claude-plugin`, then `npm run check:claude-plugin` (Expected: exit 0), then `npx vitest run test/plugin/claude-plugin.test.ts` (Expected: PASS) and `npm run check:skills` (Expected: exit 0, source skills untouched).
- [ ] **Step 5: Commit**
```bash
git add scripts/sync-claude-plugin.ts plugins/inner-lens/skills package.json test/plugin/claude-plugin.test.ts
git commit -m "feat(plugin): sync skills into the Claude plugin folder with drift checks"
```

---

### Task 3: README with data-flow disclosure

**Files:**
- Create: `plugins/inner-lens/README.md`
- Test: `test/plugin/claude-plugin.test.ts`

**Interfaces:**
- Consumes: `PLUGIN_DIR` from Task 1.

- [ ] **Step 1: Write the failing tests**, `describe("claude plugin readme")`:
  - `"has at least 40 words outside code blocks"`: strip fenced blocks with `/```[\s\S]*?```/g`, split on whitespace, expect `>= 40` (target the real README to be well above, ~300).
  - `"discloses the remote endpoint and data sent"`: README contains `https://inner.lens.io.vn/mcp`, and each of the case-insensitive words `birth`, `timezone`, `question`, `stateless`, `no account`.
  - `"states limits"`: contains `not a prediction` (case-insensitive) and mentions `medical` and `legal`.
  - `"lists every skill and mcp tool"`: every directory name under `plugins/inner-lens/skills/` appears in the README; every tool name in `["calculate_bazi_temporal_profile","calculate_liuyao_chart","calculate_ziwei_temporal_profile","cast_liuyao","confirm_birth_details","confirm_casting_details","export_chart_widget","export_ziwei_chart","generate_personal_profile","get_bazi_compatibility_context","get_bazi_life_cycle_context","get_cross_method_evidence","get_cross_method_overlap","get_service_capabilities","prepare_interpretation","validate_interpretation_report"]` appears.
- [ ] **Step 2: Run** the test file — Expected: FAIL (README missing).
- [ ] **Step 3: Write `README.md`** in prose (tool list as a normal bullet list, not a code block). Sections: what it does (Bazi, Ziwei Doushu, Liuyao; deterministic facts, validated report v2); install; the four skills; the tools; **What is sent where** (birth date, time, IANA timezone, calendar, gender, optional birthplace, and Liuyao question/casting details go to `https://inner.lens.io.vn/mcp`; the service is stateless, keeps no accounts, history or analytics; nothing is read from the user's machine or environment; the plugin runs no local code, hooks or scripts); **Limits** (reflection only; not a prediction; no medical diagnosis, legal outcomes, or guarantees; Western astrology, Tarot, Numerology are out of scope); license (MIT). Source facts from the root `README.md` and `src/policies/conversation-policy.ts`; do not claim anything they do not support.
- [ ] **Step 4: Run** the test file — Expected: PASS; run `claude plugin validate ./plugins/inner-lens` — Expected: `Validation passed`.
- [ ] **Step 5: Commit**
```bash
git add plugins/inner-lens/README.md test/plugin/claude-plugin.test.ts
git commit -m "docs(plugin): add Claude plugin README with data-flow disclosure"
```

---

### Task 4: Whole-repo verification and live load

**Files:**
- Modify: `package.json` only if `check:claude-plugin` must be chained into an existing aggregate check (inspect the `check:foundation-release` script first; add it only if that script already chains the other `check:*` scripts)
- No new source files.

**Interfaces:**
- Consumes: everything above.

- [ ] **Step 1: Run** `npm run test:worker` — Expected: all pass, including `test/plugin/claude-plugin.test.ts` and the existing `test/plugin/*` suites.
- [ ] **Step 2: Run** `npm run check:plugin && npm run check:skills && npm run check:claude-plugin` — Expected: exit 0 each.
- [ ] **Step 3: Run** `claude plugin validate ./plugins/inner-lens` — Expected: `✔ Validation passed`.
- [ ] **Step 4: Live load.** Run `claude --plugin-dir ./plugins/inner-lens -p "Call get_service_capabilities and report its result"` — Expected: the MCP server connects and the tool returns. If the sandbox blocks `inner.lens.io.vn`, record that and mark this step as owner-verified instead of claiming success.
- [ ] **Step 5: Report** to the owner: files added, the unchanged Codex packaging, the unverified items (portal Validate, name availability, live load if blocked), and a note that wording in the skills is still ChatGPT-oriented in step 7 (`render_widget`) and needs a Claude-surface check. Commit any `package.json` change:
```bash
git add package.json
git commit -m "chore(plugin): chain Claude plugin check"
```
