# Claude directory policy fixes for `plugins/inner-lens`

Status: approved by the owner on 2026-12-23 (approach A).

## Intent

The Claude plugin directory check reports "Directory policy failed" on two findings: "Commands in the
plugin's text" and "Files with commands or web addresses" (`README.md`, `references/report-contract.md`,
and the three interpret `method-pack.md` files). The plugin must pass, or be left with only false
positives that are worth appealing. The yellow and info findings need no action.

## Goals

- Remove the text that most plausibly trips the check from the published plugin folder.
- Stop it coming back, with a test over the plugin folder.

## Non-goals and anti-goals

- No change to the ChatGPT/Codex packaging, the source `skills/` and `references/`, the generator, the
  MCP server, or any version number.
- Anti-goal: passing the check by changing what Claude is told to do. Method cards, canonical IDs,
  claim rules and schema constraints stay as they are.

## Approaches

| | Trade-off | Verdict |
|---|---|---|
| A. Transform while syncing into the Claude folder | ChatGPT untouched; the two copies differ a little more | **Chosen** |
| B. Change the generator | One copy of the text, but changes the live ChatGPT package and needs its release checks | Rejected |
| C. Appeal only | No code, but the README really does contain a command | Rejected; appeal is kept for leftovers |

A was chosen because the rule belongs to the Claude directory alone, and `scripts/sync-claude-plugin.ts`
already holds Claude-only rewrites (step 7 of the interpret skills).

## Design

1. `plugins/inner-lens/README.md` (hand-written): drop the `## Install` section; reword the sentence
   that says "hooks or scripts" and "environment". The server URL and privacy link stay.
2. `references/report-contract.md`, Claude copy: remove the `$id` and `$schema` entries (and their names
   in property lists); rename `$defs`, `$ref`, `$comment` to `defs`, `ref`, `comment`. The `$` regex
   anchors inside `pattern` values stay, because removing them would change the constraint.
3. Interpret `method-pack.md`, Claude copy: remove every `  - Locator: ...` line. `Source`, `Revision`
   and `Normalization note` stay. Line anchors (`#L130-L149`) cited inside method
   text are dropped too; the sentences stay. Exact source positions remain in the repository's `skills/`.
4. A transform that finds nothing it expects to change fails the sync, as the step 7 rewrite already does,
   so a generator change cannot silently publish the old text.
5. A test scans the plugin folder for: `$` followed by a letter or `{`, `Locator:`, `--plugin-dir`, the
   word "hooks", and web addresses outside `README.md`, `.claude-plugin/plugin.json` and `.mcp.json`.

## Constraints and open risks

- The check does not name lines, so the causes above are inferred from its wording.
- Canonical IDs such as `liuyao.state.month` may read as web addresses. Claude must cite them exactly, so
  they stay; appeal if they are still flagged.
- The word "credentials" in the Liuyao object map is part of the method vocabulary and stays; include it
  in an appeal if flagged.
- Only a re-check in the directory portal, after `main` is merged and the `claude-plugin` branch has
  synced, can confirm the result. That step is the owner's.

## Left to the builder

Function names, test layout, and the replacement wording of the README sentence.
