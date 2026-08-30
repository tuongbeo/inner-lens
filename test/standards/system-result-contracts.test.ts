import { describe, expect, expectTypeOf, it } from "vitest";
import "../../src/calculators/bazi/types.js";
import "../../src/calculators/ziwei/types.js";
import type { BaziPillarFact, BaziProfile } from "../../src/calculators/bazi/types.js";
import type { LiuyaoReading } from "../../src/calculators/liuyao/types.js";
import type { ZiweiPalaceFact, ZiweiProfile, ZiweiStarFact } from "../../src/calculators/ziwei/types.js";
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
});
