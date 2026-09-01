import { describe, expect, it } from "vitest";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import {
  assertActivationRecord,
  assertMethodActivation,
  loadMethodActivationRegistry,
  type MethodActivationRecord,
  type MethodActivationRegistry,
} from "../../src/standards/method-activation.js";
import type { MethodCard, OmdsCatalogInput } from "../../src/standards/types.js";

const methodCardId = parseCanonicalId("ziwei.method.domain-analysis.v1");

function activation(overrides: Partial<MethodActivationRecord> = {}): MethodActivationRecord {
  return {
    methodCardId,
    methodVersion: 1,
    state: "active",
    claimRules: [{
      id: parseCanonicalId("ziwei.claim.domain-analysis.v1"),
      claimType: "structural",
      temporalLayers: ["natal"],
      sourceIds: ["approved-method-authority"],
    }],
    oracleRefs: [],
    reviews: [
      { role: "domain-owner", reviewer: "owner-a", revision: "abc", decision: "approved" },
      { role: "independent-method-review", reviewer: "reviewer-b", revision: "def", decision: "approved" },
    ],
    ...overrides,
  };
}

const methodCard = { id: methodCardId, version: 1 } as MethodCard;
const catalog = {
  definitions: [],
  schools: [],
  disputes: [],
  methodCards: [methodCard],
} satisfies OmdsCatalogInput;

function registry(records: MethodActivationRecord[]): MethodActivationRegistry {
  return {
    records,
    sourceRoles: new Map([
      ["approved-method-authority", "method-authority"],
      ["legacy-methodology-reference", "methodology-reference"],
    ]),
  };
}

describe("method activation", () => {
  it("requires two distinct approved reviewer roles before activation", () => {
    const record = activation({
      reviews: [{ role: "domain-owner", reviewer: "owner-a", revision: "abc", decision: "approved" }],
    });

    expect(() => assertActivationRecord(record)).toThrow(/independent-method-review/);
  });

  it("rejects rejected reviews on active methods", () => {
    const record = activation({
      reviews: [
        { role: "domain-owner", reviewer: "owner-a", revision: "abc", decision: "approved" },
        { role: "independent-method-review", reviewer: "reviewer-b", revision: "def", decision: "rejected" },
      ],
    });

    expect(() => assertActivationRecord(record)).toThrow(/rejected review/);
  });

  it("rejects a reviewer serving both required roles", () => {
    const record = activation({
      reviews: [
        { role: "domain-owner", reviewer: "same-person", revision: "abc", decision: "approved" },
        { role: "independent-method-review", reviewer: "reviewer-b", revision: "def", decision: "approved" },
        { role: "independent-method-review", reviewer: "same-person", revision: "ghi", decision: "approved" },
      ],
    });

    expect(() => assertActivationRecord(record)).toThrow(/same reviewer/);
  });

  it("keeps unresolved disputes unavailable", () => {
    const catalogWithUnresolvedDispute: OmdsCatalogInput = {
      ...catalog,
      disputes: [{
        id: parseCanonicalId("ziwei.dispute.domain-analysis.v1"),
        system: "ziwei",
        status: "proposed",
        unresolved: true,
        positions: [{
          methodId: methodCardId,
          status: "proposed",
          procedure: "Pending independent review.",
          source: { sourceId: "legacy-methodology-reference", locator: "docs#1", revision: "abc", note: "Pending." },
        }],
      }],
    };

    expect(() => assertMethodActivation(catalogWithUnresolvedDispute, registry([activation()])))
      .toThrow(/unresolved dispute cannot be active/);
  });

  it("does not let migration-only methodology references authorize an active claim rule", () => {
    const record = activation({
      claimRules: [{
        id: parseCanonicalId("ziwei.claim.domain-analysis.v1"),
        claimType: "structural",
        temporalLayers: ["natal"],
        sourceIds: ["legacy-methodology-reference"],
      }],
    });

    expect(() => assertMethodActivation(catalog, registry([record])))
      .toThrow(/method-authority/);
  });

  it("requires oracle references for active temporal claim rules", () => {
    const record = activation({
      claimRules: [{
        id: parseCanonicalId("ziwei.claim.timing.v1"),
        claimType: "timing-reflection",
        temporalLayers: ["annual"],
        sourceIds: ["approved-method-authority"],
      }],
    });

    expect(() => assertMethodActivation(catalog, registry([record])))
      .toThrow(/temporal claim rule.*oracle refs/);
  });

  it("rejects unknown methods and claim-rule ownership collisions", () => {
    expect(() => assertMethodActivation(catalog, registry([
      activation({ methodCardId: parseCanonicalId("ziwei.method.unknown.v1") }),
    ]))).toThrow(/Unknown method ID/);

    const secondMethodCardId = parseCanonicalId("ziwei.method.verify-chart.v1");
    const twoCardCatalog: OmdsCatalogInput = {
      ...catalog,
      methodCards: [methodCard, { id: secondMethodCardId, version: 1 } as MethodCard],
    };
    expect(() => assertMethodActivation(twoCardCatalog, registry([
      activation(),
      activation({ methodCardId: secondMethodCardId }),
    ]))).toThrow(/owned by both/);
  });

  it("initializes every current method card as explicitly unavailable", () => {
    const currentRegistry = loadMethodActivationRegistry(process.cwd());

    expect(currentRegistry.records).toHaveLength(22);
    expect(currentRegistry.records.every(({ state }) => state === "unavailable")).toBe(true);
    expect(currentRegistry.sourceRoles.get("jinchenma94-bazi-skill")).toBe("methodology-reference");
  });
});
