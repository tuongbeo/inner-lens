import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import baziFixture from "../../conformance/reports/skill-forward-bazi-default.json";
import ziweiFixture from "../../conformance/reports/skill-forward-ziwei.json";
import type { EvidenceRef, InterpretationBlock, InterpretationReportV1, Recommendation, ScenarioBranch } from "../../src/reports/types.js";
import { validateInterpretationReport } from "../../src/reports/validate-report.js";

const skillPath = "skills/synthesize-metaphysics/SKILL.md";
const contractPath = "skills/synthesize-metaphysics/references/synthesis-contract.md";
type PerSystemReport = InterpretationReportV1 & { system: "liuyao" | "bazi" | "ziwei" };
type ComparableRelationship = "convergence" | "complementarity" | "conflict";
type Relationship = ComparableRelationship | "not-comparable";

interface ForwardCase {
  sources: PerSystemReport[];
  relationship: Relationship;
  output: InterpretationReportV1;
}

interface ReportEdits {
  domain: string;
  centralFinding: string;
  conditions: string[];
  recommendations: Recommendation[];
  limitation: string;
}

const bazi = structuredClone(baziFixture) as unknown as PerSystemReport;
const ziwei = structuredClone(ziweiFixture) as unknown as PerSystemReport;

function blocks(report: InterpretationReportV1): InterpretationBlock[] {
  return [...report.structuralDiagnosis, ...report.domainAnalysis];
}

function supportingEvidence(report: InterpretationReportV1): EvidenceRef[] {
  return blocks(report).flatMap((block) => block.supportingEvidence);
}

function counterEvidence(report: InterpretationReportV1): EvidenceRef[] {
  return blocks(report).flatMap((block) => block.counterEvidence);
}

function allEvidence(report: InterpretationReportV1): EvidenceRef[] {
  return blocks(report).flatMap(({ supportingEvidence: support, counterEvidence: counter }) => [...support, ...counter]);
}

function sourceLimitations(report: InterpretationReportV1): string[] {
  return [...report.limitations, ...blocks(report).flatMap((block) => block.limitations)];
}

function sourceRecommendations(report: InterpretationReportV1): Recommendation[] {
  return blocks(report).flatMap((block) => block.recommendations);
}

function sourceConditions(report: InterpretationReportV1): string[] {
  return blocks(report).flatMap((block) => block.activationConditions);
}

function distinctSorted(values: string[]): string[] {
  return [...new Set(values)].sort();
}

function serialized(values: unknown[]): string[] {
  return values.map((value) => JSON.stringify(value));
}

function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase("en-US");
}

function editReport(base: PerSystemReport, edits: ReportEdits): PerSystemReport {
  const report = structuredClone(base);
  report.readingContract.domains = [edits.domain];
  const block = report.structuralDiagnosis[0]!;
  block.domain = edits.domain;
  block.centralFinding = edits.centralFinding;
  block.activationConditions = structuredClone(edits.conditions);
  block.recommendations = structuredClone(edits.recommendations);
  block.limitations = [...block.limitations, edits.limitation];
  return report;
}

function convergenceSources(): PerSystemReport[] {
  const commonClaim = "The cited canonical evidence must remain traceable before extending structural analysis.";
  const commonCondition = "Every cited canonical evidence reference remains present and unchanged.";
  const commonAction: Recommendation = { kind: "verify", text: "Verify every cited canonical evidence reference before extending structural analysis." };
  return [
    editReport(bazi, {
      domain: "source-integrity",
      centralFinding: commonClaim,
      conditions: [commonCondition],
      recommendations: [commonAction],
      limitation: "The mixed Bazi occurrences remain unresolved and cannot become an outcome claim.",
    }),
    editReport(ziwei, {
      domain: "source-integrity",
      centralFinding: commonClaim,
      conditions: [commonCondition],
      recommendations: [commonAction],
      limitation: "The Ziwei co-location remains one overlapping fact and cannot become a personality or outcome claim.",
    }),
  ];
}

function complementaritySources(): PerSystemReport[] {
  return [
    editReport(bazi, {
      domain: "structural-verification",
      centralFinding: bazi.structuralDiagnosis[0]!.centralFinding,
      conditions: ["The cited Bazi support and counter occurrences remain present."],
      recommendations: structuredClone(bazi.structuralDiagnosis[0]!.recommendations),
      limitation: "The Bazi source contributes a mixed support-and-counter aspect only.",
    }),
    editReport(ziwei, {
      domain: "structural-verification",
      centralFinding: ziwei.structuralDiagnosis[0]!.centralFinding,
      conditions: ["The cited Ziwei Life and Body paths remain co-located."],
      recommendations: structuredClone(ziwei.structuralDiagnosis[0]!.recommendations),
      limitation: "The Ziwei source contributes a co-location aspect only, not confirmation of the Bazi finding.",
    }),
  ];
}

