/**
 * Palace relations in the twelve-palace ring, by palace `index` 0 to 11. These are the same
 * definitions the canonical adapter uses for `oppositePalaceId` and `trinePalaceIds`
 * (`src/calculators/ziwei/canonical-adapter.ts`); `test/ui/ziwei-relations.test.ts` keeps them equal.
 */
export function palaceRelations(index: number): { opposite: number; trines: [number, number] } {
  if (!Number.isInteger(index) || index < 0 || index > 11) throw new RangeError(`Palace index must be an integer from 0 to 11, got ${index}.`);
  return { opposite: (index + 6) % 12, trines: [(index + 4) % 12, (index + 8) % 12] };
}
