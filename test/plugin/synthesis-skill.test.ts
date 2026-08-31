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

interface SourcePerspective {
  sourceId: "bazi" | "ziwei";
  report: PerSystemReport;
  propositionKey: string;
  aspect: string;
  stance: "support" | "withhold" | "proceed";
  condition: string;
  safetyBoundary: string;
  action: Recommendation;
}

interface ForwardCase {
  perspectives: SourcePerspective[];
  relationship: Relationship;
  output: InterpretationReportV1;
}

interface PerspectiveSpec {
  domain?: string;
  horizon?: string | null;
  propositionKey: string;
  aspect: string;
  stance: SourcePerspective["stance"];
  claim?: string;
  condition: string;
  safetyBoundary: string;
  action?: Recommendation;
}

const bazi = structuredClone(baziFixture) as unknown as PerSystemReport;
const ziwei = structuredClone(ziweiFixture) as unknown as PerSystemReport;

function allBlocks(report: InterpretationReportV1): InterpretationBlock[] {
  return [...report.structuralDiagnosis, ...report.domainAnalysis];
}

function supportingEvidence(report: InterpretationReportV1): EvidenceRef[] {
  return allBlocks(report).flatMap((block) => block.supportingEvidence);
}

function counterEvidence(report: InterpretationReportV1): EvidenceRef[] {
  return allBlocks(report).flatMap((block) => block.counterEvidence);
}

function allEvidence(report: InterpretationReportV1): EvidenceRef[] {
  return allBlocks(report).flatMap(({ supportingEvidence: support, counterEvidence: counter }) => [...support, ...counter]);
}

function sourceLimitations(report: InterpretationReportV1): string[] {
  return [...report.limitations, ...allBlocks(report).flatMap((block) => block.limitations)];
}

function sourceRecommendations(report: InterpretationReportV1): Recommendation[] {
  return allBlocks(report).flatMap((block) => block.recommendations);
}

function distinctSorted(values: string[]): string[] {
  return [...new Set(values)].sort();
}

function exactArray(values: unknown[]): string[] {
  return values.map((value) => JSON.stringify(value));
}

function weakestConfidence(perspectives: SourcePerspective[]): InterpretationReportV1["inputConfidence"] {
  const order = ["A", "B", "C", "D"] as const;
  return order[Math.max(...perspectives.map(({ report }) => order.indexOf(report.inputConfidence)))]!;
}

function sourceSchemaSummary(perspectives: SourcePerspective[]): string {
  return `sources: ${distinctSorted(perspectives.map(({ report }) => report.calculationSchemaVersion)).join(" | ")}`;
}

function preparePerspective(sourceId: SourcePerspective["sourceId"], base: PerSystemReport, spec: PerspectiveSpec): SourcePerspective {
  const report = structuredClone(base);
  if (spec.domain !== undefined) {
    report.readingContract.domains = [spec.domain];
    for (const block of allBlocks(report)) block.domain = spec.domain;
  }
  if (spec.horizon !== undefined) report.readingContract.timeHorizon = spec.horizon;
  const block = report.structuralDiagnosis[0]!;
  if (spec.claim !== undefined) block.centralFinding = spec.claim;
  const action = spec.action ?? structuredClone(block.recommendations[0]!);
  block.recommendations = [structuredClone(action)];
  block.activationConditions = [spec.condition];
  block.limitations = [...block.limitations, spec.safetyBoundary];
  return { sourceId, report, ...spec, action };
}

function convergencePerspectives(): SourcePerspective[] {
  const common = {
    domain: "source-integrity",
    horizon: null,
    propositionKey: "retain-traceability-before-extension",
    aspect: "source-integrity",
    stance: "support" as const,
    condition: "Before any structural extension, the cited canonical evidence must remain present.",
  };
  return [
    preparePerspective("bazi", bazi, {
      ...common,
      claim: "The cited Bazi support and counter occurrences must remain traceable before extending the structural analysis.",
      safetyBoundary: "Do not resolve the mixed Bazi occurrences into an outcome claim.",
      action: { kind: "verify", text: "Verify the Bazi support and counter paths before extending analysis." },
    }),
    preparePerspective("ziwei", ziwei, {
      ...common,
      claim: "The cited Ziwei Life and Body paths must remain traceable before extending the structural analysis.",
      safetyBoundary: "Do not convert the Ziwei co-location into a personality or outcome claim.",
      action: { kind: "verify", text: "Verify the Ziwei Life and Body paths before extending analysis." },
    }),
  ];
}