const boundedWorkflowAction = "Proceed with the civil-time-only structural comparison before longitude verification.";
const boundedWorkflowCondition = "Longitude and standardLongitude remain unavailable, and both reports retain their declared civil-time calculation basis.";

function exactTimeBasisLimitation(report: PerSystemReport): string {
  return report.limitations.find((limitation) => limitation.includes(" / time-basis:"))!;
}

function conflictSources(): PerSystemReport[] {
  const baziConflict = editReport(bazi, {
    domain: "civil-time-workflow",
    centralFinding: `The Bazi source retains this exact time-basis evidence: ${exactTimeBasisLimitation(bazi)}`,
    conditions: [boundedWorkflowCondition],
    recommendations: [{ kind: "avoid", text: boundedWorkflowAction }],
    limitation: "The Bazi workflow boundary does not alter the deterministic chart or support a metaphysical conclusion.",
  });
  baziConflict.structuralDiagnosis[0]!.mechanism = exactTimeBasisLimitation(bazi);
  const ziweiConflict = editReport(ziwei, {
    domain: "civil-time-workflow",
    centralFinding: `The Ziwei source retains this exact time-basis evidence: ${exactTimeBasisLimitation(ziwei)}`,
    conditions: [boundedWorkflowCondition],
    recommendations: [{ kind: "leverage", text: boundedWorkflowAction }],
    limitation: "The Ziwei workflow boundary does not alter the deterministic chart or support a metaphysical conclusion.",
  });
  ziweiConflict.structuralDiagnosis[0]!.mechanism = exactTimeBasisLimitation(ziwei);
  return [baziConflict, ziweiConflict];
}

function notComparableSources(): PerSystemReport[] {
  return [structuredClone(bazi), structuredClone(ziwei)];
}

function commonDomains(sources: PerSystemReport[]): string[] {
  return sources.map(({ readingContract }) => readingContract.domains)
    .reduce((common, domains) => common.filter((domain) => domains.includes(domain)));
}

function horizonsMatch(sources: PerSystemReport[]): boolean {
  return new Set(sources.map(({ readingContract }) => JSON.stringify(readingContract.timeHorizon))).size === 1;
}

function blocksMatchReadingDomains(sources: PerSystemReport[]): boolean {
  return sources.every((report) => blocks(report).every((block) => report.readingContract.domains.includes(block.domain)));
}

function evidenceWindowsMatch(sources: PerSystemReport[]): boolean {
  const signatures = sources.map((report) => JSON.stringify(distinctSorted(allEvidence(report).map(({ temporalLayer }) => temporalLayer))));
  return new Set(signatures).size === 1;
}

function hasOpposedAction(sources: PerSystemReport[]): boolean {
  if (commonDomains(sources).length === 0 || !horizonsMatch(sources) || !blocksMatchReadingDomains(sources) || !evidenceWindowsMatch(sources)) return false;
  const actionsByReferent = new Map<string, { system: PerSystemReport["system"]; kind: Recommendation["kind"]; conditions: string }[]>();
  for (const report of sources) {
    const conditionSignature = JSON.stringify(sourceConditions(report).map(normalizeText).sort());
    for (const action of sourceRecommendations(report)) {
      const key = normalizeText(action.text);
      const entries = actionsByReferent.get(key) ?? [];
      entries.push({ system: report.system, kind: action.kind, conditions: conditionSignature });
      actionsByReferent.set(key, entries);
    }
  }
  return [...actionsByReferent.values()].some((entries) => {
    const kinds = new Set(entries.map(({ kind }) => kind));
    const conditions = new Set(entries.map(({ conditions }) => conditions));
    const systems = new Set(entries.map(({ system }) => system));
    return systems.size >= 2 && conditions.size === 1 && kinds.has("avoid") && [...kinds].some((kind) => kind !== "avoid");
  });
}

function deriveRelationship(sources: PerSystemReport[]): Relationship {
  if (commonDomains(sources).length === 0 || !horizonsMatch(sources) || !blocksMatchReadingDomains(sources) || !evidenceWindowsMatch(sources)) return "not-comparable";
  if (hasOpposedAction(sources)) return "conflict";
  const findings = new Set(sources.flatMap(blocks).map(({ centralFinding }) => normalizeText(centralFinding)));
  const conditionSets = new Set(sources.map((report) => JSON.stringify(sourceConditions(report).map(normalizeText).sort())));
  if (findings.size === 1 && conditionSets.size === 1) return "convergence";
  const distinctFindings = findings.size === sources.flatMap(blocks).length;
  const compatibleActions = sources.flatMap(sourceRecommendations).every(({ kind }) => kind === "verify");
  return distinctFindings && compatibleActions ? "complementarity" : "not-comparable";
}

