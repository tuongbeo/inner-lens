import { omdsCatalogData } from "../standards/generated/omds-catalog.js";
import { orderMethodCardsByDependencies } from "../standards/canonical-completeness.js";
import type {
  MethodCard,
  OmdsCatalogInput,
} from "../standards/types.js";
import {
  assertTypedMethodSafetyPolicy,
  type MethodIdentityRegistry,
} from "./method-safety-policy.js";

export type { MethodIdentity, MethodIdentityRegistry } from "./method-safety-policy.js";

function normalizeIdentityText(value: string): string {
  return value.normalize("NFKC").toLocaleLowerCase("und").replace(/\s+/gu, " ").trim();
}

function idPhrase(id: string): string {
  return normalizeIdentityText(id.split(".").slice(2).filter((part) => !/^v\d+$/u.test(part)).join(" "));
}

function identitySurfaces(id: string, phrases: readonly string[]): string[] {
  return [...new Set([id, ...phrases].map(normalizeIdentityText).filter(Boolean))]
    .sort((left, right) => right.length - left.length || left.localeCompare(right));
}

/** Build-time methodology identities derived from the canonical artifacts being validated. */
export function createMethodIdentityRegistry(catalog: OmdsCatalogInput): MethodIdentityRegistry {
  const identities: MethodIdentityRegistry["identities"][number][] = [];
  for (const school of catalog.schools) {
    identities.push({
      id: school.id,
      kind: "school-profile",
      system: school.system,
      schoolProfileId: school.id,
      surfaces: identitySurfaces(school.id, [idPhrase(school.id)]),
      allowedSchoolIds: [school.id],
    });
  }
  const orderedCards = orderMethodCardsByDependencies(catalog.methodCards);
  for (const card of orderedCards) {
    const explicitDependents = orderedCards
      .filter((candidate) => (
        candidate.system === card.system
        && candidate.schoolProfileId === card.schoolProfileId
        && candidate.requires.includes(card.id)
      ))
      .map((candidate) => candidate.id);
    identities.push({
      id: card.id,
      kind: "method-card",
      system: card.system,
      schoolProfileId: card.schoolProfileId,
      surfaces: identitySurfaces(card.id, [idPhrase(card.id), card.topic]),
      allowedCardIds: [...new Set([card.id, ...explicitDependents])],
    });
  }
  return { identities };
}

const DEFAULT_METHOD_IDENTITY_REGISTRY = createMethodIdentityRegistry(omdsCatalogData);

/**
 * Build-time facade whose sole safety authority is the typed policy; workflow prose is never classified.
 */
export function assertSafeMethodCard(
  card: MethodCard,
  registry: MethodIdentityRegistry = DEFAULT_METHOD_IDENTITY_REGISTRY,
): void {
  assertTypedMethodSafetyPolicy(card, registry);
}
