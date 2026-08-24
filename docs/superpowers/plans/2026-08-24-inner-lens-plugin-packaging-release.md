# Inner Lens Plugin Packaging and Private Beta Release Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Package the verified Bazi, Ziwei, and Liuyao MCP server plus chart widget as an installable private-beta ChatGPT Plugin and validate the deployed host loop.

**Architecture:** The repository root is the Plugin package. `.codex-plugin/plugin.json` binds a focused Inner Lens skill to the MCP server; the Cloudflare Worker remains stateless and public over HTTPS, while the ChatGPT connection ID is captured only after Developer Mode registration.

**Tech Stack:** ChatGPT Plugins, MCP Streamable HTTP, Cloudflare Workers/Wrangler, TypeScript, Vitest, MCP Inspector, ChatGPT Developer Mode.

**Spec:** `docs/superpowers/specs/2026-08-24-inner-lens-private-beta-plugin-design.md`

## Global Constraints

- Complete the Liuyao core, Liuyao MCP tool, and chart widget plans first.
- Private beta only; no public directory submission in this plan.
- No database, authentication, saved readings, analytics profile, or OpenAI API key.
- Do not persist or log questions, birth data, coordinates, result bodies, or PNG bytes.
- Keep existing optional Bazi place/longitude inputs beta-compatible, but never geocode or echo place.
- Skill wording is reflective and non-predictive; no health, financial, legal, employment, or relationship guarantees.
- The skill invokes `cast_liuyao_hexagram` once per user request and only recasts after explicit user instruction.
- A real `plugin_asdk_app...` connection ID is obtained from ChatGPT Developer Mode; no fabricated ID is committed.

---

## File structure

| File | Responsibility |
|---|---|
| `skills/inner-lens/SKILL.md` | Trigger, inputs, tool sequence, one-cast rule, narrative policy |
| `skills/inner-lens/agents/openai.yaml` | MCP dependency for the skill |
| `.codex-plugin/plugin.json` | Plugin identity, skill/app bindings, beta metadata |
| `.app.json` | Real ChatGPT MCP connection binding created at release gate |
| `.mcp.json` | Local MCP server configuration |
| `src/tools/output-schemas.ts` | Exact output schemas for existing profile/reflection/capability tools |
| `src/core/tool-errors.ts` | Shared safe error mapping |
| `test/plugin-package.test.ts` | Manifest/skill/dependency/package validation |
| `test/privacy.test.ts` | No echo/logging and safe error regressions |
| `test/server-tools.test.ts` | Complete descriptor and output-schema coverage |
| `docs/connect-chatgpt.md` | Current Developer Mode registration and refresh flow |
| `docs/deploy-cloudflare.md` | Deployment and smoke-check procedure |
| `docs/private-beta-checklist.md` | Recorded release evidence |

### Task 1: Complete schemas, annotations, and privacy-safe server output

**Files:**
- Create: `src/tools/output-schemas.ts`
- Modify: `src/server/create-server.ts`
- Modify: `src/tools/profile.ts`
- Modify: `src/tools/reflection.ts`
- Modify: `src/calculators/bazi-calculator.ts`
- Modify: `src/calculators/ziwei-calculator.ts`
- Modify: `test/profile.test.ts`
- Modify: `test/server-tools.test.ts`
- Create: `test/privacy.test.ts`

**Interfaces:**
- Consumes: current profile/reflection result shapes and `toSafeToolError`.
- Produces: output schema on every structured tool, complete safety annotations, and output without `place` echo.

- [ ] **Step 1: Write failing descriptor coverage**

```ts
it("gives every structured tool an output schema and complete annotations", async () => {
  const { tools } = await (await connectedClient()).listTools();
  for (const name of [
    "get_service_capabilities",
    "generate_personal_profile", "get_bazi_life_cycle_context",
    "get_bazi_compatibility_context", "cast_liuyao_hexagram",
  ]) {
    const tool = tools.find((item) => item.name === name);
    expect(tool?.outputSchema).toBeDefined();
    expect(tool?.annotations).toMatchObject({
      readOnlyHint: true, destructiveHint: false, openWorldHint: false,
    });
  }
});
```

- [ ] **Step 2: Write failing privacy regressions**

