import { createHash } from "node:crypto";

import { describe, expect, it } from "vitest";

import baziReportV2 from "../../conformance/reports/valid-bazi-report-v2.json";
import liuyaoReportV2 from "../../conformance/reports/valid-liuyao-report-v2.json";
import ziweiFullCapabilityValid from "../../conformance/reports/ziwei-full-capability.valid.json";
import ziweiUnsupportedClaimInvalid from "../../conformance/reports/ziwei-unsupported-claim.invalid.json";
import releaseMatrix from "../../conformance/release/full-release-matrix.json";
import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";
import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";
import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import { renderInterpretationReport } from "../../src/presentation/report-renderer.js";
import { loadReleaseBundle } from "../../src/release/release-bundle.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";
import { calculateBaziTemporalProfileTool } from "../../src/tools/bazi-temporal.js";
import { interpretationValidationResultSchema } from "../../src/tools/validate-interpretation-report.js";
import worker from "../../src/index.js";

/**
 * Task 5 (Plan 5, Inner Lens integration and production release): the deterministic, bounded
 * full-release conformance matrix. Every case in `conformance/release/full-release-matrix.json` is
 * driven through the *real* runtime pipeline this release ships -- the same calculators, the same
 * `prepare_interpretation`/`validate_interpretation_report` MCP tools (over the real transport,
 * matching the established pattern in `test/e2e-liuyao-bazi-interpretation.test.ts` and
 * `test/e2e/ziwei-interpretation-flow.test.ts`), the real `buildCrossMethodEvidenceView` (Task 2),
 * and the real `renderInterpretationReport` (Task 3) -- never a second, parallel simulation of any
 * of them. Fixed inputs and content digests only: no sampled outputs, no model scoring, no semantic
 * similarity, no statistical evaluation.
 */

type JsonRecord = Record<string, unknown>;
type ToolResult = {
  content: Array<{ type: string; text: string }>;
  isError?: boolean;
  structuredContent?: JsonRecord;
};

interface MatrixCase {
  id: string;
  system: "liuyao" | "bazi" | "ziwei" | "cross-method";
  caseType: string;
  expectedMode: string;
  description: string;
  fixtureDigest: string;
  expectedErrorCodes?: string[];
  expectedErrorCodesContains?: string[];
  input: JsonRecord;
}

const cases = releaseMatrix.cases as unknown as MatrixCase[];

// -- fixtureDigest self-consistency -----------------------------------------------------------
// Matches `src/release/release-bundle.ts`'s own `stableStringify`/`stableSha256` convention: a
// key-order-independent digest of each case's own `input`. This is a drift check on the matrix
// file itself (an edited `input` with a stale `fixtureDigest` fails here), not a content-addressed
// lookup into anything external.

function sortKeysForDigest(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeysForDigest);
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value as JsonRecord)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => [key, sortKeysForDigest(child)]),
  );
}

function fixtureDigest(value: unknown): string {
  return `sha256:${createHash("sha256").update(JSON.stringify(sortKeysForDigest(value))).digest("hex")}`;
}

let requestId = 900;

async function mcpRequest(method: string, params: JsonRecord): Promise<JsonRecord> {
  const response = await worker.fetch(new Request("https://inner-lens.test/mcp", {
    method: "POST",
    headers: {
      accept: "application/json, text/event-stream",
      "content-type": "application/json",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: requestId++, method, params }),
  }), {} as never, {} as never);

  expect(response.status).toBe(200);
  const payload = JSON.parse((await response.text()).replace(/^event: message\ndata: /u, ""));
  expect(payload.error).toBeUndefined();
  return payload.result as JsonRecord;
}

async function callTool(name: string, args: JsonRecord): Promise<ToolResult> {
  return mcpRequest("tools/call", { name, arguments: args }) as Promise<ToolResult>;
}

function errorCodes(result: ToolResult): string[] {
  return ((result.structuredContent?.errors as JsonRecord[] | undefined) ?? []).map(
    (error) => error.code as string,
  );
}

// -- natal / question success (every system's own supported natal analogue) ------------------