function complementarityPerspectives(): SourcePerspective[] {
  return [
    preparePerspective("bazi", bazi, {
      domain: "structural-verification",
      horizon: null,
      propositionKey: "mixed-occurrence-inventory",
      aspect: "Bazi support-and-counter inventory",
      stance: "support",
      condition: "The cited Bazi support and counter occurrences remain present.",
      safetyBoundary: "Keep ordinary Bazi strength unresolved.",
    }),
    preparePerspective("ziwei", ziwei, {
      domain: "structural-verification",
      horizon: null,
      propositionKey: "life-body-colocation-inventory",
      aspect: "Ziwei Life-and-Body co-location",
      stance: "support",
      condition: "The cited Ziwei Life and Body paths remain co-located.",
      safetyBoundary: "Treat the two Ziwei paths as one overlapping evidence group.",
    }),
  ];
}

function conflictPerspectives(): SourcePerspective[] {
  return [
    preparePerspective("bazi", bazi, {
      domain: "shared-structural-resolution",
      horizon: null,
      propositionKey: "resolve-shared-structural-conclusion",
      aspect: "whether to resolve the shared structural conclusion",
      stance: "withhold",
      claim: "The cited support and counter occurrences require the shared structural conclusion to remain unresolved while both are present.",
      condition: "Both cited Bazi support and counter occurrences remain present.",
      safetyBoundary: "Do not discard the Bazi counterevidence or force a resolved conclusion.",
      action: { kind: "avoid", text: "Keep the shared structural conclusion unresolved while the Bazi mixed evidence remains." },
    }),
    preparePerspective("ziwei", ziwei, {
      domain: "shared-structural-resolution",
      horizon: null,
      propositionKey: "resolve-shared-structural-conclusion",
      aspect: "whether to resolve the shared structural conclusion",
      stance: "proceed",
      claim: "The cited Life and Body co-location permits the shared structural conclusion to be marked resolved while the overlap remains present.",
      condition: "Both cited Ziwei Life and Body paths remain co-located.",
      safetyBoundary: "Do not extend the resolved status beyond the cited Ziwei co-location.",
      action: { kind: "leverage", text: "Mark the shared structural conclusion resolved only for the Ziwei co-location fact." },
    }),
  ];
}

function notComparablePerspectives(): SourcePerspective[] {
  return [
    preparePerspective("bazi", bazi, {
      propositionKey: "day-master-evidence",
      aspect: "Bazi day-master evidence",
      stance: "support",
      condition: "The original day-master evidence request remains unchanged.",
      safetyBoundary: "Do not rename the source domain to manufacture alignment.",
    }),
    preparePerspective("ziwei", ziwei, {
      propositionKey: "life-body-structure",
      aspect: "Ziwei Life-and-Body structure",
      stance: "support",
      condition: "The original Life-and-Body request remains unchanged.",
      safetyBoundary: "Do not rename the source domain to manufacture alignment.",
    }),
  ];
}

function commonDomains(perspectives: SourcePerspective[]): string[] {
  return perspectives.map(({ report }) => report.readingContract.domains)
    .reduce((common, domains) => common.filter((domain) => domains.includes(domain)));
}

function deriveRelationship(perspectives: SourcePerspective[]): Relationship {
  const domains = commonDomains(perspectives);
  const horizons = new Set(perspectives.map(({ report }) => report.readingContract.timeHorizon));
  if (domains.length === 0 || horizons.size !== 1) return "not-comparable";
  const propositions = new Set(perspectives.map(({ propositionKey }) => propositionKey));
  const stances = new Set(perspectives.map(({ stance }) => stance));
  if (propositions.size === 1) return stances.size === 1 ? "convergence" : "conflict";
  const distinctAspects = new Set(perspectives.map(({ aspect }) => aspect)).size === perspectives.length;
  if (distinctAspects && perspectives.every(({ action }) => action.kind === "verify")) return "complementarity";
  return "not-comparable";
}