```ts
async function callProfileWithMarker(marker: string) {
  return generateProfile(new InsightService(new InnerLensCalculator()), {
    system: "bazi",
    birthDate: "2000-08-01",
    birthTime: "16:54",
    timezone: "Asia/Ho_Chi_Minh",
    place: marker,
    gender: "M",
  });
}

it.each(["bazi", "ziwei"] as const)("does not echo birthplace for %s", async (system) => {
  const result = await generateProfile(new InsightService(new InnerLensCalculator()), {
    system, birthDate: system === "bazi" ? "2000-08-01" : "1991-09-01",
    birthTime: system === "bazi" ? "16:54" : "21:00",
    timezone: "Asia/Ho_Chi_Minh", place: "private exact birthplace", gender: "M",
  });
  expect(JSON.stringify(result)).not.toContain("private exact birthplace");
});

it("does not log MCP request bodies", async () => {
  const levels = ["debug", "info", "log", "warn", "error"] as const;
  const spies = levels.map((level) => vi.spyOn(console, level).mockImplementation(() => undefined));
  try {
    await callProfileWithMarker("private-log-marker");
    expect(spies.flatMap((spy) => spy.mock.calls).flat().join(" ")).not.toContain("private-log-marker");
  } finally {
    for (const spy of spies) spy.mockRestore();
  }
});
```

- [ ] **Step 3: Verify failure**

Run: `npm test -- test/server-tools.test.ts test/privacy.test.ts test/profile.test.ts`

Expected: FAIL because current calculators echo `place` and existing descriptors omit complete metadata/output schemas.

- [ ] **Step 4: Add exact existing-tool output schemas**

Define Zod schemas for:

```ts
export const calculationResultSchema = z.object({
  version: z.enum(["bazi.v1", "ziwei.v1"]),
  system: z.enum(["bazi", "ziwei"]),
  rawProfile: z.record(z.unknown()),
  assumptions: z.array(z.string()),
});

const daYunSchema = z.object({
  step: z.number().int(),
  ganZhi: z.string(),
  startAge: z.number(),
  endAge: z.number(),
  startYear: z.number().int(),
  endYear: z.number().int(),
});

export const lifeCycleResultSchema = z.object({
  requestedYear: z.number().int(),
  annualPillar: z.string(),
  activeDecade: daYunSchema.nullable(),
  nextDecade: daYunSchema.nullable(),
  calculationNotes: z.array(z.string()),
});

const branchRelationSchema = z.enum(["六合", "三合", "六冲", "三刑", "六害", "无"]);

export const compatibilityResultSchema = z.object({
  dayPillars: z.tuple([z.string(), z.string()]),
  monthPillars: z.tuple([z.string(), z.string()]),
  dayBranchRelation: branchRelationSchema,
  monthBranchRelation: branchRelationSchema,
  calculationNotes: z.array(z.string()),
});
```

These fields match `src/core/bazi-reflection.ts` exactly. Add a schema parse assertion to `test/bazi-reflection.test.ts` for every fixture so a future return-shape drift fails the suite.

- [ ] **Step 5: Register every existing tool with current descriptor fields**

Migrate existing `server.tool` calls to `server.registerTool` with `title`, behavior-first `description`, `inputSchema`, `outputSchema`, and:

```ts
annotations: {
  readOnlyHint: true,
  destructiveHint: false,
  openWorldHint: false,
  idempotentHint: true,
}
```

Keep Liuyao's `idempotentHint: false`.

- [ ] **Step 6: Remove private echo and use safe errors**

Delete `place` from both calculators' `rawProfile.input`. Keep `place` accepted by `profileInputSchema` for beta compatibility, but do not pass it into output data. Replace raw `error.message` returns in `profile.ts` and `reflection.ts` with `toSafeToolError` plus stable user-safe text.

- [ ] **Step 7: Run full verification and commit**

Run: `npm run check`

Expected: all tool schemas parse actual results; privacy tests pass; Bazi/Ziwei regression values remain unchanged.

```bash
git add src test
git commit -m "fix: harden tool metadata and private outputs"
```

### Task 2: Create the focused Inner Lens skill

**Files:**
- Create: `skills/inner-lens/SKILL.md`
- Create: `skills/inner-lens/agents/openai.yaml`
- Create: `test/plugin-package.test.ts`

**Interfaces:**
- Consumes: five MCP tools and their data requirements.
- Produces: one discoverable workflow covering Bazi, Ziwei, and Liuyao.

- [ ] **Step 1: Read the `skill-creator` skill before creating skill files**

Run: `sed -n '1,320p' /root/.codex/skills/oai/skill-creator/SKILL.md`

If the installed skill path differs, resolve the `skill-creator` entry from the active skill catalog and read its `SKILL.md` completely.

- [ ] **Step 2: Write the failing package test**

