import type { LiuyaoLineValue } from "../../core/contracts.js";
import { parseCanonicalId } from "../../standards/canonical-id.js";
import { deriveHiddenLines } from "./hidden-lines.js";
import { assignNajia } from "./najia.js";
import { deriveRelation } from "./relations.js";
import { spiritSequence } from "./six-spirits.js";
import { deriveStrengthStates } from "./strength.js";
import type {
  GanzhiContext,
  HexagramFact,
  LiuyaoChangedLineFact,
  LiuyaoLineFact,
} from "./types.js";

export interface AssembleLinesInput {
  values: readonly LiuyaoLineValue[];
  primary: HexagramFact;
  changed: HexagramFact | null;
  ganzhi: GanzhiContext | null;
}

function polarityIdForValue(value: LiuyaoLineValue) {
  return parseCanonicalId(`liuyao.polarity.${value === 7 || value === 9 ? "yang" : "yin"}`);
}

function polarityIdForBit(bit: string) {
  if (bit !== "0" && bit !== "1") throw new Error(`Invalid changed-hexagram line bit: ${bit}`);
  return parseCanonicalId(`liuyao.polarity.${bit === "1" ? "yang" : "yin"}`);
}

/** Assemble primary and moving-line facts bottom-to-top, adding time facts only when explicit. */
export function assembleLines(input: AssembleLinesInput): LiuyaoLineFact[] {
  if (input.values.length !== 6) {
    throw new Error("Liuyao line assembly requires exactly six bottom-to-top values.");
  }
  const dayStemId = input.ganzhi?.day.stemId ?? null;
  const primaryAssignments = assignNajia(input.primary, dayStemId);
  const changedAssignments = input.changed ? assignNajia(input.changed, dayStemId) : null;
  const primaryRelations = primaryAssignments.map((assignment) =>
    deriveRelation(input.primary.palaceElementId, assignment.elementId)
  );
  const spirits = input.ganzhi ? spiritSequence(input.ganzhi.day.stemId) : null;
  const hiddenByPosition = new Map(
    input.ganzhi
      ? deriveHiddenLines(input.primary, primaryRelations).map((line) => [line.sourcePosition, line] as const)
      : [],
  );

  return input.values.map((value, offset) => {
    const position = (offset + 1) as LiuyaoLineFact["position"];
    const assignment = primaryAssignments[offset];
    const relationId = primaryRelations[offset];
    if (!assignment || !relationId) throw new Error(`Missing primary Najia assignment at line ${position}`);
    const changing = value === 6 || value === 9;
    const changedAssignment = changing ? changedAssignments?.[offset] : undefined;
    if (changing && (!input.changed || !changedAssignment)) {
      throw new Error(`Moving Liuyao line ${position} requires a changed-hexagram assignment.`);
    }

    const roleIds = [];
    if (position === input.primary.worldLine) roleIds.push(parseCanonicalId("liuyao.role.world"));
    if (position === input.primary.responseLine) roleIds.push(parseCanonicalId("liuyao.role.response"));

    let changed: LiuyaoChangedLineFact | null = null;
    if (changing && input.changed && changedAssignment) {
      changed = {
        polarityId: polarityIdForBit(input.changed.binary[offset]!),
        stemId: changedAssignment.stemId,
        branchId: changedAssignment.branchId,
        elementId: changedAssignment.elementId,
        relationId: deriveRelation(input.primary.palaceElementId, changedAssignment.elementId),
      };
    }

    return {
      position,
      value,
      polarityId: polarityIdForValue(value),
      changing,
      stemId: assignment.stemId,
      branchId: assignment.branchId,
      elementId: assignment.elementId,
      relationId,
      spiritId: spirits?.[offset] ?? null,
      roleIds,
      stateIds: input.ganzhi ? deriveStrengthStates(assignment, input.ganzhi) : [],
      hiddenLine: hiddenByPosition.get(position) ?? null,
      changed,
    };
  });
}
