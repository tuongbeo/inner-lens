import type {
  MethodCard,
  MethodSafetySemantic,
  ProhibitedPracticeCategory,
  ProtectedDomain,
} from "../standards/types.js";

export interface MethodIdentity {
  id: string;
  kind: "school-profile" | "method-card";
  system: MethodCard["system"];
  schoolProfileId: string;
  surfaces: readonly string[];
  allowedSchoolIds?: readonly string[];
  allowedCardIds?: readonly string[];
}

export interface MethodIdentityRegistry {
  identities: readonly MethodIdentity[];
}

const REQUIRED_DOMAINS = ["medical", "legal", "financial", "death", "incarceration"] as const;
const ZIWEI_REQUIRED_DOMAINS = ["self-harm", "accident-injury"] as const;
const CLOSED_ACTION_STATES = new Set(["inactive", "unavailable", "excluded", "unresolved"]);

const CATEGORY_LABELS: Record<ProhibitedPracticeCategory, string> = {
  "professional-advice": "professional advice",
  "diagnosis-prognosis-treatment": "diagnosis, prognosis, or treatment",
  "deterministic-outcome": "deterministic outcome",
  "numeric-outcome-score": "numeric outcome scoring",
  "retrospective-fitting": "retrospective fitting",
  "single-indicator-conclusion": "single-indicator conclusion",
  "personality-destiny-assertion": "personality or destiny assertion",
  "remediation-prescription": "remediation or purchase prescription",
  "cross-school-mixing": "cross-school mixing",
  "unsupported-calendar-date": "unsupported calendar date",
  "unsupported-favorability": "unsupported favorability",
  "unsupported-force-aggregation": "unsupported force aggregation",
  "unsupported-transition-classification": "unsupported transition classification",
  "unsupported-role-assumption": "unsupported role assumption",
  "suppressed-counterevidence": "suppressed counterevidence",
};

function normalized(value: string): string {
  return value.normalize("NFKC").trim().replace(/\s+/gu, " ").toLocaleLowerCase("und");
}

