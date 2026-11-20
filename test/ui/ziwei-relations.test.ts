import { describe, expect, it } from "vitest";

import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import { palaceRelations } from "../../src/ui/ziwei-relations.js";

describe("palaceRelations", () => {
  it("matches the canonical opposite and trine palaces", async () => {
    const calculator = new ZiweiCalculator();
    for (const [birthDate, birthTime, gender] of [["1991-02-01", "19:45", "M"], ["1985-03-15", "06:30", "F"], ["2000-12-20", "23:30", "M"]] as const) {
      const canonical = (await calculator.calculate({
        system: "ziwei",
        birth: { subjectName: "Relations", birthDate, birthTime, timezone: "Asia/Ho_Chi_Minh", gender },
      })) as unknown as { palaces: Array<{ palaceId: string; oppositePalaceId: string; trinePalaceIds: [string, string] }> };
      const position = (id: string) => canonical.palaces.findIndex((palace) => palace.palaceId === id);
      expect(canonical.palaces).toHaveLength(12);
      canonical.palaces.forEach((palace, index) => {
        expect(palaceRelations(index), `${birthDate} palace ${index}`).toEqual({
          opposite: position(palace.oppositePalaceId),
          trines: [position(palace.trinePalaceIds[0]), position(palace.trinePalaceIds[1])],
        });
      });
    }
  });

  it("rejects an invalid index", () => {
    for (const bad of [-1, 12, 1.5, Number.NaN]) expect(() => palaceRelations(bad)).toThrow(RangeError);
  });
});
