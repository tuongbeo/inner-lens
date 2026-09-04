import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";

import worker from "../../src/index.js";
import ziweiUnsupportedClaimInvalid from "../../conformance/reports/ziwei-unsupported-claim.invalid.json";

/**
 * Task 8 (Plan 4, final task): proves the full, real Ziwei interpretation flow --
 * `confirm_birth_details` -> `generate_personal_profile` -> `calculate_ziwei_temporal_profile` ->
 * `prepare_interpretation` -> `validate_interpretation_report` -> the published report widget --
 * over the actual MCP transport, exactly as an integrating client would drive it.
 *
 * Load-bearing honesty note (see task-8-brief.md and this task's own instructions): no Ziwei
 * method's `state` can be `active` while the `foundation-private-beta` release channel holds
 * (`standards/activation/method-activation.yaml`, unchanged by this task). So
 * `prepare_interpretation`'s real `reportScaffold` for a genuine natal Ziwei chart is honestly
 * *empty* -- there is no approved claim to cite yet. The brief's illustrative Step 1 test text
 * ("Bằng chứng", `[data-claim-rule-id]` elements) describes what a report looks like once a school
 * is genuinely active; that text does not exist anywhere in the shipped widget (which uses
 * `data-claim-id` / `details[data-evidence-id]`, and an English/Vietnamese "Audit details" /
 * "Chi tiết kiểm chứng" label -- see `src/presentation/report-app.ts`). This file proves the real
 * flow renders that honest empty state correctly (never fabricating or leaking a claim), and
 * proves the fail-closed repair -> facts-only path for a report that *looks* like real, cited,
 * approved Ziwei content but cites unavailable methods -- reusing Task 7's own adversarial
 * conformance fixture as the rejected candidate, so this exercises a genuine near-miss rather than
 * an obviously-malformed payload.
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
  // Every method stays "unavailable" while the release channel holds -- this is the load-bearing
  // policy this whole plan has upheld task over task, restated here as a live assertion rather
  // than trusted prose.
  expect(context.methodPlan.every(({ status }: { status: string }) => status === "unavailable")).toBe(true);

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
 * fixture (`ziwei-unsupported-claim.invalid.json` -- schema-conformant-looking, evidence-cited,
 * but citing unavailable methods, an unsourced claim rule, a display-only path, and a
 * cross-system/cross-school evidence reference) as the candidate report on both repair attempts,
 * and renders the resulting facts-only fallback.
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
  expect(attemptOne.structuredContent!.errors.length).toBeGreaterThan(0);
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
  it("renders only a validated Zhongzhou-school report, honestly empty while every method stays unavailable", async () => {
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
});
