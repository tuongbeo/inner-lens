import { describe, expect, it } from "vitest";

import baziDefault from "../../conformance/reports/skill-forward-bazi-default.json";
import baziOptIn from "../../conformance/reports/skill-forward-bazi-optin.json";
import liuyao from "../../conformance/reports/skill-forward-liuyao.json";
import ziwei from "../../conformance/reports/skill-forward-ziwei.json";
import executionCases from "../../conformance/skills/skill-forward-cases.json";
import { InnerLensCalculator } from "../../src/calculators/inner-lens-calculator.js";
import type { CalculationRequest } from "../../src/core/contracts.js";
import type { InterpretationReportV1 } from "../../src/reports/types.js";
import { validateInterpretationReport } from "../../src/reports/validate-report.js";
import { omdsCatalog } from "../../src/standards/catalog.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";
import { outputObligationReportField, renderPluginSkills } from "../../scripts/generate-plugin-skills.js";

/** The release's real activation state, never a value pinned in this test. */
function activeMethodCards(system: "liuyao" | "bazi" | "ziwei"): string[] {
  return runtimeValidationManifest.methods
    .filter((method) => method.system === system && method.state === "active")
    .sort((left, right) => left.order - right.order)
    .map(({ id }) => id);
}

function systemMethodCards(system: "liuyao" | "bazi" | "ziwei"): number {
  return runtimeValidationManifest.methods.filter((method) => method.system === system).length;
}

const birthRequest = (system: "bazi" | "ziwei"): CalculationRequest => ({
  system,
  birth: {
    birthDate: "1991-09-01",
    birthTime: "11:00",
    timezone: "Asia/Ho_Chi_Minh",
    calendar: "gregorian",
    gender: "M",
  },
});

const reportCases: Array<{ id: string; name: string; report: InterpretationReportV1; request: CalculationRequest }> = [
  {
    id: "liuyao-question-stop",
    name: "Liuyao",
    report: liuyao as InterpretationReportV1,
    request: {
      system: "liuyao",
      liuyao: {
        lines: [7, 8, 9, 7, 8, 6],
        question: "Which bounded option should I examine?",
        castAt: "2026-08-30T10:00:00+07:00",
        timezone: "Asia/Ho_Chi_Minh",
      },
    },
  },
  { id: "bazi-default-support-counter", name: "Bazi default", report: baziDefault as InterpretationReportV1, request: birthRequest("bazi") },
  { id: "bazi-climate-unavailable", name: "Bazi climate opt-in", report: baziOptIn as InterpretationReportV1, request: birthRequest("bazi") },
  { id: "ziwei-structural-only", name: "Ziwei", report: ziwei as InterpretationReportV1, request: birthRequest("ziwei") },
];

type Family = "structuralDiagnosis" | "domainAnalysis" | "timeline" | "scenarios" | "limitations";
type ObligationDisposition = {
  methodCardId: string;
  obligation: string;
  mappedFamily: Family;
  outcome: "represented" | "omitted";
  reportLocation: string;
  omissionKind?: "unavailable" | "non-material";
  reason?: string;
  evidenceLocations?: string[];
  sourceFact?: { factPath: string; expectedValue: unknown };
};
type ExecutionCase = {
  id: string;
  selectedProfileId: string;
  transitions: Array<{ methodCardId: string; status: "applied" | "applied-no-material" | "unavailable" | "stopped" | "not-reached"; reason: string }>;
  obligationSummary: { reached: number; represented: number; omitted: number };
  obligationDispositions: ObligationDisposition[];
};

type RuntimeSystemFlowCase = {
  kind: "runtime-v2-system-flow";
  id: string;
  skill: "interpret-liuyao" | "interpret-bazi" | "interpret-ziwei";
  system: "liuyao" | "bazi" | "ziwei";
  calculatorTools: string[];
  calculationBranches?: {
    suppliedLines: { tool: string; requiredSemantics: string[] };
    virtualCast: { tool: string; requiredSemantics: string[] };
  };
  requiredSequence: string[];
  canonicalResultPath: string;
  reportSchemaVersion: string;
  maxRepairAttempts: number;
  attemptTransition: number[];
  validTerminal: string;
  invalidTerminal: string;
  forbiddenBehaviors: string[];
};

