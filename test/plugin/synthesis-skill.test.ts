import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import baziFixture from "../../conformance/reports/skill-forward-bazi-default.json";
import ziweiFixture from "../../conformance/reports/skill-forward-ziwei.json";
import type { EvidenceRef, InterpretationBlock, InterpretationReportV1 } from "../../src/reports/types.js";
import { validateInterpretationReport } from "../../src/reports/validate-report.js";

const skillPath = "skills/synthesize-metaphysics/SKILL.md";
const contractPath = "skills/synthesize-metaphysics/references/synthesis-contract.md";
type PerSystemReport = InterpretationReportV1 & { system: "liuyao" | "bazi" | "ziwei" };
type Relationship = "convergence" | "complementarity" | "conflict" | "not-comparable";

interface ForwardCase {
  relationship: Relationship;
  sources: PerSystemReport[];
  output: InterpretationReportV1;
  actionsCompatible: boolean;
}

const bazi = structuredClone(baziFixture) as unknown as PerSystemReport;
const ziwei = structuredClone(ziweiFixture) as unknown as PerSystemReport;

function withScope(report: PerSystemReport, domain: string, horizon: string | null): PerSystemReport {
  const scoped = structuredClone(report);
  scoped.readingContract.domains = [domain];
  scoped.readingContract.timeHorizon = horizon;
  for (const block of [...scoped.structuralDiagnosis, ...scoped.domainAnalysis]) block.domain = domain;
  return scoped;
}

function allEvidence(report: InterpretationReportV1): EvidenceRef[] {
  return [...report.structuralDiagnosis, ...report.domainAnalysis]
    .flatMap(({ supportingEvidence, counterEvidence }) => [...supportingEvidence, ...counterEvidence]);
}

function supportingEvidence(report: InterpretationReportV1): EvidenceRef[] {
  return [...report.structuralDiagnosis, ...report.domainAnalysis].flatMap((block) => block.supportingEvidence);
}

function counterEvidence(report: InterpretationReportV1): EvidenceRef[] {
  return [...report.structuralDiagnosis, ...report.domainAnalysis].flatMap((block) => block.counterEvidence);
}

function sourceLimitations(report: InterpretationReportV1): string[] {
  return [
    ...report.limitations,
    ...[...report.structuralDiagnosis, ...report.domainAnalysis].flatMap((block) => block.limitations),
  ];
}

function distinctSorted(values: string[]): string[] {
  return [...new Set(values)].sort();
}

function weakestConfidence(sources: PerSystemReport[]): InterpretationReportV1["inputConfidence"] {
  return (["A", "B", "C", "D"] as const)
    .reduce((weakest, candidate) => sources.some(({ inputConfidence }) => inputConfidence === candidate) ? candidate : weakest, "A");
}

function sourceSchemaSummary(sources: PerSystemReport[]): string {
  return `sources: ${distinctSorted(sources.map(({ calculationSchemaVersion }) => calculationSchemaVersion)).join(" | ")}`;
}

function crossBlock(relationship: Exclude<Relationship, "not-comparable">, sources: PerSystemReport[]): InterpretationBlock {
  const [first, ...rest] = sources;
  const conflict = relationship === "conflict";
  return {
    blockId: `synthesis-${relationship}`,
    domain: sources[0]!.readingContract.domains[0]!,
    centralFinding: `${relationship}: the source statements retain their stated conditions and are compared only within the aligned scope.`,
    supportingEvidence: structuredClone(conflict ? supportingEvidence(first!) : sources.flatMap(supportingEvidence)),
    counterEvidence: structuredClone(conflict
      ? [...counterEvidence(first!), ...rest.flatMap(allEvidence)]
      : sources.flatMap(counterEvidence)),
    mechanism: "The relationship label compares source statements while leaving every cited source evidence reference unchanged.",
    favorableExpression: "The bounded comparison remains useful while its shared conditions hold.",
    adverseExpression: "The comparison is withdrawn when the source conditions or alignment cease to hold.",
    activationConditions: ["The source question, domain, and time window remain aligned."],
    observableSignals: ["Every cited reference still occurs unchanged in a source report."],
    recommendations: conflict ? [] : [{ kind: "verify", text: "Verify both compatible source actions without treating either as an independent vote." }],
    supportLevel: "moderate-support",
    limitations: [
      conflict ? "The unresolved disagreement is preserved; neither source position wins." : "Shared inputs can correlate the source observations.",
    ],
  };
}