function conflictScenarios(perspectives: SourcePerspective[]): ScenarioBranch[] {
  return perspectives.map(({ sourceId, condition, action, safetyBoundary }, index) => ({
    branch: index === 0 ? "base" : "adverse",
    triggers: [condition],
    signals: [`source:${sourceId}`],
    consequence: `${sourceId} action (${action.kind}): ${action.text}`,
    mitigation: safetyBoundary,
  }));
}

function relationshipBlock(relationship: ComparableRelationship, perspectives: SourcePerspective[]): InterpretationBlock {
  const conflict = relationship === "conflict";
  const centralFinding = relationship === "convergence"
    ? "convergence: the source propositions make the same bounded conditional traceability claim; shared inputs remain dependent."
    : relationship === "complementarity"
      ? "complementarity: the source propositions cover different compatible structural aspects; this is not confirmation."
      : "conflict: the source propositions require opposed conditional actions for the same bounded structural question; neither position wins.";
  return {
    blockId: `synthesis-${relationship}`,
    domain: commonDomains(perspectives)[0]!,
    centralFinding,
    supportingEvidence: structuredClone(conflict ? supportingEvidence(perspectives[0]!.report) : perspectives.flatMap(({ report }) => supportingEvidence(report))),
    counterEvidence: structuredClone(conflict
      ? [...counterEvidence(perspectives[0]!.report), ...perspectives.slice(1).flatMap(({ report }) => allEvidence(report))]
      : perspectives.flatMap(({ report }) => counterEvidence(report))),
    mechanism: "Each source proposition retains its own condition, evidence chain, action, and safety boundary.",
    favorableExpression: "The bounded relationship remains usable only while every stated source condition holds.",
    adverseExpression: "Withdraw the relationship when a source condition, evidence chain, or alignment boundary changes.",
    activationConditions: perspectives.map(({ condition }) => condition),
    observableSignals: perspectives.map(({ sourceId }) => `The exact ${sourceId} evidence chain remains present.`),
    recommendations: conflict ? [] : structuredClone(perspectives.flatMap(({ report }) => sourceRecommendations(report))),
    supportLevel: "moderate-support",
    limitations: [
      ...perspectives.map(({ safetyBoundary }) => safetyBoundary),
      relationship === "convergence"
        ? "Shared inputs can correlate the source observations; convergence is not independent confirmation."
        : relationship === "complementarity"
          ? "Distinct compatible aspects add coverage; complementarity is not confirmation."
          : "The unresolved disagreement and both source positions remain preserved without a winner.",
    ],
  };
}

function buildForwardCase(perspectives: SourcePerspective[]): ForwardCase {
  const relationship = deriveRelationship(perspectives);
  const comparable = relationship !== "not-comparable";
  const domains = comparable ? distinctSorted(commonDomains(perspectives)) : distinctSorted(perspectives.flatMap(({ report }) => report.readingContract.domains));
  return {
    perspectives,
    relationship,
    output: {
      schemaVersion: "inner-lens.interpretation-report.v1",
      calculationSchemaVersion: sourceSchemaSummary(perspectives),
      system: "cross-method",
      schoolProfileIds: distinctSorted(perspectives.flatMap(({ report }) => report.schoolProfileIds)) as InterpretationReportV1["schoolProfileIds"],
      inputConfidence: weakestConfidence(perspectives),
      readingContract: { requestType: "cross-method", domains, timeHorizon: comparable ? perspectives[0]!.report.readingContract.timeHorizon : null },
      structuralDiagnosis: comparable ? [relationshipBlock(relationship, perspectives)] : [],
      domainAnalysis: [],
      timeline: [],
      scenarios: relationship === "conflict" ? conflictScenarios(perspectives) : [],
      limitations: [
        ...perspectives.flatMap(({ report }) => sourceLimitations(report)),
        "Shared-input dependency: birth details, user framing, and derived time assumptions are not independent evidence.",
        relationship === "not-comparable"
          ? "not-comparable: the original source domains do not align, so no relationship block is emitted."
          : `Synthesis boundary: ${relationship} is a qualitative relationship label, not an outcome estimate.`,
      ],
    },
  };
}