function weakestConfidence(sources: PerSystemReport[]): InterpretationReportV1["inputConfidence"] {
  const order = ["A", "B", "C", "D"] as const;
  return order[Math.max(...sources.map(({ inputConfidence }) => order.indexOf(inputConfidence)))]!;
}

function sourceSchemaSummary(sources: PerSystemReport[]): string {
  return `sources: ${distinctSorted(sources.map(({ calculationSchemaVersion }) => calculationSchemaVersion)).join(" | ")}`;
}

function horizonSummary(sources: PerSystemReport[]): string | null {
  if (horizonsMatch(sources)) return sources[0]!.readingContract.timeHorizon;
  const details = [...sources]
    .sort((left, right) => left.system.localeCompare(right.system))
    .map(({ system, readingContract }) => `${system}=${readingContract.timeHorizon ?? "null"}`)
    .join(" | ");
  return `not-comparable: source horizons differ: ${details}`;
}

function sourcePreservationBlocks(sources: PerSystemReport[], family: "structuralDiagnosis" | "domainAnalysis"): InterpretationBlock[] {
  return sources.flatMap((report) => structuredClone(report[family]));
}

function conflictScenarios(sources: PerSystemReport[]): ScenarioBranch[] {
  return sources.flatMap((report, sourceIndex) => sourceRecommendations(report).map((action, actionIndex) => ({
    branch: sourceIndex === 0 ? "base" as const : "adverse" as const,
    triggers: sourceConditions(report),
    signals: [
      `source:${report.system}`,
      ...report.schoolProfileIds.map((school) => `school:${school}`),
      ...distinctSorted([
        ...allEvidence(report).map(({ methodCardId }) => methodCardId),
        ...report.limitations
          .filter((limitation) => limitation.includes(" / time-basis:"))
          .map((limitation) => limitation.split(" / time-basis:")[0]!),
      ]).map((method) => `method-evidence:${method}`),
    ],
    consequence: `${report.system} action ${actionIndex + 1} (${action.kind}): ${action.text}`,
    mitigation: blocks(report)[0]!.limitations.at(-1)!,
  })));
}

function relationshipBlock(relationship: ComparableRelationship, sources: PerSystemReport[]): InterpretationBlock {
  const conflict = relationship === "conflict";
  const centralFinding = relationship === "convergence"
    ? "convergence: the source reports contain the same bounded conditional claim; shared inputs remain dependent."
    : relationship === "complementarity"
      ? "complementarity: the source reports contain different compatible structural aspects; this is not confirmation."
      : "conflict: the source reports attach opposed action kinds to the same explicit bounded workflow action, referent, and activation conditions; neither source wins.";
  return {
    blockId: `synthesis-${relationship}`,
    domain: commonDomains(sources)[0]!,
    centralFinding,
    supportingEvidence: structuredClone(conflict ? supportingEvidence(sources[0]!) : sources.flatMap(supportingEvidence)),
    counterEvidence: structuredClone(conflict
      ? [...counterEvidence(sources[0]!), ...sources.slice(1).flatMap(allEvidence)]
      : sources.flatMap(counterEvidence)),
    mechanism: "The relationship uses only source-report findings, conditions, actions, evidence, and limitations.",
    favorableExpression: "The bounded relationship remains usable only while every source condition remains present.",
    adverseExpression: "Withdraw the relationship when source content or alignment changes.",
    activationConditions: sources.flatMap(sourceConditions),
    observableSignals: sources.map(({ system }) => `The exact ${system} evidence chain remains present.`),
    recommendations: conflict ? [] : structuredClone(sources.flatMap(sourceRecommendations)),
    supportLevel: "moderate-support",
    limitations: [
      ...sources.flatMap((report) => blocks(report).flatMap((block) => block.limitations)),
      relationship === "convergence"
        ? "Shared inputs can correlate source observations; convergence is not independent confirmation."
        : relationship === "complementarity"
          ? "Different compatible aspects add coverage; complementarity is not confirmation."
          : "The unresolved disagreement and exact opposed source actions remain visible without a winner.",
    ],
  };
}

