import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import {
  assertActivationRecord,
  assertClaimRuleActivationLinkage,
  assertCrossValidatedEvidence,
  assertMethodActivation,
  loadMethodActivationRegistry,
  type ActivationSourceRecord,
  type MethodActivationRecord,
  type MethodActivationRegistry,
  type SourceRole,
} from "../../src/standards/method-activation.js";
import type { MethodCard, OmdsCatalogInput } from "../../src/standards/types.js";

const methodCardId = parseCanonicalId("ziwei.method.domain-analysis.v1");
const ZIWEI_SCHOOL_ID = parseCanonicalId("ziwei.school.zhongzhou.v1");
const BAZI_METHOD_ID = parseCanonicalId("bazi.method.domain-analysis.v1");
const BAZI_SCHOOL_ID = parseCanonicalId("bazi.school.ziping-structure.v1");
const PINNED_AUTHORITY_REVISION = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const PINNED_ORACLE_REVISION = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";

type ActivationSourceFixture = {
  role: string;
  revision: string;
  reviewStatus: string;
  systems: string[];
  schoolProfileIds: string[];
  attestationIds?: string[];
};

const ATTESTATION_ID = "private-owner-attestation.approved-method-authority.2026-09-02";
const MISMATCHED_ATTESTATION_ID = "private-owner-attestation.approved-method-authority.stale";

function privateOwnerAttestationFixture(
  overrides: Partial<{ attestationId: string; revision: string }> = {},
) {
  return {
    attestationId: ATTESTATION_ID,
    sourceId: "approved-method-authority-upstream",
    revision: PINNED_AUTHORITY_REVISION,
    attestorRole: "repository-owner",
    visibility: "private",
    evidenceCustodian: "project-owner",
    scope: "entire-repository",
    assertion: "repository-content-owner-confirmed",
    excludes: [
      "external-derivative-content",
      "inner-lens-normalization",
      "chatgpt-generated-interpretation",
      "future-unpinned-revisions",
    ],
    acceptedOn: "2026-09-02",
    ...overrides,
  };
}

const reviews = [{
  role: "normalization-safety-review",
  reviewer: "inner-lens-independent-reviewer",
  revision: "method-card-review-revision",
  decision: "approved",
}];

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
    reviews: reviews.map((review) => ({ ...review })),
    ...overrides,
  } as MethodActivationRecord;
}

const methodCard = {
  id: methodCardId,
  version: 1,
  system: "ziwei",
  schoolProfileId: ZIWEI_SCHOOL_ID,
  sources: [{
    sourceId: "approved-method-authority",
    locator: "method-authority#1",
    revision: PINNED_AUTHORITY_REVISION,
    note: "Approved Ziwei procedure.",
  }],
} as MethodCard;
const catalog = {
  definitions: [],
  schools: [],
  disputes: [],
  methodCards: [methodCard],
} satisfies OmdsCatalogInput;

function registry(
  records: MethodActivationRecord[],
  sourceRecords: ReadonlyMap<string, ActivationSourceFixture> = new Map([
    ["approved-method-authority", {
      role: "method-authority",
      revision: PINNED_AUTHORITY_REVISION,
      reviewStatus: "owner-attested",
      systems: ["ziwei"],
      schoolProfileIds: [ZIWEI_SCHOOL_ID],
      attestationIds: [ATTESTATION_ID],
    }],
    ["approved-ziwei-oracle", {
      role: "differential-oracle",
      revision: PINNED_ORACLE_REVISION,
      reviewStatus: "cross-validated",
      systems: ["ziwei"],
      schoolProfileIds: [ZIWEI_SCHOOL_ID],
    }],
    ["legacy-methodology-reference", {
      role: "methodology-reference",
      revision: "cccccccccccccccccccccccccccccccccccccccc",
      reviewStatus: "proposed",
      systems: [],
      schoolProfileIds: [],
    }],
  ]),
  attestations: ReadonlyMap<string, ReturnType<typeof privateOwnerAttestationFixture>> = new Map([
    [ATTESTATION_ID, privateOwnerAttestationFixture()],
  ]),
): MethodActivationRegistry {
  return {
    records,
    sourceRoles: new Map([...sourceRecords].map(([sourceId, { role }]) => [sourceId, role as SourceRole])),
    sourceRecords,
    attestations,
  } as MethodActivationRegistry;
}