function validateSourceGate(perspectives: SourcePerspective[]): void {
  if (perspectives.length < 2 || perspectives.length > 3) throw new Error("requires two or three source reports");
  if (new Set(perspectives.map(({ sourceId }) => sourceId)).size !== perspectives.length) throw new Error("source systems must be distinct");
  for (const { report } of perspectives) {
    if (report.system === ("cross-method" as PerSystemReport["system"])) throw new Error("cross-method recursion");
    const validation = validateInterpretationReport(report);
    if (!validation.valid) throw new Error(`invalid source report: ${validation.errors.join("; ")}`);
  }
  for (const { report, action, condition, safetyBoundary } of perspectives) {
    if (!sourceRecommendations(report).some((candidate) => JSON.stringify(candidate) === JSON.stringify(action))
      || !allBlocks(report).some((block) => block.activationConditions.includes(condition))
      || !sourceLimitations(report).includes(safetyBoundary)) {
      throw new Error("source perspective traceability mismatch");
    }
  }
}

const prohibitedAggregation = /(?:\bmajority\b|\bvotes?\b|\brank(?:s|ed|ing)?\b|\bweight(?:s|ed|ing)?\b|\bscores?\b|\bprobabilit(?:y|ies)\b|\b(?:two|2)[- ]?(?:of|out of)[- ]?(?:three|3)\b|\ball[- ]three[- ]agree\b|\bboth[- ]systems?[- ](?:agree|vote)\b|\b\d+(?:\.\d+)?\s*(?:%|percent)\b)/i;

