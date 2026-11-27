import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse, stringify } from "yaml";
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
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";
import { omdsCatalogData } from "../../src/standards/generated/omds-catalog.js";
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
  lineageGroup?: string;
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
    disputeWaivers: [],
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

    // Task 6 finding M-4 kept the original card-ID comparison as defence in depth (a future
    // dispute could be keyed to a card) and added the school-profile match plus the waiver
    // requirement, so this case still fires — only the message is now waiver-specific.
    expect(() => assertMethodActivation(catalogWithUnresolvedDispute, registry([activation()])))
      .toThrow(/unresolved dispute .* without a recorded dispute waiver/);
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

    // Domain framework Phase 2 Task 7 added the unavailable ziwei.method.family-property-domain.v1 record (28 -> 29).
    // Domain framework Phase 2 Task 18 added the unavailable bazi.method.family-structure.v1 record (29 -> 30).
    // Domain framework Phase 2 Task 5 (wave 2b) added the unavailable ziwei.method.inner-life-structure.v1 record (30 -> 31).
    expect(currentRegistry.records).toHaveLength(31);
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
  // Task 6 fix round 2 reverted three of Task 1's fifteen activations to `unavailable` because
  // `prerequisiteStatus` could never satisfy their `requires` entries from a prepared evidence
  // index — the same defect class as finding M-2. See
  // test/standards/method-prerequisite-satisfiability.test.ts for the standing gate.
  // Task 10A (career attribution plan) activated bazi.method.career-attribution.v1, the first card
  // whose claim rule is backed by classical-text sources under decision D3.
  // Task 10 (career attribution layers, P3) activated ziwei.method.career-attribution.v1 the same way.
  // Relationship attribution Task 6 activated ziwei.method.relationship-attribution.v1 the same way,
  // and Task 7 bazi.method.relationship-attribution.v1.
  it("activates exactly the 19 reviewed, claim-rule-backed, prerequisite-satisfiable method cards under full-interpretation", () => {
    const registry = loadMethodActivationRegistry(process.cwd());
    const activeIds = registry.records
      .filter(({ state }) => state === "active")
      .map(({ methodCardId }) => methodCardId)
      .sort();

    expect(activeIds).toEqual([
      "bazi.method.career-attribution.v1",
      "bazi.method.relationship-attribution.v1",
      "bazi.method.strength-balancing.v1",
      "bazi.method.ziping-structure.v1",
      "liuyao.method.combinations.v1",
      "liuyao.method.month-day-strength.v1",
      "liuyao.method.moving-line-effects.v1",
      "liuyao.method.question-contract.v1",
      "liuyao.method.timing.v1",
      "liuyao.method.tomb-storage.v1",
      "liuyao.method.use-spirit-selection.v1",
      "ziwei.method.annual-cycle.v1",
      "ziwei.method.career-attribution.v1",
      "ziwei.method.domain-analysis.v1",
      "ziwei.method.four-transformations.v1",
      "ziwei.method.global-star-system.v1",
      "ziwei.method.life-body-axis.v1",
      "ziwei.method.long-cycle.v1",
      "ziwei.method.relationship-attribution.v1",
    ]);

    const unavailableIds = registry.records
      .filter(({ state }) => state === "unavailable")
      .map(({ methodCardId }) => methodCardId)
      .sort();
    expect(unavailableIds).toEqual([
      "bazi.method.climate-adjustment.v1",
      "bazi.method.domain-analysis.v1",
      // Domain framework Phase 2 Task 18: authored; claim rule not approved after three AI blind rounds; activation not planned.
      "bazi.method.family-structure.v1",
      "bazi.method.relations.v1",
      "bazi.method.seasonal-strength.v1",
      "bazi.method.timing.v1",
      "bazi.method.verify-chart.v1",
      // Domain framework Phase 2: activated in Task 9 (wave 2a), set back to unavailable after a blind review
      // of the live text (R-19); redesign pending.
      "ziwei.method.family-property-domain.v1",
      // Domain framework Phase 2 Task 5 (wave 2b): authored; claim rule has no review yet (.yaml.pending).
      "ziwei.method.inner-life-structure.v1",
      "ziwei.method.palace-network.v1",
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

/**
 * Task 6 finding M-4. The unresolved-dispute activation gate used to compare a dispute position's
 * `methodId` (always a `method-concept` ID, enforced by `assertCanonicalCompleteness`) against a
 * method-*card* ID. Those spaces are disjoint, so the gate was dead code — and three parties to
 * the still-unresolved `bazi.dispute.useful-god-concepts` were simultaneously active with nothing
 * gating that decision. These cases prove the gate now fires on the real ID space (the school
 * profile), that an explicit recorded waiver is the only thing that lets a genuinely disputed
 * school through, and that the checked-in registry satisfies it for the right reason.
 */
describe("unresolved-dispute activation gate (M-4)", () => {
  const DISPUTE_ID = parseCanonicalId("bazi.dispute.useful-god-concepts");
  const OTHER_DISPUTE_ID = parseCanonicalId("bazi.dispute.unrelated-topic");

  function dispute(overrides: { unresolved?: boolean; schoolProfileId?: string; id?: string } = {}) {
    return {
      id: parseCanonicalId(overrides.id ?? DISPUTE_ID),
      system: "ziwei" as const,
      status: "proposed" as const,
      unresolved: overrides.unresolved ?? true,
      positions: [{
        // A method-*concept* ID, exactly as canonical completeness requires — never a card ID.
        methodId: parseCanonicalId("ziwei.method-concept.disputed-lens"),
        schoolProfileId: parseCanonicalId(overrides.schoolProfileId ?? ZIWEI_SCHOOL_ID),
        status: "proposed" as const,
        procedure: "One of several parallel positions.",
        source: {
          sourceId: "approved-method-authority",
          locator: "method-authority#1",
          revision: PINNED_AUTHORITY_REVISION,
          note: "Fixture.",
        },
      }],
    };
  }

  const waiver = {
    disputeId: DISPUTE_ID,
    reviewer: "inner-lens-independent-reviewer",
    revision: "fixture-dispute-waiver",
    compensatingControls: ["runtime-single-school-report-header"],
    rationale: "Activated as one selectable lens, never as a resolution of the dispute.",
  };

  function catalogWithDisputes(disputes: ReturnType<typeof dispute>[]): OmdsCatalogInput {
    return { ...catalog, disputes } as unknown as OmdsCatalogInput;
  }

  it("blocks a school that is a position in an unresolved dispute, with no waiver", () => {
    expect(() => assertMethodActivation(
      catalogWithDisputes([dispute()]),
      registry([activation()]),
    )).toThrow(/is a position in unresolved dispute .* without a recorded dispute waiver/);
  });

  it("lets that same school activate once an explicit waiver names the dispute", () => {
    expect(() => assertMethodActivation(
      catalogWithDisputes([dispute()]),
      registry([activation({ disputeWaivers: [waiver] })]),
    )).not.toThrow();
  });

  it("does not accept a waiver for a different dispute as cover", () => {
    expect(() => assertMethodActivation(
      catalogWithDisputes([dispute()]),
      registry([activation({
        disputeWaivers: [{ ...waiver, disputeId: OTHER_DISPUTE_ID }],
      })]),
    )).toThrow(/names unknown dispute/);
  });

  it("rejects a waiver pre-armed against a dispute this school is not a position in", () => {
    expect(() => assertMethodActivation(
      catalogWithDisputes([dispute({ schoolProfileId: BAZI_SCHOOL_ID, unresolved: false })]),
      registry([activation({ disputeWaivers: [waiver] })]),
    )).toThrow(/it is not a position in/);
  });

  it("needs no waiver once the dispute is resolved", () => {
    expect(() => assertMethodActivation(
      catalogWithDisputes([dispute({ unresolved: false })]),
      registry([activation()]),
    )).not.toThrow();
  });

  it("leaves an unavailable record alone even while its school is genuinely disputed", () => {
    expect(() => assertMethodActivation(
      catalogWithDisputes([dispute()]),
      registry([activation({ state: "unavailable", claimRules: [], oracleRefs: [], reviews: [] })]),
    )).not.toThrow();
  });

  it("shows the checked-in registry passes because each active disputed Bazi school carries a real waiver, not because the gate cannot fire", () => {
    const { records } = loadMethodActivationRegistry(process.cwd());
    const waivedSchoolCards = records
      .filter(({ state, disputeWaivers }) => state === "active" && disputeWaivers.length > 0)
      .map(({ methodCardId: id }) => id)
      .sort();
    // Task 6 fix round 2 additionally *resolved* the situation M-4 flagged rather than only
    // gating it: two of the three simultaneously-active parties to the unresolved
    // bazi.dispute.useful-god-concepts were reverted to `unavailable` for the separate
    // prerequisite-satisfiability defect, so exactly one dispute position is active now and it
    // carries the recorded waiver. Every unavailable record carries no waiver at all, since the
    // gate only runs for active records.
    // Task 9 (career attribution plan, D4) activated bazi.method.ziping-structure.v1 with its own
    // waiver after narrowing its `requires`, so two parallel positions are now active as
    // separately selectable lenses, each carrying a waiver.
    // Task 10A added bazi.method.career-attribution.v1, a second card in the ziping-structure school,
    // which is a party to the same dispute and carries its own waiver; relationship attribution Task 7
    // added bazi.method.relationship-attribution.v1 to the same school with its own waiver.
    expect(waivedSchoolCards).toEqual([
      "bazi.method.career-attribution.v1",
      "bazi.method.relationship-attribution.v1",
      "bazi.method.strength-balancing.v1",
      "bazi.method.ziping-structure.v1",
    ]);
    expect(records.filter(({ state }) => state !== "active").every(({ disputeWaivers }) => disputeWaivers.length === 0)).toBe(true);
    for (const record of records) {
      for (const recorded of record.disputeWaivers) {
        expect(recorded.disputeId).toBe("bazi.dispute.useful-god-concepts");
        expect(recorded.compensatingControls.length).toBeGreaterThan(0);
        expect(recorded.rationale.length).toBeGreaterThan(80);
      }
    }
    // And the gate genuinely bites: dropping one waiver from the real registry blocks it.
    const stripped = records.map((record) => (
      record.methodCardId === "bazi.method.strength-balancing.v1"
        ? { ...record, disputeWaivers: [] }
        : record
    ));
    expect(() => assertMethodActivation(
      omdsCatalogData,
      { ...loadMethodActivationRegistry(process.cwd()), records: stripped },
    )).toThrow(/bazi\.method\.strength-balancing\.v1 is a position in unresolved dispute/);
  });
});

describe("bazi.method.ziping-structure.v1 activation (Task 9, D4)", () => {
  const cardId = "bazi.method.ziping-structure.v1";

  it("is active with its approved claim rule, oracle, normalization-safety-review and useful-god dispute waiver", () => {
    const record = loadMethodActivationRegistry(process.cwd()).records.find(({ methodCardId }) => methodCardId === cardId)!;
    expect(record.state).toBe("active");
    expect(record.claimRules.map(({ id }) => id)).toEqual(["bazi.claim.ziping-structure-candidates.v1"]);
    expect(record.claimRules[0]!.temporalLayers).toEqual(["natal"]);
    expect(record.claimRules[0]!.sourceIds).toEqual(["jinchenma94-bazi-method-authority"]);
    expect(record.oracleRefs).toEqual(["sxtwl-astronomical-calendar"]);
    expect(record.reviews).toEqual([expect.objectContaining({ role: "normalization-safety-review", decision: "approved" })]);
    expect(record.disputeWaivers).toEqual([expect.objectContaining({
      disputeId: "bazi.dispute.useful-god-concepts",
      revision: "task-career-ziping-waiver.2026-10-06",
      reviewer: "ai-automated-review-no-human-expert",
    })]);
  });

  it("is reported active by the generated runtime manifest with only its school profile as a prerequisite", () => {
    const method = runtimeValidationManifest.methods.find(({ id }) => id === cardId)!;
    expect(method.state).toBe("active");
    expect(method.claimRuleIds).toEqual(["bazi.claim.ziping-structure-candidates.v1"]);
    expect([...method.requires]).toEqual(["bazi.school.ziping-structure.v1"]);
  });
});

describe("classical-text source revision in the loader", () => {
  const withSource = (entry: Record<string, unknown>) => {
    const rootDir = mkdtempSync(join(tmpdir(), "inner-lens-classical-"));
    cpSync(join(process.cwd(), "standards"), join(rootDir, "standards"), { recursive: true });
    cpSync(join(process.cwd(), "conformance"), join(rootDir, "conformance"), { recursive: true });
    const file = join(rootDir, "standards", "sources", "source-register.yaml");
    const register = parse(readFileSync(file, "utf8")) as { sources: Record<string, unknown>[] };
    register.sources.push(entry);
    writeFileSync(file, stringify(register));
    return rootDir;
  };
  const classical = {
    sourceId: "ziping-zhenquan-wikisource",
    repository: "https://zh.wikisource.org/wiki/子平真詮",
    revision: "12345678",
    role: "classical-text",
    scope: "Classical text pinned for citation only.",
    upstreamStatus: "maintained",
    reviewStatus: "source-checked",
    author: "沈孝瞻",
    era: "清",
    lineageGroup: "ziping",
    edition: "Wikisource revid 12345678",
    citeAs: ["子平真詮", "Tử Bình Chân Thuyên"],
    pinnedFiles: [{ path: "ziping/12345678/a.txt", sha256: "a".repeat(64) }],
  };

  it("accepts a numeric revid and exposes the classical-text fields", () => {
    const rootDir = withSource(classical);
    try {
      const record = loadMethodActivationRegistry(rootDir).sourceRecords.get("ziping-zhenquan-wikisource");
      expect(record).toMatchObject({ role: "classical-text", revision: "12345678", lineageGroup: "ziping" });
    } finally {
      rmSync(rootDir, { recursive: true, force: true });
    }
  });

  it("rejects a non-numeric classical-text revision and a numeric revision on another role", () => {
    for (const entry of [
      { ...classical, revision: "abc" },
      { ...classical, role: "dissent", revision: "12345678" },
    ]) {
      const rootDir = withSource(entry);
      try {
        expect(() => loadMethodActivationRegistry(rootDir)).toThrow(/revision|role|classical/i);
      } finally {
        rmSync(rootDir, { recursive: true, force: true });
      }
    }
  });
});

/**
 * Career attribution plan, decision D3 / ruling R3. A `classical-text` source (a pinned classical
 * text cited by name) may back an active claim rule ONLY when the owning method card declares
 * `attributionCatalog: true`. It needs no private owner attestation, but every other activation
 * gate (system/school scope, card ownership at the exact pinned revision, review status) still
 * applies, and a card without the flag gets no new path at all.
 */
describe("classical-text authority for attribution-catalog cards (D3)", () => {
  const CAREER_CARD_ID = parseCanonicalId("bazi.method.career-attribution.v1");
  const CLASSIC_REVISION = "844410";

  function careerCard(attributionCatalog: boolean | undefined, sourceIds: readonly string[] = ["classic-fixture"]): MethodCard {
    return {
      id: CAREER_CARD_ID,
      version: 1,
      system: "bazi",
      schoolProfileId: BAZI_SCHOOL_ID,
      ...(attributionCatalog === undefined ? {} : { attributionCatalog }),
      sources: sourceIds.map((sourceId) => ({
        sourceId,
        locator: "fixture#1",
        revision: sourceId.startsWith("classic") ? CLASSIC_REVISION : PINNED_AUTHORITY_REVISION,
        note: "Fixture.",
      })),
    } as MethodCard;
  }

  function careerRecord(sourceIds: string[]): MethodActivationRecord {
    return activation({
      methodCardId: CAREER_CARD_ID,
      claimRules: [{
        id: parseCanonicalId("bazi.claim.career-attribution.v1"),
        claimType: "domain-reflection",
        temporalLayers: ["natal"],
        sourceIds,
      }],
    });
  }

  const classicFixture: ActivationSourceFixture = {
    role: "classical-text",
    revision: CLASSIC_REVISION,
    reviewStatus: "source-checked",
    systems: ["bazi"],
    schoolProfileIds: [],
    lineageGroup: "ditiansui",
  };
  const sources = new Map<string, ActivationSourceFixture>([
    ["classic-fixture", classicFixture],
    ["classic-ziwei", { ...classicFixture, systems: ["ziwei"] }],
    ["classic-other-school", { ...classicFixture, schoolProfileIds: ["bazi.school.strength-balancing.v1"] }],
    ["classic-unscoped", { ...classicFixture, systems: [] }],
    ["classic-proposed", { ...classicFixture, reviewStatus: "proposed" }],
    ["classic-unverified", { ...classicFixture, lineageGroup: "unverified" }],
    ["classic-no-lineage", { role: "classical-text", revision: CLASSIC_REVISION, reviewStatus: "source-checked", systems: ["bazi"], schoolProfileIds: [] }],
    ["dissent-fixture", { role: "dissent", revision: PINNED_AUTHORITY_REVISION, reviewStatus: "source-checked", systems: ["bazi"], schoolProfileIds: [BAZI_SCHOOL_ID] }],
    ["calc-library-fixture", { role: "calculation-library", revision: PINNED_AUTHORITY_REVISION, reviewStatus: "cross-validated", systems: ["bazi"], schoolProfileIds: [BAZI_SCHOOL_ID] }],
  ]);
  const catalogWith = (card: MethodCard): OmdsCatalogInput => ({ ...catalog, methodCards: [card] });

  it("(a) rejects a classical-text source on a card that does not declare attributionCatalog", () => {
    for (const flag of [undefined, false]) {
      expect(() => assertMethodActivation(
        catalogWith(careerCard(flag)),
        registry([careerRecord(["classic-fixture"])], sources),
      )).toThrow(/classical-text source classic-fixture, .*attributionCatalog/);
    }
  });

  it("(b) accepts the same classical-text source once the card declares attributionCatalog: true, with no owner attestation", () => {
    expect(() => assertMethodActivation(
      catalogWith(careerCard(true)),
      registry([careerRecord(["classic-fixture"])], sources, new Map()),
    )).not.toThrow();
  });

  it("(c) rejects a flagged card whose claim rule cites a source that is neither method-authority nor classical-text", () => {
    for (const sourceId of ["dissent-fixture", "calc-library-fixture"]) {
      expect(() => assertMethodActivation(
        catalogWith(careerCard(true, [sourceId])),
        registry([careerRecord([sourceId])], sources),
      ), sourceId).toThrow(/requires a method-authority or classical-text source/);
      // Pairing the foreign role with a valid classical-text source does not launder it either.
      expect(() => assertMethodActivation(
        catalogWith(careerCard(true, ["classic-fixture", sourceId])),
        registry([careerRecord(["classic-fixture", sourceId])], sources),
      ), sourceId).toThrow(new RegExp(`${sourceId} .*must be method-authority or classical-text`));
    }
  });

  // Ruling R7, defense in depth: a classical-text source whose lineage is unverified (or missing)
  // can never back a flagged card's claim rule, alone or beside a verified text.
  it("(e) rejects a classical-text source with an unverified or missing lineageGroup on a flagged card", () => {
    for (const sourceId of ["classic-unverified", "classic-no-lineage"]) {
      expect(() => assertMethodActivation(
        catalogWith(careerCard(true, [sourceId])),
        registry([careerRecord([sourceId])], sources),
      ), sourceId).toThrow(new RegExp(`${sourceId} .*unverified lineage`));
      expect(() => assertMethodActivation(
        catalogWith(careerCard(true, ["classic-fixture", sourceId])),
        registry([careerRecord(["classic-fixture", sourceId])], sources),
      ), sourceId).toThrow(new RegExp(`${sourceId} .*unverified lineage`));
    }
  });

  it("(d) rejects a classical-text source scoped to a different system or school than the card", () => {
    expect(() => assertMethodActivation(
      catalogWith(careerCard(true, ["classic-ziwei"])),
      registry([careerRecord(["classic-ziwei"])], sources),
    )).toThrow(/classic-ziwei .*wrong system scope/);
    expect(() => assertMethodActivation(
      catalogWith(careerCard(true, ["classic-other-school"])),
      registry([careerRecord(["classic-other-school"])], sources),
    )).toThrow(/classic-other-school .*wrong school scope/);
    expect(() => assertMethodActivation(
      catalogWith(careerCard(true, ["classic-unscoped"])),
      registry([careerRecord(["classic-unscoped"])], sources),
    )).toThrow(/classic-unscoped .*unscoped/);
  });

  it("keeps card ownership, exact revision and review-status gates for classical-text sources", () => {
    // Not listed in the card's own sources.
    expect(() => assertMethodActivation(
      catalogWith(careerCard(true, ["dissent-fixture"])),
      registry([careerRecord(["classic-fixture"])], sources),
    )).toThrow(/classic-fixture is not owned by/);
    // Listed at a different revision.
    const staleCard = careerCard(true);
    staleCard.sources[0]!.revision = "1";
    expect(() => assertMethodActivation(catalogWith(staleCard), registry([careerRecord(["classic-fixture"])], sources)))
      .toThrow(/exact pinned revision/);
    // A merely proposed text is not source-checked.
    expect(() => assertMethodActivation(
      catalogWith(careerCard(true, ["classic-proposed"])),
      registry([careerRecord(["classic-proposed"])], sources),
    )).toThrow(/classic-proposed .*source-checked/);
  });

  it("leaves non-flagged cards on the unchanged method-authority path", () => {
    expect(() => assertMethodActivation(catalog, registry([activation()]))).not.toThrow();
    expect(() => assertMethodActivation(
      catalogWith(careerCard(undefined, ["dissent-fixture"])),
      registry([careerRecord(["dissent-fixture"])], sources),
    )).toThrow(/requires a method-authority source$/);
  });
});

describe("bazi.method.career-attribution.v1 activation (Task 10A)", () => {
  const cardId = "bazi.method.career-attribution.v1";

  it("is active with a classical-text-backed domain-reflection claim rule, oracle, review and useful-god waiver", () => {
    const registry = loadMethodActivationRegistry(process.cwd());
    const record = registry.records.find(({ methodCardId }) => methodCardId === cardId)!;
    expect(record.state).toBe("active");
    expect(record.claimRules).toEqual([{
      id: "bazi.claim.career-attribution.v1",
      claimType: "domain-reflection",
      temporalLayers: ["natal"],
      sourceIds: ["classic.ditiansui", "classic.sanming-tonghui", "classic.yuanhai-ziping"],
    }]);
    for (const sourceId of record.claimRules[0]!.sourceIds) {
      expect(registry.sourceRecords.get(sourceId)?.role, sourceId).toBe("classical-text");
    }
    expect(record.oracleRefs).toEqual(["sxtwl-astronomical-calendar"]);
    expect(record.reviews).toEqual([{
      role: "normalization-safety-review",
      reviewer: "ai-automated-review-no-human-expert",
      revision: "task-career-claim-rule-review.2026-10-07",
      decision: "approved",
    }]);
    expect(record.disputeWaivers).toEqual([expect.objectContaining({
      disputeId: "bazi.dispute.useful-god-concepts",
      revision: "task-career-attribution-waiver.2026-10-07",
      reviewer: "ai-automated-review-no-human-expert",
    })]);
  });

  it("is declared an attribution-catalog card in the generated catalog, with its classical sources owned at their pinned revisions", () => {
    const card = omdsCatalogData.methodCards.find(({ id }) => id === cardId)!;
    expect(card.attributionCatalog).toBe(true);
    expect(card.schoolProfileId).toBe("bazi.school.ziping-structure.v1");
    expect(card.requiresCountercheck).toBe(true);
    expect(card.safetyPolicy.requiredCategories).toContain("cross-school-mixing");
    expect(card.sources.map(({ sourceId, revision }) => [sourceId, revision])).toEqual(expect.arrayContaining([
      ["classic.ditiansui", "844410"],
      ["classic.sanming-tonghui", "657391"],
      ["classic.yuanhai-ziping", "2593607"],
    ]));
    // Task 10 (layers P3) flagged the Ziwei career card too, and relationship attribution Task 6 the
    // Ziwei relationship card, and Task 7 the Bazi relationship card; no other card carries the flag.
    expect(omdsCatalogData.methodCards.filter((candidate) => candidate.attributionCatalog === true).map(({ id }) => id).sort())
      .toEqual([cardId, "bazi.method.relationship-attribution.v1", "ziwei.method.career-attribution.v1", "ziwei.method.relationship-attribution.v1"]);
  });

  it("is reported active by the generated runtime manifest with only its school profile as a prerequisite", () => {
    const method = runtimeValidationManifest.methods.find(({ id }) => id === cardId)!;
    expect(method.state).toBe("active");
    expect([...method.requires]).toEqual(["bazi.school.ziping-structure.v1"]);
    expect(method.claimRuleIds).toEqual(["bazi.claim.career-attribution.v1"]);
    expect(method.allowedClaimCategories).toContain("domain-reflection");
    expect(method.requiresCountercheck).toBe(true);
    expect([...method.temporalLayers]).toEqual(["natal"]);
  });

  it("names only compensating controls that exist on the waived card", () => {
    const registry = loadMethodActivationRegistry(process.cwd());
    for (const record of registry.records) {
      const card = omdsCatalogData.methodCards.find(({ id }) => id === record.methodCardId)!;
      for (const waiver of record.disputeWaivers) {
        for (const control of waiver.compensatingControls) {
          const [kind, value] = control.split(/\.(.*)/s);
          if (kind === "method-card-output-section") expect(card.outputSections, control).toContain(value);
          if (kind === "method-card-prohibited-practice") {
            expect(card.safetyPolicy.prohibitedPractices.map(({ category }) => category), control).toContain(value);
          }
        }
      }
    }
  });
});

describe("ziwei.method.career-attribution.v1 activation (Task 10, layers P3)", () => {
  const cardId = "ziwei.method.career-attribution.v1";

  it("is active with a single classical-text-backed domain-reflection claim rule, the Ziwei oracle, a review and no waiver", () => {
    const registry = loadMethodActivationRegistry(process.cwd());
    const record = registry.records.find(({ methodCardId }) => methodCardId === cardId)!;
    expect(record.state).toBe("active");
    expect(record.claimRules).toEqual([{
      id: "ziwei.claim.career-attribution.v1",
      claimType: "domain-reflection",
      temporalLayers: ["natal"],
      sourceIds: ["classic.ziwei-doushu-quanshu"],
    }]);
    const source = registry.sourceRecords.get("classic.ziwei-doushu-quanshu")!;
    expect(source.role).toBe("classical-text");
    expect(source.lineageGroup).toBe("ziwei-doushu-quanshu");
    expect(record.oracleRefs).toEqual(["ziwei-temporal-oracle"]);
    expect(record.reviews).toEqual([{
      role: "normalization-safety-review",
      reviewer: "ai-automated-review-no-human-expert",
      revision: "task-ziwei-career-claim-rule-review.2026-10-14",
      decision: "approved",
    }]);
    // No methodology dispute names the Zhongzhou school, so the dispute gate leaves nothing to waive.
    expect(record.disputeWaivers).toEqual([]);
  });

  it("is declared an attribution-catalog card owning its classical source at the pinned revision", () => {
    const card = omdsCatalogData.methodCards.find(({ id }) => id === cardId)!;
    expect(card.attributionCatalog).toBe(true);
    expect(card.schoolProfileId).toBe("ziwei.school.zhongzhou.v1");
    expect(card.status).toBe("school-specific");
    expect([...card.requires]).toEqual(["ziwei.school.zhongzhou.v1"]);
    expect(card.requiresCountercheck).toBe(true);
    expect(card.sources.map(({ sourceId, revision }) => [sourceId, revision])).toEqual([["classic.ziwei-doushu-quanshu", "850736"]]);
  });

  it("is reported active by the generated runtime manifest with only its school profile as a prerequisite", () => {
    const method = runtimeValidationManifest.methods.find(({ id }) => id === cardId)!;
    expect(method.state).toBe("active");
    expect(method.attributionCatalog).toBe(true);
    expect([...method.requires]).toEqual(["ziwei.school.zhongzhou.v1"]);
    expect(method.claimRuleIds).toEqual(["ziwei.claim.career-attribution.v1"]);
    expect([...method.temporalLayers]).toEqual(["natal"]);
  });
});