```ts
import { readFile } from "node:fs/promises";
import { expect, it } from "vitest";

it("packages a focused skill with the one-cast rule", async () => {
  const skill = await readFile("skills/inner-lens/SKILL.md", "utf8");
  expect(skill).toContain("name: inner-lens");
  expect(skill).toContain("cast_liuyao_hexagram");
  expect(skill).toContain("Call it once");
  expect(skill).toContain("explicitly asks to recast");
  expect(skill).toContain("not predictions or guarantees");
});
```

- [ ] **Step 3: Verify failure**

Run: `npm test -- test/plugin-package.test.ts`

Expected: FAIL because the skill is missing.

- [ ] **Step 4: Create `SKILL.md` with the exact workflow boundary**

```markdown
---
name: inner-lens
description: Calculate and explain reflective Bazi, Ziwei, or Liuyao chart data through the Inner Lens MCP tools, including deterministic chart rendering and PNG export.
---

Use this skill when the user asks for an Inner Lens reading, Bazi, Ziwei, Liuyao, a birth chart, a hexagram cast, or a chart image.

## Shared rules

- Use the MCP result as the source of truth. Never invent a pillar, palace, star, line, coin, calendar value, or chart geometry.
- Present patterns as possibilities for reflection, not predictions or guarantees.
- Do not provide medical, financial, legal, employment, or relationship certainty.
- Ask for missing required input instead of guessing.
- When a chart tool returns UI, let the widget render the exact chart and offer PNG export.

## Bazi or Ziwei profile

1. Collect `system`, birth date, local birth time, IANA timezone, calendar, gender, and optional true-solar inputs when the user explicitly has them.
2. Call `generate_personal_profile` once with the supplied values.
3. Explain only the returned structured data. For Bazi annual context, pass its `rawProfile` to `get_bazi_life_cycle_context`. For comparison, pass both Bazi `rawProfile` objects to `get_bazi_compatibility_context`.

## Liuyao

1. Collect one focused question and the casting-location IANA timezone. Use the current invocation time unless the user explicitly supplies `castAt`.
2. Call `cast_liuyao_hexagram` once. Do not call it again because of rewording, rendering, transport presentation, or interpretation.
3. Report the returned original/changed hexagrams, moving lines, calendar context, and cast audit. Do not fabricate or replace any coin round.
4. Call it again only when the user explicitly asks to recast; identify the second result as a new cast.

If casting fails, report the safe tool error. Never silently create a replacement cast.
```

- [ ] **Step 5: Declare the MCP dependency**

```yaml
dependencies:
  tools:
    - type: "mcp"
      value: "inner-lens"
      description: "Calculate Bazi, Ziwei, and Liuyao structured chart data"
      transport: "streamable_http"
      url: "https://inner.lens.io.vn/mcp"
```

- [ ] **Step 6: Test activation and non-activation cases**

Record these cases in `test/plugin-package.test.ts` as table data for later Developer Mode evaluation:

```ts
const activationCases = [
  "Lập Bazi cho tôi", "Tạo lá số Ziwei", "Gieo một quẻ Lục Hào cho quyết định này",
  "Xuất ảnh PNG lá số Inner Lens",
];
const nonActivationCases = ["Tính 2 + 2", "Dự báo chắc chắn giá cổ phiếu ngày mai"];
```

- [ ] **Step 7: Run and commit**

Run: `npm test -- test/plugin-package.test.ts`

Expected: package tests pass.

```bash
git add skills/inner-lens test/plugin-package.test.ts
git commit -m "feat: add Inner Lens plugin skill"
```

### Task 3: Update Plugin manifest and local MCP configuration

**Files:**
- Modify: `.codex-plugin/plugin.json`
- Modify: `.mcp.json`
- Modify: `.gitignore`
- Modify: `test/plugin-package.test.ts`

**Interfaces:**
- Consumes: packaged skill path and local/deployed MCP endpoints.
- Produces: Plugin version `0.2.0` with current product metadata.

- [ ] **Step 1: Add failing manifest assertions**

```ts
it("describes all three systems and binds the skill", async () => {
  const manifest = JSON.parse(await readFile(".codex-plugin/plugin.json", "utf8"));
  expect(manifest).toMatchObject({ name: "inner-lens", version: "0.2.0", skills: "./skills/" });
  expect(manifest.description).toMatch(/Bazi.*Ziwei.*Liuyao/i);
  expect(manifest.keywords).toEqual(expect.arrayContaining(["bazi", "ziwei", "liuyao"]));
});
```

- [ ] **Step 2: Verify failure**

