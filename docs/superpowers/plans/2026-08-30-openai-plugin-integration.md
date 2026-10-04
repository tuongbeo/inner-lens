# OpenAI Plugin and Conformance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Package Inner Lens as an OpenAI Plugin whose MCP server returns deterministic canonical facts plus thin guidance, whose substantive Skills teach school-aware reasoning, and whose structured report contract and CI prove end-to-end conformance across Liuyao, Bazi, and Ziwei.

**Architecture:** The stateless MCP Worker remains the only executable service and never calls an LLM. Its tool descriptions and `structuredContent` identify calculation conventions, school profile, provenance, and report-contract version; all detailed methodology is generated into four plugin Skills from reviewed OMDS method cards. ChatGPT selects a Skill, invokes MCP for facts, reasons over facts according to the Skill, and produces a report that conforms to a shared schema.

**Tech Stack:** TypeScript 5.7, Model Context Protocol SDK 1.x, Zod 3.24, AJV 8, Vitest 3, Cloudflare Workers, OpenAI Plugin manifest, Agent Skills Markdown, GitHub Actions

**Spec:** `docs/superpowers/plans/2026-08-30-bazi-ziwei-method-packs.md`

## Global Constraints

- Complete plans 1-3 before starting; do not duplicate canonical definitions or method cards inside handwritten Skill prose.
- Keep MCP deterministic and stateless; do not add an OpenAI API dependency, server-side LLM, interpretation endpoint, vector DB, case corpus, statistical evaluation corpus, storage, or sessions.
- Thin MCP guidance may describe boundaries, response structure, and which Skill/school to use; it may not contain substantive interpretive rules.
- Skills may describe procedures and safety limits; they may not fabricate chart facts, alter calculator output, or include prewritten user-specific interpretations.
- `structuredContent` is the machine contract; text content is a compact fallback summary of the same facts.
- A release is not complete after `initialize` or `tools/list`; it requires a real tool call through MCP and a selected-app, new-chat invocation in ChatGPT.
- Official packaging shape follows the OpenAI plugins repository at revision `1e285826e604f66f7208f7ac4dba0fe8341d1f57`: required `.codex-plugin/plugin.json`, optional `skills/`, `.app.json`, `.mcp.json`, and assets.

## Dependency Position

This is plan 4 of 4 and is the release/integration layer over all prior deterministic and OMDS work.

## File Map

| Path | Responsibility |
| --- | --- |
| `standards/schemas/interpretation-report.schema.json` | Shared report contract for ChatGPT output |
| `src/reports/types.ts` | TypeScript report types matching the JSON Schema |
| `src/reports/validate-report.ts` | Offline report validation only |
| `src/policies/conversation-policy.ts` | Thin runtime MCP guidance and safety wording |
| `skills/interpret-{liuyao,bazi,ziwei}/` | Substantive system-specific reasoning Skills |
| `skills/synthesize-metaphysics/` | Cross-method comparison Skill with independence warnings |
| `scripts/generate-plugin-skills.ts` | Deterministically renders Skill references from OMDS |
| `.codex-plugin/plugin.json`, `.app.json`, `.mcp.json` | Plugin/App/MCP discovery metadata |
| `conformance/reports/*.json` | Schema fixtures, not statistical outcomes or ground truth |
| `test/plugin/*.test.ts` | Packaging, MCP call, Skill, report, and policy conformance |
| `.github/workflows/conformance.yml` | Reproducible release gate |

## Official References

- `https://developers.openai.com/` — current OpenAI developer surface for Plugins, Skills, and MCP.
- `https://github.com/openai/plugins/tree/1e285826e604f66f7208f7ac4dba0fe8341d1f57` — pinned official plugin repository structure used by this plan.

---

### Task 1: Define the structured interpretation report contract

**Files:**
- Create: `standards/schemas/interpretation-report.schema.json`
- Create: `src/reports/types.ts`
- Create: `src/reports/validate-report.ts`
- Create: `conformance/reports/valid-liuyao-report.json`
- Create: `conformance/reports/invalid-probability-report.json`
- Create: `test/plugin/report-schema.test.ts`

**Interfaces:**
- Consumes: `CanonicalId`, `InsightSystem`, calculation `schemaVersion`, method-card IDs, and source provenance.
- Produces: `InterpretationReportV1`, `InterpretationBlock`, `TemporalLayer`, `ScenarioBranch`, `validateInterpretationReport(value): ValidationResult`.

