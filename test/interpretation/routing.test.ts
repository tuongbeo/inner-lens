import { describe, expect, it } from "vitest";
import { DOMAIN_TAXONOMY } from "../../src/interpretation/domain-taxonomy.js";
import { COMMON_DOMAINS, DOMAIN_TIER, routeContractIssue, routeSystemIssue } from "../../src/interpretation/routing.js";
import type { TargetPeriodV2 } from "../../src/reports/v2-types.js";

const period = { start: "2026-01-01", end: "2026-12-31", granularity: "annual" } satisfies TargetPeriodV2;

describe("DOMAIN_TIER", () => {
  it("classifies each domain", () => {
    for (const d of ["relationship_partnership", "career_authority", "self_operating_style"] as const) expect(DOMAIN_TIER[d]).toBe("answer");
    for (const d of ["wealth_resources", "family_social", "property_mobility"] as const) expect(DOMAIN_TIER[d]).toBe("structure-only");
    expect(DOMAIN_TIER.health_vitality).toBe("facts-only");
    expect(DOMAIN_TIER.specific_decision_event).toBe("decision");
  });
  it("COMMON_DOMAINS mirrors the taxonomy", () => {
    expect([...COMMON_DOMAINS]).toEqual(DOMAIN_TAXONOMY.map((entry) => entry.commonDomain));
  });
});

describe("routeContractIssue", () => {
  const c = (requestType: "natal" | "question" | "cross-method", targetPeriod: unknown, route?: never) =>
    routeContractIssue({ requestType, targetPeriod: targetPeriod as never, route });
  it("accepts and rejects per route", () => {
    expect(c("natal", null)).toBeNull();
    expect(c("natal", null, "structure" as never)).toBeNull();
    expect(typeof c("natal", period, "structure" as never)).toBe("string");
    expect(typeof c("natal", null, "timing" as never)).toBe("string");
    expect(c("natal", period, "timing" as never)).toBeNull();
    expect(typeof c("natal", null, "cross-method" as never)).toBe("string");
    expect(c("cross-method", null, "cross-method" as never)).toBeNull();
    expect(typeof c("cross-method", null, "structure" as never)).toBe("string");
    expect(c("question", null, "situation" as never)).toBeNull();
    expect(c("question", period, "situation" as never)).toBeNull();
  });
});

describe("routeSystemIssue", () => {
  it("checks system against route", () => {
    expect(typeof routeSystemIssue("ziwei", "situation")).toBe("string");
    expect(routeSystemIssue("liuyao", "situation")).toBeNull();
    expect(typeof routeSystemIssue("liuyao", "structure")).toBe("string");
    expect(routeSystemIssue("bazi", "timing")).toBeNull();
    expect(typeof routeSystemIssue("ziwei", "cross-method")).toBe("string");
    expect(routeSystemIssue("ziwei", undefined)).toBeNull();
  });
});