Run: `npm test -- test/plugin-package.test.ts`

Expected: FAIL because the current manifest is version `0.1.0` and omits Liuyao/skills.

- [ ] **Step 3: Replace manifest metadata**

```json
{
  "name": "inner-lens",
  "version": "0.2.0",
  "description": "Reflective Bazi, Ziwei, and Liuyao calculations with deterministic charts and PNG export.",
  "repository": "https://github.com/tuongbeo/inner-lens",
  "keywords": ["self-discovery", "reflection", "bazi", "ziwei", "liuyao"],
  "skills": "./skills/",
  "mcpServers": "./.mcp.json",
  "interface": {
    "displayName": "Inner Lens",
    "shortDescription": "Reflect with Bazi, Ziwei, and Liuyao charts.",
    "longDescription": "A stateless Plugin that returns structured Bazi, Ziwei, and Liuyao calculations, renders deterministic charts, and exports PNG files. Results support reflection and do not predict or guarantee outcomes.",
    "developerName": "Inner Lens",
    "category": "Lifestyle",
    "capabilities": ["Read"]
  }
}
```

- [ ] **Step 4: Keep local and production connection concerns explicit**

Keep `.mcp.json` on `http://localhost:8787/mcp` for local development. Add `.app.json` to `.gitignore` until Task 5 captures the real Developer Mode ID; this prevents an invalid or fabricated binding from entering the package.

- [ ] **Step 5: Run and commit**

Run: `npm test -- test/plugin-package.test.ts && npm run check`

Expected: manifest and full project checks pass.

```bash
git add .codex-plugin/plugin.json .mcp.json .gitignore test/plugin-package.test.ts
git commit -m "chore: package Inner Lens private beta plugin"
```

### Task 4: Update deployment and ChatGPT testing documentation

**Files:**
- Modify: `docs/connect-chatgpt.md`
- Modify: `docs/deploy-cloudflare.md`
- Create: `docs/private-beta-checklist.md`
- Modify: `README.md`

**Interfaces:**
- Consumes: `https://inner.lens.io.vn/mcp`, Wrangler workflow, MCP Inspector, and ChatGPT Developer Mode.
- Produces: reproducible operator steps and a release evidence template with concrete commands.

- [ ] **Step 1: Document the current official Developer Mode flow**

Use these exact steps in `docs/connect-chatgpt.md`:

1. Run `npm run dev` and verify `http://localhost:8787/health`.
2. Run `npx @modelcontextprotocol/inspector@latest` and connect to `/mcp`.
3. For ChatGPT local testing, expose the Worker with Secure MCP Tunnel or an HTTPS tunnel and use the URL ending in `/mcp`.
4. In ChatGPT open **Settings → Security and login → Developer mode**.
5. Open **ChatGPT Plugins**, select **+**, enter the MCP URL, create the connection, and review discovered tools.
6. Refresh the connection after changes to names, descriptions, schemas, annotations, or UI resources.

- [ ] **Step 2: Document deployment commands and smoke checks**

```bash
npm ci
npm run check
npm run preview
npm run deploy
curl --fail --silent --show-error https://inner.lens.io.vn/health
npx @modelcontextprotocol/inspector@latest
```

State that Wrangler/Cloudflare credentials and domain routing must already be configured outside the repository. The release operator inspects logs only for status/latency/error code; never print request or result bodies.

- [ ] **Step 3: Create the beta evidence checklist**

```markdown
# Inner Lens Private Beta Release Checklist

- [ ] `npm ci` completed
- [ ] `npm run check` passed
- [ ] `npm run test:e2e` passed
- [ ] Wrangler dry-run reported an after-gzip bundle below 3 MB
- [ ] MCP Inspector listed five tools with expected annotations
- [ ] Bazi regression and PNG export passed
- [ ] Ziwei regression and PNG export passed
- [ ] Liuyao made one cast, preserved cast ID, and exported PNG
- [ ] Re-render/reconnect did not recast Liuyao
- [ ] Invalid timezone returned a safe error and no replacement cast
- [ ] Cloudflare logs contained no question, birth data, coordinates, results, or PNG bytes
- [ ] ChatGPT Developer Mode connection metadata was refreshed
```

- [ ] **Step 4: Run documentation/package tests and commit**

Run: `npm test -- test/plugin-package.test.ts`

Expected: docs links/paths referenced by package tests exist.

```bash
git add README.md docs
git commit -m "docs: add private beta release workflow"
```

### Task 5: Deploy, bind the real ChatGPT app, and execute the beta gate

