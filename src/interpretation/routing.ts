import type { InsightSystem } from "../core/contracts.js";
import type { ReadingContractV2 } from "../reports/v2-types.js";
import { DOMAIN_TAXONOMY, type CommonDomain } from "./domain-taxonomy.js";

export const READING_ROUTES = ["structure", "timing", "situation", "cross-method"] as const;
export type ReadingRoute = (typeof READING_ROUTES)[number];

/** Derived from DOMAIN_TAXONOMY so the two never drift; typed non-empty so it can feed z.enum. */
export const COMMON_DOMAINS = DOMAIN_TAXONOMY.map((entry) => entry.commonDomain) as unknown as readonly [CommonDomain, ...CommonDomain[]];

export type DomainTier = "answer" | "structure-only" | "facts-only" | "decision";

export const DOMAIN_TIER: Readonly<Record<CommonDomain, DomainTier>> = {
  self_operating_style: "answer",
  career_authority: "answer",
  relationship_partnership: "answer",
  wealth_resources: "structure-only",
  family_social: "structure-only",
  property_mobility: "structure-only",
  health_vitality: "facts-only",
  specific_decision_event: "decision",
  inner_life_leisure: "structure-only",
};

type RouteContract = Pick<ReadingContractV2, "requestType" | "targetPeriod"> & { route?: ReadingRoute };

/** Returns a message when the contract's route disagrees with its request type or target period; null when consistent or no route. */
export function routeContractIssue(contract: RouteContract): string | null {
  const { route, requestType, targetPeriod } = contract;
  if (route === undefined) return null;
  if (requestType === "cross-method" && route !== "cross-method") return "requestType cross-method requires route cross-method";
  if (route === "cross-method" && requestType !== "cross-method") return "route cross-method requires requestType cross-method";
  if (route === "structure" && targetPeriod !== null) return "route structure must not carry a targetPeriod";
  if (route === "timing" && targetPeriod === null) return "route timing requires a targetPeriod";
  return null;
}

/** Returns a message when the system cannot serve the route; null otherwise. */
export function routeSystemIssue(system: InsightSystem, route: ReadingRoute | undefined): string | null {
  if (route === undefined) return null;
  if (route === "cross-method") return "route cross-method never calls prepare_interpretation";
  if (route === "situation" && system !== "liuyao") return `route situation requires liuyao, got ${system}`;
  if ((route === "structure" || route === "timing") && system === "liuyao") return `route ${route} does not accept liuyao`;
  return null;
}
