import { parseCanonicalId, type CanonicalId } from "../../standards/canonical-id.js";
import type { SourceRef } from "../../standards/types.js";
import { liuyaoStaticTables } from "./generated/static-tables.js";
import { freezeSourceRefs } from "./provenance.js";
import type { GanzhiContext } from "./types.js";

export interface StrengthLine {
  branchId: CanonicalId;
}

const BRANCH_IDS = Object.freeze([
  parseCanonicalId("common.branch.zi"),
  parseCanonicalId("common.branch.chou"),
  parseCanonicalId("common.branch.yin"),
  parseCanonicalId("common.branch.mao"),
  parseCanonicalId("common.branch.chen"),
  parseCanonicalId("common.branch.si"),
  parseCanonicalId("common.branch.wu"),
  parseCanonicalId("common.branch.wei"),
  parseCanonicalId("common.branch.shen"),
  parseCanonicalId("common.branch.you"),
  parseCanonicalId("common.branch.xu"),
  parseCanonicalId("common.branch.hai"),
]);

const GENERATED_ELEMENT_BY_ELEMENT: Readonly<Record<string, CanonicalId>> = Object.freeze({
  "common.element.wood": parseCanonicalId("common.element.fire"),
  "common.element.fire": parseCanonicalId("common.element.earth"),
  "common.element.earth": parseCanonicalId("common.element.metal"),
  "common.element.metal": parseCanonicalId("common.element.water"),
  "common.element.water": parseCanonicalId("common.element.wood"),
});

const branchElementById = new Map<CanonicalId, CanonicalId>();
for (const assignments of Object.values(liuyaoStaticTables.najiaByTrigram)) {
  for (const assignment of assignments) {
    const current = branchElementById.get(assignment.branchId);
    if (current !== undefined && current !== assignment.elementId) {
      throw new Error(`Conflicting generated element assignments for ${assignment.branchId}`);
    }
    branchElementById.set(assignment.branchId, assignment.elementId);
  }
}
if (branchElementById.size !== 12 || BRANCH_IDS.some((branchId) => !branchElementById.has(branchId))) {
  throw new Error("Generated Liuyao tables must cover all twelve branch-element assignments.");
}

const STATE_IDS = Object.freeze({
  monthSupported: parseCanonicalId("liuyao.state.month-supported"),
  monthBroken: parseCanonicalId("liuyao.state.month-broken"),
  daySupported: parseCanonicalId("liuyao.state.day-supported"),
  dayClashed: parseCanonicalId("liuyao.state.day-clashed"),
  void: parseCanonicalId("liuyao.state.void"),
});

export const strengthSourceRefs: readonly Readonly<SourceRef>[] = freezeSourceRefs([
  {
    sourceId: "yaomancy-liuyao-engine",
    revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3",
    locator: "liuyao/analysis.py:23-38,118-156,194-195",
    note: "Pinned element support, branch-clash, month-break, day-clash, and void membership facts; emitted here independently without a score or verdict.",
  },
  {
    sourceId: "yigram-najia-rules",
    revision: "0bb53f14c1cd379afeeccaa5a3dbb8531686ffe9",
    locator: "rules/najia-branches.md:Earthly branch → element",
    note: "Pinned branch-element assignments used to evaluate month and day support.",
  },
]);

function requireElement(branchId: CanonicalId): CanonicalId {
  const elementId = branchElementById.get(branchId);
  if (!elementId) throw new Error(`Unknown Liuyao branch for strength derivation: ${branchId}`);
  return elementId;
}

function supports(sourceBranchId: CanonicalId, targetBranchId: CanonicalId): boolean {
  const sourceElementId = requireElement(sourceBranchId);
  const targetElementId = requireElement(targetBranchId);
  return sourceElementId === targetElementId
    || GENERATED_ELEMENT_BY_ELEMENT[sourceElementId] === targetElementId;
}

function clashes(left: CanonicalId, right: CanonicalId): boolean {
  const leftIndex = BRANCH_IDS.indexOf(left);
  const rightIndex = BRANCH_IDS.indexOf(right);
  if (leftIndex < 0 || rightIndex < 0) throw new Error("Unknown Liuyao branch in clash derivation.");
  return (leftIndex + 6) % 12 === rightIndex;
}

/** Emit stable, independent month/day/void markers without aggregation. */
export function deriveStrengthStates(line: StrengthLine, ganzhi: GanzhiContext): CanonicalId[] {
  requireElement(line.branchId);
  const stateIds: CanonicalId[] = [];
  const observed = new Set<CanonicalId>();
  const add = (stateId: CanonicalId): void => {
    if (!observed.has(stateId)) {
      observed.add(stateId);
      stateIds.push(stateId);
    }
  };

  if (supports(ganzhi.month.branchId, line.branchId)) add(STATE_IDS.monthSupported);
  if (clashes(ganzhi.month.branchId, line.branchId)) add(STATE_IDS.monthBroken);
  if (supports(ganzhi.day.branchId, line.branchId)) add(STATE_IDS.daySupported);
  if (clashes(ganzhi.day.branchId, line.branchId)) add(STATE_IDS.dayClashed);
  if (ganzhi.voidBranchIds.includes(line.branchId)) add(STATE_IDS.void);
  return stateIds;
}