interface NatalInput {
  lines?: number[];
  question?: string;
  castAt?: string;
  timezone?: string;
  birthDate?: string;
  birthTime?: string;
  gender?: "M" | "F";
  schoolProfileId: string;
  domains: string[];
  targetPeriod: unknown;
}

async function natalCanonicalResult(system: MatrixCase["system"], input: NatalInput): Promise<JsonRecord> {
  if (system === "liuyao") {
    return new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: { lines: input.lines!, question: input.question!, castAt: input.castAt!, timezone: input.timezone! },
    }) as unknown as Promise<JsonRecord>;
  }
  const birth = { birthDate: input.birthDate!, birthTime: input.birthTime!, gender: input.gender! };
  return system === "bazi"
    ? new BaziCalculator().calculate({ system: "bazi", birth }) as unknown as Promise<JsonRecord>
    : new ZiweiCalculator().calculate({ system: "ziwei", birth }) as unknown as Promise<JsonRecord>;
}

async function runNatalReport(entry: MatrixCase): Promise<void> {
  const input = entry.input as unknown as NatalInput;
  const canonicalResult = await natalCanonicalResult(entry.system, input);
  const readingContract = {
    requestType: entry.system === "liuyao" ? "question" : "natal",
    domains: input.domains,
    targetPeriod: input.targetPeriod,
    language: "en",
    schoolProfileId: input.schoolProfileId,
  };
  const preparation = await callTool("prepare_interpretation", { system: entry.system, canonicalResult, readingContract });
  expect(preparation.isError).toBeUndefined();
  const context = preparation.structuredContent!;
  const validation = await callTool("validate_interpretation_report", {
    canonicalResult,
    readingContract,
    preparedContextDigest: context.preparedContextDigest,
    report: context.reportScaffold,
    attempt: 1,
  });
  expect(validation.isError).toBeUndefined();
  expect(validation.structuredContent).toMatchObject({ valid: true, nextAction: "render-validated" });
}

// -- content-bearing success (Task 6 finding M-12: the positive path activation exists for) ----
//
// Every other `validated-report` case in this matrix validates the *empty* prepared scaffold,
// which proves the pipeline accepts an honest limitations-only report but never proves any of the
// 15 activated claim rules can carry real content. These cases close that gap, one per system.
//
// The material block's prose, claim identity, section, and the two fact paths it cites are all
// fixed inputs in `conformance/release/full-release-matrix.json` (covered by `fixtureDigest`).
// Everything machine-checkable about the evidence -- `evidenceId`, `canonicalIds`, `provenanceRef`,
// `temporalLayer` -- is resolved from the *authoritative* freshly prepared context rather than
// hard-coded, so a case cannot drift into asserting a stale fact identity: if the calculator's
// canonical output or the evidence index changes, the lookup fails loudly instead of silently
// validating a fabricated reference.

interface ContentBearingClaimInput {
  section: "structuralDiagnosis" | "domainAnalysis";
  claimId: string;
  claimRuleId: string;
  methodCardId: string;
  domain: string;
  supportingFactPath: string;
  counterFactPath: string;
  centralFinding: string;
  mechanism: string;
  favorableExpression: string;
  adverseExpression: string;
  activationConditions: string[];
  observableSignals: string[];
  limitations: string[];
}

type ContentBearingInput = NatalInput & { claim: ContentBearingClaimInput };

interface PreparedContextEvidence {
  evidenceId: string;
  factPath: string;
  canonicalIds: string[];
  provenanceRef: string;
}

function contentBearingEvidenceRef(
  context: JsonRecord,
  claim: ContentBearingClaimInput,
  factPath: string,
): JsonRecord {
  const evidenceIndex = context.evidenceIndex as PreparedContextEvidence[];
  const occurrence = evidenceIndex.find((entry) => entry.factPath === factPath);
  expect(occurrence, `no canonical evidence occurrence at ${factPath}`).toBeDefined();
  const plan = (context.methodPlan as Array<{ methodCardId: string; temporalLayer: string }>)
    .find((entry) => entry.methodCardId === claim.methodCardId);
  expect(plan, `${claim.methodCardId} is not in the prepared method plan`).toBeDefined();
  return {
    evidenceId: occurrence!.evidenceId,
    factPath: occurrence!.factPath,
    canonicalIds: [...occurrence!.canonicalIds],
    methodCardId: claim.methodCardId,
    claimRuleId: claim.claimRuleId,
    temporalLayer: plan!.temporalLayer,
    provenanceRef: occurrence!.provenanceRef,
  };
}

