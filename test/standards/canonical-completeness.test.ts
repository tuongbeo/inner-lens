import { describe, expect, it } from "vitest";

import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";
import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";
import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import {
  assertCanonicalIdsResolve,
  assertCatalogCanonicalCompleteness,
  collectCanonicalIds,
} from "../../src/standards/canonical-completeness.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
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

  it("rejects array extras, symbols, accessors, and indexed cycles", () => {
    const extra = ["common.element.wood"] as unknown[] & { extra?: string };
    extra.extra = "bazi.ten-god.friend";
    expect(() => collectCanonicalIds(extra)).toThrow("non-index array property");

    const selfExtra = [] as unknown[] & { self?: unknown };
    selfExtra.self = selfExtra;
    expect(() => collectCanonicalIds(selfExtra)).toThrow("non-index array property");

    const symbolArray = ["common.element.wood"];
    Object.defineProperty(symbolArray, Symbol("hidden"), {
      enumerable: true,
      value: "bazi.ten-god.friend",
    });
    expect(() => collectCanonicalIds(symbolArray)).toThrow("symbol-keyed array");

    const accessorArray = ["common.element.wood"];
    Object.defineProperty(accessorArray, 0, {
      enumerable: true,
      get: () => "common.element.fire",
    });
    expect(() => collectCanonicalIds(accessorArray)).toThrow("accessor");

    const indexedCycle: unknown[] = [];
    indexedCycle.push(indexedCycle);
    expect(() => collectCanonicalIds(indexedCycle)).toThrow("cycle");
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

    const duplicatePosition = cloneCatalog();
    duplicatePosition.disputes[0]!.positions.push(
      structuredClone(duplicatePosition.disputes[0]!.positions[0]!),
    );
    expect(() => assertCatalogCanonicalCompleteness(duplicatePosition)).toThrow(
      `Duplicate methodology position in ${duplicatePosition.disputes[0]!.id}`,
    );
  });

  it("rejects wrong artifact types and systems in catalog relations", () => {
    const primaryDefinition = cloneCatalog();
    primaryDefinition.schools[0]!.primaryMethods[0] = primaryDefinition.definitions[0]!.id;
    expect(() => assertCatalogCanonicalCompleteness(primaryDefinition)).toThrow(
      /primary method card .* must belong to/,
    );

    const wrongCardSchool = cloneCatalog();
    const baziCard = structuredClone(wrongCardSchool.methodCards.find(({ system }) => system === "bazi")!);
    baziCard.id = parseCanonicalId("bazi.method.review-wrong-school.v1");
    baziCard.schoolProfileId = wrongCardSchool.schools.find(({ system }) => system === "ziwei")!.id;
    wrongCardSchool.methodCards.push(baziCard);
    expect(() => assertCatalogCanonicalCompleteness(wrongCardSchool)).toThrow(
      /method card .* schoolProfileId .* same-system school/,
    );

    const wrongDisputeMethodKind = cloneCatalog();
    wrongDisputeMethodKind.disputes[0]!.positions[0]!.methodId =
      wrongDisputeMethodKind.definitions.find(({ kind }) => kind === "ten-god")!.id;
    expect(() => assertCatalogCanonicalCompleteness(wrongDisputeMethodKind)).toThrow(
      /method concept .* same-system method-concept definition/,
    );

    const wrongDisputeSchoolSystem = cloneCatalog();
    wrongDisputeSchoolSystem.disputes[0]!.positions[0]!.schoolProfileId =
      wrongDisputeSchoolSystem.schools.find(({ system }) => system === "ziwei")!.id;
    expect(() => assertCatalogCanonicalCompleteness(wrongDisputeSchoolSystem)).toThrow(
      /position school .* same-system school/,
    );
  });

  it("requires every method card to have exactly one reciprocal school declaration", () => {
    const orphan = cloneCatalog();
    const orphanCard = orphan.methodCards.find(({ system }) => system === "bazi")!;
    const owner = orphan.schools.find(({ id }) => id === orphanCard.schoolProfileId)!;
    owner.primaryMethods = owner.primaryMethods.filter((id) => id !== orphanCard.id);
    owner.optionalMethods = owner.optionalMethods.filter((id) => id !== orphanCard.id);
    expect(() => assertCatalogCanonicalCompleteness(orphan)).toThrow(
      `OMDS method card ${orphanCard.id} must appear exactly once in ${owner.id}`,
    );

    const duplicate = cloneCatalog();
    const duplicateCard = duplicate.methodCards.find(({ system }) => system === "bazi")!;
    const duplicateOwner = duplicate.schools.find(({ id }) => id === duplicateCard.schoolProfileId)!;
    duplicateOwner.optionalMethods.push(duplicateCard.id);
    expect(() => assertCatalogCanonicalCompleteness(duplicate)).toThrow(
      `OMDS method card ${duplicateCard.id} must appear exactly once in ${duplicateOwner.id}`,
    );
  });

  it("requires school prerequisites to equal the card's exact school", () => {
    const catalog = cloneCatalog();
    const card = catalog.methodCards.find(({ schoolProfileId }) =>
      schoolProfileId === "bazi.school.ziping-structure.v1")!;
    card.requires = [parseCanonicalId("bazi.school.climate-adjustment.v1")];

    expect(() => assertCatalogCanonicalCompleteness(catalog)).toThrow(
      `OMDS school requirement bazi.school.climate-adjustment.v1 must equal ${card.schoolProfileId} for ${card.id}`,
    );
  });

  it("accepts an acyclic required method card in the same system and school profile", () => {
    const catalog = cloneCatalog();
    const provider = catalog.methodCards.find(({ id }) => id === "bazi.method.verify-chart.v1")!;
    const consumer = catalog.methodCards.find(({ id }) => id === "bazi.method.domain-analysis.v1")!;
    consumer.requires.push(provider.id);

    expect(() => assertCatalogCanonicalCompleteness(catalog)).not.toThrow();
  });

  it("rejects a required method card from another school profile", () => {
    const catalog = cloneCatalog();
    const consumer = catalog.methodCards.find(({ id }) => id === "bazi.method.verify-chart.v1")!;
    const foreignProfile = catalog.methodCards.find(({ id }) => id === "bazi.method.climate-adjustment.v1")!;
    consumer.requires.push(foreignProfile.id);

    expect(() => assertCatalogCanonicalCompleteness(catalog)).toThrow(
      `OMDS method-card dependency ${consumer.id} -> ${foreignProfile.id} must share system and schoolProfileId`,
    );
  });

  it("rejects a required method card from another system", () => {
    const catalog = cloneCatalog();
    const consumer = catalog.methodCards.find(({ id }) => id === "bazi.method.verify-chart.v1")!;
    const foreignSystem = catalog.methodCards.find(({ id }) => id === "ziwei.method.domain-analysis.v1")!;
    consumer.requires.push(foreignSystem.id);

    expect(() => assertCatalogCanonicalCompleteness(catalog)).toThrow(
      `OMDS method-card dependency ${consumer.id} -> ${foreignSystem.id} must share system and schoolProfileId`,
    );
  });

  it("rejects a cycle in the complete method-card dependency graph", () => {
    const catalog = cloneCatalog();
    const first = catalog.methodCards.find(({ id }) => id === "bazi.method.verify-chart.v1")!;
    const second = catalog.methodCards.find(({ id }) => id === "bazi.method.domain-analysis.v1")!;
    first.requires.push(second.id);
    second.requires.push(first.id);

    expect(() => assertCatalogCanonicalCompleteness(catalog)).toThrow(
      /OMDS method-card dependency graph must be acyclic/,
    );
  });

  it("rejects wrong artifact types and systems in real result fields", async () => {
    const bazi = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { birthDate: "2000-08-01", birthTime: "16:54", gender: "M" },
    });

    const wrongSchool = structuredClone(bazi);
    wrongSchool.schoolProfileId = omdsCatalogData.definitions[0]!.id;
    expect(() => assertCanonicalIdsResolve(wrongSchool, omdsCatalogData)).toThrow(
      /result schoolProfileId .* same-system school/,
    );

    const wrongSystemFact = structuredClone(bazi);
    wrongSystemFact.dayMasterId = omdsCatalogData.definitions.find(
      ({ system }) => system === "ziwei",
    )!.id;
    expect(() => assertCanonicalIdsResolve(wrongSystemFact, omdsCatalogData)).toThrow(
      /result fact .* same-system or common definition/,
    );
  });
});
