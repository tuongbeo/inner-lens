import { describe, expect, it } from "vitest";

import { buildAttributionDisplays } from "../../src/interpretation/runtime/attribution-display.js";
import { attributionDisplaySchema } from "../../src/interpretation/runtime/contracts.js";
import type { CanonicalId } from "../../src/standards/canonical-id.js";
import type { AttributionCatalogData } from "../../src/standards/generated/attribution-catalog.js";
import type { AttributionDetail, AttributionRecord } from "../../src/standards/types.js";

const id = (value: string) => value as CanonicalId;

const detail: AttributionDetail = {
  searchScope: "Searched scope text.",
  machineCondition: "Machine condition text.",
  variants: [{ sourceId: "display-source-alpha", locator: "variant", quote: "variant quote" }],
  limits: ["First limit.", "Second limit."],
};

function record(
  attributionId: string,
  concordance: AttributionRecord["concordance"],
  extra: Partial<AttributionRecord> = {},
): AttributionRecord {
  return {
    id: id(attributionId),
    topic: "career",
    schoolProfileId: id("bazi.school.ziping-structure.v1"),
    methodCardId: id("bazi.method.career-attribution.v1"),
    claimRuleId: id("bazi.claim.career-attribution.v1"),
    subject: { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.direct-officer"), pillar: "year", visibility: "stem" },
    attributionText: `Theo 《Alpha》, short text of ${attributionId}.`,
    sources: [{ sourceId: "display-source-alpha", locator: "test", quote: "test" }],
    concordance,
    counterChecks: [],
    reviews: [],
    ...extra,
  } as AttributionRecord;
}

const singleId = "bazi.attribution.display-single.v1";
const agreeId = "bazi.attribution.display-agree.v1";
const partialId = "bazi.attribution.display-partial.v1";
const conflictId = "bazi.attribution.display-conflict.v1";

const catalog: AttributionCatalogData = {
  version: 1,
  records: [
    record(singleId, "single-source", { attributionDetail: detail }),
    record(agreeId, "agree"),
    record(partialId, "partial"),
    record(conflictId, "conflict"),
  ],
  sources: {
    "display-source-alpha": { title: "Alpha", citeAs: ["Alpha"], lineageGroup: "display-lineage-alpha" },
  },
};

function evidence(attributionId?: string) {
  return {
    evidenceId: "bazi:pillars[0].tenGodIds[0]:bazi.ten-god.direct-officer",
    factPath: "pillars[0].tenGodIds[0]",
    canonicalIds: ["bazi.ten-god.direct-officer"],
    methodCardId: "bazi.method.career-attribution.v1",
    claimRuleId: "bazi.claim.career-attribution.v1",
    temporalLayer: "natal",
    provenanceRef: "test",
    ...(attributionId === undefined ? {} : { attributionId }),
  };
}

function block(supporting: ReturnType<typeof evidence>[], counter: ReturnType<typeof evidence>[] = [], centralFinding = "Original central finding.") {
  return {
    claimId: "career-1",
    claimRuleId: "bazi.claim.career-attribution.v1",
    domain: "career",
    centralFinding,
    supportingEvidence: supporting,
    counterEvidence: counter,
    mechanism: "Mechanism.",
    supportLevel: "exploratory",
    limitations: [],
  };
}

function report(language: "vi" | "en", domainAnalysis: unknown[], structuralDiagnosis: unknown[] = []) {
  return {
    readingContract: { language },
    structuralDiagnosis,
    domainAnalysis,
  };
}

describe("buildAttributionDisplays", () => {
  it("builds one display per cited attributionId from the catalog", () => {
    const displays = buildAttributionDisplays(report("vi", [
      block([evidence(agreeId), evidence(singleId), evidence()], [evidence(agreeId)]),
      block([evidence(singleId)]),
    ]), catalog);
    expect(displays).toEqual([
      { attributionId: agreeId, concordance: "agree", short: `Theo 《Alpha》, short text of ${agreeId}.`, badges: ["Theo cổ thư"] },
      {
        attributionId: singleId,
        concordance: "single-source",
        short: `Theo 《Alpha》, short text of ${singleId}.`,
        detail,
        badges: ["Theo cổ thư", "Chưa có nguồn độc lập thứ hai", "Mức thăm dò, độ tin cậy thấp"],
      },
    ]);
    expect(Object.hasOwn(displays[0]!, "detail")).toBe(false);
    for (const display of displays) expect(attributionDisplaySchema.parse(display)).toEqual(display);
    // Displays own copies: mutating one never reaches the catalog.
    displays[1]!.detail!.limits.push("mutated");
    expect(detail.limits).toEqual(["First limit.", "Second limit."]);
  });

  it("follows first-citation order across sections, structural diagnosis first", () => {
    const displays = buildAttributionDisplays(report("vi", [block([evidence(agreeId)])], [block([evidence(singleId)])]), catalog);
    expect(displays.map(({ attributionId }) => attributionId)).toEqual([singleId, agreeId]);
  });

  it("badges are Theo cổ thư, Chưa có nguồn độc lập thứ hai, Mức thăm dò, độ tin cậy thấp for single-source vi", () => {
    const [display] = buildAttributionDisplays(report("vi", [block([evidence(singleId)])]), catalog);
    expect(display!.badges).toEqual(["Theo cổ thư", "Chưa có nguồn độc lập thứ hai", "Mức thăm dò, độ tin cậy thấp"]);
  });

  it("en badges", () => {
    const displays = buildAttributionDisplays(report("en", [block([evidence(singleId), evidence(agreeId)])]), catalog);
    expect(displays.map(({ badges }) => badges)).toEqual([
      ["Per classical text", "No independent second source", "Exploratory, low confidence"],
      ["Per classical text"],
    ]);
  });

  it("ignores attributionIds missing from the catalog", () => {
    const displays = buildAttributionDisplays(report("vi", [block([evidence("bazi.attribution.display-missing.v1"), evidence(agreeId)])]), catalog);
    expect(displays.map(({ attributionId }) => attributionId)).toEqual([agreeId]);
  });

  it("ignores partial and conflict records", () => {
    expect(buildAttributionDisplays(report("vi", [block([evidence(partialId), evidence(conflictId)])]), catalog)).toEqual([]);
  });

  it("content does not change when the block prose changes", () => {
    const first = buildAttributionDisplays(report("vi", [block([evidence(singleId)], [], "One wording of the finding.")]), catalog);
    const second = buildAttributionDisplays(report("vi", [block([evidence(singleId)], [], "A completely different, wrong but valid-looking finding.")]), catalog);
    expect(second).toEqual(first);
    expect(first).toHaveLength(1);
  });

  it("returns [] when nothing is cited", () => {
    expect(buildAttributionDisplays(report("vi", [block([evidence()])]), catalog)).toEqual([]);
    expect(buildAttributionDisplays(report("en", []), catalog)).toEqual([]);
  });

  it("rejects a partial or conflict display in the schema (spec 4.2)", () => {
    for (const concordance of ["partial", "conflict"]) {
      expect(attributionDisplaySchema.safeParse({
        attributionId: partialId,
        concordance,
        short: "Short text.",
        badges: ["badge"],
      }).success).toBe(false);
    }
    expect(attributionDisplaySchema.safeParse({
      attributionId: agreeId,
      concordance: "agree",
      short: "Short text.",
      badges: ["badge"],
    }).success).toBe(true);
  });
});
