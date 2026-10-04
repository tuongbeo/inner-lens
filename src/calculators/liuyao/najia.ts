import type { CanonicalId } from "../../standards/canonical-id.js";
import { liuyaoNajiaStemTables } from "./generated/najia-stems.js";
import { liuyaoStaticTables } from "./generated/static-tables.js";
import type { HexagramFact } from "./types.js";

export interface NajiaAssignment {
  position: 1 | 2 | 3 | 4 | 5 | 6;
  stemId: CanonicalId;
  branchId: CanonicalId;
  elementId: CanonicalId;
}

function tableForTrigram(trigramId: CanonicalId) {
  const branchesAndElements = liuyaoStaticTables.najiaByTrigram[trigramId];
  const stemIds = liuyaoNajiaStemTables.stemIdsByTrigram[trigramId];
  if (!branchesAndElements || branchesAndElements.length !== 6 || !stemIds || stemIds.length !== 6) {
    throw new Error(`Missing generated Jingfang Najia table for ${trigramId}`);
  }
  return { branchesAndElements, stemIds };
}

/**
 * Assign Jingfang Najia by lower/upper trigram in bottom-to-top order.
 *
 * `dayStemId` is accepted for compatibility with the plan interface only. It
 * does not influence Najia; Task 4 uses it separately to derive Six Spirits.
 */
export function assignNajia(
  hexagram: HexagramFact,
  dayStemId: CanonicalId | null = null,
): NajiaAssignment[] {
  void dayStemId;
  const lower = tableForTrigram(hexagram.lowerTrigramId);
  const upper = tableForTrigram(hexagram.upperTrigramId);

  return Array.from({ length: 6 }, (_, offset) => {
    const table = offset < 3 ? lower : upper;
    const source = table.branchesAndElements[offset];
    const stemId = table.stemIds[offset];
    if (!source || !stemId) throw new Error(`Incomplete generated Najia assignment at line ${offset + 1}`);
    return {
      position: (offset + 1) as NajiaAssignment["position"],
      stemId,
      branchId: source.branchId,
      elementId: source.elementId,
    };
  });
}