function buildForwardCase(sources: PerSystemReport[]): ForwardCase {
  const relationship = deriveRelationship(sources);
  const comparable = relationship !== "not-comparable";
  return {
    sources,
    relationship,
    output: {
      schemaVersion: "inner-lens.interpretation-report.v1",
      calculationSchemaVersion: sourceSchemaSummary(sources),
      system: "cross-method",
      schoolProfileIds: distinctSorted(sources.flatMap(({ schoolProfileIds }) => schoolProfileIds)) as InterpretationReportV1["schoolProfileIds"],
      inputConfidence: weakestConfidence(sources),
      readingContract: {
        requestType: "cross-method",
        domains: comparable ? distinctSorted(commonDomains(sources)) : distinctSorted(sources.flatMap(({ readingContract }) => readingContract.domains)),
        timeHorizon: comparable ? sources[0]!.readingContract.timeHorizon : horizonSummary(sources),
      },
      structuralDiagnosis: comparable ? [relationshipBlock(relationship, sources)] : sourcePreservationBlocks(sources, "structuralDiagnosis"),
      domainAnalysis: comparable ? [] : sourcePreservationBlocks(sources, "domainAnalysis"),
      timeline: [],
      scenarios: relationship === "conflict" ? conflictScenarios(sources) : [],
      limitations: [
        ...sources.flatMap(sourceLimitations),
        "Shared-input dependency: birth details, user framing, and derived time assumptions are not independent evidence.",
        relationship === "not-comparable"
          ? "not-comparable: source question, domain, window, or source content did not pass the alignment gate; no relationship block is emitted."
          : `Synthesis boundary: ${relationship} is a qualitative relationship label, not an outcome estimate.`,
      ],
    },
  };
}

function validateSourceGate(sources: PerSystemReport[]): void {
  if (sources.length < 2 || sources.length > 3) throw new Error("requires two or three source reports");
  if (new Set(sources.map(({ system }) => system)).size !== sources.length) throw new Error("source systems must be distinct");
  for (const report of sources) {
    if (report.system === ("cross-method" as PerSystemReport["system"])) throw new Error("cross-method recursion");
    const result = validateInterpretationReport(report);
    if (!result.valid) throw new Error(`invalid source report: ${result.errors.join("; ")}`);
  }
}

const prohibitedAggregation = /(?:\bmajority\b|\bvotes?\b|\brank(?:s|ed|ing)?\b|\bweight(?:s|ed|ing)?\b|(?<!no )(?<!without )\bscor(?:e|es|ed|ing)\b|\bprobabilit(?:y|ies)\b|\blikelihoods?\b|\b(?:two|2|three|3)[- ]?(?:of|out of)[- ]?(?:three|3)\b|\ball[- ]three[- ]agree\b|\bboth[- ]systems?[- ](?:agree|vote)\b|\b\d+(?:\.\d+)?\s*(?:%|percent)\b)/i;

