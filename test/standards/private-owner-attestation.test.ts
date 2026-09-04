import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import {
  assertOwnerAttestedSourcesMatchAttestations,
  assertPrivateOwnerAttestations,
  loadPrivateOwnerAttestations,
  parseAttestations,
  type AttestedSourceRef,
  type OwnerAttestedSourceCandidate,
  type PrivateOwnerAttestationV1,
} from "../../src/standards/private-owner-attestation.js";

const VALID_EXCLUDES = [
  "external-derivative-content",
  "inner-lens-normalization",
  "chatgpt-generated-interpretation",
  "future-unpinned-revisions",
] as const;

function baseAttestation(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    attestationId: "private-owner-attestation.yaomancy-liuyao-engine.2026-09-02",
    sourceId: "yaomancy-liuyao-engine",
    revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3",
    attestorRole: "repository-owner",
    visibility: "private",
    evidenceCustodian: "project-owner",
    scope: "entire-repository",
    assertion: "repository-content-owner-confirmed",
    excludes: [...VALID_EXCLUDES],
    acceptedOn: "2026-09-02",
    ...overrides,
  };
}

function attestationWith(overrides: Record<string, unknown>): unknown {
  return { version: 1, attestations: [baseAttestation(overrides)] };
}

function realSourceRefs(): AttestedSourceRef[] {
  const register = parse(readFileSync("standards/sources/source-register.yaml", "utf8")) as {
    sources: Array<{ sourceId: string; revision: string }>;
  };
  return register.sources.map(({ sourceId, revision }) => ({ sourceId, revision }));
}

function sourcesWithChangedJohnsonRevision(): AttestedSourceRef[] {
  return realSourceRefs().map((source) =>
    source.sourceId === "johnson-liuyao-divination"
      ? { ...source, revision: "ffffffffffffffffffffffffffffffffffffffff" }
      : source,
  );
}

function realOwnerAttestedSourceCandidates(): OwnerAttestedSourceCandidate[] {
  const register = parse(readFileSync("standards/sources/source-register.yaml", "utf8")) as {
    sources: Array<{
      sourceId: string;
      repository: string;
      revision: string;
      reviewStatus: string;
      attestationIds?: string[];
    }>;
  };
  return register.sources.map(
    ({ sourceId, repository, revision, reviewStatus, attestationIds }) => ({
      sourceId,
      repository,
      revision,
      reviewStatus,
      attestationIds,
    }),
  );
}

