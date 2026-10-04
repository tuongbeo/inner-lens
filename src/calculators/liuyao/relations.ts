import { parseCanonicalId, type CanonicalId } from "../../standards/canonical-id.js";

const generatedByElement: Readonly<Record<string, CanonicalId>> = Object.freeze({
  "common.element.wood": parseCanonicalId("common.element.fire"),
  "common.element.fire": parseCanonicalId("common.element.earth"),
  "common.element.earth": parseCanonicalId("common.element.metal"),
  "common.element.metal": parseCanonicalId("common.element.water"),
  "common.element.water": parseCanonicalId("common.element.wood"),
});

const controlledByElement: Readonly<Record<string, CanonicalId>> = Object.freeze({
  "common.element.wood": parseCanonicalId("common.element.earth"),
  "common.element.earth": parseCanonicalId("common.element.water"),
  "common.element.water": parseCanonicalId("common.element.fire"),
  "common.element.fire": parseCanonicalId("common.element.metal"),
  "common.element.metal": parseCanonicalId("common.element.wood"),
});

/** Derive a line's Six Relation with the palace element as the reference self. */
export function deriveRelation(
  palaceElementId: CanonicalId,
  lineElementId: CanonicalId,
): CanonicalId {
  if (!Object.hasOwn(generatedByElement, palaceElementId) || !Object.hasOwn(generatedByElement, lineElementId)) {
    throw new Error(`Six Relations require canonical five-element IDs: ${palaceElementId}, ${lineElementId}`);
  }
  if (palaceElementId === lineElementId) {
    return parseCanonicalId("liuyao.relation.siblings");
  }
  if (generatedByElement[lineElementId] === palaceElementId) {
    return parseCanonicalId("liuyao.relation.parents");
  }
  if (generatedByElement[palaceElementId] === lineElementId) {
    return parseCanonicalId("liuyao.relation.offspring");
  }
  if (controlledByElement[palaceElementId] === lineElementId) {
    return parseCanonicalId("liuyao.relation.wealth");
  }
  if (controlledByElement[lineElementId] === palaceElementId) {
    return parseCanonicalId("liuyao.relation.official-ghost");
  }
  throw new Error(`Unable to derive Six Relation for ${palaceElementId} and ${lineElementId}`);
}
