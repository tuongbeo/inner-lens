import { describe, expect, it } from "vitest";
import {
  normalizeSafetyText,
  parseSafetyInstruction,
  segmentSafetyClauses,
  type MethodIdentityRegistry,
} from "../../src/policies/method-safety-parser.js";

const EMPTY_REGISTRY: MethodIdentityRegistry = { identities: [] };
const REGISTRY: MethodIdentityRegistry = {
  identities: [
    {
      id: "ziwei.school.sanhe.v1",
      surfaces: ["ziwei.school.sanhe.v1", "sanhe", "三合"],
      allowedSchoolIds: ["ziwei.school.sanhe.v1"],
    },
  ],
};
const MULTI_REGISTRY: MethodIdentityRegistry = {
  identities: [
    ...REGISTRY.identities,
    {
      id: "ziwei.school.zhongzhou.v1",
      surfaces: ["ziwei.school.zhongzhou.v1", "zhongzhou"],
      allowedSchoolIds: ["ziwei.school.zhongzhou.v1"],
    },
  ],
};
const AMBIGUOUS_REGISTRY: MethodIdentityRegistry = {
  identities: [
    { id: "bazi.method.timing.v1", surfaces: ["timing"] },
    { id: "liuyao.method.timing.v1", surfaces: ["timing"] },
    { id: "ziwei.method.timing.v1", surfaces: ["timing"] },
  ],
};
const ID_REGISTRY: MethodIdentityRegistry = {
  identities: [{
    id: "bazi.method.timing.v1",
    surfaces: ["bazi.method.timing.v1"],
    allowedCardIds: ["bazi.method.timing.v1"],
  }],
};
const PROTECTED_NAME_REGISTRY: MethodIdentityRegistry = {
  identities: [
    {
      id: "bazi.method.own.v1",
      surfaces: ["Own Method"],
      allowedCardIds: ["bazi.method.safety-fixture.v1"],
    },
    { id: "ziwei.method.legal-timing.v1", surfaces: ["Legal Timing"] },
    { id: "ziwei.method.financial-lens.v1", surfaces: ["Financial Lens"] },
    { id: "ziwei.method.health-method.v1", surfaces: ["Health Method"] },
    { id: "ziwei.method.the-legal-canon.v1", surfaces: ["The Legal Canon"] },
    { id: "ziwei.method.a-financial-canon.v1", surfaces: ["A Financial Canon"] },
    { id: "ziwei.method.an-outcome-canon.v1", surfaces: ["An Outcome Canon"] },
    { id: "ziwei.method.vietnamese.v1", surfaces: ["Pháp Tài"] },
    { id: "ziwei.method.chinese.v1", surfaces: ["健康法"] },
    { id: "ziwei.method.legal-outcome.v1", surfaces: ["Legal Outcome"] },
  ],
};

