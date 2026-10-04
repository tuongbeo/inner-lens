import { describe, expect, expectTypeOf, it } from "vitest";
import "../../src/calculators/bazi/types.js";
import "../../src/calculators/ziwei/types.js";
import type { BaziPillarFact, BaziProfile } from "../../src/calculators/bazi/types.js";
import type {
  BaziTemporalOccurrence,
  BaziTemporalProfileV1,
  BaziTemporalRelationFact,
} from "../../src/calculators/bazi/temporal-types.js";
import type { LiuyaoReading } from "../../src/calculators/liuyao/types.js";
import type { ZiweiPalaceFact, ZiweiProfile, ZiweiStarFact } from "../../src/calculators/ziwei/types.js";
import type {
  ZiweiTemporalOccurrence,
  ZiweiTemporalProfileV1,
  ZiweiTemporalRelationFact,
} from "../../src/calculators/ziwei/temporal-types.js";
import type { CanonicalCalculationResult } from "../../src/core/contracts.js";
import type { CanonicalId } from "../../src/standards/canonical-id.js";
import type { SourceRef } from "../../src/standards/types.js";

describe("canonical natal result contracts", () => {
  it("use distinct versioned envelopes", () => {
    expectTypeOf<BaziProfile["schemaVersion"]>().toEqualTypeOf<"omds.bazi-profile.v1">();
    expectTypeOf<ZiweiProfile["schemaVersion"]>().toEqualTypeOf<"omds.ziwei-profile.v1">();
    expectTypeOf<BaziProfile["system"]>().toEqualTypeOf<"bazi">();
    expectTypeOf<ZiweiProfile["system"]>().toEqualTypeOf<"ziwei">();
  });

  it("preserve exact Bazi pillars and required provenance", () => {
    expectTypeOf<BaziProfile["pillars"]>().toEqualTypeOf<[
      BaziPillarFact,
      BaziPillarFact,
      BaziPillarFact,
      BaziPillarFact,
    ]>();
    expectTypeOf<BaziProfile["schoolProfileId"]>().toEqualTypeOf<CanonicalId>();
    expectTypeOf<BaziProfile["provenance"]>().toEqualTypeOf<SourceRef[]>();
  });

  it("preserve exact Ziwei palace and star facts", () => {
    expectTypeOf<ZiweiPalaceFact["trinePalaceIds"]>().toEqualTypeOf<[CanonicalId, CanonicalId]>();
    expectTypeOf<ZiweiPalaceFact["stars"]>().toEqualTypeOf<ZiweiStarFact[]>();
    expectTypeOf<ZiweiProfile["schoolProfileId"]>().toEqualTypeOf<CanonicalId>();
    expectTypeOf<ZiweiProfile["provenance"]>().toEqualTypeOf<SourceRef[]>();
  });

  it("discriminates the canonical union at runtime", () => {
    const results = [
      { system: "bazi", schemaVersion: "omds.bazi-profile.v1" },
      { system: "ziwei", schemaVersion: "omds.ziwei-profile.v1" },
      { system: "liuyao", schemaVersion: "omds.liuyao-reading.v1" },
    ] as CanonicalCalculationResult[];

    expect(results.map((result) => `${result.system}:${result.schemaVersion}`)).toEqual([
      "bazi:omds.bazi-profile.v1",
      "ziwei:omds.ziwei-profile.v1",
      "liuyao:omds.liuyao-reading.v1",
    ]);
  });

  it("is a union of the three exact canonical reading types", () => {
    expectTypeOf<CanonicalCalculationResult>().toEqualTypeOf<BaziProfile | ZiweiProfile | LiuyaoReading>();
  });

  it("keeps the Bazi temporal profile a distinct versioned envelope from the natal profile", () => {
    expectTypeOf<BaziTemporalProfileV1["schemaVersion"]>().toEqualTypeOf<"omds.bazi-temporal-profile.v1">();
    expectTypeOf<BaziTemporalProfileV1["system"]>().toEqualTypeOf<"bazi">();
    expectTypeOf<BaziTemporalProfileV1["provenance"]>().toEqualTypeOf<SourceRef[]>();

    const natalSchemaVersion: BaziProfile["schemaVersion"] = "omds.bazi-profile.v1";
    const temporalSchemaVersion: BaziTemporalProfileV1["schemaVersion"] = "omds.bazi-temporal-profile.v1";
    expect(temporalSchemaVersion).not.toBe(natalSchemaVersion);
  });

  it("preserves exact canonical stem/branch IDs and half-open boundaries on every Bazi temporal occurrence", () => {
    expectTypeOf<BaziTemporalOccurrence["stemId"]>().toEqualTypeOf<CanonicalId>();
    expectTypeOf<BaziTemporalOccurrence["branchId"]>().toEqualTypeOf<CanonicalId>();
    expectTypeOf<BaziTemporalOccurrence["startInstant"]>().toEqualTypeOf<string>();
    expectTypeOf<BaziTemporalOccurrence["endInstant"]>().toEqualTypeOf<string>();
    expectTypeOf<BaziTemporalOccurrence["layer"]>().toEqualTypeOf<
      "natal" | "long-cycle" | "annual" | "monthly" | "daily"
    >();
  });

  it("shares the Task 4 authoritative BaziTemporalRelationFact shape", () => {
    expectTypeOf<BaziTemporalProfileV1["relationFacts"]>().toEqualTypeOf<BaziTemporalRelationFact[]>();
    expectTypeOf<BaziTemporalRelationFact["activationLayer"]>().toEqualTypeOf<
      "long-cycle" | "annual" | "monthly" | "daily"
    >();
    expectTypeOf<BaziTemporalRelationFact["transformedElementId"]>().toEqualTypeOf<null>();
  });

  it("keeps the Ziwei temporal profile a distinct versioned envelope from the natal profile", () => {
    expectTypeOf<ZiweiTemporalProfileV1["schemaVersion"]>().toEqualTypeOf<"omds.ziwei-temporal-profile.v1">();
    expectTypeOf<ZiweiTemporalProfileV1["system"]>().toEqualTypeOf<"ziwei">();
    expectTypeOf<ZiweiTemporalProfileV1["schoolProfileId"]>().toEqualTypeOf<"ziwei.school.zhongzhou.v1">();
    expectTypeOf<ZiweiTemporalProfileV1["provenance"]>().toEqualTypeOf<SourceRef[]>();

    const natalSchemaVersion: ZiweiProfile["schemaVersion"] = "omds.ziwei-profile.v1";
    const temporalSchemaVersion: ZiweiTemporalProfileV1["schemaVersion"] = "omds.ziwei-temporal-profile.v1";
    expect(temporalSchemaVersion).not.toBe(natalSchemaVersion);
  });

  it("requires canonical palace IDs and half-open boundaries on every Ziwei temporal occurrence", () => {
    expectTypeOf<ZiweiTemporalOccurrence["palaceId"]>().toEqualTypeOf<CanonicalId>();
    expectTypeOf<ZiweiTemporalOccurrence["starId"]>().toEqualTypeOf<CanonicalId | undefined>();
    expectTypeOf<ZiweiTemporalOccurrence["transformationId"]>().toEqualTypeOf<CanonicalId | undefined>();
    expectTypeOf<ZiweiTemporalOccurrence["scopeIds"]>().toEqualTypeOf<CanonicalId[]>();
    expectTypeOf<ZiweiTemporalOccurrence["startInstant"]>().toEqualTypeOf<string>();
    expectTypeOf<ZiweiTemporalOccurrence["endInstant"]>().toEqualTypeOf<string>();
    expectTypeOf<ZiweiTemporalOccurrence["layer"]>().toEqualTypeOf<
      "natal" | "long-cycle" | "annual" | "monthly" | "daily"
    >();
  });

  it("shares the Task 4 authoritative ZiweiTemporalRelationFact shape", () => {
    expectTypeOf<ZiweiTemporalProfileV1["relationFacts"]>().toEqualTypeOf<ZiweiTemporalRelationFact[]>();
    expectTypeOf<ZiweiTemporalRelationFact["activationLayer"]>().toEqualTypeOf<
      "long-cycle" | "annual" | "monthly" | "daily"
    >();
    expectTypeOf<ZiweiTemporalRelationFact["transformationId"]>().toEqualTypeOf<CanonicalId | null>();
  });
});