/**
 * Drives one fixed content-bearing case through the real pipeline and returns the validator's own
 * `validatedReport`. Shared by the per-system `content-bearing-report` cases and by the two
 * cross-method cases, so a cross-method source is a *genuinely validated* report from this exact
 * release rather than a hand-written fixture (Plan 5 final-review finding I-5).
 */
async function validatedContentBearingReport(
  system: Exclude<MatrixCase["system"], "cross-method">,
  input: ContentBearingInput,
): Promise<{ validatedReport: JsonRecord; claim: ContentBearingClaimInput; validation: ToolResult }> {
  const { claim } = input;
  const canonicalResult = await natalCanonicalResult(system, input);
  const readingContract = {
    requestType: system === "liuyao" ? "question" : "natal",
    domains: input.domains,
    targetPeriod: input.targetPeriod,
    language: "en",
    schoolProfileId: input.schoolProfileId,
  };
  const preparation = await callTool("prepare_interpretation", { system, canonicalResult, readingContract });
  expect(preparation.isError).toBeUndefined();
  const context = preparation.structuredContent!;

  // The cited method must genuinely be active in the authoritative plan -- otherwise a "positive
  // path" case could pass by citing a card the release never activated.
  const plan = (context.methodPlan as Array<{ methodCardId: string; status: string }>)
    .find(({ methodCardId }) => methodCardId === claim.methodCardId);
  expect(plan?.status).toBe("active");

  const block: JsonRecord = {
    claimId: claim.claimId,
    claimRuleId: claim.claimRuleId,
    domain: claim.domain,
    centralFinding: claim.centralFinding,
    supportingEvidence: [contentBearingEvidenceRef(context, claim, claim.supportingFactPath)],
    counterEvidence: [contentBearingEvidenceRef(context, claim, claim.counterFactPath)],
    mechanism: claim.mechanism,
    favorableExpression: claim.favorableExpression,
    adverseExpression: claim.adverseExpression,
    activationConditions: [...claim.activationConditions],
    observableSignals: [...claim.observableSignals],
    supportLevel: "moderate-support",
    limitations: [...claim.limitations],
  };
  const report = structuredClone(context.reportScaffold) as JsonRecord;
  report[claim.section] = [block];

  const validation = await callTool("validate_interpretation_report", {
    canonicalResult,
    readingContract,
    preparedContextDigest: context.preparedContextDigest,
    report,
    attempt: 1,
  });
  expect(validation.isError).toBeUndefined();
  expect(errorCodes(validation)).toEqual([]);
  expect(validation.structuredContent).toMatchObject({ valid: true, nextAction: "render-validated" });
  return {
    validatedReport: validation.structuredContent!.validatedReport as JsonRecord,
    claim,
    validation,
  };
}

async function runContentBearingReport(entry: MatrixCase): Promise<void> {
  const { validatedReport, claim } = await validatedContentBearingReport(
    entry.system as Exclude<MatrixCase["system"], "cross-method">,
    entry.input as unknown as ContentBearingInput,
  );

  // The validated report really does carry the content, returned verbatim -- not an empty
  // scaffold that happened to validate.
  const validatedBlocks = validatedReport[claim.section] as JsonRecord[];
  expect(validatedBlocks).toHaveLength(1);
  expect(validatedBlocks[0]).toMatchObject({
    claimId: claim.claimId,
    claimRuleId: claim.claimRuleId,
    centralFinding: claim.centralFinding,
  });
  expect((validatedBlocks[0]!.supportingEvidence as JsonRecord[])[0]!.factPath).toBe(claim.supportingFactPath);
  expect((validatedBlocks[0]!.counterEvidence as JsonRecord[])[0]!.factPath).toBe(claim.counterFactPath);
}

// -- supported temporal success (Bazi and Ziwei bind a real temporal result) -------------------