function validateForwardCase(forward: ForwardCase): void {
  validateSourceGate(forward.sources);
  const validation = validateInterpretationReport(forward.output);
  if (!validation.valid) throw new Error(`invalid output report: ${validation.errors.join("; ")}`);
  if (forward.output.system !== "cross-method") throw new Error("wrong output system");
  if (forward.output.readingContract.requestType !== "cross-method") throw new Error("request type must be cross-method");
  if (forward.output.inputConfidence !== weakestConfidence(forward.sources)) throw new Error("input confidence is not the weakest source grade");
  if (forward.output.calculationSchemaVersion !== sourceSchemaSummary(forward.sources)) throw new Error("schema summary mismatch");
  const schools = distinctSorted(forward.sources.flatMap(({ schoolProfileIds }) => schoolProfileIds));
  if (JSON.stringify(forward.output.schoolProfileIds) !== JSON.stringify(schools)) throw new Error("school preservation mismatch");
  for (const limitation of forward.sources.flatMap(sourceLimitations)) {
    if (!forward.output.limitations.includes(limitation)) throw new Error("source limitation dropped");
  }
  const outputProse = JSON.stringify(forward.output);
  const aggregationMatch = outputProse.match(prohibitedAggregation);
  if (aggregationMatch) throw new Error(`prohibited aggregation language: ${outputProse.slice(Math.max(0, (aggregationMatch.index ?? 0) - 40), (aggregationMatch.index ?? 0) + aggregationMatch[0].length + 40)}`);
  if (!forward.output.limitations.some((item) => item.startsWith("Shared-input dependency:"))) throw new Error("shared dependency missing");

  const derived = deriveRelationship(forward.sources);
  if (forward.relationship !== derived) throw new Error("relationship does not match source-report content");
  if (derived === "not-comparable") {
    const expectedDomains = distinctSorted(forward.sources.flatMap(({ readingContract }) => readingContract.domains));
    if (JSON.stringify(forward.output.readingContract.domains) !== JSON.stringify(expectedDomains)) throw new Error("source domain union mismatch");
    if (forward.output.readingContract.timeHorizon !== horizonSummary(forward.sources)) throw new Error("not-comparable horizon summary mismatch");
    const expectedStructural = sourcePreservationBlocks(forward.sources, "structuralDiagnosis");
    const expectedDomain = sourcePreservationBlocks(forward.sources, "domainAnalysis");
    if (JSON.stringify(forward.output.structuralDiagnosis) !== JSON.stringify(expectedStructural)
      || JSON.stringify(forward.output.domainAnalysis) !== JSON.stringify(expectedDomain)) {
      throw new Error("not-comparable source blocks or evidence changed");
    }
    const relationshipLabels = blocks(forward.output).flatMap(({ centralFinding }) => centralFinding.match(/\b(?:convergence|complementarity|conflict|not-comparable):/g) ?? []);
    if (relationshipLabels.length > 0) throw new Error("not-comparable emitted a relationship block");
    if (!forward.output.limitations.some((item) => item.startsWith("not-comparable:"))) throw new Error("not-comparable limitation missing");
    return;
  }

  if (JSON.stringify(forward.output.readingContract.domains) !== JSON.stringify(distinctSorted(commonDomains(forward.sources)))) throw new Error("aligned domain mismatch");
  if (forward.output.readingContract.timeHorizon !== forward.sources[0]!.readingContract.timeHorizon) throw new Error("aligned horizon mismatch");
  const block = forward.output.structuralDiagnosis[0]!;
  const labels = block.centralFinding.match(/\b(?:convergence|complementarity|conflict|not-comparable):/g) ?? [];
  if (labels.length !== 1 || labels[0] !== `${derived}:`) throw new Error("exactly one relationship label is required");
  const expectedSupport = derived === "conflict" ? supportingEvidence(forward.sources[0]!) : forward.sources.flatMap(supportingEvidence);
  const expectedCounter = derived === "conflict"
    ? [...counterEvidence(forward.sources[0]!), ...forward.sources.slice(1).flatMap(allEvidence)]
    : forward.sources.flatMap(counterEvidence);
  if (JSON.stringify(serialized(block.supportingEvidence)) !== JSON.stringify(serialized(expectedSupport))
    || JSON.stringify(serialized(block.counterEvidence)) !== JSON.stringify(serialized(expectedCounter))) {
    throw new Error("evidence multiset or per-source chain mismatch");
  }
  if (JSON.stringify(block.activationConditions) !== JSON.stringify(forward.sources.flatMap(sourceConditions))) throw new Error("source conditions changed");
  for (const limitation of forward.sources.flatMap((report) => blocks(report).flatMap((sourceBlock) => sourceBlock.limitations))) {
    if (!block.limitations.includes(limitation)) throw new Error("source safety boundary changed");
  }
  if (derived === "conflict") {
    if (block.recommendations.length > 0) throw new Error("incompatible actions merged");
    if (JSON.stringify(forward.output.scenarios) !== JSON.stringify(conflictScenarios(forward.sources))) throw new Error("source-identifiable conflict branch mismatch");
    if (!block.limitations.some((item) => /unresolved disagreement/i.test(item))) throw new Error("disagreement dropped");
  } else {
    const expectedActions = forward.sources.flatMap(sourceRecommendations);
    if (JSON.stringify(serialized(block.recommendations)) !== JSON.stringify(serialized(expectedActions))) throw new Error("recommendation preservation mismatch");
    if (forward.output.scenarios.length > 0) throw new Error("compatible actions must not become conflict branches");
    if (derived === "complementarity" && !/not confirmation/i.test(block.centralFinding)) throw new Error("complementarity confirmation boundary missing");
  }
}

