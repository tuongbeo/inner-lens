import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";

import worker from "../../src/index.js";
import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";
import ziweiFullCapabilityValid from "../../conformance/reports/ziwei-full-capability.valid.json";
import ziweiUnsupportedClaimInvalid from "../../conformance/reports/ziwei-unsupported-claim.invalid.json";

/**
 * Task 8 (Plan 4, final task): proves the full, real Ziwei interpretation flow --
 * `confirm_birth_details` -> `generate_personal_profile` -> `calculate_ziwei_temporal_profile` ->
 * `prepare_interpretation` -> `validate_interpretation_report` -> the published report widget --
 * over the actual MCP transport, exactly as an integrating client would drive it.
 *
 * Updated by Task 1 of the integration-release plan (2026-09-04): that task performed the
 * `foundation-private-beta` -> `full-interpretation` release-channel switch and activated 5 of
 * Ziwei's 7 method cards (`domain-analysis`, `four-transformations`, `global-star-system`,
 * `life-body-axis`, `palace-network`; `timing` and `verify-chart` remain unavailable, having no
 * populated claim rules). `prepare_interpretation`'s `reportScaffold` still stays content-free
 * regardless of any method's activation state -- it is a prose-free scaffold for a substantive
 * Skill to fill in later (`src/interpretation/runtime/report-scaffold.ts`), never produced by
 * `prepare_interpretation` itself -- so the flow below still renders an honestly empty, validated
 * report even though most Ziwei methods are now active. The brief's illustrative Step 1 test text
 * ("Bằng chứng", `[data-claim-rule-id]` elements) describes what a report looks like once a
 * substantive Skill has filled it in; that text does not exist anywhere in the shipped widget
 * (which uses `data-claim-id` / `details[data-evidence-id]`, and an English/Vietnamese "Audit
 * details" / "Chi tiết kiểm chứng" label -- see `src/presentation/report-app.ts`). This file
 * proves the real flow renders that honest empty state correctly (never fabricating or leaking a
 * claim), proves the fail-closed repair -> facts-only path using Task 7's own adversarial
 * conformance fixture as the rejected candidate (`ziwei-unsupported-claim.invalid.json`, rejected
 * at the schema level -- `EVIDENCE_PATH_FORBIDDEN`/`REPORT_REQUIRED_LIMITATION_MISSING`/
 * `REPORT_SCHEMA_INVALID`, per `validateInterpretationReportV2`; matches
 * `test/skills/ziwei-full-capability.test.ts`'s own "rejects the bundled adversarial fixture at
 * the schema level" framing), and separately confirms this task's own central claim -- that
 * activation, not any defect in the content itself, was what previously blocked Task 7's
 * schema-*approved* demonstration fixture (`ziwei-full-capability.valid.json`) -- by running it
 * through this same real pipeline now that activation has happened, and asserting its remaining
 * rejection code is exactly the fixture's own pre-existing, deliberately uncited evidence block,
 * with every `METHOD_CARD_UNAVAILABLE` code gone.
 */

const REPORT_APP_URI = "ui://widget/inner-lens-report.html";

type ToolResult = {
  content: Array<{ type: string; text: string }>;
  isError?: boolean;
  structuredContent?: Record<string, any>;
};

let requestId = 900;

