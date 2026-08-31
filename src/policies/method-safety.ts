import { omdsCatalogData } from "../standards/generated/omds-catalog.js";
import type {
  DefinitionRecord,
  MethodCard,
  OmdsCatalogInput,
  SchoolProfile,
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

function definitionPhrases(definition: DefinitionRecord): string[] {
  return [
    idPhrase(definition.id),
    ...Object.values(definition.labels),
    ...Object.values(definition.aliases).flat(),
  ];
}

function identitySurfaces(id: string, phrases: readonly string[]): string[] {
  return [...new Set([id, ...phrases].map(normalizeIdentityText).filter(Boolean))]
    .sort((left, right) => right.length - left.length || left.localeCompare(right));
}

function ownerSchoolsForMethodDefinition(
  definition: DefinitionRecord,
  schools: readonly SchoolProfile[],
): SchoolProfile[] {
  return schools.filter((school) => (
    school.system === definition.system && !school.prohibitedMixing.includes(definition.id)
  ));
}

function ownerCardsForMethodDefinition(
  definition: DefinitionRecord,
  ownerSchools: readonly SchoolProfile[],
  methodCards: readonly MethodCard[],
): string[] {
  const finalToken = definition.id.split(".").at(-1)!;
  const ownedIds = new Set(ownerSchools.flatMap((school) => [
    ...school.primaryMethods,
    ...school.optionalMethods,
  ]));
  const candidates = methodCards.filter((card) => ownedIds.has(card.id));
  const semanticMatches = candidates.filter((card) => (
    normalizeIdentityText(`${card.id} ${card.topic}`).includes(normalizeIdentityText(finalToken))
  ));
  if (semanticMatches.length > 0) return semanticMatches.map((card) => card.id);
  return candidates.length === 1 ? candidates.map((card) => card.id) : [];
}

/** Build-time methodology identities derived from the canonical artifacts being validated. */
export function createMethodIdentityRegistry(catalog: OmdsCatalogInput): MethodIdentityRegistry {
  const identities: MethodIdentityRegistry["identities"][number][] = [];
  for (const school of catalog.schools) {
    identities.push({
      id: school.id,
      surfaces: identitySurfaces(school.id, [idPhrase(school.id)]),
      allowedSchoolIds: [school.id],
    });
  }
  for (const card of catalog.methodCards) {
    const explicitDependents = catalog.methodCards
      .filter((candidate) => candidate.requires.includes(card.id))
      .map((candidate) => candidate.id);
    identities.push({
      id: card.id,
      surfaces: identitySurfaces(card.id, [idPhrase(card.id), card.topic]),
      allowedCardIds: [...new Set([card.id, ...explicitDependents])],
    });
  }
  for (const definition of catalog.definitions.filter((entry) => entry.kind === "method-concept")) {
    const ownerSchools = ownerSchoolsForMethodDefinition(definition, catalog.schools);
    identities.push({
      id: definition.id,
      surfaces: identitySurfaces(definition.id, definitionPhrases(definition)),
      allowedCardIds: ownerCardsForMethodDefinition(definition, ownerSchools, catalog.methodCards),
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