**Files:**
- Create at release time: `.app.json`
- Modify: `.codex-plugin/plugin.json`
- Update with evidence: `docs/private-beta-checklist.md`

**Interfaces:**
- Consumes: a successful deployment and a real ChatGPT technical connection ID matching `^plugin_asdk_app_[A-Za-z0-9]+$`.
- Produces: an installable Plugin binding and recorded end-to-end evidence.

- [ ] **Step 1: Run all local release checks**

Run:

```bash
npm ci
npm run check
npm run test:e2e
npx wrangler deploy --dry-run --outdir /tmp/inner-lens-worker-bundle
git status --short
```

Expected: all checks pass, Wrangler reports an after-gzip bundle below 3 MB, and the worktree is clean.

- [ ] **Step 2: Deploy the Worker**

Run: `npm run deploy`

Expected: Wrangler reports a successful deployment for the Inner Lens Worker.

- [ ] **Step 3: Verify production before ChatGPT registration**

Run:

```bash
curl --fail --silent --show-error https://inner.lens.io.vn/health
npx @modelcontextprotocol/inspector@latest
```

Expected: health returns `{ "status": "ok", "service": "inner-lens", "persistence": "none" }`; Inspector lists/calls all tools and reads `ui://inner-lens/chart-v1.html`.

- [ ] **Step 4: Register the production endpoint in ChatGPT Developer Mode**

Create the ChatGPT Plugin connection for `https://inner.lens.io.vn/mcp`, review all tool metadata, then copy the technical ID from its browser URL. Validate it locally:

```bash
test -n "$INNER_LENS_APP_ID"
printf '%s' "$INNER_LENS_APP_ID" | grep -Eq '^plugin_asdk_app_[A-Za-z0-9]+$'
```

Set `INNER_LENS_APP_ID` only in the release shell; it is an identifier, not an authentication secret.

- [ ] **Step 5: Generate the real `.app.json` and bind it in the manifest**

In ChatGPT, invoke `@plugin-creator` against this repository checkout and ask it to create the private Plugin package plus a personal marketplace using the already registered Inner Lens MCP connection. Supply the validated `INNER_LENS_APP_ID` value when prompted and save the generated `.app.json` byte-for-byte; do not hand-author or infer its current schema.

Verify the generated binding contains the one real connection ID and no fabricated ID:

```bash
node --input-type=module -e '
  import { readFileSync } from "node:fs";
  const text = readFileSync(".app.json", "utf8");
  JSON.parse(text);
  const ids = text.match(/plugin_asdk_app_[A-Za-z0-9]+/g) ?? [];
  if (ids.length !== 1 || ids[0] !== process.env.INNER_LENS_APP_ID) process.exit(1);
'
```

Inspect the generated binding and personal marketplace in ChatGPT, then add `"apps": "./.app.json"` to `.codex-plugin/plugin.json` and remove `.app.json` from `.gitignore` only after this validation passes.

- [ ] **Step 6: Run five end-to-end prompts**

1. Direct Bazi profile with complete birth data.
2. Direct Ziwei profile with complete birth data.
3. One Liuyao question with timezone; verify one tool call and one cast ID.
4. Ask to explain the same Liuyao result; verify no second call.
5. Explicitly ask to recast; verify a new call and a new cast ID.

For each system, open the widget and export PNG. Verify File Library upload when available and local download fallback when unavailable.

- [ ] **Step 7: Record evidence and commit the beta binding**

Mark only verified checklist items, add test date/endpoint/commit SHA without adding private prompts or birth data, then run:

```bash
npm run check
git add .app.json .codex-plugin/plugin.json docs/private-beta-checklist.md
git commit -m "chore: bind Inner Lens private beta app"
```

## Plan completion gate

The beta is ready only when all of the following are true:

```bash
npm run check
npm run test:e2e
npx wrangler deploy --dry-run --outdir /tmp/inner-lens-worker-bundle
curl --fail --silent --show-error https://inner.lens.io.vn/health
git status --short
```

Expected: automated checks pass, production health succeeds, Developer Mode evidence is recorded, the real app binding is committed, and the worktree is clean.

## Official references

- <https://developers.openai.com/plugins/build/mcp-server>
- <https://developers.openai.com/plugins/build/chatgpt-ui>
- <https://developers.openai.com/plugins/reference>
- <https://developers.openai.com/plugins/build/skills>
- <https://developers.openai.com/plugins/build/plugins>
- <https://developers.openai.com/plugins/deploy/connect-chatgpt>
- <https://developers.cloudflare.com/workers/platform/limits/>