- [ ] **Step 1: Write failing valid/invalid fixture tests**

```ts
import invalidProbability from "../../conformance/reports/invalid-probability-report.json";
import validLiuyao from "../../conformance/reports/valid-liuyao-report.json";
import { describe, expect, it } from "vitest";
import { validateInterpretationReport } from "../../src/reports/validate-report.js";

describe("interpretation report schema", () => {
  it("accepts a traceable Liuyao report", () => {
    expect(validateInterpretationReport(validLiuyao)).toEqual({ valid: true, errors: [] });
  });

  it("rejects numeric event probability", () => {
    const result = validateInterpretationReport(invalidProbability);
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toContain("probability");
  });
});
```

- [ ] **Step 2: Run and verify schema/validator absence**

Run: `npm test -- test/plugin/report-schema.test.ts`

Expected: FAIL because the validator and fixtures do not exist.

- [ ] **Step 3: Implement the complete report model and JSON Schema**

```ts
export type SupportLevel = "strong-support" | "moderate-support" | "exploratory";
export type InputConfidence = "A" | "B" | "C" | "D";
export type TemporalLayer = "natal" | "decade" | "year" | "month" | "casting-moment";

export interface EvidenceRef {
  factPath: string;
  canonicalIds: CanonicalId[];
  methodCardId: CanonicalId;
  temporalLayer: TemporalLayer;
}

export interface InterpretationBlock {
  blockId: string;
  domain: string;
  centralFinding: string;
  supportingEvidence: EvidenceRef[];
  counterEvidence: EvidenceRef[];
  mechanism: string;
  favorableExpression: string;
  adverseExpression: string;
  activationConditions: string[];
  observableSignals: string[];
  recommendations: Array<{ kind: "leverage" | "protect" | "prepare" | "avoid" | "verify"; text: string }>;
  supportLevel: SupportLevel;
  limitations: string[];
}

export interface InterpretationReportV1 {
  schemaVersion: "inner-lens.interpretation-report.v1";
  calculationSchemaVersion: string;
  system: InsightSystem | "cross-method";
  schoolProfileIds: CanonicalId[];
  inputConfidence: InputConfidence;
  readingContract: { requestType: "natal" | "question" | "cross-method"; domains: string[]; timeHorizon: string | null };
  structuralDiagnosis: InterpretationBlock[];
  domainAnalysis: InterpretationBlock[];
  timeline: Array<{ window: string; layer: TemporalLayer; themes: string[]; conditions: string[]; clarity: "clear" | "bounded" | "broad" }>;
  scenarios: Array<{ branch: "favorable" | "base" | "adverse"; triggers: string[]; signals: string[]; consequence: string; mitigation: string }>;
  limitations: string[];
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}
```

The JSON Schema uses `additionalProperties: false` at every object, requires at least one evidence reference per non-exploratory finding, disallows any property named `probability`, `accuracyScore`, `compatibilityScore`, or `eventLikelihood`, and permits no numeric confidence field. `validate-report.ts` is Node/offline QA code and is not imported by the Worker.

- [ ] **Step 4: Run schema tests and type-check**

Run: `npm test -- test/plugin/report-schema.test.ts && npm run build`

Expected: valid fixture PASS, probability fixture FAILS validation as expected, and TypeScript PASS.

- [ ] **Step 5: Commit**

```bash
git add standards/schemas/interpretation-report.schema.json src/reports conformance/reports test/plugin/report-schema.test.ts
git commit -m "feat: define traceable interpretation report schema"
```

### Task 2: Add thin MCP conversation guidance

**Files:**
- Create: `src/policies/conversation-policy.ts`
- Modify: `src/server/create-server.ts`
- Create: `test/plugin/conversation-policy.test.ts`

**Interfaces:**
- Consumes: system name and report schema version.
- Produces: `conversationPolicy: string`, `toolGuidance(system): string`, and `reportContractHint`.

- [ ] **Step 1: Write the failing thinness and content test**

```ts
import { describe, expect, it } from "vitest";
import { conversationPolicy, toolGuidance } from "../../src/policies/conversation-policy.js";

describe("MCP conversation policy", () => {
  it("is thin guidance, not a hidden methodology corpus", () => {
    expect(conversationPolicy.length).toBeLessThan(1_200);
    expect(conversationPolicy).toContain("Use the matching Inner Lens Skill");
    expect(conversationPolicy).toContain("inner-lens.interpretation-report.v1");
    expect(conversationPolicy).not.toMatch(/Cự Môn|Dụng Thần is|世爻.*吉|probability/i);
  });

  it("keeps each tool hint below 500 characters", () => {
    for (const system of ["bazi", "ziwei", "liuyao"] as const) expect(toolGuidance(system).length).toBeLessThan(500);
  });
});
```

