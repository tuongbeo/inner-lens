import { describe, expect, it } from "vitest";

import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";
import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";
import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import {
  assertCanonicalIdsResolve,
  assertCatalogCanonicalCompleteness,
  collectCanonicalIds,
} from "../../src/standards/canonical-completeness.js";
import { omdsCatalogData } from "../../src/standards/generated/omds-catalog.js";
import type { OmdsCatalogData } from "../../src/standards/types.js";

function cloneCatalog(): OmdsCatalogData {
  return structuredClone(omdsCatalogData);
}

describe("canonical ID collection", () => {
  it("recurses arrays and plain records in first-seen order and de-duplicates", () => {
    expect(collectCanonicalIds({
      first: "common.element.wood",
      nested: [
        "bazi.school.ziping-structure.v1",
        { duplicate: "common.element.wood", last: "ziwei.star.ziwei" },
      ],
      malformed: ["common.element.Wood", "common.element.wood.", "x.common.element.wood"],
    })).toEqual([
      "common.element.wood",
      "bazi.school.ziping-structure.v1",
      "ziwei.star.ziwei",
    ]);
  });

  it("fails safely on cycles, accessors, sparse arrays, and non-plain objects", () => {
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    expect(() => collectCanonicalIds(cyclic)).toThrow("cycle");

    const accessor = Object.defineProperty({}, "value", { enumerable: true, get: () => "common.element.wood" });
    expect(() => collectCanonicalIds(accessor)).toThrow("accessor");

    const sparse = new Array(2);
    sparse[1] = "common.element.wood";
    expect(() => collectCanonicalIds(sparse)).toThrow("sparse array");
    expect(() => collectCanonicalIds(new Date(0))).toThrow("non-plain object");
  });
});

describe("cross-system canonical completeness", () => {
  it("resolves every canonical ID from deterministic representative outputs", async () => {
    const results = await Promise.all([
      new LiuyaoCalculator().calculate({
        system: "liuyao",
        liuyao: {
          lines: [6, 7, 8, 9, 7, 8],
          question: "What should I reflect on?",
          castAt: "2026-08-30T12:34:00+07:00",
          timezone: "Asia/Ho_Chi_Minh",
        },
      }),
      new BaziCalculator().calculate({
        system: "bazi",
        birth: { birthDate: "2000-08-01", birthTime: "16:54", gender: "M" },
      }),
      new ZiweiCalculator().calculate({
        system: "ziwei",
        birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
      }),
    ]);

    for (const result of results) {
      expect(collectCanonicalIds(result).length).toBeGreaterThan(0);
      expect(() => assertCanonicalIdsResolve(result, omdsCatalogData)).not.toThrow();
    }
  });

  it("resolves every canonical reference in definitions, schools, disputes, and cards", () => {
    expect(() => assertCatalogCanonicalCompleteness(omdsCatalogData)).not.toThrow();
  });

  it("rejects a missing emitted definition or school", async () => {
    const bazi = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { birthDate: "2000-08-01", birthTime: "16:54", gender: "M" },
    });
    for (const missingId of ["common.stem.xin", "bazi.school.ziping-structure.v1"]) {
      const catalog = cloneCatalog();
      catalog.definitions = catalog.definitions.filter(({ id }) => id !== missingId);
      catalog.schools = catalog.schools.filter(({ id }) => id !== missingId);
      expect(() => assertCanonicalIdsResolve(bazi, catalog)).toThrow(
        `Unresolved canonical ID: ${missingId}`,
      );
    }
  });

  it("rejects missing method-card and dispute references", () => {
    const missingCard = cloneCatalog();
    missingCard.methodCards = missingCard.methodCards.filter(
      ({ id }) => id !== "bazi.method.verify-chart.v1",
    );
    expect(() => assertCatalogCanonicalCompleteness(missingCard)).toThrow(
      "Unresolved canonical ID: bazi.method.verify-chart.v1",
    );

    const missingDispute = cloneCatalog();
    missingDispute.disputes = [];
    expect(() => assertCatalogCanonicalCompleteness(missingDispute)).toThrow(
      "Unresolved canonical ID: bazi.dispute.useful-god-concepts",
    );
  });

  it("rejects duplicate first-class IDs even when collectors de-duplicate references", () => {
    const duplicate = cloneCatalog();
    duplicate.definitions.push(structuredClone(duplicate.definitions[0]!));
    expect(() => assertCatalogCanonicalCompleteness(duplicate)).toThrow(
      `Duplicate canonical ID: ${duplicate.definitions[0]!.id}`,
    );
  });
});
