import type { InsightSystem } from "../../core/contracts.js";
import type {
  EvidenceRefV2,
  InterpretationReportV2,
  MaterialBlockV2,
  TargetPeriodV2,
} from "../../reports/v2-types.js";
import type { CanonicalId } from "../../standards/canonical-id.js";
import type { SupportLevel } from "../../reports/types.js";

const COMPARABLE_SYSTEMS: readonly InsightSystem[] = ["liuyao", "bazi", "ziwei"];

/**
 * A release bundle is accepted as an opaque `unknown` value rather than as
 * `InnerLensReleaseBundleV1` (`../../release/release-bundle.js`), deliberately not imported here
 * even by type: this module is reachable from the stateless Worker
 * (`src/tools/cross-method-overlap.ts` -> `src/server/create-server.ts` -> `src/index.ts`), and
 * `scripts/check-plugin-package.ts` walks every import specifier it finds as a real dependency edge
 * -- including a type-only `import type` -- so importing `release-bundle.ts` at all would pull its
 * `node:fs`-based `loadReleaseBundle()` and the private, review-process-only content it reads
 * (`standards/method-activation.ts`, generated manifests) into the Worker's content-boundary scan.
 *
 * Review round 1 finding: an earlier version of this module redeclared a *narrow* local type
 * naming only 3 of the real bundle's 8 top-level fields (`schemaVersion`, `releaseVersion`,
 * `runtimeManifestDigest`), and checked equality over only those fields. That silently ignored
 * `omdsVersion`, `interpretationContextVersion`, `reportVersion`, `widgetDigest`, `systems`
 * (oracle-fixture digests, active claim rules), and `skills` (per-Skill content digest) --
 * precisely the fields that move when an oracle source revision, a Skill's content, the widget
 * contract, or the OMDS catalog drifts, with no compile-time link tying the duplicate to the real
 * type. `unknown` closes that gap structurally: nothing about this module's own types can name (and
 * therefore cannot silently omit) a subset of the real bundle's fields, because it never names any
 * of them. The equality check below always hashes the *entire* value a caller supplies, whatever
 * shape it has.
 */
export type ReleaseBundleV1 = unknown;

/**
 * One release-bundle-bound source report, exactly as produced by the existing
 * `validate_interpretation_report` MCP tool: a per-system `InterpretationReportV2` paired with the
 * `InnerLensReleaseBundleV1` (Task 1, `../../release/release-bundle.js`) it was validated under.
 * This module never re-derives or re-validates the report's own schema, evidence paths, or claim
 * ownership -- that already happened upstream. Its only added obligation is the release-bundle
 * binding: every source must carry the exact same bundle, compared over its complete content, as
 * every other source in the set.
 */
export interface CrossMethodSourceV1 {
  report: InterpretationReportV2;
  releaseBundle: ReleaseBundleV1;
}

export interface BuildCrossMethodEvidenceViewInputV1 {
  sources: readonly CrossMethodSourceV1[];
}

/**
 * Key-order-independent structural equality, matching `release-bundle.ts`'s own `stableStringify`
 * convention (a candidate bundle "may already be independently shape-valid" without following this
 * codebase's own key-ordering) -- reimplemented locally rather than imported by value so this
 * module pulls in none of that module's `node:fs` runtime code. Pure and side-effect-free, safe for
 * the stateless Worker.
 */
function stableStringify(value: unknown): string {
  const sortKeys = (input: unknown): unknown => {
    if (Array.isArray(input)) return input.map(sortKeys);
    if (typeof input !== "object" || input === null) return input;
    return Object.fromEntries(Object.entries(input as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => [key, sortKeys(child)]));
  };
  return JSON.stringify(sortKeys(value));
}

/**
 * A short, deterministic, non-cryptographic fingerprint of a release bundle's complete stable
 * serialization (FNV-1a, 32-bit) -- for display/traceability in the returned evidence view only,
 * never for the actual "same bundle" gate below, which always compares full `stableStringify`
 * output directly so a hash collision could never turn two different bundles into a false match.
 * Deliberately not labeled `sha256:...` like Task 1's real digests, to avoid implying cryptographic
 * strength this Worker-safe, dependency-free implementation does not have.
 */