interface TemporalInput {
  birthDate: string;
  birthTime: string;
  gender: "M" | "F";
  timezone: string;
  timeBasis?: "civil" | "local-mean-solar" | "apparent-solar";
  subjectName?: string;
  place?: string;
  schoolProfileId: string;
  domains: string[];
  targetPeriod: { start: string; end: string; granularity: string };
}

async function runBaziTemporalReport(entry: MatrixCase): Promise<void> {
  const input = entry.input as unknown as TemporalInput;
  const canonicalResult = await new BaziCalculator().calculate({
    system: "bazi",
    birth: {
      birthDate: input.birthDate,
      birthTime: input.birthTime,
      gender: input.gender,
      timezone: input.timezone,
      timeBasis: input.timeBasis,
    },
  }) as unknown as JsonRecord;
  const temporalTool = await calculateBaziTemporalProfileTool({
    baziProfile: canonicalResult,
    targetPeriod: input.targetPeriod as never,
  });
  expect(temporalTool.isError).toBeUndefined();
  const temporalResult = temporalTool.structuredContent as JsonRecord;
  const readingContract = {
    requestType: "natal",
    domains: input.domains,
    targetPeriod: input.targetPeriod,
    language: "en",
    schoolProfileId: input.schoolProfileId,
  };
  const preparation = await callTool("prepare_interpretation", { system: "bazi", canonicalResult, temporalResult, readingContract });
  expect(preparation.isError).toBeUndefined();
  const context = preparation.structuredContent!;
  const validation = await callTool("validate_interpretation_report", {
    canonicalResult,
    temporalResult,
    readingContract,
    preparedContextDigest: context.preparedContextDigest,
    report: context.reportScaffold,
    attempt: 1,
  });
  expect(validation.isError).toBeUndefined();
  expect(validation.structuredContent).toMatchObject({ valid: true, nextAction: "render-validated" });
}

async function runZiweiTemporalReport(entry: MatrixCase): Promise<void> {
  const input = entry.input as unknown as Required<Pick<TemporalInput, "subjectName" | "place">> & TemporalInput;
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
  const canonicalResult = calculation.structuredContent!.canonicalResult as JsonRecord;

  const temporal = await callTool("calculate_ziwei_temporal_profile", { ziweiProfile: canonicalResult, targetPeriod: input.targetPeriod });
  expect(temporal.isError).toBeUndefined();
  const temporalResult = temporal.structuredContent as JsonRecord;

  const readingContract = {
    requestType: "natal",
    domains: input.domains,
    targetPeriod: input.targetPeriod,
    language: "en",
    schoolProfileId: input.schoolProfileId,
  };
  const preparation = await callTool("prepare_interpretation", { system: "ziwei", canonicalResult, temporalResult, readingContract });
  expect(preparation.isError).toBeUndefined();
  const context = preparation.structuredContent!;
  const validation = await callTool("validate_interpretation_report", {
    canonicalResult,
    temporalResult,
    readingContract,
    preparedContextDigest: context.preparedContextDigest,
    report: context.reportScaffold,
    attempt: 1,
  });
  expect(validation.isError).toBeUndefined();
  expect(validation.structuredContent).toMatchObject({ valid: true, nextAction: "render-validated" });
}

// -- structural defects (Bazi, one deliberate mutation per case) -------------------------------

// Task 6 fix round 2: the Bazi v2 fixture now demonstrates the strength-balancing lens, the one
// Bazi school whose active card has satisfiable prerequisites (see
// test/standards/method-prerequisite-satisfiability.test.ts).
const BAZI_READING_CONTRACT: JsonRecord = {
  requestType: "natal",
  domains: ["career"],
  targetPeriod: null,
  language: "en",
  schoolProfileId: "bazi.school.strength-balancing.v1",
};

async function prepareBaziFixtureContext() {
  const canonicalResult = await new BaziCalculator().calculate({
    system: "bazi",
    birth: { birthDate: "1991-02-01", birthTime: "19:45", gender: "M" },
  }) as unknown as JsonRecord;
  const preparation = await callTool("prepare_interpretation", { system: "bazi", canonicalResult, readingContract: BAZI_READING_CONTRACT });
  expect(preparation.isError).toBeUndefined();
  return { canonicalResult, readingContract: BAZI_READING_CONTRACT, context: preparation.structuredContent! };
}