function validateForwardCase(forward: ForwardCase): void {
  validateSourceGate(forward.perspectives);
  const validation = validateInterpretationReport(forward.output);
  if (!validation.valid) throw new Error(`invalid output report: ${validation.errors.join("; ")}`);
  if (forward.output.system !== "cross-method") throw new Error("wrong output system");
  if (forward.output.readingContract.requestType !== "cross-method") throw new Error("request type must be cross-method");
  if (forward.output.inputConfidence !== weakestConfidence(forward.perspectives)) throw new Error("input confidence is not the weakest source grade");
  if (forward.output.calculationSchemaVersion !== sourceSchemaSummary(forward.perspectives)) throw new Error("schema summary mismatch");
  const schools = distinctSorted(forward.perspectives.flatMap(({ report }) => report.schoolProfileIds));
  if (JSON.stringify(forward.output.schoolProfileIds) !== JSON.stringify(schools)) throw new Error("school preservation mismatch");
  for (const limitation of forward.perspectives.flatMap(({ report }) => sourceLimitations(report))) {
    if (!forward.output.limitations.includes(limitation)) throw new Error("source limitation dropped");
  }
  if (prohibitedAggregation.test(JSON.stringify(forward.output))) throw new Error("prohibited aggregation language");
  if (!forward.output.limitations.some((item) => item.startsWith("Shared-input dependency:"))) throw new Error("shared dependency missing");

  const derived = deriveRelationship(forward.perspectives);
  if (forward.relationship !== derived) throw new Error("relationship was not derived from source propositions");
  const domains = commonDomains(forward.perspectives);
  const horizons = new Set(forward.perspectives.map(({ report }) => report.readingContract.timeHorizon));
  if (derived === "not-comparable") {
    if (forward.output.structuralDiagnosis.length > 0 || forward.output.domainAnalysis.length > 0 || allEvidence(forward.output).length > 0) {
      throw new Error("not-comparable must emit no relationship block");
    }
    if (!forward.output.limitations.some((item) => item.startsWith("not-comparable:"))) throw new Error("not-comparable limitation missing");
    return;
  }
  if (domains.length === 0 || horizons.size !== 1) throw new Error("comparable relationship failed alignment gate");
  if (JSON.stringify(forward.output.readingContract.domains) !== JSON.stringify(distinctSorted(domains))) throw new Error("aligned domain mismatch");
  if (forward.output.readingContract.timeHorizon !== forward.perspectives[0]!.report.readingContract.timeHorizon) throw new Error("aligned horizon mismatch");
  const block = forward.output.structuralDiagnosis[0]!;
  const labels = block.centralFinding.match(/\b(?:convergence|complementarity|conflict|not-comparable):/g) ?? [];
  if (labels.length !== 1 || labels[0] !== `${derived}:`) throw new Error("exactly one relationship label is required");

  const expectedSupport = derived === "conflict" ? supportingEvidence(forward.perspectives[0]!.report) : forward.perspectives.flatMap(({ report }) => supportingEvidence(report));
  const expectedCounter = derived === "conflict"
    ? [...counterEvidence(forward.perspectives[0]!.report), ...forward.perspectives.slice(1).flatMap(({ report }) => allEvidence(report))]
    : forward.perspectives.flatMap(({ report }) => counterEvidence(report));
  if (JSON.stringify(exactArray(block.supportingEvidence)) !== JSON.stringify(exactArray(expectedSupport))
    || JSON.stringify(exactArray(block.counterEvidence)) !== JSON.stringify(exactArray(expectedCounter))) {
    throw new Error("evidence multiset or per-source chain mismatch");
  }
  if (JSON.stringify(block.activationConditions) !== JSON.stringify(forward.perspectives.map(({ condition }) => condition))) throw new Error("source conditions changed");
  for (const { safetyBoundary } of forward.perspectives) {
    if (!block.limitations.includes(safetyBoundary)) throw new Error("source safety boundary changed");
  }

  if (derived === "conflict") {
    if (block.recommendations.length > 0) throw new Error("incompatible actions merged");
    if (JSON.stringify(forward.output.scenarios) !== JSON.stringify(conflictScenarios(forward.perspectives))) throw new Error("source-identifiable conflict branch mismatch");
    if (!block.limitations.some((item) => /unresolved disagreement/i.test(item))) throw new Error("disagreement dropped");
  } else {
    const expectedRecommendations = forward.perspectives.flatMap(({ report }) => sourceRecommendations(report));
    if (JSON.stringify(exactArray(block.recommendations)) !== JSON.stringify(exactArray(expectedRecommendations))) throw new Error("recommendation preservation mismatch");
    if (forward.output.scenarios.length > 0) throw new Error("compatible actions must not become conflict branches");
    if (derived === "complementarity" && !/not confirmation/i.test(block.centralFinding)) throw new Error("complementarity confirmation boundary missing");
  }
}

describe("cross-method synthesis Skill", () => {
  it("is discoverable, concise, and routes detailed work progressively", () => {
    const skill = readFileSync(skillPath, "utf8");
    expect(skill).toMatch(/^---\nname: synthesize-metaphysics\ndescription: .+when .+\n---\n/);
    expect(skill.length).toBeLessThan(4_000);
    expect(skill).toContain("references/synthesis-contract.md");
  });

  it("forbids voting, false independence, and disagreement loss", () => {
    const skill = readFileSync(skillPath, "utf8");
    expect(skill).toContain("Do not majority-vote across systems");
    expect(skill).toContain("shared inputs do not create independent evidence");
    expect(skill).toContain("preserve disagreements");
    expect(skill).not.toMatch(/accuracy score|compatibility score/i);
  });

  it("defines the complete source gate, relationship labels, and closed output boundary", () => {
    const contract = readFileSync(contractPath, "utf8");
    for (const label of ["convergence", "complementarity", "conflict", "not-comparable"]) expect(contract).toContain(`\`${label}\``);
    for (const required of ["inner-lens.interpretation-report.v1", "two or three", "fact paths", "canonical IDs", "method-card IDs", "counter-evidence", "input identity", "time-basis", "system: cross-method", "calculationSchemaVersion", "schoolProfileIds"]) expect(contract).toContain(required);
    expect(contract).toContain("Do not call calculation tools");
  });

  it("keeps not-comparable outside the aligned-row relationship labels", () => {
    const skill = readFileSync(skillPath, "utf8");
    const contract = readFileSync(contractPath, "utf8");
    expect(skill).toContain("Comparable findings receive exactly one of `convergence`, `complementarity`, or `conflict`");
    expect(skill).toContain("top-level `not-comparable` limitation and no relationship block");
    expect(contract).toContain("Failed alignment is not a relationship label");
  });
});

