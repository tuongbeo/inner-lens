import type { CanonicalId } from "../../standards/canonical-id.js";
import type { SourceRef } from "../../standards/types.js";
import { liuyaoStaticTables } from "./generated/static-tables.js";
import { assignNajia } from "./najia.js";
import { freezeSourceRefs } from "./provenance.js";
import { deriveRelation } from "./relations.js";
import type { HexagramFact, HiddenLineFact } from "./types.js";

const palaceBaseById = new Map<CanonicalId, Readonly<HexagramFact>>();
for (const hexagram of liuyaoStaticTables.hexagrams) {
  if (hexagram.lowerTrigramId !== hexagram.upperTrigramId) continue;
  if (palaceBaseById.has(hexagram.palaceId)) {
    throw new Error(`Duplicate Liuyao palace-base hexagram for ${hexagram.palaceId}`);
  }
  palaceBaseById.set(hexagram.palaceId, hexagram);
}
if (palaceBaseById.size !== 8) {
  throw new Error(`Expected eight Liuyao palace-base hexagrams, received ${palaceBaseById.size}`);
}

export const hiddenLineSourceRefs: readonly Readonly<SourceRef>[] = freezeSourceRefs([{
  sourceId: "yaomancy-liuyao-engine",
  revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3",
  locator: "liuyao/hexagram.py:201-213",
  note: "Pinned rule: only a relation absent from the visible primary chart receives the first matching Najia line from its pure palace-base hexagram.",
}]);

/**
 * Derive hidden lines for relations absent from the six visible primary lines.
 *
 * A relation is emitted at most once: its first palace-base occurrence. Results
 * retain palace-base positions and are ordered bottom-to-top.
 */
export function deriveHiddenLines(
  primary: HexagramFact,
  visibleRelations: readonly CanonicalId[],
): HiddenLineFact[] {
  if (visibleRelations.length !== 6) {
    throw new Error("Liuyao hidden-line derivation requires six visible primary relations.");
  }
  const palaceBase = palaceBaseById.get(primary.palaceId);
  if (!palaceBase) throw new Error(`Missing palace-base hexagram for ${primary.palaceId}`);

  const visible = new Set(visibleRelations);
  const emitted = new Set<CanonicalId>();
  const hidden: HiddenLineFact[] = [];
  for (const assignment of assignNajia(palaceBase)) {
    const relationId = deriveRelation(primary.palaceElementId, assignment.elementId);
    if (visible.has(relationId) || emitted.has(relationId)) continue;
    emitted.add(relationId);
    hidden.push({
      sourcePosition: assignment.position,
      stemId: assignment.stemId,
      branchId: assignment.branchId,
      elementId: assignment.elementId,
      relationId,
    });
  }
  return hidden;
}