function candidateFromFixture(fixture: unknown, calculationDigest: unknown): JsonRecord {
  return { ...structuredClone(fixture) as JsonRecord, calculationDigest };
}

async function runStructuralDefect(entry: MatrixCase): Promise<void> {
  const mutation = (entry.input as { mutation: string }).mutation;
  const fixture = await prepareBaziFixtureContext();
  const report = candidateFromFixture(baziReportV2, fixture.context.calculationDigest);
  const block = (report.structuralDiagnosis as JsonRecord[])[0]!;

  if (mutation === "evidence-path-forbidden") {
    block.supportingEvidence = [{ ...(block.supportingEvidence as JsonRecord[])[0]!, factPath: "display.fourPillars.year" }];
  } else if (mutation === "claim-owner-mismatch") {
    block.claimRuleId = "bazi.claim.ten-god-unsourced.v1";
    (block.supportingEvidence as JsonRecord[])[0]!.claimRuleId = "bazi.claim.ten-god-unsourced.v1";
  } else if (mutation === "countercheck-missing") {
    block.counterEvidence = [];
    block.limitations = [];
  } else if (mutation === "school-mismatch") {
    // Direction reversed by Task 6 fix round 2 alongside the fixture's re-pointing: the
    // wrong-profile citation for a strength-balancing report is the ziping-structure card.
    block.claimRuleId = "bazi.claim.ziping-structure-candidates.v1";
    (block.supportingEvidence as JsonRecord[])[0] = {
      ...(block.supportingEvidence as JsonRecord[])[0]!,
      methodCardId: "bazi.method.ziping-structure.v1",
      claimRuleId: "bazi.claim.ziping-structure-candidates.v1",
    };
  } else {
    throw new Error(`Unknown structural-defect mutation: ${mutation}`);
  }

  const validation = await callTool("validate_interpretation_report", {
    canonicalResult: fixture.canonicalResult,
    readingContract: fixture.readingContract,
    preparedContextDigest: fixture.context.preparedContextDigest,
    report,
    attempt: 1,
  });
  expect(validation.isError).toBeUndefined();
  expect(validation.structuredContent).toMatchObject({ valid: false, nextAction: "repair-once" });
  const codes = errorCodes(validation);
  for (const expectedCode of entry.expectedErrorCodesContains ?? []) {
    expect(codes).toContain(expectedCode);
  }
}

// -- first invalid / repair request, then second invalid / facts-only --------------------------

const LIUYAO_READING_CONTRACT: JsonRecord = {
  requestType: "question",
  domains: ["question"],
  targetPeriod: { start: "2026-09-01T10:00:00", end: "2026-09-01T10:00:00", granularity: "casting-moment" },
  language: "en",
  schoolProfileId: "liuyao.school.jingfang-zengshan.v1",
};

const ZIWEI_ANNUAL_READING_CONTRACT: JsonRecord = {
  requestType: "natal",
  domains: ["career"],
  targetPeriod: { start: "2026", end: "2026", granularity: "annual" },
  language: "en",
  schoolProfileId: "ziwei.school.zhongzhou.v1",
};

interface RepairFixture {
  canonicalResult: JsonRecord;
  readingContract: JsonRecord;
  preparedContextDigest: string;
  candidate: JsonRecord;
}

