import { createHash } from "node:crypto";

import type { CommonDomain } from "../../src/interpretation/domain-taxonomy.js";
import type { InterpretationContextV1 } from "../../src/interpretation/runtime/contracts.js";
import { prepareInterpretation } from "../../src/interpretation/runtime/prepare-interpretation.js";
import type { CanonicalId } from "../../src/standards/canonical-id.js";
import { buildRelationshipFixtures } from "./relationship-fixture.js";

/**
 * R3 for wave 2c (whole-branch review I1): Bazi natal readings must prepare exactly as at the merge-base
 * 4909a9c, before the unavailable bazi.method.family-structure.v1 card was authored. The baseline in
 * test/fixtures/bazi-natal-prepare-baseline.json was written by `snapshotBaziNatalContexts` run against a
 * `git archive 4909a9c` checkout (see the fixture's `commit` field), mirroring test/support/domain-1a-snapshot.ts.
 *
 * Exclusions, on purpose and nothing else:
 * - `preparedContextDigest` for every case: it hashes the whole compatibility manifest, which gains the new
 *   card's entry, so it can never stay equal.
 * - ONLY for commonDomain family_social: the card's plan entry and its "Method ... is unavailable." scaffold
 *   line. The card is scoped to family_social, so every other domain must prepare identically, card included.
 */
export const FAMILY_STRUCTURE_CARD = "bazi.method.family-structure.v1";
export const FAMILY_STRUCTURE_UNAVAILABLE_LINE = `Method ${FAMILY_STRUCTURE_CARD} is unavailable.`;

export const BAZI_SCHOOLS = ["bazi.school.ziping-structure.v1", "bazi.school.strength-balancing.v1"] as const;

export const BAZI_NATAL_CASES: readonly { commonDomain: CommonDomain | undefined; domain: string }[] = [
  { commonDomain: "relationship_partnership", domain: "relationship" },
  { commonDomain: "career_authority", domain: "career" },
  { commonDomain: "self_operating_style", domain: "character" },
  { commonDomain: "wealth_resources", domain: "wealth" },
  { commonDomain: undefined, domain: "career" },
  { commonDomain: "family_social", domain: "career" },
];

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const keys = Object.keys(value as Record<string, unknown>).sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${stableStringify((value as Record<string, unknown>)[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export function normalizeBaziContext(context: InterpretationContextV1, commonDomain: CommonDomain | undefined): Record<string, unknown> {
  const { preparedContextDigest: _digest, ...rest } = structuredClone(context);
  if (commonDomain !== "family_social") return rest;
  return {
    ...rest,
    methodPlan: rest.methodPlan.filter(({ methodCardId }) => methodCardId !== FAMILY_STRUCTURE_CARD),
    reportScaffold: {
      ...rest.reportScaffold,
      limitations: rest.reportScaffold.limitations.filter((line) => line !== FAMILY_STRUCTURE_UNAVAILABLE_LINE),
    },
  };
}

export function baziContextHash(context: InterpretationContextV1, commonDomain: CommonDomain | undefined): string {
  return createHash("sha256").update(stableStringify(normalizeBaziContext(context, commonDomain))).digest("hex");
}

export interface BaziSnapshotEntry {
  key: string;
  sha256: string;
  methodPlan: string[];
  limitations: string[];
}

export async function prepareBaziNatal(
  gender: "M" | "F",
  language: "vi" | "en",
  schoolProfileId: string,
  commonDomain: CommonDomain | undefined,
  domain: string,
) {
  const fixtures = await buildRelationshipFixtures();
  const canonicalResult = gender === "M" ? fixtures.male.bazi : fixtures.female.bazi;
  return prepareInterpretation({
    system: "bazi",
    canonicalResult,
    readingContract: {
      requestType: "natal",
      domains: [domain],
      targetPeriod: null,
      language,
      schoolProfileId: schoolProfileId as CanonicalId,
      route: "structure",
      ...(commonDomain === undefined ? {} : { commonDomain }),
    },
  });
}

export function baziSnapshotKey(gender: string, language: string, schoolProfileId: string, commonDomain: CommonDomain | undefined): string {
  return `${gender}/${language}/${schoolProfileId}/${commonDomain ?? "none"}`;
}

export async function snapshotBaziNatalContexts(): Promise<BaziSnapshotEntry[]> {
  const entries: BaziSnapshotEntry[] = [];
  for (const gender of ["M", "F"] as const) {
    for (const language of ["vi", "en"] as const) {
      for (const schoolProfileId of BAZI_SCHOOLS) {
        for (const { commonDomain, domain } of BAZI_NATAL_CASES) {
          const context = await prepareBaziNatal(gender, language, schoolProfileId, commonDomain, domain);
          const normalized = normalizeBaziContext(context, commonDomain) as unknown as InterpretationContextV1;
          entries.push({
            key: baziSnapshotKey(gender, language, schoolProfileId, commonDomain),
            sha256: baziContextHash(context, commonDomain),
            methodPlan: normalized.methodPlan.map(({ methodCardId, status }) => `${methodCardId}:${status}`),
            limitations: [...normalized.reportScaffold.limitations],
          });
        }
      }
    }
  }
  return entries;
}