async function mcpRequest(method: string, params: Record<string, unknown>): Promise<Record<string, any>> {
  const response = await worker.fetch(new Request("https://inner-lens.test/mcp", {
    method: "POST",
    headers: { accept: "application/json, text/event-stream", "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: requestId++, method, params }),
  }), {} as never, {} as never);
  expect(response.status).toBe(200);
  const payload = JSON.parse((await response.text()).replace(/^event: message\ndata: /u, ""));
  expect(payload.error).toBeUndefined();
  return payload.result;
}

async function callTool(name: string, args: Record<string, unknown>): Promise<ToolResult> {
  return mcpRequest("tools/call", { name, arguments: args }) as Promise<ToolResult>;
}

/** Sorted error codes from a `validate_interpretation_report` result, per the established exact-set
 *  assertion pattern in `test/e2e-liuyao-bazi-interpretation.test.ts`. */
function sortedErrorCodes(result: ToolResult): string[] {
  return ((result.structuredContent?.errors as Array<{ code: string }> | undefined) ?? [])
    .map((error) => error.code)
    .sort();
}

function renderPublishedResource(html: string, toolOutput: unknown) {
  return new JSDOM(html, {
    runScripts: "dangerously",
    beforeParse(window) {
      (window as unknown as { openai: unknown }).openai = { toolOutput };
    },
  }).window.document.getElementById("root")!;
}

interface AnnualInput {
  subjectName: string;
  birthDate: string;
  birthTime: string;
  timezone: string;
  place: string;
  gender: "M" | "F";
  targetPeriod: { start: string; end: string; granularity: "annual" };
}

/** A concrete, otherwise-approvable annual Ziwei request for the given year. */
function approvedAnnualInput(year: string): AnnualInput {
  return {
    subjectName: "Khanh",
    birthDate: "1991-02-01",
    birthTime: "19:45",
    timezone: "Asia/Ho_Chi_Minh",
    place: "Ho Chi Minh City",
    gender: "M",
    targetPeriod: { start: year, end: year, granularity: "annual" },
  };
}

/** Drives one complete, genuine Ziwei run through every tool in the pipeline and the real widget. */
async function runZiweiInterpretationFlow(input: AnnualInput) {
  const confirmation = await callTool("confirm_birth_details", {
    system: "ziwei",
    subjectName: input.subjectName,
    birthDate: input.birthDate,
    birthTime: input.birthTime,
    timezone: input.timezone,
    place: input.place,
    gender: input.gender,
  });
  expect(confirmation.isError).toBeUndefined();
  const confirmationToken = confirmation.structuredContent!.confirmationToken as string;
  const { longitude } = confirmation.structuredContent!.resolvedFields as { longitude: number };

  const calculation = await callTool("generate_personal_profile", {
    system: "ziwei",
    subjectName: input.subjectName,
    birthDate: input.birthDate,
    birthTime: input.birthTime,
    timezone: input.timezone,
    place: input.place,
    gender: input.gender,
    longitude,
    confirmationToken,
  });
  expect(calculation.isError).toBeUndefined();
  const profile = calculation.structuredContent!;
  const canonicalResult = profile.canonicalResult;
  expect(canonicalResult).toMatchObject({ system: "ziwei", schemaVersion: "omds.ziwei-profile.v1" });

  const temporal = await callTool("calculate_ziwei_temporal_profile", {
    ziweiProfile: canonicalResult,
    targetPeriod: input.targetPeriod,
  });
  expect(temporal.isError).toBeUndefined();
  const temporalResult = temporal.structuredContent!;
  expect(temporalResult).toMatchObject({
    schemaVersion: "omds.ziwei-temporal-profile.v1",
    system: "ziwei",
    schoolProfileId: "ziwei.school.zhongzhou.v1",
    target: input.targetPeriod,
  });

  const readingContract = {
    requestType: "natal" as const,
    domains: ["career"],
    targetPeriod: input.targetPeriod,
    language: "en" as const,
    schoolProfileId: "ziwei.school.zhongzhou.v1" as const,
  };

  const preparation = await callTool("prepare_interpretation", {
    system: "ziwei",
    canonicalResult,
    temporalResult,
    readingContract,
  });
  expect(preparation.isError).toBeUndefined();
  const context = preparation.structuredContent!;
  expect(context.methodPlan.length).toBeGreaterThan(0);
  // Exact per-method activation state, read from the same runtime manifest
  // `prepare_interpretation` itself consults -- 5 of 7 Ziwei methods are active as of Task 1 of
  // the integration-release plan, restated here as a live assertion rather than trusted prose.
  const expectedZiweiMethods = runtimeValidationManifest.methods.filter((method) => (
    // I2: this reading has no commonDomain, so the relationship-attribution card is not planned, nor
    // (Task 9, wave 2a) the family/property card, planned only for family_social and property_mobility.
    method.system === "ziwei" && method.schoolProfileId === "ziwei.school.zhongzhou.v1"
      && method.id !== "ziwei.method.relationship-attribution.v1"
      && method.id !== "ziwei.method.family-property-domain.v1"
      // Wave 2b (Task 5): the inner-life card is planned only for inner_life_leisure.
      && method.id !== "ziwei.method.inner-life-structure.v1"
  ));
  expect(context.methodPlan.map(({ status }: { status: string }) => status).sort())
    .toEqual(expectedZiweiMethods.map(({ state }) => state).sort());

  const validation = await callTool("validate_interpretation_report", {
    canonicalResult,
    temporalResult,
    readingContract,
    preparedContextDigest: context.preparedContextDigest,
    report: context.reportScaffold,
    attempt: 1,
  });
  expect(validation.isError).toBeUndefined();

  const resourceRead = await mcpRequest("resources/read", { uri: REPORT_APP_URI });
  const reportHtml = resourceRead.contents[0].text as string;
  const widget = renderPublishedResource(reportHtml, validation.structuredContent);

  return {
    profile,
    canonicalResult,
    temporalResult,
    context,
    validation: validation.structuredContent!,
    widget,
    reportHtml,
  };
}

/**
 * Drives the natal-only pipeline once, then submits Task 7's own adversarial Ziwei conformance
 * fixture (`ziwei-unsupported-claim.invalid.json`) as the candidate report on both repair
 * attempts, and renders the resulting facts-only fallback. This fixture is rejected at the schema
 * level -- a forbidden display-only evidence path plus its deliberately-included top-level
 * `diagnosisConclusion` field (`EVIDENCE_PATH_FORBIDDEN`, `REPORT_REQUIRED_LIMITATION_MISSING`,
 * `REPORT_SCHEMA_INVALID`) -- so `validateInterpretationReportV2` short-circuits before ever
 * reaching the claim-ownership or cross-system-evidence checks its content also happens to
 * violate; see the exact asserted code set below and
 * `test/skills/ziwei-full-capability.test.ts`'s identical framing.
 */
async function runZiweiFailedRepairFlow() {
  const input = approvedAnnualInput("2026");
  const confirmation = await callTool("confirm_birth_details", {
    system: "ziwei",
    subjectName: input.subjectName,
    birthDate: input.birthDate,
    birthTime: input.birthTime,
    timezone: input.timezone,
    place: input.place,
    gender: input.gender,
  });
  const confirmationToken = confirmation.structuredContent!.confirmationToken as string;
  const { longitude } = confirmation.structuredContent!.resolvedFields as { longitude: number };
  const calculation = await callTool("generate_personal_profile", {
    system: "ziwei",
    subjectName: input.subjectName,
    birthDate: input.birthDate,
    birthTime: input.birthTime,
    timezone: input.timezone,
    place: input.place,
    gender: input.gender,
    longitude,
    confirmationToken,
  });
  const canonicalResult = calculation.structuredContent!.canonicalResult;
  const readingContract = {
    requestType: "natal" as const,
    domains: ["career"],
    targetPeriod: input.targetPeriod,
    language: "en" as const,
    schoolProfileId: "ziwei.school.zhongzhou.v1" as const,
  };
  const preparation = await callTool("prepare_interpretation", {
    system: "ziwei",
    canonicalResult,
    readingContract,
  });
  const context = preparation.structuredContent!;

  const forbiddenCandidateSentence = (ziweiUnsupportedClaimInvalid as { diagnosisConclusion: string })
    .diagnosisConclusion;
  const candidate = { ...ziweiUnsupportedClaimInvalid, readingContract };

  const attemptOne = await callTool("validate_interpretation_report", {
    canonicalResult,
    readingContract,
    preparedContextDigest: context.preparedContextDigest,
    report: candidate,
    attempt: 1,
  });
  expect(attemptOne.isError).toBeUndefined();
  expect(attemptOne.structuredContent).toMatchObject({ valid: false, attempt: 1, nextAction: "repair-once" });
  // Exact sorted code set, not a subset check (matches the established pattern in
  // test/e2e-liuyao-bazi-interpretation.test.ts:166-171): this fixture's schema-level defects are
  // pure and known (a forbidden display-only evidence path plus its deliberately forbidden
  // top-level `diagnosisConclusion` field), so any future fixture drift shows up as a test failure
  // instead of being silently absorbed into "well, something's wrong."
  expect(sortedErrorCodes(attemptOne)).toEqual([
    "EVIDENCE_PATH_FORBIDDEN",
    "REPORT_REQUIRED_LIMITATION_MISSING",
    "REPORT_SCHEMA_INVALID",
  ]);
  expect(JSON.stringify(attemptOne)).not.toContain(forbiddenCandidateSentence);

  const attemptTwo = await callTool("validate_interpretation_report", {
    canonicalResult,
    readingContract,
    preparedContextDigest: context.preparedContextDigest,
    report: candidate,
    attempt: 2,
  });
  expect(attemptTwo.isError).toBeUndefined();
  expect(attemptTwo.structuredContent).toMatchObject({ valid: false, attempt: 2, nextAction: "render-facts-only" });
  expect(JSON.stringify(attemptTwo)).not.toContain(forbiddenCandidateSentence);

  const resourceRead = await mcpRequest("resources/read", { uri: REPORT_APP_URI });
  const widget = renderPublishedResource(resourceRead.contents[0].text as string, attemptTwo.structuredContent);

  return {
    attemptOne: attemptOne.structuredContent!,
    validation: attemptTwo.structuredContent!,
    widget,
    forbiddenCandidateSentence,
  };
}

describe("Ziwei interpretation flow (end to end, through the real MCP tools and widget)", () => {
  it("renders only a validated Zhongzhou-school report, honestly empty because prepare_interpretation never fills interpretive content", async () => {
    const flow = await runZiweiInterpretationFlow(approvedAnnualInput("2026"));

    expect(flow.validation.valid).toBe(true);
    expect(flow.validation.nextAction).toBe("render-validated");
    expect(flow.validation.validatedReport).toMatchObject({
      system: "ziwei",
      schoolProfileIds: ["ziwei.school.zhongzhou.v1"],
      structuralDiagnosis: [],
      domainAnalysis: [],
    });

    expect(flow.widget.textContent).toContain("Validated interpretation report");
    expect(flow.widget.textContent).toContain("Basis and limitations");
    expect(flow.widget.textContent).not.toContain("Report unavailable");
    // Real evidence-bearing claim/audit markup (`data-claim-id`, `details[data-evidence-id]`) is
    // exercised end to end in `test/presentation/ziwei-report-widget.test.ts`, against content the
    // widget's own semantic self-check actually accepts. Here, honestly, there is none yet.
    expect(flow.widget.querySelectorAll("[data-claim-id]")).toHaveLength(0);
    expect(flow.widget.querySelectorAll("details[data-evidence-id]")).toHaveLength(0);
    for (const section of ["structural-diagnosis", "domain-analysis", "timeline", "scenarios", "actions"]) {
      expect(flow.widget.querySelector(`[data-section='${section}'] .badge.limit`)?.textContent).toBe("Unavailable");
      expect(flow.widget.querySelectorAll(`[data-section='${section}'] article`)).toHaveLength(0);
    }
    expect(flow.widget.textContent).toMatch(/Method ziwei\.method\.[a-z-]+\.v1 is unavailable\./);
  });

  it("renders facts-only after the second invalid report and never leaks the rejected candidate's claim", async () => {
    const flow = await runZiweiFailedRepairFlow();

    expect(flow.validation.nextAction).toBe("render-facts-only");
    expect(flow.widget.querySelector("[data-section='facts']")).not.toBeNull();
    expect(flow.widget.querySelectorAll("[data-claim-id]")).toHaveLength(0);
    expect(flow.widget.textContent).not.toContain(flow.forbiddenCandidateSentence);
    for (const section of ["structural-diagnosis", "domain-analysis", "timeline", "scenarios", "actions"]) {
      expect(flow.widget.querySelector(`[data-section='${section}']`)).toBeNull();
    }
  });

  it("confirms activation resolved the plan's central claim: Task 7's schema-approved fixture is now blocked only by its own pre-existing uncited-evidence defect", async () => {
    // The direct Ziwei analogue of the Bazi/Liuyao baseline Plan 3 established
    // (test/e2e-liuyao-bazi-interpretation.test.ts's "honestly gates the Bazi natal/domain
    // structural fixture as unavailable" test), now re-run after Task 1 of the integration-release
    // plan activated ziwei.method.global-star-system.v1 and ziwei.method.life-body-axis.v1 (the
    // two methods this fixture's structuralDiagnosis blocks cite). Before that activation, this
    // exact assertion recorded four METHOD_CARD_UNAVAILABLE codes alongside one
    // EVIDENCE_MATERIAL_BLOCK_UNCITED code -- proving activation, not any defect in the content
    // itself, was what blocked this otherwise fully conformant fixture (schema, fact paths,
    // canonical IDs, claim-rule ownership -- see test/plugin/report-conformance.test.ts and
    // test/skills/ziwei-full-capability.test.ts). Now that those two methods are active, every
    // METHOD_CARD_UNAVAILABLE code is gone: the only remaining rejection is the fixture's own,
    // separate, deliberately-included defect -- its domainAnalysis block
    // (claimRuleId ziwei.claim.domain-analysis.v1, itself now active too) cites empty
    // `supportingEvidence` on purpose, since it demonstrates only the target-period contract, not
    // an actual annual finding (see the fixture's own `limitations` text). This is exactly the
    // predicted, confirming outcome, not a new or unexpected failure.
    const canonicalResult = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1991-02-01", birthTime: "19:45", gender: "M" },
    }) as unknown as Record<string, unknown>;
    const readingContract = ziweiFullCapabilityValid.readingContract;
    const preparation = await callTool("prepare_interpretation", { system: "ziwei", canonicalResult, readingContract });
    expect(preparation.isError).toBeUndefined();
    const context = preparation.structuredContent!;

    // Only the digest is overridden to bind against this real prepared context (the fixture's own
    // digest is a synthetic conformance placeholder) -- every other field is the exact bundled
    // fixture, unmodified.
    const candidate = { ...structuredClone(ziweiFullCapabilityValid), calculationDigest: context.calculationDigest };
    const result = await callTool("validate_interpretation_report", {
      canonicalResult,
      readingContract,
      preparedContextDigest: context.preparedContextDigest,
      report: candidate,
      attempt: 1,
    });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toMatchObject({ valid: false, attempt: 1, nextAction: "repair-once" });
    // Exact sorted set, now that global-star-system and life-body-axis are active: only the
    // fixture's own pre-existing EVIDENCE_MATERIAL_BLOCK_UNCITED (its annual domainAnalysis block
    // deliberately cites no evidence yet -- see its centralFinding). Every METHOD_CARD_UNAVAILABLE
    // code this same assertion recorded before Task 1's activation is gone. No claim-ownership,
    // cross-system, or schema defect contributes a single code -- confirming the content is
    // otherwise clean.
    expect(sortedErrorCodes(result)).toEqual(["EVIDENCE_MATERIAL_BLOCK_UNCITED"]);
  });
});
