# Claude plugin directory submission: design (short)

## Intent and why
Make `inner-lens` submittable to the Claude plugin directory so it passes the developer portal's Validate and security scan, per https://claude.com/docs/plugins/pre-submission-checklist. Today it is packaged for Codex/ChatGPT only (`.codex-plugin/`, `.app.json`).

## Goals
- A self-contained plugin folder `plugins/inner-lens/` with no **Blocks** findings and as few reviewer holds as possible.
- `claude plugin validate ./plugins/inner-lens` prints "Validation passed".
- README discloses everything the plugin sends or fetches (birth/casting details go to `https://inner.lens.io.vn/mcp`).
- Skills read correctly on Claude surfaces (no ChatGPT-only wording or widget assumptions).

## Non-goals
- No change to MCP server logic, calculators, or the Codex/ChatGPT packaging (`.codex-plugin/`, `.app.json` stay as they are).
- Not submitting through the portal; that is a manual step by the owner.

## Anti-goals
- Do not ship repo-root files (`package.json`, lockfile, `standards/vendor/`, tests, web) inside the plugin folder.
- Do not make the Claude copy of the skills silently drift from the source skills.

## Constraints (from the checklist)
Plugin folder: <=512 files, each non-image file <256 KiB, text/SVG/PNG/JPEG/GIF/WebP/fonts only, no symlinks, no `package.json`+lockfile at its root, no `.npmrc`-style files, no `.claude/` dev config. README >=40 words outside code blocks. LICENSE present. `.mcp.json` remote server with `type: http` and an `https://` URL. Name: lowercase, distinctive, not reserved.

## Approaches considered
- **A. Subfolder `plugins/inner-lens/` in this repo (chosen by owner).** One repo, one history; needs a sync step for `skills/` because symlinks are not allowed.
- B. Separate repo holding only the plugin. Cleanest, but two repos to keep in sync.
- C. Repo root as plugin folder. Rejected: 1032 files, lockfile hold, files over 256 KiB.

## Decisions (owner)
- Option A.
- License: MIT.

## Design
```
plugins/inner-lens/
  .claude-plugin/plugin.json   name, version, description, author, license: MIT,
                               repository, keywords, homepage-free
  .mcp.json                    same http server as today
  skills/<4 skills>/           copied from ./skills (incl. references)
  README.md                    Claude-oriented: what it does, tools, data sent
                               to inner.lens.io.vn, privacy, limits (not
                               prediction/medical/legal), install
  LICENSE                      MIT
  assets/inner-lens-mark.svg   optional icon
```
- `scripts/sync-claude-plugin-skills.*` copies `skills/` into the plugin folder; a vitest test fails if the two trees differ, and another asserts the checklist constraints (file count, sizes, no symlink/lockfile/binary types, manifest fields).
- Repo root LICENSE (MIT) added as well.

## My calls (builder may adjust)
- Name `inner-lens`, `author.name` "Inner Lens", version taken from `package.json` (1.5.0). Name availability can only be confirmed by the portal.
- Skill text is adapted for Claude only where it is ChatGPT-specific; calculation/validation rules stay unchanged. Which lines change is decided after reading each SKILL.md.
- Copyright holder in LICENSE: "Inner Lens contributors" unless you give a legal name.

## Left to the builder
Exact README wording, the sync script language, which skill sentences need Claude-specific rewording, and running `claude plugin validate`.

## Test plan
1. `claude plugin validate ./plugins/inner-lens` passes.
2. New vitest: skills tree equality, size/file-count/type limits, manifest fields, `.mcp.json` shape.
3. Existing test suite still green.
4. Load the plugin in Claude Code and call a tool to confirm the MCP server connects.
5. Portal Validate (owner, manual).