describe("private owner attestations", () => {
  it("records exactly five revision-pinned private attestations", () => {
    const records = loadPrivateOwnerAttestations(process.cwd());

    expect(records).toHaveLength(5);
    expect(records.map(({ sourceId }) => sourceId).sort()).toEqual([
      "jinchenma94-bazi-skill",
      "johnson-liuyao-divination",
      "linden-ziwei-doushu-skill",
      "yaomancy-liuyao-engine",
      "yigram-najia-rules",
    ]);
    for (const record of records) {
      expect(record.revision).toMatch(/^[0-9a-f]{40}$/);
      expect(record.excludes).toEqual(VALID_EXCLUDES);
    }
  });

  it("matches every attestation to its exact pinned source revision", () => {
    const records = loadPrivateOwnerAttestations(process.cwd());

    expect(() => assertPrivateOwnerAttestations(records, realSourceRefs())).not.toThrow();
  });

  it.each(["ownerName", "email", "message", "screenshot", "evidencePath", "conversationId"])(
    "rejects private field %s",
    (field) => {
      expect(() => parseAttestations(attestationWith({ [field]: "private" }))).toThrow();
    },
  );

  it("rejects excludes out of the declared order", () => {
    expect(() =>
      parseAttestations(attestationWith({ excludes: [...VALID_EXCLUDES].reverse() })),
    ).toThrow();
  });

  it("rejects a revision that is not a full 40-character hex string", () => {
    expect(() => parseAttestations(attestationWith({ revision: "abc123" }))).toThrow();
  });

  it("rejects a duplicate attestationId and sourceId pair", () => {
    const duplicateAttestation = {
      version: 1,
      attestations: [baseAttestation(), baseAttestation()],
    };
    expect(() => parseAttestations(duplicateAttestation)).toThrow(/duplicate/i);
  });

  it("rejects an attestationId that does not match its own sourceId and acceptedOn", () => {
    expect(() =>
      parseAttestations(attestationWith({ attestationId: "private-owner-attestation.wrong-source.2026-09-02" })),
    ).toThrow(/must equal/i);
  });

  it("rejects a future revision inheriting an old attestation", () => {
    const attestations = loadPrivateOwnerAttestations(process.cwd());

    expect(() => assertPrivateOwnerAttestations(attestations, sourcesWithChangedJohnsonRevision()))
      .toThrow(/revision mismatch/i);
  });

  it("rejects an attestation whose source is not registered", () => {
    const attestations = loadPrivateOwnerAttestations(process.cwd());
    const missingSource = realSourceRefs().filter(
      (source) => source.sourceId !== "johnson-liuyao-divination",
    );

    expect(() => assertPrivateOwnerAttestations(attestations, missingSource)).toThrow(/unknown source/i);
  });

  it("keeps the YAML register free of private or identifying fields", () => {
    const raw = readFileSync("standards/sources/private-owner-attestations.yaml", "utf8");
    expect(raw).not.toMatch(/ownerName|email|message|screenshot|evidencePath|conversationId/i);
  });

  it("links every scoped method-authority source to a real private attestation", () => {
    const attestationIds = new Set(
      loadPrivateOwnerAttestations(process.cwd()).map((record) => record.attestationId),
    );
    const register = parse(readFileSync("standards/sources/source-register.yaml", "utf8")) as {
      sources: Array<{ sourceId: string; role: string; reviewStatus: string; attestationIds?: string[] }>;
    };
    const ownerAttestedSources = register.sources.filter((source) => source.reviewStatus === "owner-attested");

    expect(ownerAttestedSources.length).toBeGreaterThan(0);
    for (const source of ownerAttestedSources) {
      expect(source.role).toBe("method-authority");
      expect(source.attestationIds?.length).toBeGreaterThanOrEqual(1);
      for (const attestationId of source.attestationIds ?? []) {
        expect(attestationIds.has(attestationId)).toBe(true);
      }
    }
  });

  it("matches every owner-attested source, including derived method-authority records, to its attested revision and repository", () => {
    const attestations = loadPrivateOwnerAttestations(process.cwd());

    expect(() =>
      assertOwnerAttestedSourcesMatchAttestations(attestations, realOwnerAttestedSourceCandidates()),
    ).not.toThrow();
  });

  it("rejects a derived method-authority source whose revision has drifted from its attestation", () => {
    const attestations = loadPrivateOwnerAttestations(process.cwd());
    const driftedSources = realOwnerAttestedSourceCandidates().map((source) =>
      source.sourceId === "johnson-liuyao-method-authority"
        ? { ...source, revision: "ffffffffffffffffffffffffffffffffffffffff" }
        : source,
    );

    expect(() => assertOwnerAttestedSourcesMatchAttestations(attestations, driftedSources))
      .toThrow(/johnson-liuyao-method-authority/);
  });

  it("rejects a derived method-authority source whose repository no longer matches its attested source", () => {
    const attestations = loadPrivateOwnerAttestations(process.cwd());
    const rehomedSources = realOwnerAttestedSourceCandidates().map((source) =>
      source.sourceId === "johnson-liuyao-method-authority"
        ? { ...source, repository: "https://github.com/someone-else/unrelated-fork" }
        : source,
    );

    expect(() => assertOwnerAttestedSourcesMatchAttestations(attestations, rehomedSources))
      .toThrow(/repository/i);
  });

  it("type-checks the exact PrivateOwnerAttestationV1 shape", () => {
    const record: PrivateOwnerAttestationV1 = {
      attestationId: "private-owner-attestation.yaomancy-liuyao-engine.2026-09-02",
      sourceId: "yaomancy-liuyao-engine",
      revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3",
      attestorRole: "repository-owner",
      visibility: "private",
      evidenceCustodian: "project-owner",
      scope: "entire-repository",
      assertion: "repository-content-owner-confirmed",
      excludes: VALID_EXCLUDES,
      acceptedOn: "2026-09-02",
    };
    expect(record.attestorRole).toBe("repository-owner");
  });
});