- [ ] **Step 2: Run and verify the policy module is absent**

Run: `npm test -- test/plugin/conversation-policy.test.ts`

Expected: FAIL because `conversation-policy.ts` does not exist.

- [ ] **Step 3: Implement bounded guidance and wire it into MCP metadata**

`conversationPolicy` must say: facts come only from tools; do not invent or alter chart data; use the matching Inner Lens Skill; declare the school; cite fact paths and method-card IDs; include counter-evidence; use qualitative support labels rather than probabilities; frame timing as symbolic windows; avoid diagnosis/professional advice/guarantees; follow report v1. It must not include star meanings, Ten God meanings, use-spirit lookup, Najia rules, or workflow details.

Replace the hardcoded `instructions` in `createServer()` with `conversationPolicy`. Append only `toolGuidance(system)` to each calculation tool description.

- [ ] **Step 4: Run policy and MCP list tests**

Run: `npm test -- test/plugin/conversation-policy.test.ts test/http.test.ts`

Expected: PASS and `tools/list` still exposes every existing tool.

- [ ] **Step 5: Commit**

```bash
git add src/policies/conversation-policy.ts src/server/create-server.ts test/plugin/conversation-policy.test.ts test/http.test.ts
git commit -m "feat: add thin MCP reasoning guidance"
```

### Task 3: Generate three substantive interpretation Skills from OMDS

**Files:**
- Create: `skills/interpret-liuyao/SKILL.md`
- Create: `skills/interpret-liuyao/references/method-pack.md`
- Create: `skills/interpret-bazi/SKILL.md`
- Create: `skills/interpret-bazi/references/method-pack.md`
- Create: `skills/interpret-ziwei/SKILL.md`
- Create: `skills/interpret-ziwei/references/method-pack.md`
- Create: `skills/shared/references/report-contract.md`
- Create: `scripts/generate-plugin-skills.ts`
- Create: `test/plugin/skills.test.ts`

**Interfaces:**
- Consumes: generated OMDS catalog and `interpretation-report.schema.json`.
- Produces: `renderSystemSkill(system, schoolProfileId): RenderedSkill`, CLI `--write`/`--check`, and three discoverable Skill packages.

- [ ] **Step 1: Write failing Skill structure tests**

```ts
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe.each(["liuyao", "bazi", "ziwei"])("interpret-%s Skill", (system) => {
  it("has concise discovery metadata and substantive generated reference", () => {
    const skill = readFileSync(`skills/interpret-${system}/SKILL.md`, "utf8");
    const reference = readFileSync(`skills/interpret-${system}/references/method-pack.md`, "utf8");
    expect(skill).toMatch(/^---\nname: interpret-/);
    expect(skill.length).toBeLessThan(8_000);
    expect(reference).toContain("Method card ID");
    expect(reference).toContain("Counter-indicators");
    expect(reference).toContain("Prohibited inferences");
  });
});
```

- [ ] **Step 2: Run and verify Skill files are absent**

Run: `npm test -- test/plugin/skills.test.ts`

Expected: FAIL on missing Skill files.

- [ ] **Step 3: Implement deterministic Skill rendering**

Use this exact generator return type:

```ts
export interface RenderedSkill {
  skillPath: string;
  skillMarkdown: string;
  referencePath: string;
  referenceMarkdown: string;
}
```

Each `SKILL.md` contains exact steps: confirm reading contract and input integrity; call the correct existing MCP tool; verify `schemaVersion`; declare the default school or explicit override; load `references/method-pack.md`; reason only from returned fact paths; apply cards in order; record supporting and counter-evidence; produce report v1; disclose limits. Each system Skill must state what it must not do: Liuyao is question-specific and not a natal personality profile; Bazi keeps useful-god concepts separate; Ziwei reads global system and palace network before local symbols.

`generate-plugin-skills.ts` renders method cards in canonical ID order and includes all `requires`, workflow, supporting/counter indicators, prohibited inferences, and source locators. `--check` fails on byte drift. The shared report-contract reference explains every report field without examples that contain a user reading.

- [ ] **Step 4: Generate and test Skills**