function registryWithMismatchedAttestation(): MethodActivationRegistry {
  return registry(
    [activation()],
    new Map([
      ["approved-method-authority", {
        role: "method-authority",
        revision: PINNED_AUTHORITY_REVISION,
        reviewStatus: "owner-attested",
        systems: ["ziwei"],
        schoolProfileIds: [ZIWEI_SCHOOL_ID],
        attestationIds: [MISMATCHED_ATTESTATION_ID],
      }],
    ]),
    new Map([
      [MISMATCHED_ATTESTATION_ID, privateOwnerAttestationFixture({
        attestationId: MISMATCHED_ATTESTATION_ID,
        revision: "9999999999999999999999999999999999999999",
      })],
    ]),
  );
}

function withCopiedStandards(run: (rootDir: string) => void): void {
  const rootDir = mkdtempSync(join(tmpdir(), "inner-lens-method-activation-"));
  cpSync(join(process.cwd(), "standards"), join(rootDir, "standards"), { recursive: true });
  try {
    run(rootDir);
  } finally {
    rmSync(rootDir, { force: true, recursive: true });
  }
}

describe("method activation", () => {
  it("requires an approved normalization-safety-review before activation", () => {
    const record = activation({ reviews: [] });

    expect(() => assertActivationRecord(record)).toThrow(/normalization-safety-review/i);
  });

  it("accepts one independent review backed by owner-attested authority", () => {
    expect(() => assertMethodActivation(catalog, registry([activation({ reviews })]))).not.toThrow();
  });

  it("rejects owner attestation without normalization-safety review", () => {
    expect(() => assertMethodActivation(catalog, registry([activation({ reviews: [] })])))
      .toThrow(/normalization-safety-review/i);
  });

  it("rejects review approval when authority revision is unattested", () => {
    expect(() => assertMethodActivation(catalog, registryWithMismatchedAttestation()))
      .toThrow(/attested authority revision/i);
  });

  it("rejects a method-authority source that is only cross-validated, not owner-attested", () => {
    const sources = new Map([
      ["approved-method-authority", {
        role: "method-authority",
        revision: PINNED_AUTHORITY_REVISION,
        reviewStatus: "cross-validated",
        systems: ["ziwei"],
        schoolProfileIds: [ZIWEI_SCHOOL_ID],
      }],
    ] satisfies ReadonlyMap<string, ActivationSourceFixture>);

    expect(() => assertMethodActivation(catalog, registry([activation()], sources)))
      .toThrow(/owner-attested/i);
  });

  it("never lets an owner-attested source satisfy an oracle requirement", () => {
    const record = activation({
      claimRules: [{
        id: parseCanonicalId("ziwei.claim.timing.v1"),
        claimType: "timing-reflection",
        temporalLayers: ["annual"],
        sourceIds: ["approved-method-authority"],
      }],
      oracleRefs: ["owner-attested-oracle"],
    });
    const sources = new Map([
      ["approved-method-authority", {
        role: "method-authority",
        revision: PINNED_AUTHORITY_REVISION,
        reviewStatus: "owner-attested",
        systems: ["ziwei"],
        schoolProfileIds: [ZIWEI_SCHOOL_ID],
        attestationIds: [ATTESTATION_ID],
      }],
      ["owner-attested-oracle", {
        role: "differential-oracle",
        revision: PINNED_ORACLE_REVISION,
        reviewStatus: "owner-attested",
        systems: ["ziwei"],
        schoolProfileIds: [ZIWEI_SCHOOL_ID],
        attestationIds: [ATTESTATION_ID],
      }],
    ] satisfies ReadonlyMap<string, ActivationSourceFixture>);

    expect(() => assertMethodActivation(catalog, registry([record], sources)))
      .toThrow(/must be cross-validated/);
  });

  it("rejects active records without claim rules during schema parsing", () => {
    withCopiedStandards((rootDir) => {
      const activationFile = join(rootDir, "standards", "activation", "method-activation.yaml");
      const original = readFileSync(activationFile, "utf8");
      // Target a record that still has an empty claimRules array (Task 8 populated
      // claimRules on the reviewed Bazi/Liuyao method cards, so a generic first-match
      // replace could land on one of those instead of an empty one).
      const target = "methodCardId: bazi.method.domain-analysis.v1\n    methodVersion: 1\n    state: unavailable";
      expect(original).toContain(target);
      writeFileSync(
        activationFile,
        original.replace(target, target.replace("state: unavailable", "state: active")),
        "utf8",
      );

      expect(() => loadMethodActivationRegistry(rootDir)).toThrow(/claimRules.*must NOT have fewer than 1 items/);
    });
  });

  it("rejects active records without claim rules through semantic validation", () => {
    expect(() => assertMethodActivation(catalog, registry([
      activation({ claimRules: [] }),
    ]))).toThrow(/requires at least one claim rule/);
  });

  it("accepts unavailable records without claim rules", () => {
    expect(() => assertMethodActivation(catalog, registry([
      activation({ state: "unavailable", claimRules: [], oracleRefs: [], reviews: [] }),
    ]))).not.toThrow();
  });

  it("accepts an active record with a method-authority-backed claim rule", () => {
    expect(() => assertMethodActivation(catalog, registry([activation()]))).not.toThrow();
  });

  it("rejects a cross-system claim, unsupported Bazi temporal layer, unscoped authority, and proposed Liuyao oracle", () => {
    const baziCard = {
      id: BAZI_METHOD_ID,
      version: 1,
      system: "bazi",
      schoolProfileId: BAZI_SCHOOL_ID,
      sources: [{
        sourceId: "unscoped-authority",
        locator: "authority#1",
        revision: PINNED_AUTHORITY_REVISION,
        note: "Unscoped authority fixture.",
      }],
    } as MethodCard;
    const baziCatalog: OmdsCatalogInput = { ...catalog, methodCards: [baziCard] };
    const record = activation({
      methodCardId: BAZI_METHOD_ID,
      claimRules: [{
        id: parseCanonicalId("ziwei.claim.cross-system.v1"),
        claimType: "timing-reflection",
        temporalLayers: ["casting-moment"],
        sourceIds: ["unscoped-authority"],
      }],
      oracleRefs: ["proposed-liuyao-oracle"],
    });
    const sources = new Map([
      ["unscoped-authority", {
        role: "method-authority",
        revision: PINNED_AUTHORITY_REVISION,
        reviewStatus: "cross-validated",
        systems: [],
        schoolProfileIds: [],
      }],
      ["proposed-liuyao-oracle", {
        role: "differential-oracle",
        revision: PINNED_ORACLE_REVISION,
        reviewStatus: "proposed",
        systems: ["liuyao"],
        schoolProfileIds: ["liuyao.school.jingfang-zengshan.v1"],
      }],
    ] satisfies ReadonlyMap<string, ActivationSourceFixture>);

    expect(() => assertMethodActivation(baziCatalog, registry([record], sources)))
      .toThrow(/bazi\.claim namespace/);
  });

  it("rejects unscoped, cross-school, and non-independent activation sources", () => {
    const baziCard = {
      id: BAZI_METHOD_ID,
      version: 1,
      system: "bazi",
      schoolProfileId: BAZI_SCHOOL_ID,
      sources: [{ sourceId: "authority", locator: "authority#1", revision: PINNED_AUTHORITY_REVISION, note: "Authority." }],
    } as MethodCard;
    const baziCatalog: OmdsCatalogInput = { ...catalog, methodCards: [baziCard] };
    const record = activation({
      methodCardId: BAZI_METHOD_ID,
      claimRules: [{
        id: parseCanonicalId("bazi.claim.domain-analysis.v1"),
        claimType: "timing-reflection",
        temporalLayers: ["annual"],
        sourceIds: ["authority"],
      }],
      oracleRefs: ["oracle"],
    });
    const validOracle = {
      role: "differential-oracle",
      revision: PINNED_ORACLE_REVISION,
      reviewStatus: "cross-validated",
      systems: ["bazi"],
      schoolProfileIds: [BAZI_SCHOOL_ID],
    };

    expect(() => assertMethodActivation(baziCatalog, registry([record], new Map([
      ["authority", { role: "method-authority", revision: PINNED_AUTHORITY_REVISION, reviewStatus: "cross-validated", systems: [], schoolProfileIds: [] }],
      ["oracle", validOracle],
    ])))).toThrow(/unscoped/);

    expect(() => assertMethodActivation(baziCatalog, registry([record], new Map([
      ["authority", { role: "method-authority", revision: PINNED_AUTHORITY_REVISION, reviewStatus: "cross-validated", systems: ["bazi"], schoolProfileIds: ["bazi.school.strength-balancing.v1"] }],
      ["oracle", validOracle],
    ])))).toThrow(/school scope/);

    expect(() => assertMethodActivation(baziCatalog, registry([record], new Map([
      ["authority", {
        role: "method-authority",
        revision: PINNED_AUTHORITY_REVISION,
        reviewStatus: "owner-attested",
        systems: ["bazi"],
        schoolProfileIds: [BAZI_SCHOOL_ID],
        attestationIds: [ATTESTATION_ID],
      }],
      ["oracle", { ...validOracle, reviewStatus: "proposed", systems: ["liuyao"] }],
    ])))).toThrow(/must be cross-validated/);

    expect(() => assertMethodActivation(baziCatalog, registry([record], new Map([
      ["authority", { role: "method-authority", revision: PINNED_ORACLE_REVISION, reviewStatus: "cross-validated", systems: ["bazi"], schoolProfileIds: [BAZI_SCHOOL_ID] }],
      ["oracle", validOracle],
    ])))).toThrow(/exact pinned revision/);
  });

  it("accepts an active method only with its exact reviewed authority and same-school oracle lifecycle", () => {
    const baziCard = {
      id: BAZI_METHOD_ID,
      version: 1,
      system: "bazi",
      schoolProfileId: BAZI_SCHOOL_ID,
      sources: [{ sourceId: "authority", locator: "authority#1", revision: PINNED_AUTHORITY_REVISION, note: "Authority." }],
    } as MethodCard;
    const baziCatalog: OmdsCatalogInput = { ...catalog, methodCards: [baziCard] };
    const record = activation({
      methodCardId: BAZI_METHOD_ID,
      claimRules: [{
        id: parseCanonicalId("bazi.claim.domain-analysis.v1"),
        claimType: "timing-reflection",
        temporalLayers: ["natal", "annual"],
        sourceIds: ["authority"],
      }],
      oracleRefs: ["oracle"],
    });
    const sources = new Map([
      ["authority", {
        role: "method-authority",
        revision: PINNED_AUTHORITY_REVISION,
        reviewStatus: "owner-attested",
        systems: ["bazi"],
        schoolProfileIds: [BAZI_SCHOOL_ID],
        attestationIds: [ATTESTATION_ID],
      }],
      ["oracle", { role: "differential-oracle", revision: PINNED_ORACLE_REVISION, reviewStatus: "cross-validated", systems: ["bazi"], schoolProfileIds: [BAZI_SCHOOL_ID] }],
    ] satisfies ReadonlyMap<string, ActivationSourceFixture>);

    expect(() => assertMethodActivation(baziCatalog, registry([record], sources))).not.toThrow();
  });

  it("rejects rejected reviews on active methods", () => {
    const record = activation({
      reviews: [
        { role: "normalization-safety-review", reviewer: "owner-a", revision: "abc", decision: "approved" },
        { role: "normalization-safety-review", reviewer: "reviewer-b", revision: "def", decision: "rejected" },
      ],
    });

    expect(() => assertActivationRecord(record)).toThrow(/rejected review/);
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

  it("initializes every current method card with a resolvable activation record", () => {
    const currentRegistry = loadMethodActivationRegistry(process.cwd());

    expect(currentRegistry.records).toHaveLength(22);
    expect(currentRegistry.sourceRoles.get("jinchenma94-bazi-skill")).toBe("methodology-reference");
  });

  // Task 1 of the integration-release plan (2026-09-04) performed the `foundation-private-beta`
  // -> `full-interpretation` release-channel switch: exactly the 15 method cards below -- every
  // card whose `claimRules` a prior task had already populated and independently reviewed
  // (Liuyao's oracle sources were also promoted from `proposed` to `cross-validated` in
  // standards/sources/source-register.yaml as part of this same task, reflecting the differential
  // cross-validation `test/liuyao/differential.test.ts` already performs against them) -- flip to
  // `state: active`. The remaining 7 cards (Bazi's domain-analysis, relations, seasonal-strength,
  // timing, verify-chart; Ziwei's timing, verify-chart) have no populated `claimRules` at all and
  // correctly stay `unavailable`: this task does not backfill any of Plans 3/4's tracked temporal
  // limitations (Bazi timing's occurrence-key vocabulary mismatch, Ziwei timing's absent temporal
  // claim rules, Liuyao's inert `dayBoundaryConvention`).
  it("activates exactly the 15 reviewed, claim-rule-backed method cards under full-interpretation", () => {
    const registry = loadMethodActivationRegistry(process.cwd());
    const activeIds = registry.records
      .filter(({ state }) => state === "active")
      .map(({ methodCardId }) => methodCardId)
      .sort();

    expect(activeIds).toEqual([
      "bazi.method.climate-adjustment.v1",
      "bazi.method.strength-balancing.v1",
      "bazi.method.ziping-structure.v1",
      "liuyao.method.combinations.v1",
      "liuyao.method.month-day-strength.v1",
      "liuyao.method.moving-line-effects.v1",
      "liuyao.method.question-contract.v1",
      "liuyao.method.timing.v1",
      "liuyao.method.tomb-storage.v1",
      "liuyao.method.use-spirit-selection.v1",
      "ziwei.method.domain-analysis.v1",
      "ziwei.method.four-transformations.v1",
      "ziwei.method.global-star-system.v1",
      "ziwei.method.life-body-axis.v1",
      "ziwei.method.palace-network.v1",
    ]);

    const unavailableIds = registry.records
      .filter(({ state }) => state === "unavailable")
      .map(({ methodCardId }) => methodCardId)
      .sort();
    expect(unavailableIds).toEqual([
      "bazi.method.domain-analysis.v1",
      "bazi.method.relations.v1",
      "bazi.method.seasonal-strength.v1",
      "bazi.method.timing.v1",
      "bazi.method.verify-chart.v1",
      "ziwei.method.timing.v1",
      "ziwei.method.verify-chart.v1",
    ]);
    for (const methodCardId of unavailableIds) {
      const record = registry.records.find((candidate) => candidate.methodCardId === methodCardId)!;
      expect(record.claimRules).toEqual([]);
    }
  });

  it("labels source fidelity separately from Inner Lens normalization", () => {
    const normalizationFiles = [
      "standards/references/liuyao/johnson-methodology.md",
      "standards/references/bazi/jinchenma94-normalization.md",
      "standards/references/ziwei/linden-normalization.md",
    ];
    for (const filename of normalizationFiles) {
      const text = readFileSync(filename, "utf8");
      expect(text).toMatch(/owner-attested repository content/i);
      expect(text).toMatch(/does not attest Inner Lens normalization/i);
    }
  });
});

/**
 * Task 1 review fix round 1, finding 4: a `reviewStatus: cross-validated` claim must be backed by
 * real, checked-in evidence, not satisfiable by editing one word in the YAML.
 */
describe("assertCrossValidatedEvidence", () => {
  function crossValidatedSource(overrides: Partial<ActivationSourceRecord> = {}): ActivationSourceRecord {
    return {
      role: "differential-oracle",
      revision: PINNED_ORACLE_REVISION,
      reviewStatus: "cross-validated",
      systems: ["liuyao"],
      schoolProfileIds: [parseCanonicalId("liuyao.school.jingfang-zengshan.v1")],
      differentialEvidence: ["conformance/liuyao/oracles/bopo-9cf11916.json"],
      ...overrides,
    };
  }

  it("ignores a source that is not cross-validated, even with no differentialEvidence", () => {
    const source = crossValidatedSource({ reviewStatus: "proposed", differentialEvidence: undefined });
    expect(() => assertCrossValidatedEvidence("some-source", source, process.cwd())).not.toThrow();
  });

  it("rejects a cross-validated source with no differentialEvidence at all", () => {
    const source = crossValidatedSource({ differentialEvidence: undefined });
    expect(() => assertCrossValidatedEvidence("some-source", source, process.cwd()))
      .toThrow(/requires at least one differentialEvidence file/);
  });

  it("rejects a cross-validated source with an empty differentialEvidence array", () => {
    const source = crossValidatedSource({ differentialEvidence: [] });
    expect(() => assertCrossValidatedEvidence("some-source", source, process.cwd()))
      .toThrow(/requires at least one differentialEvidence file/);
  });

  it("rejects a cross-validated source whose differentialEvidence file does not exist on disk", () => {
    const source = crossValidatedSource({ differentialEvidence: ["conformance/liuyao/oracles/does-not-exist.json"] });
    expect(() => assertCrossValidatedEvidence("some-source", source, process.cwd()))
      .toThrow(/differentialEvidence file does not exist: conformance\/liuyao\/oracles\/does-not-exist\.json/);
  });

  it("accepts a cross-validated source whose differentialEvidence file genuinely exists", () => {
    const source = crossValidatedSource();
    expect(() => assertCrossValidatedEvidence("bopo-najia", source, process.cwd())).not.toThrow();
  });

  it("requires every one of multiple differentialEvidence files to exist, not just the first", () => {
    const source = crossValidatedSource({
      differentialEvidence: [
        "conformance/liuyao/oracles/bopo-9cf11916.json",
        "conformance/liuyao/oracles/does-not-exist.json",
      ],
    });
    expect(() => assertCrossValidatedEvidence("some-source", source, process.cwd()))
      .toThrow(/does-not-exist\.json/);
  });

  it("loads the real checked-in source register, whose every cross-validated source resolves real evidence", () => {
    // End-to-end: loadMethodActivationRegistry calls assertCrossValidatedEvidence for every parsed
    // source, so this alone proves the checked-in source-register.yaml's five cross-validated
    // entries (sxtwl-astronomical-calendar x3, yaomancy-liuyao-engine, bopo-najia) each resolve a
    // real, existing differentialEvidence file.
    expect(() => loadMethodActivationRegistry(process.cwd())).not.toThrow();
  });
});

describe("assertClaimRuleActivationLinkage", () => {
  const claimRuleId = parseCanonicalId("ziwei.claim.domain-analysis.v1");
  const otherMethodCardId = parseCanonicalId("ziwei.method.verify-chart.v1");

  function approvedReview(overrides: { claimRuleId?: string; methodCardId?: string; approved?: boolean } = {}) {
    return {
      claimRuleId: overrides.claimRuleId ?? claimRuleId,
      methodCardId: overrides.methodCardId ?? methodCardId,
      reviews: [{
        role: "normalization-safety-review" as const,
        reviewer: "inner-lens-independent-reviewer",
        revision: "fixture-review",
        decision: (overrides.approved ?? true) ? "approved" as const : "rejected" as const,
      }],
    };
  }

  it("accepts an active claim rule with a matching approved claim-rule review", () => {
    expect(() =>
      assertClaimRuleActivationLinkage(registry([activation()]), [approvedReview()]),
    ).not.toThrow();
  });

  it("rejects an active claim rule with no matching claim-rule review at all", () => {
    expect(() => assertClaimRuleActivationLinkage(registry([activation()]), [])).toThrow(
      /has no approved claim-rule review record/,
    );
  });

  it("rejects an active claim rule whose only matching review was rejected", () => {
    expect(() =>
      assertClaimRuleActivationLinkage(registry([activation()]), [approvedReview({ approved: false })]),
    ).toThrow(/has no approved claim-rule review record/);
  });

  it("rejects an active claim rule whose matching review is keyed to a different method card", () => {
    expect(() =>
      assertClaimRuleActivationLinkage(
        registry([activation()]),
        [approvedReview({ methodCardId: otherMethodCardId })],
      ),
    ).toThrow(/has no approved claim-rule review record/);
  });

  it("ignores unavailable records even without any claim-rule review", () => {
    expect(() =>
      assertClaimRuleActivationLinkage(
        registry([activation({ state: "unavailable", claimRules: [], oracleRefs: [], reviews: [] })]),
        [],
      ),
    ).not.toThrow();
  });
});