function makeForwardCase(relationship: Relationship): ForwardCase {
  const comparable = relationship !== "not-comparable";
  const sources = comparable
    ? [withScope(bazi, "structural-verification", null), withScope(ziwei, "structural-verification", null)]
    : [structuredClone(bazi), structuredClone(ziwei)];
  if (relationship === "conflict") {
    sources[1]!.structuralDiagnosis[0]!.centralFinding = "The second source condition requires the opposed action while its own evidence remains present.";
    sources[1]!.structuralDiagnosis[0]!.recommendations = [{ kind: "avoid", text: "Keep the second source action separate from the first." }];
  }
  const domains = comparable
    ? ["structural-verification"]
    : distinctSorted(sources.flatMap(({ readingContract }) => readingContract.domains));
  const retainedLimitations = sources.flatMap(sourceLimitations);
  const output: InterpretationReportV1 = {
    schemaVersion: "inner-lens.interpretation-report.v1",
    calculationSchemaVersion: sourceSchemaSummary(sources),
    system: "cross-method",
    schoolProfileIds: distinctSorted(sources.flatMap(({ schoolProfileIds }) => schoolProfileIds)) as InterpretationReportV1["schoolProfileIds"],
    inputConfidence: weakestConfidence(sources),
    readingContract: { requestType: "cross-method", domains, timeHorizon: null },
    structuralDiagnosis: comparable ? [crossBlock(relationship, sources)] : [],
    domainAnalysis: [],
    timeline: [],
    scenarios: relationship === "conflict" ? [
      {
        branch: "favorable",
        triggers: ["The first source conditions remain applicable."],
        signals: ["The first source evidence chain remains present."],
        consequence: "Keep the first source action conditional and separate.",
        mitigation: "Recheck its source limitations before acting.",
      },
      {
        branch: "adverse",
        triggers: ["The opposed second-source conditions remain applicable."],
        signals: ["The second source evidence chain remains present."],
        consequence: "Keep the opposed source action conditional and separate.",
        mitigation: "Do not merge it with the first action or select a winner.",
      },
    ] : [],
    limitations: [
      ...retainedLimitations,
      "Shared-input dependency: birth details, user framing, and derived time assumptions are not independent evidence.",
      relationship === "not-comparable"
        ? "not-comparable: source domains do not align, so no relationship block is emitted."
        : `Synthesis boundary: ${relationship} is a qualitative relationship label, not an outcome estimate.`,
    ],
  };
  return { relationship, sources, output, actionsCompatible: comparable && relationship !== "conflict" };
}

function validateSourceGate(sources: PerSystemReport[]): void {
  if (sources.length < 2 || sources.length > 3) throw new Error("requires two or three source reports");
  if (new Set(sources.map(({ system }) => system)).size !== sources.length) throw new Error("source systems must be distinct");
  for (const source of sources) {
    if (source.system === ("cross-method" as PerSystemReport["system"])) throw new Error("cross-method recursion");
    const validation = validateInterpretationReport(source);
    if (!validation.valid) throw new Error(`invalid source report: ${validation.errors.join("; ")}`);
  }
}