Run: `npx tsx scripts/generate-plugin-skills.ts --write && npm test -- test/plugin/skills.test.ts && npx tsx scripts/generate-plugin-skills.ts --check`

Expected: three Skill packages PASS structural checks and generated references are stable.

- [ ] **Step 5: Commit**

```bash
git add skills scripts/generate-plugin-skills.ts test/plugin/skills.test.ts
git commit -m "feat: package substantive Inner Lens Skills"
```

### Task 4: Add the cross-method synthesis Skill without false independence

**Files:**
- Create: `skills/synthesize-metaphysics/SKILL.md`
- Create: `skills/synthesize-metaphysics/references/synthesis-contract.md`
- Create: `test/plugin/synthesis-skill.test.ts`

**Interfaces:**
- Consumes: completed reports from two or three system Skills.
- Produces: a cross-method report using `system: cross-method`, preserving each source school and evidence chain.

- [ ] **Step 1: Write the failing synthesis safety test**

```ts
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("cross-method synthesis Skill", () => {
  it("forbids voting, scoring, and treating methods as independent trials", () => {
    const text = readFileSync("skills/synthesize-metaphysics/SKILL.md", "utf8");
    expect(text).toContain("Do not majority-vote across systems");
    expect(text).toContain("shared inputs do not create independent evidence");
    expect(text).toContain("preserve disagreements");
    expect(text).not.toMatch(/accuracy score|compatibility score/i);
  });
});
```

- [ ] **Step 2: Run and verify the synthesis Skill is absent**

Run: `npm test -- test/plugin/synthesis-skill.test.ts`

Expected: FAIL because the Skill does not exist.

- [ ] **Step 3: Write the complete synthesis procedure**

The Skill requires already-validated per-system reports, aligns only common domain and time-window labels, separates convergence, complementarity, and conflict, preserves each finding's method-card/fact references, and never creates a composite score. If systems answer different questions or time horizons, it reports `not-comparable`. Recommendations may combine only when their real-world actions are compatible; otherwise present branches.

- [ ] **Step 4: Run all Skill tests**

Run: `npm test -- test/plugin/skills.test.ts test/plugin/synthesis-skill.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add skills/synthesize-metaphysics test/plugin/synthesis-skill.test.ts
git commit -m "feat: add non-voting synthesis Skill"
```

### Task 5: Finalize Plugin, App, and MCP manifests

**Files:**
- Modify: `.codex-plugin/plugin.json`
- Modify: `.app.json`
- Modify: `.mcp.json`
- Create: `test/plugin/manifest.test.ts`

**Interfaces:**
- Consumes: existing public MCP URL configuration and four `skills/` directories.
- Produces: discoverable plugin metadata with read-only capability and a production MCP endpoint.

- [ ] **Step 1: Write the failing manifest contract test**

```ts
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const json = (path: string) => JSON.parse(readFileSync(path, "utf8"));

describe("Inner Lens plugin manifests", () => {
  it("declares the production MCP app and all Skill directories", () => {
    const plugin = json(".codex-plugin/plugin.json");
    const mcp = json(".mcp.json");
    expect(plugin.name).toBe("inner-lens");
    expect(plugin.interface.capabilities).toEqual(["Read"]);
    expect(mcp.mcpServers["inner-lens"].url).toBe("https://inner.lens.io.vn/mcp");
    for (const skill of ["interpret-liuyao", "interpret-bazi", "interpret-ziwei", "synthesize-metaphysics"]) {
      expect(() => readFileSync(`skills/${skill}/SKILL.md`, "utf8")).not.toThrow();
    }
  });
});
```

- [ ] **Step 2: Run and verify the local MCP URL fails**

Run: `npm test -- test/plugin/manifest.test.ts`

Expected: FAIL because `.mcp.json` still uses `http://localhost:8787/mcp`.

- [ ] **Step 3: Update metadata without broad permissions**

Set `.mcp.json` to the production HTTPS endpoint; preserve a separate documented local override in `docs/connect-chatgpt.md`, not in the release manifest. Update description/default prompt to mention deterministic Bazi, Ziwei, and Liuyao facts, matching Skills, traceable school-aware reasoning, and reflective/non-guaranteed use. Keep `capabilities: ["Read"]`; do not request write, network-beyond-MCP, identity, or storage permissions.

- [ ] **Step 4: Run manifest and generated-Skill checks**