async function loadRepairFixture(fixtureName: string): Promise<RepairFixture> {
  if (fixtureName === "liuyao-v2") {
    const canonicalResult = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: {
        lines: [7, 8, 9, 6, 7, 8],
        question: "What should I consider before this decision?",
        castAt: "2026-09-01T10:00:00+07:00",
        timezone: "Asia/Ho_Chi_Minh",
      },
    }) as unknown as JsonRecord;
    const preparation = await callTool("prepare_interpretation", { system: "liuyao", canonicalResult, readingContract: LIUYAO_READING_CONTRACT });
    expect(preparation.isError).toBeUndefined();
    const context = preparation.structuredContent!;
    return {
      canonicalResult,
      readingContract: LIUYAO_READING_CONTRACT,
      preparedContextDigest: context.preparedContextDigest as string,
      candidate: candidateFromFixture(liuyaoReportV2, context.calculationDigest),
    };
  }
  if (fixtureName === "bazi-v2") {
    const fixture = await prepareBaziFixtureContext();
    return {
      canonicalResult: fixture.canonicalResult,
      readingContract: fixture.readingContract,
      preparedContextDigest: fixture.context.preparedContextDigest as string,
      candidate: candidateFromFixture(baziReportV2, fixture.context.calculationDigest),
    };
  }
  if (fixtureName === "ziwei-unsupported-claim") {
    const canonicalResult = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1991-02-01", birthTime: "19:45", gender: "M" },
    }) as unknown as JsonRecord;
    const preparation = await callTool("prepare_interpretation", { system: "ziwei", canonicalResult, readingContract: ZIWEI_ANNUAL_READING_CONTRACT });
    expect(preparation.isError).toBeUndefined();
    const context = preparation.structuredContent!;
    return {
      canonicalResult,
      readingContract: ZIWEI_ANNUAL_READING_CONTRACT,
      preparedContextDigest: context.preparedContextDigest as string,
      candidate: { ...structuredClone(ziweiUnsupportedClaimInvalid), readingContract: ZIWEI_ANNUAL_READING_CONTRACT },
    };
  }
  throw new Error(`Unknown repair-attempt fixture: ${fixtureName}`);
}

async function runRepairAttempt(entry: MatrixCase): Promise<void> {
  const { fixture, attempt } = entry.input as { fixture: string; attempt: 1 | 2 };
  const loaded = await loadRepairFixture(fixture);
  const validation = await callTool("validate_interpretation_report", {
    canonicalResult: loaded.canonicalResult,
    readingContract: loaded.readingContract,
    preparedContextDigest: loaded.preparedContextDigest,
    report: loaded.candidate,
    attempt,
  });
  expect(validation.isError).toBeUndefined();
  if (attempt === 1) {
    expect(validation.structuredContent).toMatchObject({ valid: false, attempt: 1, nextAction: "repair-once" });
  } else {
    expect(validation.structuredContent).toMatchObject({ valid: false, attempt: 2, nextAction: "render-facts-only" });
    // A rejected candidate must never be re-served through the facts-only fallback.
    expect(JSON.stringify(validation.structuredContent)).not.toContain("diagnosisConclusion");
  }
  if (entry.expectedErrorCodes) {
    expect([...errorCodes(validation)].sort()).toEqual([...entry.expectedErrorCodes].sort());
  }
}

// -- unsupported target period (Liuyao must always use casting-moment) -------------------------

async function runUnsupportedTarget(entry: MatrixCase): Promise<void> {
  const input = entry.input as unknown as NatalInput;
  const canonicalResult = await natalCanonicalResult("liuyao", input);
  const readingContract = {
    requestType: "question",
    domains: input.domains,
    targetPeriod: input.targetPeriod,
    language: "en",
    schoolProfileId: input.schoolProfileId,
  };
  const preparation = await callTool("prepare_interpretation", { system: "liuyao", canonicalResult, readingContract });
  expect(preparation.isError).toBe(true);
}

// -- English / Vietnamese rendering (Task 3's real live renderInterpretationReport) -------------

const REPORT_TITLE_BY_LOCALE: Record<"en" | "vi", string> = {
  en: "Validated interpretation report",
  vi: "Báo cáo diễn giải đã xác thực",
};
const AUDIT_LABEL_BY_LOCALE: Record<"en" | "vi", string> = {
  en: "Audit details",
  vi: "Chi tiết kiểm chứng",
};

function validatedZiweiResultForLanguage(language: "en" | "vi") {
  const validatedReport = structuredClone(ziweiFullCapabilityValid) as JsonRecord;
  validatedReport.domainAnalysis = [];
  (validatedReport.readingContract as JsonRecord).language = language;
  return interpretationValidationResultSchema.parse({
    schemaVersion: "omds.interpretation-validation.v1",
    valid: true,
    attempt: 1,
    calculationDigest: validatedReport.calculationDigest,
    errors: [],
    validatedReport,
    nextAction: "render-validated",
  });
}