function validateForwardCase(forward: ForwardCase): void {
  validateSourceGate(forward.sources);
  const validation = validateInterpretationReport(forward.output);
  if (!validation.valid) throw new Error(`invalid output report: ${validation.errors.join("; ")}`);
  if (forward.output.system !== "cross-method") throw new Error("wrong output system");
  if (forward.output.calculationSchemaVersion !== sourceSchemaSummary(forward.sources)) throw new Error("schema summary mismatch");
  const schools = distinctSorted(forward.sources.flatMap(({ schoolProfileIds }) => schoolProfileIds));
  if (JSON.stringify(forward.output.schoolProfileIds) !== JSON.stringify(schools)) throw new Error("school preservation mismatch");
  for (const limitation of forward.sources.flatMap(sourceLimitations)) {
    if (!forward.output.limitations.includes(limitation)) throw new Error("source limitation dropped");
  }
  const sourceEvidence = new Set(forward.sources.flatMap(allEvidence).map((reference) => JSON.stringify(reference)));
  const outputEvidence = allEvidence(forward.output);
  for (const reference of outputEvidence) {
    if (!sourceEvidence.has(JSON.stringify(reference))) throw new Error("fabricated evidence reference");
  }
  const prose = JSON.stringify(forward.output);
  if (/\b(?:two|2)\s+(?:of|out of)\s+(?:three|3)\b/i.test(prose)) throw new Error("majority count");
  if (!forward.output.limitations.some((item) => item.startsWith("Shared-input dependency:"))) throw new Error("shared dependency missing");
  const commonDomains = forward.sources
    .map(({ readingContract }) => readingContract.domains)
    .reduce((common, domains) => common.filter((domain) => domains.includes(domain)));
  const horizons = new Set(forward.sources.map(({ readingContract }) => readingContract.timeHorizon));

  if (forward.relationship === "not-comparable") {
    if (commonDomains.length > 0 && horizons.size === 1) throw new Error("not-comparable fixture did not fail alignment");
    if (outputEvidence.length !== 0 || !forward.output.limitations.some((item) => item.startsWith("not-comparable:"))) {
      throw new Error("not-comparable gate not preserved");
    }
    return;
  }

  const block = forward.output.structuralDiagnosis[0]!;
  if (commonDomains.length === 0 || horizons.size !== 1) throw new Error("comparable relationship failed alignment gate");
  if (JSON.stringify(forward.output.readingContract.domains) !== JSON.stringify(distinctSorted(commonDomains))) {
    throw new Error("aligned domain mismatch");
  }
  if (forward.output.readingContract.timeHorizon !== forward.sources[0]!.readingContract.timeHorizon) {
    throw new Error("aligned horizon mismatch");
  }
  if (!block.centralFinding.startsWith(`${forward.relationship}:`)) throw new Error("relationship label mismatch");
  if (outputEvidence.length !== sourceEvidence.size) throw new Error("source evidence chain dropped");
  const outputCounter = new Set(block.counterEvidence.map((reference) => JSON.stringify(reference)));
  for (const reference of counterEvidence(forward.sources[0]!)) {
    if (!outputCounter.has(JSON.stringify(reference))) throw new Error("source counter-evidence dropped");
  }
  if (forward.relationship === "conflict") {
    if (block.counterEvidence.length === 0 || !block.limitations.some((item) => /unresolved disagreement/i.test(item))) {
      throw new Error("disagreement dropped");
    }
    if (block.recommendations.length > 0 || forward.output.scenarios.length < 2) throw new Error("incompatible actions merged");
  } else if (forward.actionsCompatible && block.recommendations.length !== 1) {
    throw new Error("compatible recommendation not retained");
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
    for (const label of ["convergence", "complementarity", "conflict", "not-comparable"]) {
      expect(contract).toContain(`\`${label}\``);
    }
    for (const required of [
      "inner-lens.interpretation-report.v1",
      "two or three",
      "fact paths",
      "canonical IDs",
      "method-card IDs",
      "counter-evidence",
      "input identity",
      "time-basis",
      "system: cross-method",
      "calculationSchemaVersion",
      "schoolProfileIds",
    ]) expect(contract).toContain(required);
    expect(contract).toContain("Do not call calculation tools");
  });
});