Run: `npm test -- test/plugin/manifest.test.ts && npx tsx scripts/generate-plugin-skills.ts --check`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add .codex-plugin/plugin.json .app.json .mcp.json docs/connect-chatgpt.md test/plugin/manifest.test.ts
git commit -m "feat: finalize Inner Lens plugin manifests"
```

### Task 6: Add real MCP invocation conformance for all systems

**Files:**
- Create: `test/plugin/mcp-conformance.test.ts`
- Modify: `test/http.test.ts`
- Create: `conformance/mcp/expected-tools.json`

**Interfaces:**
- Consumes: Worker `fetch`, MCP `initialize`, `tools/list`, and `tools/call` JSON-RPC messages.
- Produces: an in-process transport conformance suite proving real results for Liuyao, Bazi, and Ziwei.

- [ ] **Step 1: Write failing end-to-end tool-call tests**

```ts
it.each([
  ["calculate_liuyao_chart", { lines: [7, 7, 7, 7, 7, 7] }, "omds.liuyao-reading.v1"],
  ["generate_personal_profile", { system: "bazi", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Ho_Chi_Minh", gender: "M" }, "omds.bazi-profile.v1"],
  ["generate_personal_profile", { system: "ziwei", birthDate: "1991-09-01", birthTime: "21:00", timezone: "Asia/Ho_Chi_Minh", gender: "M" }, "omds.ziwei-profile.v1"],
] as const)("calls %s and returns %s", async (name, args, schemaVersion) => {
  const response = await callMcpTool(name, args);
  expect(response.status).toBe(200);
  expect(await response.text()).toContain(`\\"schemaVersion\\":\\"${schemaVersion}\\"`);
});
```

- [ ] **Step 2: Run and verify any stale transport shape fails**

Run: `npm test -- test/plugin/mcp-conformance.test.ts`

Expected: FAIL until `callMcpTool` and canonical responses are wired.

- [ ] **Step 3: Implement reusable JSON-RPC helpers and exact tool inventory**

Create `initializeMcp`, `listMcpTools`, and `callMcpTool` helpers using the same `accept` and `content-type` headers as `test/http.test.ts`. `expected-tools.json` contains the exact sorted public tool names; the test compares equality so accidental additions/removals fail review. Assert each result has `structuredContent`, matching system/schema, provenance, and no prohibited interpretation keys.

- [ ] **Step 4: Run transport and full unit gates**

Run: `npm test -- test/plugin/mcp-conformance.test.ts test/http.test.ts && npm run build`

Expected: all three real tool calls PASS through the MCP transport.

- [ ] **Step 5: Commit**

```bash
git add test/plugin/mcp-conformance.test.ts test/http.test.ts conformance/mcp/expected-tools.json
git commit -m "test: call every Inner Lens system through MCP"
```

### Task 7: Add report conformance fixtures without statistical evaluation

**Files:**
- Create: `conformance/reports/valid-bazi-report.json`
- Create: `conformance/reports/valid-ziwei-report.json`
- Create: `conformance/reports/valid-cross-method-report.json`
- Create: `test/plugin/report-conformance.test.ts`
- Create: `docs/report-contract.md`

**Interfaces:**
- Consumes: report schema and canonical fixtures from all three systems.
- Produces: structural examples that prove traceability, counter-evidence, scenario, timing, and safety fields only.

- [ ] **Step 1: Write the failing all-system fixture test**

```ts
import { describe, expect, it } from "vitest";
import { validateInterpretationReport } from "../../src/reports/validate-report.js";

describe.each(["liuyao", "bazi", "ziwei", "cross-method"])("%s report fixture", (name) => {
  it("conforms structurally and contains no outcome score", async () => {
    const fixture = (await import(`../../conformance/reports/valid-${name}-report.json`)).default;
    expect(validateInterpretationReport(fixture).valid).toBe(true);
    expect(JSON.stringify(fixture)).not.toMatch(/accuracyScore|compatibilityScore|eventLikelihood|probability/i);
  });
});
```

- [ ] **Step 2: Run and verify missing fixtures fail**

Run: `npm test -- test/plugin/report-conformance.test.ts`

Expected: FAIL for the first missing fixture after Liuyao.

- [ ] **Step 3: Add structural fixtures and documentation**

Each fixture uses real canonical IDs and fact paths from deterministic test charts but contains synthetic, clearly labeled demonstration prose. It is not assigned a truth label, human rating, expected prediction, or accuracy score. `docs/report-contract.md` explains that these fixtures test schema/traceability only; interpretation quality remains expert review of method fidelity and response safety, not statistical evaluation against a corpus.

- [ ] **Step 4: Run report and safety tests**

Run: `npm test -- test/plugin/report-schema.test.ts test/plugin/report-conformance.test.ts test/standards/method-safety.test.ts`

Expected: all valid fixtures PASS and all prohibited fixtures fail for the expected reason.

- [ ] **Step 5: Commit**

```bash
git add conformance/reports test/plugin/report-conformance.test.ts docs/report-contract.md
git commit -m "test: add structural report conformance fixtures"
```

### Task 8: Build CI and the release verification checklist

**Files:**
- Create: `.github/workflows/conformance.yml`
- Create: `scripts/check-plugin-package.ts`
- Create: `test/plugin/package-check.test.ts`
- Modify: `docs/connect-chatgpt.md`
- Modify: `docs/private-beta-implementation-status.md`

**Interfaces:**
- Consumes: OMDS generator, Skill generator, oracle fixtures, MCP conformance, manifests, and report schemas.
- Produces: `npm run check:plugin`, one CI workflow, and an explicit manual ChatGPT release gate.

- [ ] **Step 1: Write the failing package-check test**

```ts
import { describe, expect, it } from "vitest";
import { checkPluginPackage } from "../../scripts/check-plugin-package.js";

describe("plugin package", () => {
  it("contains only referenced, valid release surfaces", async () => {
    expect(await checkPluginPackage(process.cwd())).toEqual([]);
  });
});
```

- [ ] **Step 2: Run and verify checker absence**

Run: `npm test -- test/plugin/package-check.test.ts`

Expected: FAIL because the package checker does not exist.

- [ ] **Step 3: Implement package/CI checks and exact workflow**

`checkPluginPackage` validates JSON manifests, required fields, HTTPS MCP URL, Skill frontmatter, referenced files, generated-file drift, absence of secrets, and absence of forbidden runtime dependencies (`openai`, vector databases, database clients). Add scripts:

```json
{
  "check:skills": "tsx scripts/generate-plugin-skills.ts --check",
  "check:plugin": "tsx scripts/check-plugin-package.ts",
  "check:conformance": "npm run check:omds && npm run check:skills && npm run check:plugin && npm run build && vitest run"
}
```

The GitHub Actions job uses Node 20, `npm ci`, `npm run check:conformance`, `npx tsx scripts/sync-liuyao-oracles.ts --check`, and `git diff --exit-code`. It has `permissions: contents: read` and no secrets.

Update the release checklist with these mandatory manual steps after deployment:

```text
1. Add/select the Inner Lens app in ChatGPT.
2. Start a new chat after selecting the app.
3. Ask for one Liuyao cast/calculation and confirm a real tool result.
4. Ask for one Bazi profile and confirm `omds.bazi-profile.v1` facts are used.
5. Ask for one Ziwei profile and confirm `omds.ziwei-profile.v1` facts are used.
6. Confirm the matching Skill declares its school and produces report v1 with evidence/counter-evidence.
7. Record date, deployed Worker version, plugin package commit, screenshots, and pass/fail in the release issue.
```

- [ ] **Step 4: Run the final automated release gate**

Run: `npm run generate:omds && npx tsx scripts/generate-plugin-skills.ts --write && npm run check:conformance && npx tsx scripts/sync-liuyao-oracles.ts --check && git diff --check`

Expected: every generator, build, test, manifest, MCP invocation, fixture, and no-drift check PASS.

- [ ] **Step 5: Commit**

```bash
git add .github/workflows/conformance.yml scripts/check-plugin-package.ts test/plugin/package-check.test.ts package.json package-lock.json docs/connect-chatgpt.md docs/private-beta-implementation-status.md
git commit -m "ci: enforce Inner Lens plugin conformance"
```

## Plan 4 Completion Gate

Automated gate:

```bash
npm ci
npm run generate:omds
npx tsx scripts/generate-plugin-skills.ts --write
npm run check:conformance
npx tsx scripts/sync-liuyao-oracles.ts --check
git diff --check
```

Manual release gate:

```text
Selected Inner Lens app + new ChatGPT chat + real Liuyao tool result + real Bazi tool result + real Ziwei tool result + matching Skill/report-v1 evidence captured in the release issue.
```

The integration is complete only after both gates pass. `initialize` and `tools/list` alone are explicitly insufficient.