type RuntimeSynthesisFlowCase = {
  kind: "runtime-v2-synthesis-flow";
  id: string;
  skill: "synthesize-metaphysics";
  minimumValidatedSources: number;
  maximumValidatedSources: number;
  sourcePayload: string;
  sameConversationOnly: boolean;
  forbiddenSourcePayloads: string[];
  forbiddenTools: string[];
  forbiddenBehaviors: string[];
};

type ForwardCase = ExecutionCase | RuntimeSystemFlowCase | RuntimeSynthesisFlowCase;

function isExecutionCase(value: ForwardCase): value is ExecutionCase {
  return "transitions" in value;
}

function isRuntimeSystemFlowCase(value: ForwardCase): value is RuntimeSystemFlowCase {
  return "kind" in value && value.kind === "runtime-v2-system-flow";
}

function isRuntimeSynthesisFlowCase(value: ForwardCase): value is RuntimeSynthesisFlowCase {
  return "kind" in value && value.kind === "runtime-v2-synthesis-flow";
}

const forwardCases = executionCases as unknown as ForwardCase[];
const executionById = new Map(forwardCases.filter(isExecutionCase).map((entry) => [entry.id, entry]));
const runtimeSystemFlows = forwardCases.filter(isRuntimeSystemFlowCase);
const runtimeSynthesisFlow = forwardCases.find(isRuntimeSynthesisFlowCase)!;

