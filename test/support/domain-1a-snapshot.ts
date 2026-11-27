import { createHash } from "node:crypto";

import type { CommonDomain } from "../../src/interpretation/domain-taxonomy.js";
import type { InterpretationContextV1 } from "../../src/interpretation/runtime/contracts.js";
import { prepareInterpretation } from "../../src/interpretation/runtime/prepare-interpretation.js";
import type { CanonicalId } from "../../src/standards/canonical-id.js";
import { buildRelationshipFixtures } from "./relationship-fixture.js";

/**
 * R3 (spec 2026-11-25 §10): the Phase-1a Ziwei readings must prepare exactly as before wave 2a
 * activates `ziwei.method.family-property-domain.v1`. The baseline in
 * test/fixtures/domain-1a-prepare-baseline.json was written by `snapshotPhase1aContexts` at commit
 * 4714c6f: after the src changes of Tasks 4-6 and before any src change of Task 9. The final branch
 * review re-verified the same comparison against the merge-base 7bc1672.
 *
 * Two parts are excluded from the comparison, both on purpose:
 * - `preparedContextDigest`: it hashes the whole compatibility manifest, which changes whenever any
 *   method entry changes state, so it can never stay equal across an activation.
 * - the `ziwei.method.family-property-domain.v1` plan entry and its "Method ... is unavailable."
 *   scaffold line: Task 7 added them to every Ziwei reading only while the card was unavailable; since
 *   Task 9 the card is planned only for family_social and property_mobility, so they disappear from these
 *   cases. The deactivation (ruling R-19) set the card back to unavailable but kept that scoping, so the
 *   cases here are unchanged. The test asserts their absence separately.
 */
export const FAMILY_PROPERTY_CARD = "ziwei.method.family-property-domain.v1";
export const FAMILY_PROPERTY_UNAVAILABLE_LINE = `Method ${FAMILY_PROPERTY_CARD} is unavailable.`;

export const PHASE_1A_CASES: readonly { commonDomain: CommonDomain | undefined; domain: string }[] = [
  { commonDomain: "relationship_partnership", domain: "relationship" },
  { commonDomain: "career_authority", domain: "career" },
  { commonDomain: "self_operating_style", domain: "life" },
  { commonDomain: "wealth_resources", domain: "wealth" },
  // Not Phase-1a mapped domains, but readings that must not move either.
  { commonDomain: "health_vitality", domain: "health" },
  { commonDomain: undefined, domain: "career" },
];

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const keys = Object.keys(value as Record<string, unknown>).sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${stableStringify((value as Record<string, unknown>)[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export function normalizeContext(context: InterpretationContextV1): Record<string, unknown> {
  const { preparedContextDigest: _digest, ...rest } = structuredClone(context);
  return {
    ...rest,
    methodPlan: rest.methodPlan.filter(({ methodCardId }) => methodCardId !== FAMILY_PROPERTY_CARD),
    reportScaffold: {
      ...rest.reportScaffold,
      limitations: rest.reportScaffold.limitations.filter((line) => line !== FAMILY_PROPERTY_UNAVAILABLE_LINE),
    },
  };
}

export function contextHash(context: InterpretationContextV1): string {
  return createHash("sha256").update(stableStringify(normalizeContext(context))).digest("hex");
}

export interface SnapshotEntry {
  key: string;
  sha256: string;
  methodPlan: string[];
  limitations: string[];
}

export async function preparePhase1a(gender: "M" | "F", language: "vi" | "en", commonDomain: CommonDomain | undefined, domain: string) {
  const fixtures = await buildRelationshipFixtures();
  const canonicalResult = gender === "M" ? fixtures.male.ziwei : fixtures.female.ziwei;
  return prepareInterpretation({
    system: "ziwei",
    canonicalResult,
    readingContract: {
      requestType: "natal",
      domains: [domain],
      targetPeriod: null,
      language,
      schoolProfileId: "ziwei.school.zhongzhou.v1" as CanonicalId,
      route: "structure",
      ...(commonDomain === undefined ? {} : { commonDomain }),
    },
  });
}

export function snapshotKey(gender: string, language: string, commonDomain: CommonDomain | undefined): string {
  return `${gender}/${language}/${commonDomain ?? "none"}`;
}

export async function snapshotPhase1aContexts(): Promise<SnapshotEntry[]> {
  const entries: SnapshotEntry[] = [];
  for (const gender of ["M", "F"] as const) {
    for (const language of ["vi", "en"] as const) {
      for (const { commonDomain, domain } of PHASE_1A_CASES) {
        const context = await preparePhase1a(gender, language, commonDomain, domain);
        const normalized = normalizeContext(context) as unknown as InterpretationContextV1;
        entries.push({
          key: snapshotKey(gender, language, commonDomain),
          sha256: contextHash(context),
          methodPlan: normalized.methodPlan.map(({ methodCardId, status }) => `${methodCardId}:${status}`),
          limitations: [...normalized.reportScaffold.limitations],
        });
      }
    }
  }
  return entries;
}