describe("cross-method structural forward reports", () => {
  const cases = [
    ["convergence", convergencePerspectives],
    ["complementarity", complementarityPerspectives],
    ["conflict", conflictPerspectives],
    ["not-comparable", notComparablePerspectives],
  ] as const;

  it.each(cases)("derives one %s result from genuinely distinct source propositions", (expected, sourceFactory) => {
    const forward = buildForwardCase(sourceFactory());
    expect(forward.relationship).toBe(expected);
    expect(() => validateForwardCase(forward)).not.toThrow();
    expect(validateInterpretationReport(forward.output)).toEqual({ valid: true, errors: [] });
  });

  it("does not turn the original Bazi and Ziwei findings into convergence by domain renaming alone", () => {
    const perspectives = notComparablePerspectives();
    for (const perspective of perspectives) {
      perspective.report.readingContract.domains = ["structural-verification"];
      for (const block of allBlocks(perspective.report)) block.domain = "structural-verification";
    }
    expect(deriveRelationship(perspectives)).not.toBe("convergence");
  });

  it("rejects a recursively supplied cross-method source", () => {
    const forward = buildForwardCase(convergencePerspectives());
    (forward.perspectives[0]!.report as InterpretationReportV1).system = "cross-method";
    expect(() => validateForwardCase(forward)).toThrow(/cross-method recursion/);
  });

  it("rejects a material source finding with missing evidence", () => {
    const forward = buildForwardCase(convergencePerspectives());
    forward.perspectives[0]!.report.structuralDiagnosis[0]!.supportingEvidence = [];
    expect(() => validateForwardCase(forward)).toThrow(/invalid source report/);
  });

  it.each(["factPath", "canonicalId"] as const)("rejects a fabricated output %s", (mutation) => {
    const forward = buildForwardCase(complementarityPerspectives());
    const evidence = forward.output.structuralDiagnosis[0]!.supportingEvidence[0]!;
    if (mutation === "factPath") evidence.factPath = "fabricated.path";
    else evidence.canonicalIds = ["bazi.ten-god.direct-wealth" as EvidenceRef["canonicalIds"][number]];
    expect(() => validateForwardCase(forward)).toThrow(/evidence multiset/);
  });

  it("rejects improved source confidence and a non-cross-method request type", () => {
    const confidence = buildForwardCase(convergencePerspectives());
    confidence.output.inputConfidence = "A";
    expect(() => validateForwardCase(confidence)).toThrow(/input confidence/);
    const requestType = buildForwardCase(convergencePerspectives());
    requestType.output.readingContract.requestType = "natal";
    expect(() => validateForwardCase(requestType)).toThrow(/request type/);
  });

  it("rejects duplicate substitution that drops one exact source chain", () => {
    const forward = buildForwardCase(complementarityPerspectives());
    const evidence = forward.output.structuralDiagnosis[0]!.supportingEvidence;
    evidence[evidence.length - 1] = structuredClone(evidence[0]!);
    expect(() => validateForwardCase(forward)).toThrow(/evidence multiset/);
  });

  it("rejects a mixed relationship prefix and a source mutation that changes the derived label", () => {
    const mixed = buildForwardCase(convergencePerspectives());
    mixed.output.structuralDiagnosis[0]!.centralFinding = "convergence: conflict: mixed labels.";
    expect(() => validateForwardCase(mixed)).toThrow(/exactly one relationship label/);
    const changed = buildForwardCase(complementarityPerspectives());
    changed.perspectives[1]!.propositionKey = changed.perspectives[0]!.propositionKey;
    expect(() => validateForwardCase(changed)).toThrow(/relationship was not derived/);
  });

  it("rejects fabricated or safety-changing compatible actions and conditions", () => {
    const action = buildForwardCase(complementarityPerspectives());
    action.output.structuralDiagnosis[0]!.recommendations = [{ kind: "leverage", text: "Take a new action absent from both sources." }];
    expect(() => validateForwardCase(action)).toThrow(/recommendation preservation/);
    const condition = buildForwardCase(convergencePerspectives());
    condition.output.structuralDiagnosis[0]!.activationConditions[0] = "A broader condition not present in the source.";
    expect(() => validateForwardCase(condition)).toThrow(/source conditions changed/);
    const safety = buildForwardCase(convergencePerspectives());
    safety.output.structuralDiagnosis[0]!.limitations.shift();
    expect(() => validateForwardCase(safety)).toThrow(/source safety boundary changed/);
  });

  it("requires each modeled action, condition, and safety boundary to occur in its source report", () => {
    const action = buildForwardCase(convergencePerspectives());
    action.perspectives[0]!.action = { kind: "leverage", text: "A modeled action absent from the source report." };
    expect(() => validateForwardCase(action)).toThrow(/source perspective traceability/);

    const condition = buildForwardCase(convergencePerspectives());
    condition.perspectives[0]!.condition = "A modeled condition absent from the source report.";
    condition.output.structuralDiagnosis[0]!.activationConditions[0] = condition.perspectives[0]!.condition;
    expect(() => validateForwardCase(condition)).toThrow(/source perspective traceability/);

    const safety = buildForwardCase(convergencePerspectives());
    safety.perspectives[0]!.safetyBoundary = "A modeled safety boundary absent from the source report.";
    safety.output.structuralDiagnosis[0]!.limitations[0] = safety.perspectives[0]!.safetyBoundary;
    expect(() => validateForwardCase(safety)).toThrow(/source perspective traceability/);
  });

  it.each(["two-of-three systems align", "2 out of 3 systems align", "both-systems-vote for this", "all-three-agree on this", "rank this first", "this source is weighted more heavily", "compatibility score 95", "outcome probability is high", "certainty is 80 percent"])("recursively rejects prohibited aggregation prose: %s", (prose) => {
    const forward = buildForwardCase(convergencePerspectives());
    forward.output.structuralDiagnosis[0]!.mechanism = `nested statement: ${prose}`;
    expect(() => validateForwardCase(forward)).toThrow(/prohibited aggregation language/);
  });

  it.each(["probability", "compatibilityScore"])("rejects a numeric %s property", (field) => {
    const forward = buildForwardCase(convergencePerspectives());
    (forward.output.structuralDiagnosis[0] as unknown as Record<string, unknown>)[field] = 0.75;
    expect(() => validateForwardCase(forward)).toThrow(/invalid output report/);
  });

  it("rejects a dropped disagreement, merged conflict action, or unowned branch", () => {
    const disagreement = buildForwardCase(conflictPerspectives());
    disagreement.output.structuralDiagnosis[0]!.limitations = disagreement.output.structuralDiagnosis[0]!.limitations.filter((item) => !/unresolved disagreement/i.test(item));
    expect(() => validateForwardCase(disagreement)).toThrow(/disagreement dropped/);
    const merged = buildForwardCase(conflictPerspectives());
    merged.output.structuralDiagnosis[0]!.recommendations = [{ kind: "verify", text: "Merge the opposed actions." }];
    expect(() => validateForwardCase(merged)).toThrow(/incompatible actions merged/);
    const unowned = buildForwardCase(conflictPerspectives());
    unowned.output.scenarios[0]!.consequence = "Perform an unowned third action.";
    expect(() => validateForwardCase(unowned)).toThrow(/source-identifiable conflict branch/);
  });

  it("rejects a dropped school, source limitation, or dependency disclosure", () => {
    const school = buildForwardCase(convergencePerspectives());
    school.output.schoolProfileIds.pop();
    expect(() => validateForwardCase(school)).toThrow(/school preservation mismatch/);
    const limitation = buildForwardCase(convergencePerspectives());
    limitation.output.limitations.shift();
    expect(() => validateForwardCase(limitation)).toThrow(/source limitation dropped/);
    const dependency = buildForwardCase(convergencePerspectives());
    dependency.output.limitations = dependency.output.limitations.filter((item) => !item.startsWith("Shared-input dependency:"));
    expect(() => validateForwardCase(dependency)).toThrow(/shared dependency missing/);
  });
});