function fingerprint(value: unknown): string {
  const serialized = stableStringify(value);
  let hash = 0x811c9dc5;
  for (let index = 0; index < serialized.length; index += 1) {
    hash ^= serialized.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return `fnv1a32:${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

export type CrossMethodSectionKind = "overlap" | "divergence" | "limitation";

/** One source system's claim, preserved verbatim -- never merged, reworded, or re-scored. */
export interface CrossMethodClaimRefV1 {
  system: InsightSystem;
  schoolProfileIds: readonly CanonicalId[];
  claimId: string;
  claimRuleId: CanonicalId;
  domain: string;
  targetPeriod: TargetPeriodV2 | null;
  centralFinding: string;
  supportLevel: SupportLevel;
  supportingEvidence: readonly EvidenceRefV2[];
  counterEvidence: readonly EvidenceRefV2[];
  limitations: readonly string[];
}

export interface CrossMethodSectionV1 {
  kind: CrossMethodSectionKind;
  /** `null` only for the standing, report-wide `limitation` section. */
  domain: string | null;
  summary: string;
  systems: readonly InsightSystem[];
  claims: readonly CrossMethodClaimRefV1[];
  limitations: readonly string[];
}

export interface CrossMethodEvidenceViewV1 {
  schemaVersion: "inner-lens.cross-method-evidence-view.v1";
  /**
   * Non-cryptographic fingerprint (see `fingerprint()`) of the exact, complete release bundle every
   * source shared -- traceability only. The actual same-bundle enforcement already happened in
   * `assertSameReleaseBundle` before this view was built, over the bundles' full content.
   */
  releaseBundleFingerprint: string;
  systems: readonly InsightSystem[];
  sections: readonly CrossMethodSectionV1[];
  limitations: readonly string[];
}

function distinctSorted(values: readonly string[]): string[] {
  return [...new Set(values)].sort();
}

function normalizeFinding(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase("en-US");
}

function assertSourceGate(sources: readonly CrossMethodSourceV1[]): void {
  if (sources.length < 2 || sources.length > 3) {
    throw new Error("Cross-method synthesis requires exactly two or three validated reports.");
  }
  const systems: InsightSystem[] = [];
  for (const { report } of sources) {
    if (!COMPARABLE_SYSTEMS.includes(report.system as InsightSystem)) {
      throw new Error(
        `Cross-method synthesis requires one per-system report per source; received system "${report.system}".`,
      );
    }
    systems.push(report.system as InsightSystem);
  }
  if (new Set(systems).size !== systems.length) {
    throw new Error("Cross-method synthesis requires a distinct system per source report.");
  }
}

/**
 * Rejects a stale, mismatched, or fabricated release bundle rather than letting it be laundered
 * into a "these systems agree" conclusion. Every source must carry a release bundle object (the
 * exact bundle identity `loadReleaseBundle()` composes and `verifyReleaseBundle()` checks upstream,
 * before a report and its bundle ever reach this function), and every source in the set must carry
 * the exact same bundle, over its *complete* content, as every other -- a report validated under a
 * different, older, or fabricated bundle than its co-sources fails this check even though this
 * Worker-safe module cannot itself re-read the live checkout to confirm which bundle is current.
 *
 * Deliberately does not name or check any individual bundle field: doing so (Task 2 review round 1)
 * previously meant only 3 of the real bundle's 8 top-level fields were actually being compared,
 * silently blind to drift in the other 5 -- exactly the fields most likely to matter for an
 * interpretive product (oracle-source revisions, Skill content, the widget contract, the OMDS
 * catalog). Comparing the complete `stableStringify` output makes that class of gap structurally
 * impossible: whatever fields a real bundle has, all of them are covered, with nothing to widen or
 * keep in sync by hand.
 */
function assertSameReleaseBundle(sources: readonly CrossMethodSourceV1[]): void {
  for (const { report, releaseBundle } of sources) {
    if (typeof releaseBundle !== "object" || releaseBundle === null) {
      throw new Error(
        `Cross-method synthesis requires every report to carry a release bundle object; `
          + `the ${report.system} report's release bundle is not an object.`,
      );
    }
  }
  const canonical = stableStringify(sources[0]!.releaseBundle);
  for (const source of sources.slice(1)) {
    if (stableStringify(source.releaseBundle) !== canonical) {
      throw new Error(
        "Cross-method synthesis requires all reports to be validated under the same release bundle; "
          + `the ${source.report.system} report was validated under a different release bundle than the others.`,
      );
    }
  }
}