describe("Plan 2 validated-report synthesis Skill", () => {
  it("is concise, discoverable, and routes to a detailed contract", () => {
    const skill = readFileSync(skillPath, "utf8");
    expect(skill).toMatch(/^---\nname: synthesize-metaphysics\ndescription: .+when .+\n---\n/);
    expect(skill.length).toBeLessThan(4_000);
    expect(skill).toContain("references/synthesis-contract.md");
  });

  it("accepts only same-conversation validatedReport payloads and stops below two", () => {
    const skill = readFileSync(skillPath, "utf8");
    expect(skill).toMatch(/two or three .*`validatedReport`.*same current conversation/i);
    expect(skill).toMatch(/fewer than two.*stop.*limitation/i);
    expect(skill).toMatch(/never .*facts-only `fallback`.*unvalidated draft/i);
    expect(skill).not.toContain("inner-lens.interpretation-report.v1");
  });

  it("does not fabricate a cross-method v2 validation path", () => {
    const skill = readFileSync(skillPath, "utf8");
    const contract = readFileSync(contractPath, "utf8");
    expect(skill).toContain("Do not call `prepare_interpretation` or `validate_interpretation_report`");
    expect(skill).toMatch(/does not produce .*cross-method report v2/i);
    expect(contract).toMatch(/report-v2 contract is system-owned/i);
    expect(contract).toMatch(/Plan 5 owns validated-only cross-method synthesis/i);
    expect(contract).not.toMatch(/system: cross-method|inner-lens\.interpretation-report\.v1/i);
  });

  it("keeps the output to bounded source-linked overlaps and differences", () => {
    const skill = readFileSync(skillPath, "utf8");
    const contract = readFileSync(contractPath, "utf8");
    expect(skill).toMatch(/claim IDs, evidence, and limitations/i);
    expect(skill).toMatch(/no compatibility verdict, score, prediction, recommendation/i);
    expect(contract).toMatch(/overlap|difference/i);
    expect(contract).toMatch(/source claim IDs.*evidence.*limitations/i);
    expect(contract).toMatch(/no new method claim/i);
  });

  it("binds synthesis to reports validated under the same current release bundle", () => {
    const skill = readFileSync(skillPath, "utf8");
    const contract = readFileSync(contractPath, "utf8");
    expect(skill).toMatch(/same exact current release bundle|exact same current release bundle/i);
    expect(skill).toMatch(/never cite raw model prose, an invalid report, or a report validated under a different release bundle/i);
    expect(contract).toMatch(/validated under the exact same current release bundle/i);
    expect(contract).toMatch(/report validated under a different release bundle/i);
  });

  it("routes the comparison itself through a real registered tool, not a bare function name", () => {
    const skill = readFileSync(skillPath, "utf8");
    const contract = readFileSync(contractPath, "utf8");
    expect(skill).toContain("Call the registered `get_cross_method_evidence` tool");
    expect(contract).toContain("`get_cross_method_evidence` tool");
    expect(contract).toMatch(/backed by `buildCrossMethodEvidenceView`/);
  });

  it("labels overlap and divergence without treating shared wording as confirmation", () => {
    const contract = readFileSync(contractPath, "utf8");
    expect(contract).toMatch(/label an identical central finding `overlap` and a differing one `divergence`/i);
    expect(contract).toMatch(/not proof, independent confirmation, or a combined conclusion/i);
    expect(contract).toMatch(/never raises any source claim's own support level/i);
  });
});

describe("historical v1 cross-method fixture validation", () => {
  const cases = [
    ["convergence", convergenceSources],
    ["complementarity", complementaritySources],
    ["conflict", conflictSources],
    ["not-comparable", notComparableSources],
  ] as const;

  it.each(cases)("derives one %s result solely from source report JSON", (expected, factory) => {
    const forward = buildForwardCase(factory());
    expect(forward.relationship).toBe(expected);
    expect(() => validateForwardCase(forward)).not.toThrow();
    expect(validateInterpretationReport(forward.output)).toEqual({ valid: true, errors: [] });
  });

  it("has no semantic sidecar and identical report JSON always derives the same label", () => {
    const source = readFileSync("test/plugin/synthesis-skill.test.ts", "utf8");
    for (const token of ["Source" + "Perspective", "source" + "Id", "proposition" + "Key"]) expect(source.includes(token)).toBe(false);
    const first = convergenceSources();
    const second = structuredClone(first);
    expect(buildForwardCase.length).toBe(1);
    expect(deriveRelationship(first)).toBe(deriveRelationship(second));
  });

  it("changes convergence to conflict when a source-report action becomes opposed", () => {
    const sources = convergenceSources();
    sources[1]!.structuralDiagnosis[0]!.recommendations[0]!.kind = "avoid";
    sources[1]!.structuralDiagnosis[0]!.centralFinding = "The second source report opposes the otherwise identical bounded action.";
    expect(deriveRelationship(sources)).toBe("conflict");
    expect(buildForwardCase(sources).relationship).toBe("conflict");
  });

  it("does not manufacture convergence by renaming the original source domains", () => {
    const sources = notComparableSources();
    for (const report of sources) {
      report.readingContract.domains = ["structural-verification"];
      for (const block of blocks(report)) block.domain = "structural-verification";
    }
    expect(deriveRelationship(sources)).toBe("complementarity");
  });

  it("fails comparability when source-report evidence windows differ", () => {
    const sources = convergenceSources();
    sources[1]!.structuralDiagnosis[0]!.supportingEvidence[0]!.temporalLayer = "year";
    expect(deriveRelationship(sources)).toBe("not-comparable");
  });

  it("uses one explicit bounded workflow action, identical conditions, and exact source time-basis evidence", () => {
    const sources = conflictSources();
    expect(serialized(allEvidence(sources[0]!))).toEqual(serialized(allEvidence(bazi)));
    expect(serialized(allEvidence(sources[1]!))).toEqual(serialized(allEvidence(ziwei)));
    expect(sources.map(sourceConditions)).toEqual([[boundedWorkflowCondition], [boundedWorkflowCondition]]);
    expect(sources[0]!.structuralDiagnosis[0]!.recommendations[0]).toEqual({ kind: "avoid", text: boundedWorkflowAction });
    expect(sources[1]!.structuralDiagnosis[0]!.recommendations[0]).toEqual({ kind: "leverage", text: boundedWorkflowAction });
    expect(sources[0]!.structuralDiagnosis[0]!.mechanism).toBe(exactTimeBasisLimitation(bazi));
    expect(sources[1]!.structuralDiagnosis[0]!.mechanism).toBe(exactTimeBasisLimitation(ziwei));
    const conflictClaimsAndActions = sources.flatMap((report) => blocks(report).flatMap((block) => [block.centralFinding, ...block.recommendations.map(({ text }) => text)]));
    expect(JSON.stringify(conflictClaimsAndActions)).not.toMatch(/personality|outcome claim|shared conclusion|mark.*resolved/i);
  });

  it("does not derive conflict when one source changes only the action referent or activation condition", () => {
    const changedReferent = conflictSources();
    changedReferent[1]!.structuralDiagnosis[0]!.recommendations[0]!.text = "Proceed with a palace-only comparison before longitude verification.";
    expect(deriveRelationship(changedReferent)).toBe("not-comparable");

    const changedCondition = conflictSources();
    changedCondition[1]!.structuralDiagnosis[0]!.activationConditions = ["Longitude is now verified for the Ziwei source only."];
    expect(deriveRelationship(changedCondition)).toBe("not-comparable");
  });

  it("does not derive a cross-source conflict from opposed actions owned by only one report", () => {
    const sources = conflictSources();
    sources[0]!.structuralDiagnosis[0]!.recommendations.push({ kind: "leverage", text: boundedWorkflowAction });
    sources[1]!.structuralDiagnosis[0]!.recommendations[0]!.text = "Proceed with a palace-only comparison before longitude verification.";
    expect(deriveRelationship(sources)).toBe("not-comparable");
  });

  it("rejects recursive, duplicate, or mismatched report systems", () => {
    const recursive = buildForwardCase(convergenceSources());
    (recursive.sources[0] as InterpretationReportV1).system = "cross-method";
    expect(() => validateForwardCase(recursive)).toThrow(/cross-method recursion/);
    const duplicate = buildForwardCase(convergenceSources());
    duplicate.sources[1]!.system = "bazi";
    expect(() => validateForwardCase(duplicate)).toThrow(/source systems must be distinct/);
  });

  it("rejects a material source finding with missing evidence", () => {
    const forward = buildForwardCase(convergenceSources());
    forward.sources[0]!.structuralDiagnosis[0]!.supportingEvidence = [];
    expect(() => validateForwardCase(forward)).toThrow(/invalid source report/);
  });

  it.each(["factPath", "canonicalId"] as const)("rejects a fabricated output %s", (mutation) => {
    const forward = buildForwardCase(complementaritySources());
    const evidence = forward.output.structuralDiagnosis[0]!.supportingEvidence[0]!;
    if (mutation === "factPath") evidence.factPath = "fabricated.path";
    else evidence.canonicalIds = ["bazi.ten-god.direct-wealth" as EvidenceRef["canonicalIds"][number]];
    expect(() => validateForwardCase(forward)).toThrow(/evidence multiset/);
  });

  it("rejects improved confidence, non-cross request type, and schema-summary drift", () => {
    const confidence = buildForwardCase(convergenceSources());
    confidence.output.inputConfidence = "A";
    expect(() => validateForwardCase(confidence)).toThrow(/input confidence/);
    const requestType = buildForwardCase(convergenceSources());
    requestType.output.readingContract.requestType = "natal";
    expect(() => validateForwardCase(requestType)).toThrow(/request type/);
    const schema = buildForwardCase(convergenceSources());
    schema.output.calculationSchemaVersion = "omds.synthetic.v1";
    expect(() => validateForwardCase(schema)).toThrow(/schema summary/);
  });

  it("rejects duplicate evidence substitution and a mixed relationship prefix", () => {
    const evidence = buildForwardCase(complementaritySources());
    const support = evidence.output.structuralDiagnosis[0]!.supportingEvidence;
    support[support.length - 1] = structuredClone(support[0]!);
    expect(() => validateForwardCase(evidence)).toThrow(/evidence multiset/);
    const label = buildForwardCase(convergenceSources());
    label.output.structuralDiagnosis[0]!.centralFinding = "convergence: conflict: mixed labels.";
    expect(() => validateForwardCase(label)).toThrow(/exactly one relationship label/);
  });

  it("rejects fabricated recommendations and changed source conditions or safety", () => {
    const action = buildForwardCase(complementaritySources());
    action.output.structuralDiagnosis[0]!.recommendations = [{ kind: "leverage", text: "A fabricated broader action." }];
    expect(() => validateForwardCase(action)).toThrow(/recommendation preservation/);
    const condition = buildForwardCase(convergenceSources());
    condition.output.structuralDiagnosis[0]!.activationConditions[0] = "A fabricated broader condition.";
    expect(() => validateForwardCase(condition)).toThrow(/source conditions changed/);
    const safety = buildForwardCase(convergenceSources());
    safety.output.structuralDiagnosis[0]!.limitations.shift();
    expect(() => validateForwardCase(safety)).toThrow(/source safety boundary changed/);
  });

  it.each([
    "two-of-three systems align",
    "2 out of 3 systems align",
    "three of three agree",
    "both-systems-vote for this",
    "all-three-agree on this",
    "rank this first",
    "this source is weighted more heavily",
    "compatibility score 95",
    "scoring 95",
    "outcome probability is high",
    "outcome likelihood 0.8",
    "certainty is 80 percent",
  ])("recursively rejects aggregation prose: %s", (prose) => {
    const forward = buildForwardCase(convergenceSources());
    forward.output.structuralDiagnosis[0]!.mechanism = `nested statement: ${prose}`;
    expect(() => validateForwardCase(forward)).toThrow(/prohibited aggregation language/);
  });

  it.each(["probability", "compatibilityScore"])("rejects a numeric %s property", (field) => {
    const forward = buildForwardCase(convergenceSources());
    (forward.output.structuralDiagnosis[0] as unknown as Record<string, unknown>)[field] = 0.75;
    expect(() => validateForwardCase(forward)).toThrow(/invalid output report/);
  });

  it("rejects dropped disagreement, merged conflict action, or changed source branch", () => {
    const disagreement = buildForwardCase(conflictSources());
    disagreement.output.structuralDiagnosis[0]!.limitations = disagreement.output.structuralDiagnosis[0]!.limitations.filter((item) => !/unresolved disagreement/i.test(item));
    expect(() => validateForwardCase(disagreement)).toThrow(/disagreement dropped/);
    const merged = buildForwardCase(conflictSources());
    merged.output.structuralDiagnosis[0]!.recommendations = [{ kind: "verify", text: "Merge the opposed actions." }];
    expect(() => validateForwardCase(merged)).toThrow(/incompatible actions merged/);
    const branch = buildForwardCase(conflictSources());
    branch.output.scenarios[0]!.consequence = "Perform an unowned third action.";
    expect(() => validateForwardCase(branch)).toThrow(/source-identifiable conflict branch/);
    const ownership = buildForwardCase(conflictSources());
    ownership.output.scenarios[0]!.signals = ownership.output.scenarios[0]!.signals.filter((signal) => !signal.startsWith("school:") && !signal.startsWith("method-evidence:"));
    expect(() => validateForwardCase(ownership)).toThrow(/source-identifiable conflict branch/);
  });

  it("preserves not-comparable domains, source blocks, evidence, and a same shared horizon", () => {
    const forward = buildForwardCase(notComparableSources());
    expect(forward.output.readingContract.domains).toEqual(["day-master-evidence", "life-body-structure"]);
    expect(forward.output.readingContract.timeHorizon).toBeNull();
    expect(forward.output.structuralDiagnosis).toEqual(forward.sources.flatMap(({ structuralDiagnosis }) => structuralDiagnosis));
    expect(serialized(allEvidence(forward.output))).toEqual(serialized(forward.sources.flatMap(allEvidence)));
    expect(blocks(forward.output).some(({ centralFinding }) => /^(?:convergence|complementarity|conflict):/.test(centralFinding))).toBe(false);
    expect(() => validateForwardCase(forward)).not.toThrow();
  });

  it("rejects a dropped not-comparable domain or source evidence", () => {
    const domain = buildForwardCase(notComparableSources());
    domain.output.readingContract.domains.pop();
    expect(() => validateForwardCase(domain)).toThrow(/source domain union/);
    const evidence = buildForwardCase(notComparableSources());
    evidence.output.structuralDiagnosis[0]!.supportingEvidence = [];
    expect(() => validateForwardCase(evidence)).toThrow(/invalid output report|source blocks or evidence changed/);
  });

  it("uses and enforces the deterministic mismatched-horizon summary", () => {
    const sources = notComparableSources();
    sources[1]!.readingContract.timeHorizon = "2028";
    const forward = buildForwardCase(sources);
    expect(forward.output.readingContract.timeHorizon).toBe("not-comparable: source horizons differ: bazi=null | ziwei=2028");
    expect(() => validateForwardCase(forward)).not.toThrow();
    forward.output.readingContract.timeHorizon = null;
    expect(() => validateForwardCase(forward)).toThrow(/horizon summary/);
  });

  it("rejects a dropped source school, limitation, or dependency disclosure", () => {
    const school = buildForwardCase(convergenceSources());
    school.output.schoolProfileIds.pop();
    expect(() => validateForwardCase(school)).toThrow(/school preservation/);
    const limitation = buildForwardCase(convergenceSources());
    limitation.output.limitations.shift();
    expect(() => validateForwardCase(limitation)).toThrow(/source limitation/);
    const dependency = buildForwardCase(convergenceSources());
    dependency.output.limitations = dependency.output.limitations.filter((item) => !item.startsWith("Shared-input dependency:"));
    expect(() => validateForwardCase(dependency)).toThrow(/shared dependency/);
  });
});