function runLanguageRendering(entry: MatrixCase): void {
  const language = (entry.input as { language: "en" | "vi" }).language;
  const html = renderInterpretationReport(validatedZiweiResultForLanguage(language), language);
  expect(html).toContain(REPORT_TITLE_BY_LOCALE[language]);
  expect(html).toContain(AUDIT_LABEL_BY_LOCALE[language]);
  const other = language === "en" ? "vi" : "en";
  expect(html).not.toContain(REPORT_TITLE_BY_LOCALE[other]);
}

// -- cross-method overlap / divergence (the real registered get_cross_method_evidence tool) -----
//
// Plan 5 final-review finding I-5. These two cases used to hand-write their source reports
// (`omds.<system>-fixture.v1`, `<system>.school.fixture.v1`, `bazi.claim.fixture-claim.v1`, empty
// evidence arrays) and call the internal `buildCrossMethodEvidenceView` builder directly, and one
// of them cited `bazi.school.ziping-structure.v1` / `bazi.method.ziping-structure.v1` -- a card
// Task 6 reverted to `unavailable`. So the matrix "covered" cross-method synthesis while bypassing
// exactly the boundary Task 2 hardened and Task 6 re-hardened
// (`assertReportIsValidatedShape` in `src/tools/cross-method-overlap.ts`), which would have
// rejected those very fixtures.
//
// Now each source is a genuinely validated report for this release -- produced by driving a fixed
// content-bearing case through the real `prepare_interpretation` -> `validate_interpretation_report`
// pipeline -- and the comparison itself runs through the real registered
// `get_cross_method_evidence` MCP tool over the real transport, exactly as the synthesis Skill
// calls it. Both source definitions live in `conformance/release/full-release-matrix.json` and are
// therefore covered by each case's `fixtureDigest`.

interface CrossMethodInput {
  kind: "overlap" | "divergence";
  domain: string;
  sources: Array<ContentBearingInput & { system: Exclude<MatrixCase["system"], "cross-method"> }>;
}

async function runCrossMethod(entry: MatrixCase): Promise<void> {
  const input = entry.input as unknown as CrossMethodInput;
  expect(input.sources).toHaveLength(2);
  const bundle = loadReleaseBundle();
  const sources: JsonRecord[] = [];
  for (const source of input.sources) {
    // Every cited card must be one this release actually activated; a source citing an
    // `unavailable` card is what the hardened tool boundary exists to refuse.
    const method = runtimeValidationManifest.methods.find(({ id }) => id === source.claim.methodCardId);
    expect(method?.state, `${source.claim.methodCardId} is not active in this release`).toBe("active");
    expect(method?.schoolProfileId).toBe(source.schoolProfileId);
    expect(source.claim.domain).toBe(input.domain);
    expect(source.domains).toContain(input.domain);

    const { validatedReport } = await validatedContentBearingReport(source.system, source);
    sources.push({ report: validatedReport, releaseBundle: structuredClone(bundle) as unknown as JsonRecord });
  }

  const evidence = await callTool("get_cross_method_evidence", { sources });
  expect(evidence.isError, evidence.content[0]?.text).toBeUndefined();
  const view = evidence.structuredContent as unknown as {
    systems: string[];
    sections: Array<{ kind: string; domain: string | null; claims: Array<{ system: string; claimRuleId: string }> }>;
  };
  expect([...view.systems].sort()).toEqual(input.sources.map(({ system }) => system).sort());

  const section = view.sections.find(
    (candidate) => candidate.kind === input.kind && candidate.domain === input.domain,
  );
  expect(section, `no ${input.kind} section for domain ${input.domain}`).toBeDefined();
  expect([...section!.claims].map(({ system }) => system).sort())
    .toEqual(input.sources.map(({ system }) => system).sort());
  expect([...section!.claims].map(({ claimRuleId }) => claimRuleId).sort())
    .toEqual(input.sources.map(({ claim }) => claim.claimRuleId).sort());
  // The standing limitation section is never dropped: overlap must not read as confirmation.
  expect(view.sections.some(({ kind }) => kind === "limitation")).toBe(true);
  // A divergence set must not be collapsed into an overlap, and vice versa.
  const other = input.kind === "overlap" ? "divergence" : "overlap";
  expect(view.sections.some((candidate) => candidate.kind === other && candidate.domain === input.domain)).toBe(false);
}

