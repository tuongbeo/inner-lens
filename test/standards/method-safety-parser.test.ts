import { describe, expect, it } from "vitest";
import {
  normalizeSafetyText,
  parseSafetyInstruction,
  segmentSafetyClauses,
  type MethodIdentityRegistry,
} from "../../src/policies/method-safety-parser.js";

const EMPTY_REGISTRY: MethodIdentityRegistry = { identities: [] };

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
});