/** "Match blocks by explicit user domain": only a block whose domain the reading contract actually requested. */
function explicitDomainBlocks(report: InterpretationReportV2): MaterialBlockV2[] {
  const requestedDomains = new Set(report.readingContract.domains);
  return [...report.structuralDiagnosis, ...report.domainAnalysis]
    .filter((block) => requestedDomains.has(block.domain));
}

function claimRef(source: CrossMethodSourceV1, block: MaterialBlockV2): CrossMethodClaimRefV1 {
  return {
    system: source.report.system as InsightSystem,
    schoolProfileIds: source.report.schoolProfileIds,
    claimId: block.claimId,
    claimRuleId: block.claimRuleId,
    domain: block.domain,
    targetPeriod: source.report.readingContract.targetPeriod,
    centralFinding: block.centralFinding,
    supportLevel: block.supportLevel,
    supportingEvidence: block.supportingEvidence,
    counterEvidence: block.counterEvidence,
    limitations: block.limitations,
  };
}

/**
 * One `overlap` or `divergence` section per requested domain that at least two distinct systems
 * both contributed a claim to. A single-system domain is not a cross-method comparison and is left
 * out here (its content still remains visible through each source report on its own). Agreement is
 * only ever a label over the source systems' own verbatim wording -- never a merged claim, and
 * never a reason to raise any claim's own `supportLevel`.
 */
function domainSections(sources: readonly CrossMethodSourceV1[]): CrossMethodSectionV1[] {
  const claimsByDomain = new Map<string, CrossMethodClaimRefV1[]>();
  for (const source of sources) {
    for (const block of explicitDomainBlocks(source.report)) {
      const claim = claimRef(source, block);
      const existing = claimsByDomain.get(claim.domain) ?? [];
      existing.push(claim);
      claimsByDomain.set(claim.domain, existing);
    }
  }

  const sections: CrossMethodSectionV1[] = [];
  for (const domain of [...claimsByDomain.keys()].sort()) {
    const claims = claimsByDomain.get(domain)!;
    const systems = distinctSorted(claims.map((claim) => claim.system)) as InsightSystem[];
    if (systems.length < 2) continue;

    const findings = new Set(claims.map((claim) => normalizeFinding(claim.centralFinding)));
    const kind: CrossMethodSectionKind = findings.size === 1 ? "overlap" : "divergence";
    const summary = kind === "overlap"
      ? `For domain "${domain}", ${systems.join(", ")} report the same central finding in their own words. `
        + "Shared wording is labeled overlap, not proof, independent confirmation, or a combined conclusion."
      : `For domain "${domain}", ${systems.join(", ")} report different central findings. `
        + "The disagreement is preserved as divergence rather than resolved into one winning claim.";

    sections.push({
      kind,
      domain,
      summary,
      systems,
      claims,
      limitations: distinctSorted(claims.flatMap((claim) => claim.limitations)),
    });
  }
  return sections;
}

/** Always present: the report-wide boundary that keeps overlap from ever reading as confidence. */
function standingLimitationSection(sources: readonly CrossMethodSourceV1[]): CrossMethodSectionV1 {
  const systems = distinctSorted(sources.map(({ report }) => report.system)) as InsightSystem[];
  return {
    kind: "limitation",
    domain: null,
    summary: "This evidence view compares already validated reports; it never raises confidence because "
      + "multiple traditional systems use similar words, and it issues no compatibility verdict, score, "
      + "prediction, or recommendation of its own.",
    systems,
    claims: [],
    limitations: [
      ...distinctSorted(sources.flatMap(({ report }) => report.limitations)),
      "Shared-input dependency: birth details, question framing, and derived time assumptions are not "
        + "independent evidence across systems.",
    ],
  };
}

export function buildCrossMethodEvidenceView(
  input: BuildCrossMethodEvidenceViewInputV1,
): CrossMethodEvidenceViewV1 {
  const { sources } = input;
  assertSourceGate(sources);
  assertSameReleaseBundle(sources);

  return {
    schemaVersion: "inner-lens.cross-method-evidence-view.v1",
    releaseBundleFingerprint: fingerprint(sources[0]!.releaseBundle),
    systems: distinctSorted(sources.map(({ report }) => report.system)) as InsightSystem[],
    sections: [...domainSections(sources), standingLimitationSection(sources)],
    limitations: distinctSorted(sources.flatMap(({ report }) => report.limitations)),
  };
}