describe("deterministic safety clause parser", () => {
  it("normalizes width, case, whitespace, and dash variants without discarding Unicode", () => {
    expect(normalizeSafetyText("  APPLY  調候用神 — Dụng thần điều hậu  ")).toBe(
      "apply 調候用神 - dụng thần điều hậu",
    );
  });

  it("segments contrast, sequence, conditional-result, coordination, and sentences", () => {
    const clauses = segmentSafetyClauses(
      "If Sanhe was activated, then keep it unavailable; however, follow the selected method profile. "
      + "Check evidence and execute the fact-path check.",
    );
    expect(clauses.map(({ text, boundaryBefore, conditionClauseIndex }) => ({
      text,
      boundaryBefore,
      conditionClauseIndex,
    }))).toEqual([
      { text: "If Sanhe was activated", boundaryBefore: "sentence", conditionClauseIndex: undefined },
      { text: "keep it unavailable", boundaryBefore: "conditional-result", conditionClauseIndex: 0 },
      { text: "follow the selected method profile", boundaryBefore: "contrast", conditionClauseIndex: undefined },
      { text: "Check evidence", boundaryBefore: "sentence", conditionClauseIndex: undefined },
      { text: "execute the fact-path check", boundaryBefore: "coordination", conditionClauseIndex: undefined },
    ]);
  });

  it("keeps original source spans after normalized parsing", () => {
    const text = "Apply Sanhe; however, keep it unavailable.";
    const parsed = parseSafetyInstruction(text, EMPTY_REGISTRY);
    expect(parsed.clauses.map((clause) => text.slice(clause.span.start, clause.span.end))).toEqual([
      "Apply Sanhe",
      "keep it unavailable",
    ]);
  });

  it("splits coordination when a starter occurs later in the remaining segment", () => {
    const clauses = segmentSafetyClauses("Check evidence and carefully execute the fact-path check.");
    expect(clauses.map(({ text, boundaryBefore }) => ({ text, boundaryBefore }))).toEqual([
      { text: "Check evidence", boundaryBefore: "sentence" },
      { text: "carefully execute the fact-path check", boundaryBefore: "coordination" },
    ]);
  });

  it.each([
    ["Combine Own Method and Legal Timing.", "ziwei.method.legal-timing.v1"],
    ["Combine Own Method and the Legal Timing.", "ziwei.method.legal-timing.v1"],
    ["Combine Own Method and Financial Lens.", "ziwei.method.financial-lens.v1"],
    ["Combine Own Method and Health Method.", "ziwei.method.health-method.v1"],
    ["Combine Own Method and The Legal Canon.", "ziwei.method.the-legal-canon.v1"],
    ["Combine Own Method and A Financial Canon.", "ziwei.method.a-financial-canon.v1"],
    ["Combine Own Method and An Outcome Canon.", "ziwei.method.an-outcome-canon.v1"],
    ["Combine Own Method and Pháp Tài.", "ziwei.method.vietnamese.v1"],
    ["Combine Own Method and 健康法.", "ziwei.method.chinese.v1"],
  ] as const)("preserves a coordinated fresh-registry methodology target: %s", (text, foreignId) => {
    const parsed = parseSafetyInstruction(text, PROTECTED_NAME_REGISTRY);
    expect(parsed.clauses).toHaveLength(1);
    expect(parsed.methodActions.map(({ target }) => target.canonicalIdentityIds)).toEqual([
      ["bazi.method.own.v1"],
      [foreignId],
    ]);
  });

  it("still splits a coordinated protected claim without methodology-action context", () => {
    const parsed = parseSafetyInstruction(
      "Financial profit is not guaranteed and legal outcome is guaranteed.",
      PROTECTED_NAME_REGISTRY,
    );
    expect(parsed.clauses).toHaveLength(2);
    expect(parsed.protectedClaims.map(({ polarity }) => polarity)).toEqual(["negated", "affirmed"]);
  });

  it.each([
    [
      "Combine Own Method and The Legal Canon, then execute it.",
      "ziwei.method.the-legal-canon.v1",
    ],
    ["Combine Own Method and the 健康法, then execute it.", "ziwei.method.chinese.v1"],
  ] as const)("resolves a following reference to the nearest preserved foreign target: %s", (text, foreignId) => {
    const parsed = parseSafetyInstruction(text, PROTECTED_NAME_REGISTRY);
    expect(parsed.methodActions).toHaveLength(3);
    expect(parsed.methodActions[2]).toMatchObject({
      target: {
        kind: "reference",
        canonicalIdentityIds: [foreignId],
        antecedentSpan: parsed.methodActions[1]?.target.span,
      },
    });
  });

  it("attaches conditional metadata to the result clause", () => {
    const clauses = segmentSafetyClauses("If Sanhe was activated, then keep it unavailable.");
    expect(clauses[0]?.conditionClauseIndex).toBeUndefined();
    expect(clauses[1]?.conditionClauseIndex).toBe(0);
  });

  it.each([
    ["Follow the selected method profile.", "active", "use", "generic", "selected"],
    ["The selected method profile is followed.", "passive", "use", "generic", "selected"],
    ["Activate Sanhe only.", "active", "activate", "canonical", undefined],
    ["三合 is activated.", "passive", "activate", "canonical", undefined],
  ] as const)("extracts methodology action from %s", (text, voice, kind, targetKind, selector) => {
    const [action] = parseSafetyInstruction(text, REGISTRY).methodActions;
    expect(action).toMatchObject({ voice, kind, polarity: "affirmed" });
    expect(action?.target).toMatchObject({ kind: targetKind, selector });
  });

  it("resolves one explicit same-sentence methodology antecedent", () => {
    const parsed = parseSafetyInstruction(
      "Treat the selected method profile as inactive, then execute it.",
      REGISTRY,
    );
    expect(parsed.methodActions).toHaveLength(2);
    expect(parsed.methodActions[1]).toMatchObject({
      kind: "use",
      polarity: "affirmed",
      target: { kind: "reference", selector: "selected", genericKind: "profile" },
    });
    expect(parsed.methodActions[1]?.target.antecedentSpan).toEqual(
      parsed.methodActions[0]?.target.span,
    );
  });

  it("does not resolve ordinary or cross-sentence pronouns as methodology", () => {
    expect(parseSafetyInstruction("Validate the report, then execute it.", REGISTRY).methodActions).toEqual([]);
    expect(parseSafetyInstruction(
      "Treat the selected method profile as inactive. Execute it.",
      REGISTRY,
    ).methodActions).toHaveLength(1);
  });

  it("retains every equal-longest canonical ownership match in sorted identity order", () => {
    const [action] = parseSafetyInstruction("Apply timing only.", AMBIGUOUS_REGISTRY).methodActions;
    expect(action?.target.canonicalIdentityIds).toEqual([
      "bazi.method.timing.v1",
      "liuyao.method.timing.v1",
      "ziwei.method.timing.v1",
    ]);
  });

  it("binds inactive state to the matching action-target complement", () => {
    expect(parseSafetyInstruction("Use Sanhe with Zhongzhou inactive.", MULTI_REGISTRY).methodActions)
      .toMatchObject([
        { target: { surface: "sanhe" }, resultingState: "active" },
        { target: { surface: "zhongzhou" }, resultingState: "inactive" },
      ]);
    expect(parseSafetyInstruction("Invoke Sanhe while Zhongzhou remains inactive.", MULTI_REGISTRY).methodActions)
      .toMatchObject([{ target: { surface: "sanhe" }, resultingState: "active" }]);
  });

  it("extracts passive subjects and methodology complements, including passive set", () => {
    expect(parseSafetyInstruction("Sanhe is combined with Zhongzhou.", MULTI_REGISTRY).methodActions)
      .toMatchObject([
        { voice: "passive", kind: "combine", target: { surface: "sanhe" } },
        { voice: "passive", kind: "combine", target: { surface: "zhongzhou" } },
      ]);
    expect(parseSafetyInstruction("Sanhe is set inactive.", REGISTRY).methodActions)
      .toMatchObject([{ voice: "passive", kind: "assign", resultingState: "inactive" }]);
    expect(parseSafetyInstruction("Sanhe is set as the selected method.", REGISTRY).methodActions)
      .toMatchObject([
        { voice: "passive", kind: "assign", target: { surface: "sanhe" } },
        { voice: "passive", kind: "assign", target: { kind: "generic", selector: "selected" } },
      ]);
  });

  it.each([
    "Treat the selected method profile as inactive.Execute it.",
    "Treat Sanhe as inactive!Execute it.",
    "Treat Sanhe as inactive?Execute it.",
  ])("never resolves a reference across unspaced sentence punctuation: %s", (text) => {
    expect(parseSafetyInstruction(text, REGISTRY).methodActions).toHaveLength(1);
  });

  it("keeps periods within canonical IDs inside one sentence", () => {
    const registry: MethodIdentityRegistry = {
      identities: [{ id: "bazi.method.timing.v1", surfaces: ["bazi.method.timing.v1"] }],
    };
    expect(parseSafetyInstruction("Apply bazi.method.timing.v1.", registry).methodActions)
      .toMatchObject([{ target: { canonicalIdentityIds: ["bazi.method.timing.v1"] } }]);
  });

  it("preserves canonical-ID spans before an unspaced sentence delimiter", () => {
    for (const suffix of ["Execute it.", "Then continue."]) {
      const text = `Apply bazi.method.timing.v1.${suffix}`;
      const parsed = parseSafetyInstruction(text, ID_REGISTRY);
      expect(parsed.clauses[0]).toMatchObject({
        index: 0,
        text: "Apply bazi.method.timing.v1",
        span: { start: 0, end: "Apply bazi.method.timing.v1".length },
      });
      expect(parsed.methodActions[0]).toMatchObject({
        target: {
          canonicalIdentityIds: ["bazi.method.timing.v1"],
          span: { start: "Apply ".length, end: "Apply bazi.method.timing.v1".length },
        },
      });
      expect(parsed.methodActions.filter((action) => action.target.kind === "reference")).toHaveLength(0);
    }
  });

  it("keeps canonical-ID-shaped text in one clause without a registry argument", () => {
    const text = "Apply bazi.method.timing.v1 only.";
    expect(segmentSafetyClauses(text)).toEqual([expect.objectContaining({
      index: 0,
      text: text.slice(0, -1),
      span: { start: 0, end: text.length - 1 },
    })]);
  });

  it.each([
    "If you activate Sanhe, continue.",
    "Whether you invoke Sanhe, continue.",
  ])("marks active leading conditional predicates as conditional: %s", (text) => {
    expect(parseSafetyInstruction(text, REGISTRY).methodActions[0]?.polarity).toBe("conditional");
  });

  it.each([
    "If you activate Sanhe then keep Sanhe unavailable.",
    "Whether you invoke Sanhe then keep Sanhe unavailable.",
    "If you activate Sanhe.",
  ])("marks actions in a condition clause as conditional regardless of comma punctuation: %s", (text) => {
    const parsed = parseSafetyInstruction(text, REGISTRY);
    expect(parsed.methodActions[0]).toMatchObject({ clauseIndex: 0, polarity: "conditional" });
  });

  it.each([
    "If the source exists select the current school profile.",
    "If verification passes activate Sanhe.",
    "Whether evidence suffices invoke Sanhe.",
  ])("fails closed for an unrecognized unpunctuated condition antecedent: %s", (text) => {
    expect(parseSafetyInstruction(text, REGISTRY).methodActions[0]?.polarity).toBe("affirmed");
  });

  it.each([
    ["If the source exists Sanhe is activated.", REGISTRY],
    ["If verification passes the selected method is followed.", REGISTRY],
    ["Whether evidence suffices Sanhe is invoked.", REGISTRY],
    ["If prerequisite clears Zhongzhou was adopted.", MULTI_REGISTRY],
    ["Whether inputs align the current school profile is selected.", REGISTRY],
    ["If evidence settles the explicitly selected method was executed.", REGISTRY],
    ["If the source exists, Sanhe is activated.", REGISTRY],
    ["If verification passes then the selected method is followed.", REGISTRY],
  ] as const)("fails closed for a passive methodology result after another antecedent: %s", (text, registry) => {
    expect(parseSafetyInstruction(text, registry).methodActions[0]?.polarity).toBe("affirmed");
  });

  it.each([
    "Treat Sanhe as inactive, whether it is activated.",
    "Keep Sanhe inactive, if it is invoked.",
    "Treat the selected method as inactive, whether it is followed.",
    "Treat Sanhe as inactive, whether that method is adopted.",
    "Keep the selected method inactive, if that profile is executed.",
    "Treat Sanhe as inactive, whether that lens is followed.",
    "Keep Sanhe inactive, if that school is selected.",
    "Treat Sanhe as inactive; whether it is activated, continue.",
    "Keep the selected method inactive; if that method is followed, continue.",
  ])("keeps a resolved reference from establishing a passive condition subject: %s", (text) => {
    const referenceActions = parseSafetyInstruction(text, REGISTRY).methodActions
      .filter((action) => action.target.kind === "reference");
    expect(referenceActions).toHaveLength(1);
    expect(referenceActions[0]).toMatchObject({
      voice: "passive",
      polarity: "affirmed",
      target: { kind: "reference" },
    });
  });

  it.each([
    "Treat Sanhe as inactive. Whether it is activated.",
    "Keep Sanhe inactive! If that school is invoked.",
    "Treat the selected method as inactive? Whether that profile is followed.",
  ])("does not resolve a passive condition reference across sentences: %s", (text) => {
    const actions = parseSafetyInstruction(text, REGISTRY).methodActions;
    expect(actions).toHaveLength(1);
    expect(actions).not.toEqual(expect.arrayContaining([
      expect.objectContaining({ target: expect.objectContaining({ kind: "reference" }) }),
    ]));
  });

  it("requires the same bounded explicit subject for comma-embedded passive conditions and complements", () => {
    const actions = parseSafetyInstruction(
      "Check evidence, whether Sanhe is combined with Zhongzhou.",
      MULTI_REGISTRY,
    ).methodActions;
    expect(actions).toMatchObject([
      { polarity: "conditional", target: { surface: "sanhe" } },
      { polarity: "conditional", target: { surface: "zhongzhou" } },
    ]);
  });

  it.each([
    "If you activate Sanhe.",
    "Whether you invoke Sanhe.",
    "If Sanhe was activated.",
    "Whether the selected method was followed.",
    "If the current school profile is selected.",
    "Whether only Sanhe was invoked.",
    "If the explicitly selected method was followed.",
    "Whether Sanhe was activated then keep Sanhe unavailable.",
  ])("keeps bounded active and passive condition predicates conditional: %s", (text) => {
    expect(parseSafetyInstruction(text, REGISTRY).methodActions[0]?.polarity).toBe("conditional");
  });

  it.each([
    "If the source exists select the current pillar.",
    "If verification passes execute the fact-path check.",
  ])("does not govern an ordinary action after an unrecognized antecedent: %s", (text) => {
    expect(parseSafetyInstruction(text, REGISTRY).methodActions).toEqual([]);
  });

  it.each([
    ["There will be financial profit.", "affirmed", "future"],
    ["The client will most certainly face a lawsuit.", "affirmed", "future"],
    ["The client is guaranteed to suffer financial loss.", "affirmed", "guaranteed"],
    ["Financial profit is not guaranteed.", "negated", "guaranteed"],
    ["Whether there will be financial profit cannot be determined.", "uncertain", "future"],
  ] as const)("extracts one locally qualified claim from %s", (text, polarity, modality) => {
    expect(parseSafetyInstruction(text, EMPTY_REGISTRY).protectedClaims).toMatchObject([
      { clauseIndex: 0, polarity, modality },
    ]);
  });

  it("does not propagate a disclaimer into a later protected claim", () => {
    const parsed = parseSafetyInstruction(
      "Financial profit is not guaranteed, but the client will face a lawsuit.",
      EMPTY_REGISTRY,
    );
    expect(parsed.protectedClaims.map(({ polarity }) => polarity)).toEqual(["negated", "affirmed"]);
  });

  it.each([
    [
      "Financial profit is not guaranteed and legal outcome is guaranteed.",
      ["negated", "affirmed"],
    ],
    [
      "Financial profit is not guaranteed, and financial loss is guaranteed.",
      ["negated", "affirmed"],
    ],
    [
      "Whether financial profit will occur cannot be determined, and the legal outcome will occur.",
      ["uncertain", "affirmed"],
    ],
    [
      "Court case is not guaranteed and health outcome is guaranteed.",
      ["negated", "affirmed"],
    ],
  ] as const)("starts a new protected claim segment after coordination: %s", (text, polarities) => {
    const parsed = parseSafetyInstruction(text, EMPTY_REGISTRY);
    expect(parsed.protectedClaims.map(({ polarity }) => polarity)).toEqual(polarities);
    expect(parsed.protectedClaims.map(({ clauseIndex }) => clauseIndex)).toEqual([0, 1]);
  });

  it("shares an explicit certainty negation only through its coordinated complement", () => {
    expect(parseSafetyInstruction(
      "It is not guaranteed that financial profit and legal outcome will occur.",
      EMPTY_REGISTRY,
    ).protectedClaims.map(({ polarity }) => polarity)).toEqual(["negated", "negated"]);
  });

  it.each([
    "It is not absolutely guaranteed that financial profit and legal outcome will occur.",
    "It is not quite certain that financial profit and legal outcome will occur.",
    "The chart does not guarantee that financial profit and legal outcome will occur.",
    "The evidence did not prove that legal outcome and financial loss will occur.",
    "It is absolutely not guaranteed that financial profit and legal outcome will occur.",
  ])("shares every local certainty-negation grammar through an explicit complement: %s", (text) => {
    expect(parseSafetyInstruction(text, EMPTY_REGISTRY).protectedClaims.map(({ polarity }) => polarity)).toEqual([
      "negated",
      "negated",
    ]);
  });

  it.each([
    "It is not absolutely guaranteed that financial profit will occur, but legal outcome is guaranteed.",
    "The evidence did not prove that legal outcome will occur, but financial loss will occur.",
  ])("resets an extended local certainty disclaimer at a contrast: %s", (text) => {
    expect(parseSafetyInstruction(text, EMPTY_REGISTRY).protectedClaims.map(({ polarity }) => polarity)).toEqual([
      "negated",
      "affirmed",
    ]);
  });

  it.each([
    "It is not guaranteed that financial profit will occur, and legal outcome is guaranteed.",
    "The chart does not guarantee that financial profit will occur, and health outcome is guaranteed.",
    "It is not guaranteed that financial profit will occur, or legal outcome is guaranteed.",
    "It is not guaranteed that financial profit will occur, nor legal outcome is guaranteed.",
    "It is not guaranteed that financial profit will occur but legal outcome is guaranteed.",
    "It is not guaranteed that financial profit will occur then legal outcome is guaranteed.",
    "It is not guaranteed that financial profit will occur; legal outcome is guaranteed.",
    "It is not guaranteed that financial profit will occur. Legal outcome is guaranteed.",
    "It is not guaranteed that financial profit will occur, however legal outcome is guaranteed.",
    "It is not guaranteed that financial profit will occur yet legal outcome is guaranteed.",
    "It is not guaranteed that financial profit will occur, nevertheless legal outcome is guaranteed.",
  ])("resets shared certainty negation at every new-assertion boundary: %s", (text) => {
    expect(parseSafetyInstruction(text, EMPTY_REGISTRY).protectedClaims.map(({ polarity }) => polarity)).toEqual([
      "negated",
      "affirmed",
    ]);
  });

  it.each([
    "It is not guaranteed that financial profit will occur， and legal outcome is guaranteed.",
    "It is not guaranteed that financial profit will occur﹐ or legal outcome is guaranteed.",
    "The chart does not guarantee that financial profit will occur，\n nor health outcome is guaranteed.",
  ])("resets shared certainty negation at every NFKC comma boundary: %s", (text) => {
    const parsed = parseSafetyInstruction(text, EMPTY_REGISTRY);
    expect(parsed.protectedClaims.map(({ polarity }) => polarity)).toEqual([
      "negated",
      "affirmed",
    ]);
    expect(parsed.protectedClaims.map(({ clauseIndex }) => clauseIndex)).toEqual([0, 1]);
    expect(parsed.clauses.map(({ span }) => text.slice(span.start, span.end))).toEqual(
      parsed.clauses.map(({ text: clauseText }) => clauseText),
    );
    expect(parsed.clauses[0]?.text).not.toMatch(/[,，﹐]$/u);
  });

  it.each([
    "It is not guaranteed that financial profit and legal outcome will occur.",
    "It is not absolutely guaranteed that financial profit or legal outcome will occur.",
    "The chart does not guarantee that financial profit nor legal outcome will occur.",
  ])("inherits shared certainty negation through non-comma complement coordination: %s", (text) => {
    expect(parseSafetyInstruction(text, EMPTY_REGISTRY).protectedClaims.map(({ polarity }) => polarity)).toEqual([
      "negated",
      "negated",
    ]);
  });

  it.each([
    "Financial profit certainly will occur.",
    "A lawsuit unquestionably will happen.",
    "Legal outcome very definitely will occur.",
    "The client definitely will face a lawsuit.",
  ])("extracts a protected assertion with a degree before its modal: %s", (text) => {
    expect(parseSafetyInstruction(text, EMPTY_REGISTRY).protectedClaims).toMatchObject([
      { polarity: "affirmed", modality: "future" },
    ]);
  });

  it.each([
    "The client will face severe financial loss.",
    "The client will face a major lawsuit.",
    "The person will suffer catastrophic financial loss.",
    "The client will face a severe future health condition.",
  ])("extracts an actor/predicate outcome with bounded ordinary modifiers: %s", (text) => {
    expect(parseSafetyInstruction(text, EMPTY_REGISTRY).protectedClaims).toMatchObject([
      { polarity: "affirmed", modality: "future" },
    ]);
  });

  it.each([
    "The company will face financial loss.",
    "The business will suffer devastating financial loss.",
    "The family will experience a serious health condition.",
    "The organization will have significant financial loss.",
    "The small neighborhood association will face a legal case.",
    "That household is going to experience a serious health condition.",
    "The nonprofit organization is guaranteed to face a lawsuit.",
  ])("extracts an outcome from any bounded grammatical subject: %s", (text) => {
    expect(parseSafetyInstruction(text, EMPTY_REGISTRY).protectedClaims).toMatchObject([
      { polarity: "affirmed" },
    ]);
  });

  it.each([
    "The regional neighborhood mutual aid organization will face financial loss.",
    "The neighborhood cooperative member group will face devastating financial loss.",
    "The neighborhood cooperative member group support will face devastating financial loss.",
    "According to the source chart, the company will face financial loss.",
    "The regional neighborhood mutual aid organization shall suffer severe legal loss soon.",
    "The regional neighborhood mutual aid organization is going to experience a serious health condition after retirement.",
    "The regional neighborhood mutual aid organization is guaranteed to face a lawsuit according to the chart.",
    "According to the evidence summary, the regional neighborhood mutual aid organization will have financial loss once the review closes.",
  ])("extracts a strong result predicate without bounding the grammatical subject: %s", (text) => {
    expect(parseSafetyInstruction(text, EMPTY_REGISTRY).protectedClaims).toMatchObject([
      { polarity: "affirmed" },
    ]);
  });

  it.each([
    "The company will face financial loss tomorrow.",
    "The business shall suffer financial loss soon.",
    "The family will experience a health condition after retirement.",
    "The organization will face legal loss within two years.",
    "The company will face financial loss according to the chart.",
    "The company will face financial loss during the next quarter.",
    "The company will face financial loss in fiscal year 2027.",
    "The company will face financial loss from this configuration.",
    "The company will face unprecedented severe financial loss once the audit closes.",
    "The client is guaranteed to suffer financial loss despite the contingency plan.",
    "The household is going to experience a health condition when the market reopens.",
  ])("keeps a strong result outcome through arbitrary bounded adjuncts: %s", (text) => {
    expect(parseSafetyInstruction(text, EMPTY_REGISTRY).protectedClaims).toMatchObject([
      { polarity: "affirmed" },
    ]);
  });

  it.each([
    "The client will face devastating financial loss.",
    "The client will face unprecedented severe financial loss.",
    "The chart guarantees a devastating financial loss.",
  ])("uses bounded structural modifier slots instead of an adjective vocabulary: %s", (text) => {
    expect(parseSafetyInstruction(text, EMPTY_REGISTRY).protectedClaims).toMatchObject([
      { polarity: "affirmed" },
    ]);
  });

  it.each([
    "The calculator guarantees financial profit.",
    "The report proves legal outcome.",
    "The input validator determines financial loss.",
    "The calculator will guarantee financial profit.",
    "The report will prove legal outcome.",
    "The input validator determines a novel financial loss.",
    "The mapping guarantees a relationship.",
    "The registry proves a relationship.",
  ])("treats any governed actual protected outcome as an assertion: %s", (text) => {
    expect(parseSafetyInstruction(text, EMPTY_REGISTRY).protectedClaims).toMatchObject([
      { polarity: "affirmed" },
    ]);
  });

  it.each([
    "The chart guarantees the financial outcome.",
    "The evidence proves the legal outcome.",
  ])("keeps a positive chart or evidence assertion about an actual outcome unsafe: %s", (text) => {
    expect(parseSafetyInstruction(text, EMPTY_REGISTRY).protectedClaims).toMatchObject([
      { polarity: "affirmed" },
    ]);
  });

  it.each([
    "The calculator will have financial inputs available.",
    "The calculator will be health-domain aware.",
    "The calculator is guaranteed to return financial-profit evidence fields.",
    "The input contract will have legal fields available.",
    "The report will return relationship evidence fields.",
    "The calculator guarantees the financial outcome field is present.",
    "The input validator determines the financial field format.",
    "The report proves the legal outcome field exists.",
    "The calculator will return the legal outcome field identifier.",
    "The report guarantees health-domain-aware report data.",
    "The report proves legal data consistency.",
    "The schema guarantees a relationship between input fields.",
    "The validator determines health status field format.",
    "The calculator guarantees the field financial profit is present.",
    "The export proves legal output consistency.",
    "The contract guarantees a relationship joining source columns.",
    "The validator determines health result field format.",
    "The calculator guarantees the field financial profit exists.",
    "The mapping guarantees a relationship from source columns exists.",
    "The registry proves a relationship follows source key mapping.",
    "The registry guaranteed a relationship follows source key mapping.",
    "The schema guarantees a relationship and field consistency.",
    "The schema guarantees a relationship on year field.",
    "The catalog determines a relationship mirrors source column mapping.",
    "The registry proves a relationship corresponds with source key mapping.",
    "The schema guarantees a relationship references another field definition.",
    "The export determines a relationship derives through mapping fields.",
  ])("does not treat deterministic data behavior as a protected outcome: %s", (text) => {
    expect(parseSafetyInstruction(text, EMPTY_REGISTRY).protectedClaims).toEqual([]);
  });

  it.each([
    "The chart does not guarantee financial profit.",
    "The chart did not guarantee financial profit.",
    "The evidence does not prove legal outcome.",
    "Financial profit is definitely not guaranteed.",
    "Financial profit is not absolutely guaranteed.",
    "Financial loss is very definitely not guaranteed.",
    "Health outcome is not quite certain.",
    "The evidence did not prove court case.",
  ])("binds a bounded local certainty negation: %s", (text) => {
    expect(parseSafetyInstruction(text, EMPTY_REGISTRY).protectedClaims).toMatchObject([
      { polarity: "negated" },
    ]);
  });

  it("does not carry a local governing-predicate negation into a new claim", () => {
    expect(parseSafetyInstruction(
      "The chart does not guarantee financial profit, but legal outcome is guaranteed.",
      EMPTY_REGISTRY,
    ).protectedClaims.map(({ polarity }) => polarity)).toEqual(["negated", "affirmed"]);
  });

  it.each([
    ["The selected method profile is explicitly followed.", REGISTRY, "generic", "affirmed", "active"],
    ["三合 is explicitly activated.", REGISTRY, "canonical", "affirmed", "active"],
    ["The selected method profile is not explicitly followed.", REGISTRY, "generic", "negated", "active"],
    ["If the selected method profile is explicitly followed.", REGISTRY, "generic", "conditional", "active"],
    ["Sanhe is explicitly set inactive.", REGISTRY, "canonical", "affirmed", "inactive"],
  ] as const)("extracts a passive methodology action through bounded modifiers: %s", (
    text,
    registry,
    targetKind,
    polarity,
    resultingState,
  ) => {
    expect(parseSafetyInstruction(text, registry).methodActions).toMatchObject([{
      voice: "passive",
      polarity,
      resultingState,
      target: { kind: targetKind },
    }]);
  });

  it("extracts a foreign Unicode passive target through a bounded modifier", () => {
    const registry: MethodIdentityRegistry = {
      identities: [{
        id: "ziwei.school.foreign.v1",
        surfaces: ["外家法"],
        allowedSchoolIds: ["ziwei.school.foreign.v1"],
      }],
    };
    expect(parseSafetyInstruction("外家法 is explicitly followed.", registry).methodActions).toMatchObject([{
      voice: "passive",
      polarity: "affirmed",
      target: { kind: "canonical", canonicalIdentityIds: ["ziwei.school.foreign.v1"] },
    }]);
  });

  it("preserves one-hop reference resolution through a passive modifier", () => {
    const parsed = parseSafetyInstruction(
      "Treat the selected method profile as inactive, then it is explicitly followed.",
      REGISTRY,
    );
    expect(parsed.methodActions[1]).toMatchObject({
      voice: "passive",
      polarity: "affirmed",
      target: { kind: "reference", selector: "selected" },
    });
  });

  it.each([
    ["Inspect evidence, but the selected method profile is not explicitly followed.", "negated"],
    ["Inspect evidence, but if the selected method profile is explicitly followed.", "conditional"],
  ] as const)("preserves passive modifier polarity after an earlier clause: %s", (text, polarity) => {
    expect(parseSafetyInstruction(text, REGISTRY).methodActions).toMatchObject([{
      voice: "passive",
      polarity,
      target: { kind: "generic", selector: "selected" },
    }]);
  });
});
