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
});