describe("cross-method structural forward reports", () => {
  const cases = (["convergence", "complementarity", "conflict", "not-comparable"] as const).map(makeForwardCase);

  it.each(cases)("keeps the $relationship case schema-valid and source-closed", (forward) => {
    expect(() => validateForwardCase(forward)).not.toThrow();
    expect(validateInterpretationReport(forward.output)).toEqual({ valid: true, errors: [] });
  });

  it("rejects a recursively supplied cross-method source", () => {
    const forward = makeForwardCase("convergence");
    (forward.sources[0] as InterpretationReportV1).system = "cross-method";
    expect(() => validateForwardCase(forward)).toThrow(/cross-method recursion/);
  });

  it("rejects a material source finding with missing evidence", () => {
    const forward = makeForwardCase("convergence");
    forward.sources[0]!.structuralDiagnosis[0]!.supportingEvidence = [];
    expect(() => validateForwardCase(forward)).toThrow(/invalid source report/);
  });

  it.each(["factPath", "canonicalId"] as const)("rejects a fabricated output %s", (mutation) => {
    const forward = makeForwardCase("complementarity");
    const evidence = forward.output.structuralDiagnosis[0]!.supportingEvidence[0]!;
    if (mutation === "factPath") evidence.factPath = "fabricated.path";
    else evidence.canonicalIds = ["bazi.ten-god.direct-wealth" as EvidenceRef["canonicalIds"][number]];
    expect(() => validateForwardCase(forward)).toThrow(/fabricated evidence reference/);
  });

  it("rejects majority-count reasoning", () => {
    const forward = makeForwardCase("convergence");
    forward.output.structuralDiagnosis[0]!.centralFinding = "convergence: two of three systems agree.";
    expect(() => validateForwardCase(forward)).toThrow(/majority count/);
  });

  it.each(["domain", "horizon"] as const)("rejects a comparable label after %s alignment is broken", (mutation) => {
    const forward = makeForwardCase("convergence");
    if (mutation === "domain") forward.sources[1]!.readingContract.domains = ["different-domain"];
    else forward.sources[1]!.readingContract.timeHorizon = "different-window";
    expect(() => validateForwardCase(forward)).toThrow(/failed alignment gate/);
  });

  it("retains source counter-evidence as counter-evidence", () => {
    const forward = makeForwardCase("convergence");
    const sourceCounter = counterEvidence(forward.sources[0]!)[0]!;
    expect(forward.output.structuralDiagnosis[0]!.counterEvidence).toContainEqual(sourceCounter);
    expect(() => validateForwardCase(forward)).not.toThrow();
  });

  it.each(["probability", "compatibilityScore"])("rejects a numeric %s", (field) => {
    const forward = makeForwardCase("convergence");
    (forward.output.structuralDiagnosis[0] as unknown as Record<string, unknown>)[field] = 0.75;
    expect(() => validateForwardCase(forward)).toThrow(/invalid output report/);
  });

  it("rejects a dropped disagreement", () => {
    const forward = makeForwardCase("conflict");
    const block = forward.output.structuralDiagnosis[0]!;
    block.counterEvidence = [];
    block.limitations = ["The relationship was simplified."];
    expect(() => validateForwardCase(forward)).toThrow(/source evidence chain dropped|disagreement dropped/);
  });

  it("rejects an incompatible recommendation merged into a conflict block", () => {
    const forward = makeForwardCase("conflict");
    forward.output.structuralDiagnosis[0]!.recommendations = [{ kind: "verify", text: "Merge the opposed actions." }];
    expect(() => validateForwardCase(forward)).toThrow(/incompatible actions merged/);
  });

  it("rejects a dropped source school, limitation, or dependency disclosure", () => {
    const school = makeForwardCase("convergence");
    school.output.schoolProfileIds.pop();
    expect(() => validateForwardCase(school)).toThrow(/school preservation mismatch/);

    const limitation = makeForwardCase("convergence");
    limitation.output.limitations.shift();
    expect(() => validateForwardCase(limitation)).toThrow(/source limitation dropped/);

    const dependency = makeForwardCase("convergence");
    dependency.output.limitations = dependency.output.limitations.filter((item) => !item.startsWith("Shared-input dependency:"));
    expect(() => validateForwardCase(dependency)).toThrow(/shared dependency missing/);
  });
});