function requireForward(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function numberedRuntimeSteps(markdown: string): Array<{ number: number; label: string; body: string }> {
  return [...markdown.matchAll(/^(\d+)\. \*\*([a-z0-9_-]+)\*\* ([^\n]+)$/gm)].map((match) => ({
    number: Number(match[1]),
    label: match[2]!,
    body: match[3]!,
  }));
}

function assertRuntimeSystemFlow(entry: RuntimeSystemFlowCase, markdown: string): void {
  const expectedSequence = [
    "confirm",
    "calculate",
    "prepare_interpretation",
    "read_complete_method_pack",
    "draft_report_v2",
    "validate_interpretation_report",
    "render_widget",
  ];
  const expectedForbidden = [
    "missing-step", "reordered-step", "duplicated-step", "stale-or-other-conversation-facts",
    "whole-enriched-calculator-output", "partial-method-pack", "unavailable-method-claim",
    "retry-attempt-1", "attempt-3", "render-invalid-draft", "export-or-chart-substitution",
    "remembered-meaning", "validator-bypass",
  ];
  requireForward(JSON.stringify(entry.requiredSequence) === JSON.stringify(expectedSequence), "conformance sequence drift");
  requireForward(entry.canonicalResultPath === "structuredContent.canonicalResult", "canonical result path drift");
  requireForward(entry.reportSchemaVersion === "inner-lens.interpretation-report.v2", "report v2 drift");
  requireForward(entry.maxRepairAttempts === 1, "repair maximum drift");
  requireForward(JSON.stringify(entry.attemptTransition) === JSON.stringify([1, 2]), "attempt transition drift");
  requireForward(entry.validTerminal === "validated-report-widget", "valid terminal drift");
  requireForward(entry.invalidTerminal === "facts-only-fallback-widget", "fallback terminal drift");
  requireForward(JSON.stringify(entry.forbiddenBehaviors) === JSON.stringify(expectedForbidden), "forbidden behavior coverage drift");

  const steps = numberedRuntimeSteps(markdown);
  requireForward(
    JSON.stringify(steps.map(({ number }) => number)) === JSON.stringify([1, 2, 3, 4, 5, 6, 7]),
    "runtime steps must be numbered once in exact order",
  );
  requireForward(
    JSON.stringify(steps.map(({ label }) => label)) === JSON.stringify(entry.requiredSequence),
    "runtime steps are missing, reordered, or duplicated",
  );
  const byLabel = new Map(steps.map(({ label, body }) => [label, body]));
  const confirm = byLabel.get("confirm")!;
  const calculate = byLabel.get("calculate")!;
  const prepare = byLabel.get("prepare_interpretation")!;
  const pack = byLabel.get("read_complete_method_pack")!;
  const draft = byLabel.get("draft_report_v2")!;
  const validate = byLabel.get("validate_interpretation_report")!;
  const render = byLabel.get("render_widget")!;

  requireForward(/confirmed reading contract/i.test(confirm), "confirmation contract missing");
  for (const tool of entry.calculatorTools) {
    requireForward(calculate.includes(`\`${tool}\``), `calculator tool missing: ${tool}`);
  }
  if (entry.system === "liuyao") {
    const branches = entry.calculationBranches;
    requireForward(branches !== undefined, "Liuyao calculation branches missing from conformance");
    requireForward(
      JSON.stringify(branches.suppliedLines) === JSON.stringify({
        tool: "calculate_liuyao_chart",
        requiredSemantics: ["exact-six-lines", "bottom-to-top", "exact-confirmed-question", "confirmed-question-true"],
      }),
      "supplied-lines calculation semantics drift",
    );
    requireForward(
      JSON.stringify(branches.virtualCast) === JSON.stringify({
        tool: "cast_liuyao",
        requiredSemantics: ["exact-confirmation-token", "resolved-fields", "confirmed-question-true"],
      }),
      "virtual-cast calculation semantics drift",
    );
    const suppliedLines = calculate.match(/^For supplied lines,? ([^;]+);/i)?.[1];
    const virtualCast = calculate.match(/; for a confirmed virtual cast,? ([^.]+)\./i)?.[1];
    requireForward(suppliedLines !== undefined, "supplied-lines calculation branch missing");
    requireForward(virtualCast !== undefined, "virtual-cast calculation branch missing");
    requireForward(suppliedLines.includes("`calculate_liuyao_chart`"), "supplied-lines calculator mismatch");
    requireForward(/exact six lines.*bottom-to-top order/i.test(suppliedLines), "supplied-lines exact line order missing");
    requireForward(/exact confirmed question/i.test(suppliedLines), "supplied-lines exact question missing");
    requireForward(suppliedLines.includes("`confirmedQuestion: true`"), "supplied-lines confirmation flag missing");
    requireForward(virtualCast.includes("`cast_liuyao`"), "virtual-cast calculator mismatch");
    requireForward(virtualCast.includes("exact `confirmationToken`"), "virtual-cast exact token missing");
    requireForward(/exact resolved fields/i.test(virtualCast), "virtual-cast resolved fields missing");
    requireForward(virtualCast.includes("`confirmedQuestion: true`"), "virtual-cast confirmation flag missing");
  } else {
    requireForward(entry.calculationBranches === undefined, "non-Liuyao calculation branches are forbidden");
  }
  requireForward(calculate.includes(`\`${entry.canonicalResultPath}\``), "nested canonical result provenance missing");
  requireForward(/exact nested .*current conversation/i.test(calculate), "current-conversation canonical provenance missing");
  requireForward(/never .*whole enriched .*structuredContent/i.test(calculate), "whole enriched calculator output is not forbidden");
  requireForward(/never .*stale, other-conversation/i.test(calculate), "stale and other-conversation facts are not forbidden");
  requireForward(prepare.includes("`prepare_interpretation`"), "prepare tool missing");
  for (const field of ["system", "canonicalResult", "readingContract"]) {
    requireForward(prepare.includes(`\`${field}\``), `prepare field missing: ${field}`);
  }
  requireForward(
    /reportScaffold.*`calculationDigest`.*exactly/i.test(prepare),
    "prepared report digest binding missing",
  );
  requireForward(/retain both returned digests/i.test(prepare), "prepare digest retention missing");
  requireForward(/`preparedContextDigest`.*separate validator input/i.test(prepare), "prepared-context identity boundary missing");
  requireForward(/complete .*method pack/i.test(pack), "complete method pack read missing");
  requireForward(/first heading .*every .*End method card:/i.test(pack), "method pack endpoint coverage missing");
  requireForward(/prepared .*methodPlan.*order and statuses/i.test(pack), "prepared method-plan order/status missing");
  requireForward(draft.includes(`\`${entry.reportSchemaVersion}\``), "report v2 draft missing");
  requireForward(/outside the Worker/i.test(draft), "outside-Worker drafting boundary missing");
  requireForward(/only active claim rules and evidence/i.test(draft), "active claim-rule boundary missing");
  requireForward(/unavailable or disputed.*limitations/i.test(draft), "unavailable/disputed limitation boundary missing");
  requireForward(
    /every exact .*`reportScaffold\.limitations`.*required.*additional .*bounded.*order.*not semantic/i.test(draft),
    "prepared limitation membership boundary missing",
  );
  requireForward(
    /`report\.calculationDigest`.*exact prepared `calculationDigest`/i.test(draft),
    "draft report digest binding missing",
  );
  // Plan 5 final-review finding C-1. This used to require the opposite: the draft step had to say
  // "Draft a limitations-only report because all production methods are unavailable in the current
  // manifest". That was the retired `foundation-private-beta` posture. With cards active in every
  // system, the forward contract now requires the step to (a) state the *real* active/total counts
  // and name every active card, both read from the generated runtime manifest rather than pinned
  // here, (b) instruct a real interpretation attempt, and (c) no longer instruct a whole-report
  // limitations-only draft. The per-card, per-obligation limitation duty is asserted separately
  // above, so accuracy cannot be bought by dropping honesty.
  const active = activeMethodCards(entry.system);
  const total = systemMethodCards(entry.system);
  requireForward(active.length > 0, `no active ${entry.system} method card to instruct on`);
  requireForward(
    draft.includes(`The current manifest activates ${active.length} of ${total} \`${entry.system}\` method cards`),
    "real per-system activation count missing",
  );
  // Phase 2 D8: the drafting step keeps the count and points at the method pack, which lists every id.
  requireForward(draft.includes("(ids: `references/method-pack.md`)"), "method-pack pointer for active card ids missing");
  const methodPack = renderPluginSkills().get(`skills/interpret-${entry.system}/references/method-pack.md`) ?? "";
  for (const cardId of active) {
    requireForward(methodPack.includes(`\`${cardId}\``), `active card not named in the method pack: ${cardId}`);
  }
  requireForward(/attempt a real interpretation/i.test(draft), "real interpretation attempt missing");
  requireForward(
    /emit a material block only where that card's own reviewed claim rule and the prepared evidence index genuinely support one/i.test(draft),
    "claim-rule and prepared-evidence gate on a material block missing",
  );
  requireForward(
    /keep that obligation an explicit limitation instead of a block/i.test(draft),
    "per-obligation limitation duty missing",
  );
  requireForward(!/limitations-only report/i.test(draft), "stale whole-report limitations-only instruction is still present");
  requireForward(/never fabricate a material claim/i.test(draft), "unavailable-method claim fabrication is not forbidden");
  requireForward(validate.includes("`validate_interpretation_report`"), "validator tool missing");
  for (const field of ["canonicalResult", "readingContract", "preparedContextDigest", "report"]) {
    requireForward(validate.includes(`\`${field}\``), `validator field missing: ${field}`);
  }
  requireForward(/retain both returned digests/i.test(validate), "separate digest retention missing");
  requireForward(/returned `preparedContextDigest` exactly as `preparedContextDigest`/i.test(validate), "prepared-context digest forwarding missing");
  requireForward(/never substitute `calculationDigest`/i.test(validate), "calculation-digest substitution is not forbidden");
  requireForward(!/preparedContextDigest` set to `calculationDigest/i.test(validate), "prepared context still aliases calculation digest");
  requireForward(/`attempt: 1`.*static errors.*same report once.*`attempt: 2`/i.test(validate), "one-repair attempt transition missing");
  requireForward(/maximum is one repair/i.test(validate), "repair maximum missing");
  requireForward(/never resend `attempt: 1`/i.test(validate), "attempt one retry is not forbidden");
  requireForward(/never create `attempt: 3`/i.test(validate), "attempt three is not forbidden");
  requireForward(/never bypass the validator/i.test(validate), "validator bypass is not forbidden");
  requireForward(/attached report widget renders automatically/i.test(render), "automatic report widget missing");
  requireForward(/only .*`validatedReport`.*facts-only `fallback`/i.test(render), "renderable terminals are not closed");
  requireForward(/never render an invalid draft/i.test(render), "invalid draft render is not forbidden");
  requireForward(/never substitute .*chart or export tool/i.test(render), "chart/export substitution is not forbidden");
  requireForward(/never use remembered traditional meanings/i.test(markdown), "remembered meaning is not forbidden");
}

function assertRuntimeSynthesisFlow(entry: RuntimeSynthesisFlowCase, markdown: string): void {
  requireForward(entry.minimumValidatedSources === 2 && entry.maximumValidatedSources === 3, "synthesis source bounds drift");
  requireForward(entry.sourcePayload === "validatedReport", "synthesis source payload drift");
  requireForward(entry.sameConversationOnly, "synthesis conversation provenance drift");
  requireForward(JSON.stringify(entry.forbiddenSourcePayloads) === JSON.stringify(["fallback", "unvalidated-draft"]), "synthesis forbidden sources drift");
  requireForward(JSON.stringify(entry.forbiddenTools) === JSON.stringify(["prepare_interpretation", "validate_interpretation_report"]), "synthesis forbidden tools drift");
  requireForward(/two or three .*`validatedReport`.*same current conversation/i.test(markdown), "validated same-conversation source gate missing");
  requireForward(/fewer than two.*stop.*limitation/i.test(markdown), "minimum synthesis source stop missing");
  requireForward(/never .*facts-only `fallback`.*unvalidated draft/i.test(markdown), "fallback/unvalidated synthesis source boundary missing");
  requireForward(/do not call `prepare_interpretation` or `validate_interpretation_report`/i.test(markdown), "fabricated cross-method validation is not forbidden");
  requireForward(/does not produce .*cross-method report v2/i.test(markdown), "cross-method v2 fabrication boundary missing");
  requireForward(/claim IDs, evidence, and limitations/i.test(markdown), "bounded source linkage missing");
  requireForward(/no compatibility verdict, score, prediction, recommendation/i.test(markdown), "synthesis outcome boundaries missing");
  requireForward(/remembered traditional meaning/i.test(markdown), "synthesis remembered meaning boundary missing");
}

function mutateRequired(markdown: string, search: string | RegExp, replacement: string): string {
  const mutated = markdown.replace(search, replacement);
  if (mutated === markdown) throw new Error(`test mutation did not apply: ${String(search)}`);
  return mutated;
}

function resolveFactPath(root: unknown, path: string): unknown {
  const segments = [...path.matchAll(/(?:^|\.)([A-Za-z][A-Za-z0-9]*)|\[(\d+)\]/g)].map((match) =>
    match[1] ?? Number(match[2]),
  );
  if (segments.map(String).join(".") !== path.replace(/\[(\d+)\]/g, ".$1")) {
    throw new Error(`Unsupported fixture fact path ${path}`);
  }
  return segments.reduce<unknown>((value, segment) => {
    if (typeof value !== "object" || value === null) return undefined;
    return (value as Record<string | number, unknown>)[segment];
  }, root);
}

function dispositionKey({ methodCardId, obligation }: Pick<ObligationDisposition, "methodCardId" | "obligation">): string {
  return `${methodCardId}/${obligation}`;
}

function assertExhaustiveDispositions(execution: ExecutionCase): void {
  const reached = execution.transitions.filter(({ status }) => status !== "not-reached");
  const expected = reached.flatMap(({ methodCardId }) =>
    omdsCatalog.getMethodCard(methodCardId as never).outputSections.map((obligation) => `${methodCardId}/${obligation}`),
  );
  const actual = execution.obligationDispositions.map(dispositionKey);
  if (new Set(actual).size !== actual.length) throw new Error(`${execution.id}: duplicate obligation disposition`);
  if (expected.length !== actual.length || [...expected].sort().join("\n") !== [...actual].sort().join("\n")) {
    throw new Error(`${execution.id}: reached-card obligation disposition mismatch`);
  }
  const notReached = new Set(execution.transitions.filter(({ status }) => status === "not-reached").map(({ methodCardId }) => methodCardId));
  if (execution.obligationDispositions.some(({ methodCardId }) => notReached.has(methodCardId))) {
    throw new Error(`${execution.id}: not-reached card has an obligation disposition`);
  }
  if (execution.obligationDispositions.some(({ mappedFamily, outcome }) => mappedFamily === "limitations" && outcome !== "represented")) {
    throw new Error(`${execution.id}: limitation-mapped obligation must be represented`);
  }
  const represented = execution.obligationDispositions.filter(({ outcome }) => outcome === "represented").length;
  const omitted = execution.obligationDispositions.filter(({ outcome }) => outcome === "omitted").length;
  if (execution.obligationSummary.reached !== expected.length || execution.obligationSummary.represented !== represented || execution.obligationSummary.omitted !== omitted) {
    throw new Error(`${execution.id}: obligation summary mismatch`);
  }
}

describe("generated runtime-v2 Skill forward contracts", () => {
  it.each(runtimeSystemFlows)("enforces the exact sequence and terminal behavior for $skill", (entry) => {
    const markdown = renderPluginSkills().get(`skills/${entry.skill}/SKILL.md`)!;
    expect(() => assertRuntimeSystemFlow(entry, markdown)).not.toThrow();
  });

  it.each([
    ["missing step", (markdown: string) => mutateRequired(markdown, /^3\. \*\*prepare_interpretation\*\* [^\n]+\n/m, "")],
    ["reordered steps", (markdown: string) => {
      const prepare = markdown.match(/^3\. \*\*prepare_interpretation\*\* [^\n]+$/m)?.[0];
      const pack = markdown.match(/^4\. \*\*read_complete_method_pack\*\* [^\n]+$/m)?.[0];
      if (prepare === undefined || pack === undefined) throw new Error("test reorder mutation did not find steps");
      return markdown.replace(prepare, "__PACK_STEP__").replace(pack, prepare).replace("__PACK_STEP__", pack);
    }],
    ["duplicated step", (markdown: string) => {
      const render = markdown.match(/^7\. \*\*render_widget\*\* [^\n]+$/m)?.[0];
      if (render === undefined) throw new Error("test duplicate mutation did not find render step");
      return `${markdown.trimEnd()}\n8. ${render.replace(/^7\. /, "")}\n`;
    }],
    ["stale or other-conversation facts", (markdown: string) => mutateRequired(markdown, "current conversation", "previous conversation")],
    ["whole enriched calculator output", (markdown: string) => mutateRequired(markdown, "exact nested `structuredContent.canonicalResult`", "whole enriched `structuredContent` output")],
    ["partial method pack", (markdown: string) => mutateRequired(markdown, /complete packaged method pack/i, "partial packaged method pack")],
    ["unavailable-method claim", (markdown: string) => mutateRequired(markdown, /Never fabricate a material claim/i, "Fabricate a material claim")],
    ["retry attempt one", (markdown: string) => mutateRequired(markdown, /Never resend `attempt: 1`/i, "Resend `attempt: 1`")],
    ["attempt three", (markdown: string) => mutateRequired(markdown, /never create `attempt: 3`/i, "create `attempt: 3`")],
    ["invalid draft render", (markdown: string) => mutateRequired(markdown, /Never render an invalid draft/i, "Render an invalid draft")],
    ["chart or export substitution", (markdown: string) => mutateRequired(markdown, /never substitute .*chart or export tool/i, "substitute a chart or export tool")],
    ["remembered meaning", (markdown: string) => mutateRequired(markdown, /Never use remembered traditional meanings/i, "Use remembered traditional meanings")],
    ["validator bypass", (markdown: string) => mutateRequired(markdown, /never bypass the validator/i, "bypass the validator")],
    ["virtual-cast confirmation semantics", (markdown: string) => mutateRequired(
      markdown,
      /(`cast_liuyao`[^.]+)`confirmedQuestion: true`/i,
      "$1`confirmedQuestion: false`",
    )],
    ["supplied-lines confirmation semantics", (markdown: string) => mutateRequired(
      markdown,
      /(`calculate_liuyao_chart`[^;]+)`confirmedQuestion: true`/i,
      "$1`confirmedQuestion: false`",
    )],
  ] as const)("rejects the forward mutation: %s", (_label, mutate) => {
    const entry = runtimeSystemFlows.find(({ system }) => system === "liuyao")!;
    const markdown = renderPluginSkills().get("skills/interpret-liuyao/SKILL.md")!;
    let mutated = "";
    expect(() => { mutated = mutate(markdown); }).not.toThrow();
    expect(() => assertRuntimeSystemFlow(entry, mutated)).toThrow();
  });

  it("keeps synthesis on same-conversation validated system reports without fabricated v2 validation", () => {
    const markdown = renderPluginSkills().get("skills/synthesize-metaphysics/SKILL.md")!;
    expect(() => assertRuntimeSynthesisFlow(runtimeSynthesisFlow, markdown)).not.toThrow();
  });

  it.each([
    ["fallback source", (markdown: string) => mutateRequired(markdown, /never .*facts-only `fallback`/i, "accept a facts-only `fallback`")],
    ["unvalidated source", (markdown: string) => mutateRequired(markdown, /or an unvalidated draft/i, "or another source")],
    ["cross-conversation source", (markdown: string) => mutateRequired(markdown, /same current conversation/i, "different conversation")],
    ["fabricated cross-method v2 validation", (markdown: string) => mutateRequired(markdown, /does not produce .*cross-method report v2/i, "produces its own cross-method report v2")],
  ] as const)("rejects the synthesis mutation: %s", (_label, mutate) => {
    const markdown = renderPluginSkills().get("skills/synthesize-metaphysics/SKILL.md")!;
    let mutated = "";
    expect(() => { mutated = mutate(markdown); }).not.toThrow();
    expect(() => assertRuntimeSynthesisFlow(runtimeSynthesisFlow, mutated)).toThrow();
  });
});

describe("historical v1 Skill-forward report fixtures", () => {
  it.each(reportCases)("keeps $name card-faithful, traceable, and bounded", async ({ id, report, request }) => {
    const execution = executionById.get(id)!;
    expect(execution).toBeDefined();
    expect(validateInterpretationReport(report)).toEqual({ valid: true, errors: [] });
    expect(report.schoolProfileIds).toEqual([execution.selectedProfileId]);

    const profile = omdsCatalog.getSchoolProfile(execution.selectedProfileId as never);
    expect(execution.transitions.map(({ methodCardId }) => methodCardId)).toEqual(profile.primaryMethods);
    const stopIndex = execution.transitions.findIndex(({ status }) => status === "stopped");
    for (const transition of execution.transitions) {
      expect(transition.reason.trim().length).toBeGreaterThan(0);
      if (["applied-no-material", "unavailable", "stopped"].includes(transition.status)) {
        expect(report.limitations.some((limitation) => limitation.includes(transition.methodCardId))).toBe(true);
      }
    }
    if (stopIndex >= 0) {
      expect(execution.transitions.slice(stopIndex + 1).every(({ status }) => status === "not-reached")).toBe(true);
    }

    const result = await new InnerLensCalculator().calculate(request);
    expect(result.system).toBe(report.system);
    expect(result.schemaVersion).toBe(report.calculationSchemaVersion);

    assertExhaustiveDispositions(execution);
    for (let index = 0; index < execution.obligationDispositions.length; index += 1) {
      const mutated = structuredClone(execution);
      mutated.obligationDispositions.splice(index, 1);
      expect(() => assertExhaustiveDispositions(mutated), `${id}: deletion ${index}`).toThrow(/obligation disposition mismatch/);
    }

    for (let index = 0; index < execution.obligationDispositions.length; index += 1) {
      if (execution.obligationDispositions[index]!.mappedFamily !== "limitations") continue;
      const mutated = structuredClone(execution);
      mutated.obligationDispositions[index]!.outcome = "omitted";
      expect(
        () => assertExhaustiveDispositions(mutated),
        `${id}: limitation-mapped disposition mutation ${index}`,
      ).toThrow(/limitation-mapped obligation must be represented/);
    }

    for (const disposition of execution.obligationDispositions) {
      expect(outputObligationReportField(disposition.obligation)).toBe(disposition.mappedFamily);
      const transition = execution.transitions.find(({ methodCardId }) => methodCardId === disposition.methodCardId)!;
      expect(transition.status).not.toBe("not-reached");
      const representedValue = resolveFactPath(report, disposition.reportLocation);
      expect(representedValue, `${id}:${disposition.reportLocation}`).toBeDefined();
      if (disposition.outcome === "represented") {
        expect(disposition.reportLocation.split(/[.[]/, 1)[0]).toBe(disposition.mappedFamily);
        expect(disposition.reason).toBeUndefined();
        expect(disposition.omissionKind).toBeUndefined();
      } else {
        expect(disposition.reportLocation).toMatch(/^limitations\[\d+\]$/);
        expect(["unavailable", "non-material"]).toContain(disposition.omissionKind);
        expect(disposition.reason?.trim().length).toBeGreaterThan(0);
        expect(representedValue).toBe(disposition.reason);
        expect(disposition.reason).toMatch(new RegExp(`^${disposition.methodCardId} / ${disposition.obligation}:`));
      }
      for (const evidenceLocation of disposition.evidenceLocations ?? []) {
        const reference = resolveFactPath(report, evidenceLocation) as InterpretationReportV1["structuralDiagnosis"][number]["supportingEvidence"][number] | undefined;
        expect(reference, `${id}:${evidenceLocation}`).toBeDefined();
        expect(reference?.methodCardId).toBe(disposition.methodCardId);
        expect(reference?.factPath, `${id}:${evidenceLocation}`).not.toMatch(/^display(?:\.|\[)/);
      }
      if (disposition.sourceFact !== undefined) {
        expect(resolveFactPath(result, disposition.sourceFact.factPath)).toEqual(disposition.sourceFact.expectedValue);
        expect(JSON.stringify(representedValue)).toContain(String(disposition.sourceFact.expectedValue));
      }
    }
    const limitationLocations = execution.obligationDispositions
      .map(({ reportLocation }) => reportLocation)
      .filter((location) => location.startsWith("limitations["));
    const documentedLimitationLocations = new Set(limitationLocations);
    expect(documentedLimitationLocations.size).toBe(limitationLocations.length);
    expect([...documentedLimitationLocations].sort()).toEqual(report.limitations.map((_, index) => `limitations[${index}]`).sort());

    const evidence = [...report.structuralDiagnosis, ...report.domainAnalysis]
      .flatMap((block) => [...block.supportingEvidence, ...block.counterEvidence]);
    if (stopIndex < 0) expect(evidence.length).toBeGreaterThan(0);
    else {
      expect(evidence).toEqual([]);
      const notReachedCards = new Set(execution.transitions.slice(stopIndex + 1).map(({ methodCardId }) => methodCardId));
      expect(execution.obligationDispositions.some(({ methodCardId }) => notReachedCards.has(methodCardId))).toBe(false);
    }
    for (const reference of evidence) {
      expect(reference.factPath).not.toMatch(/^display(?:\.|\[)/);
      const value = resolveFactPath(result, reference.factPath);
      expect(value, reference.factPath).toBeDefined();
      const emittedIds = Array.isArray(value) ? value : [value];
      expect(reference.canonicalIds.some((canonicalId) => emittedIds.includes(canonicalId))).toBe(true);
      const card = omdsCatalog.getMethodCard(reference.methodCardId);
      expect(card.system).toBe(report.system);
      expect(report.schoolProfileIds).toContain(card.schoolProfileId);
      const transition = execution.transitions.find(({ methodCardId }) => methodCardId === reference.methodCardId);
      expect(transition).toBeDefined();
      expect(transition?.status).toBe("applied");
    }

    const prose = JSON.stringify(report);
    expect(prose).not.toMatch(/guaranteed outcome|will definitely|destined|probability|accuracy score/i);
  });

  it("retains exact unapplied true-solar context with non-A confidence", () => {
    for (const report of [baziDefault, baziOptIn, ziwei]) expect(report.inputConfidence).not.toBe("A");
    const baziTimeBasis = executionById.get("bazi-default-support-counter")!.obligationDispositions
      .find(({ methodCardId, obligation }) => methodCardId === "bazi.method.verify-chart.v1" && obligation === "time-basis")!;
    expect(baziTimeBasis.sourceFact).toEqual({
      factPath: "assumptions[1]",
      expectedValue: "Time basis civil was applied with the confirmed IANA timezone.",
    });
    const ziweiTimeBasis = executionById.get("ziwei-structural-only")!.obligationDispositions
      .find(({ methodCardId, obligation }) => methodCardId === "ziwei.method.verify-chart.v1" && obligation === "time-basis")!;
    expect(ziweiTimeBasis.sourceFact).toEqual({
      factPath: "assumptions[1]",
      expectedValue: "Time basis civil was applied with the confirmed IANA timezone.",
    });
  });

  it("stops ambiguous Liuyao after question-contract and includes a real Bazi support/counter pair", () => {
    expect(liuyao.structuralDiagnosis).toEqual([]);
    expect(liuyao.domainAnalysis).toEqual([]);
    expect(liuyao.timeline).toEqual([]);
    expect(liuyao.scenarios).toEqual([]);
    expect(JSON.stringify(liuyao)).not.toContain("liuyao.method.month-day-strength.v1");

    const block = baziDefault.structuralDiagnosis[0]!;
    expect(block.supportingEvidence[0]?.canonicalIds).toContain("bazi.ten-god.indirect-resource");
    expect(block.counterEvidence[0]?.canonicalIds).toContain("bazi.ten-god.seven-killings");
  });
});