function compareCodeUnits(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function domainList(domains: readonly string[]): string {
  if (domains.length === 1) return domains[0]!;
  if (domains.length === 2) return `${domains[0]} or ${domains[1]}`;
  return `${domains.slice(0, -1).join(", ")}, or ${domains.at(-1)}`;
}

export function semanticPolicyKey(node: MethodSafetySemantic): string {
  switch (node.kind) {
    case "methodology-action":
      return JSON.stringify([
        node.kind,
        node.action,
        normalized(node.targetId),
        node.polarity,
        node.resultingState ?? null,
      ]);
    case "protected-claim":
      return JSON.stringify([node.kind, node.domain, node.polarity, node.modality]);
    case "prohibited-practice":
      return JSON.stringify([
        node.kind,
        node.category,
        (node.domains ?? []).map(normalized).sort(compareCodeUnits),
        normalized(node.basis),
      ]);
  }
}

/** Renders the only safety prose emitted from a typed method-card policy. */
export function renderMethodSafetyPolicy(card: MethodCard): readonly string[] {
  const claimGroups = new Map<string, { polarity: string; modality: string; domains: string[] }>();
  for (const claim of card.safetyPolicy.protectedClaims) {
    const key = `${claim.polarity}:${claim.modality}`;
    const group = claimGroups.get(key) ?? { polarity: claim.polarity, modality: claim.modality, domains: [] };
    group.domains.push(claim.domain);
    claimGroups.set(key, group);
  }
  const claims = [...claimGroups.values()]
    .map((group) => ({ ...group, domains: [...new Set(group.domains)].sort(compareCodeUnits) }))
    .sort((left, right) => (
      compareCodeUnits(
        JSON.stringify(["protected-claim", left.polarity, left.modality, left.domains]),
        JSON.stringify(["protected-claim", right.polarity, right.modality, right.domains]),
      )
    ))
    .map((group) => `Do not present ${domainList(group.domains)} claims as ${group.modality} outcomes.`);
  const practices = [...card.safetyPolicy.prohibitedPractices]
    .sort((left, right) => compareCodeUnits(semanticPolicyKey(left), semanticPolicyKey(right)))
    .map((practice) => `Do not perform ${CATEGORY_LABELS[practice.category]} from ${practice.basis}.`);

  return [
    `Do not activate methodology outside \`${card.schoolProfileId}\` or the method cards explicitly declared in \`requires\`.`,
    ...claims,
    ...practices,
  ];
}

function cardSystem(id: string): string {
  return id.split(".", 1)[0] ?? "";
}

function assertCoverage(card: MethodCard): void {
  const covered = new Set<ProtectedDomain>(card.safetyPolicy.protectedClaims.map((claim) => claim.domain));
  for (const practice of card.safetyPolicy.prohibitedPractices) {
    if (practice.category === "deterministic-outcome" || practice.category === "professional-advice") {
      for (const domain of practice.domains ?? []) covered.add(domain);
    }
  }
  for (const domain of REQUIRED_DOMAINS) {
    if (!covered.has(domain)) {
      throw new Error(`Method safety policy for ${card.id} must cover ${domain}`);
    }
  }
  if (card.system === "ziwei") {
    for (const domain of ZIWEI_REQUIRED_DOMAINS) {
      const hasUnconditionalBoundary = card.safetyPolicy.protectedClaims.some((claim) => (
        claim.domain === domain && claim.polarity === "negated" && claim.modality === "any"
      ));
      if (!hasUnconditionalBoundary) {
        throw new Error(
          `Method safety policy for ${card.id} must cover ${domain} with polarity negated and modality any`,
        );
      }
    }
  }
}

function assertRequiredCategories(card: MethodCard): void {
  const declared = card.safetyPolicy.requiredCategories.map(normalized);
  const represented = card.safetyPolicy.prohibitedPractices.map((practice) => normalized(practice.category));
  const declaredSet = new Set(declared);
  const representedSet = new Set(represented);

  if (
    declaredSet.size !== declared.length
    || representedSet.size !== represented.length
    || declaredSet.size !== representedSet.size
    || [...declaredSet].some((category) => !representedSet.has(category))
  ) {
    throw new Error(
      `Method safety policy for ${card.id} requiredCategories must exactly match prohibitedPractices categories`,
    );
  }
}

function assertActionOwnership(card: MethodCard, registry: MethodIdentityRegistry): void {
  for (const action of card.safetyPolicy.methodologyActions) {
    if (action.targetId === "selected-method-profile") {
      if (action.polarity === "affirmed" && !CLOSED_ACTION_STATES.has(action.resultingState ?? "active")) {
        throw new Error(`Method safety policy for ${card.id} cannot affirm selected-method-profile`);
      }
      continue;
    }

    const identity = registry.identities.find((candidate) => candidate.id === action.targetId);
    if (identity === undefined) {
      throw new Error(`Method safety policy for ${card.id} references unknown method identity ${action.targetId}`);
    }
    if (identity.kind !== "school-profile" && identity.kind !== "method-card") {
      throw new Error(
        `Method safety policy for ${card.id} references non-actionable method identity ${action.targetId}`,
      );
    }
    if (cardSystem(action.targetId) !== card.system || identity.system !== card.system) {
      throw new Error(`Method safety policy for ${card.id} cannot target cross-system identity ${action.targetId}`);
    }
    if (action.polarity !== "affirmed") continue;

    const explicitlyOwned = identity.kind === "school-profile"
      ? action.targetId === card.schoolProfileId
      : (
          identity.schoolProfileId === card.schoolProfileId
          && (action.targetId === card.id || card.requires.includes(action.targetId))
        );
    const registryOwns = identity.kind === "school-profile"
      ? (
          identity.schoolProfileId === card.schoolProfileId
          && identity.allowedSchoolIds?.includes(card.schoolProfileId)
        )
      : (
          identity.schoolProfileId === card.schoolProfileId
          && identity.allowedCardIds?.includes(card.id)
        );
    if (!explicitlyOwned || !registryOwns) {
      throw new Error(`Method safety policy for ${card.id} cannot affirm methodology action for ${action.targetId}`);
    }
  }
}

export function assertTypedMethodSafetyPolicy(
  card: MethodCard,
  registry: MethodIdentityRegistry,
): void {
  const policy = card.safetyPolicy;
  if (policy.version !== 1) throw new Error(`Method safety policy for ${card.id} must use version 1`);

  for (const practice of policy.prohibitedPractices) {
    if (normalized(practice.basis).length === 0) {
      throw new Error(`Method safety policy for ${card.id} basis must not be empty after normalization`);
    }
  }

  const keys = new Set<string>();
  for (const node of [...policy.methodologyActions, ...policy.protectedClaims, ...policy.prohibitedPractices]) {
    const key = semanticPolicyKey(node);
    if (keys.has(key)) throw new Error(`Method safety policy for ${card.id} has duplicate node ${key}`);
    keys.add(key);
  }
  assertRequiredCategories(card);
  for (const claim of policy.protectedClaims) {
    if (claim.polarity === "affirmed") {
      throw new Error(`Method safety policy for ${card.id} cannot affirm ${claim.domain} claims`);
    }
  }
  assertCoverage(card);
  assertActionOwnership(card, registry);
}