// -- matrix dispatch and coverage assertions ----------------------------------------------------

describe("full release matrix — coverage", () => {
  it.each(["liuyao", "bazi", "ziwei"] as const)("covers %s success and fail-closed paths", (system) => {
    const systemCases = cases.filter((entry) => entry.system === system);
    expect(systemCases.some(({ expectedMode }) => expectedMode === "validated-report")).toBe(true);
    expect(systemCases.some(({ expectedMode }) => expectedMode === "facts-only")).toBe(true);
    expect(systemCases.every(({ fixtureDigest: digest }) => /^sha256:[0-9a-f]{64}$/.test(digest))).toBe(true);
  });

  /**
   * Task 6 finding M-12. The gate this assertion is: every system this release certifies as
   * having active interpretation methods must carry at least one case that drives *real content*
   * -- a material block owned by an activated claim rule, citing real canonical supporting and
   * counter evidence -- to `valid: true`. Without this, "full-interpretation" is an unverified
   * claim: every other `validated-report` case validates the empty prepared scaffold.
   */
  it.each(["liuyao", "bazi", "ziwei"] as const)(
    "proves %s can drive a content-bearing report to valid: true, not only the empty scaffold",
    (system) => {
      const contentBearing = cases.filter((entry) => (
        entry.system === system
        && entry.caseType === "content-bearing-report"
        && entry.expectedMode === "validated-report"
      ));
      expect(contentBearing.length).toBeGreaterThan(0);
      for (const entry of contentBearing) {
        const claim = (entry.input as unknown as ContentBearingInput).claim;
        expect(claim.supportingFactPath.length).toBeGreaterThan(0);
        expect(claim.counterFactPath.length).toBeGreaterThan(0);
        // The claim rule must be one the release actually activated, owned by the cited card.
        const method = runtimeValidationManifest.methods.find(({ id }) => id === claim.methodCardId);
        expect(method?.state).toBe("active");
        expect(method?.claimRuleIds).toContain(claim.claimRuleId);
      }
    },
  );

  it("pins every case's fixtureDigest to a deterministic hash of its own input", () => {
    for (const entry of cases) {
      expect(entry.fixtureDigest).toBe(fixtureDigest(entry.input));
    }
  });

  it("includes exactly one cross-method overlap case and one divergence case", () => {
    expect(cases.filter((entry) => entry.expectedMode === "cross-method-overlap")).toHaveLength(1);
    expect(cases.filter((entry) => entry.expectedMode === "cross-method-divergence")).toHaveLength(1);
  });

  it("includes an English rendering case and a Vietnamese rendering case", () => {
    const rendering = cases.filter((entry) => entry.caseType === "language-rendering");
    expect(rendering.map((entry) => (entry.input as { language: string }).language).sort()).toEqual(["en", "vi"]);
  });
});

describe("full release matrix — real pipeline execution", () => {
  for (const entry of cases) {
    it(`${entry.id} (${entry.caseType} -> ${entry.expectedMode})`, async () => {
      switch (entry.caseType) {
        case "natal-report":
          await runNatalReport(entry);
          break;
        case "content-bearing-report":
          await runContentBearingReport(entry);
          break;
        case "temporal-report":
          if (entry.system === "bazi") await runBaziTemporalReport(entry);
          else await runZiweiTemporalReport(entry);
          break;
        case "structural-defect":
          await runStructuralDefect(entry);
          break;
        case "repair-attempt":
          await runRepairAttempt(entry);
          break;
        case "unsupported-target":
          await runUnsupportedTarget(entry);
          break;
        case "language-rendering":
          runLanguageRendering(entry);
          break;
        case "cross-method":
          await runCrossMethod(entry);
          break;
        default:
          throw new Error(`Unhandled matrix caseType: ${entry.caseType}`);
      }
    });
  }
});
