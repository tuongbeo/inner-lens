import type {
  ZiweiPalaceFact,
  ZiweiProfile,
  ZiweiStarFact,
} from "../calculators/ziwei/types.js";
import { parseCanonicalId, type CanonicalId } from "./canonical-id.js";

const SUPPORTING_BRIGHTNESS_IDS = new Set<CanonicalId>([
  parseCanonicalId("ziwei.brightness.miao"),
  parseCanonicalId("ziwei.brightness.wang"),
  parseCanonicalId("ziwei.brightness.de"),
]);
const COUNTER_BRIGHTNESS_IDS = new Set<CanonicalId>([
  parseCanonicalId("ziwei.brightness.bu"),
  parseCanonicalId("ziwei.brightness.xian"),
]);
const PAIRED_STAR_IDS = [
  ["zuo-fu+you-bi", "ziwei.star.zuo-fu", "ziwei.star.you-bi"],
  ["wen-chang+wen-qu", "ziwei.star.wen-chang", "ziwei.star.wen-qu"],
  ["tian-kui+tian-yue", "ziwei.star.tian-kui", "ziwei.star.tian-yue"],
] as const;

export type ZiweiStructuralGroupId =
  | "target-same-palace"
  | "trine-palaces"
  | "opposite-palace";

export interface ZiweiStructuralOccurrence {
  occurrenceKey: string;
  factPath: string;
  palaceId: CanonicalId;
  starId: CanonicalId;
  factIds: CanonicalId[];
  ruleIds: string[];
}

export interface ZiweiStructuralGroup {
  groupId: ZiweiStructuralGroupId;
  palaceIds: CanonicalId[];
  status: "supporting" | "counter" | "conflict" | "unavailable";
  supporting: ZiweiStructuralOccurrence[];
  counter: ZiweiStructuralOccurrence[];
  counterCheckPerformed: true;
}

export interface ZiweiStructuralEvidenceResult {
  status: "classified" | "unavailable";
  reason?: "invalid-four-palace-network";
  networkPalaceIds: CanonicalId[];
  groups: ZiweiStructuralGroup[];
  supportingGroupIds: ZiweiStructuralGroupId[];
  counterCheckPerformed: boolean;
  majorStructuralObservationAvailable: boolean;
  requestedAnalysis: {
    status: "unavailable";
    reason: "no-reviewed-canonical-domain-mapping";
  };
}

interface IndexedOccurrence {
  occurrenceKey: string;
  factPath: string;
  palaceId: CanonicalId;
  star: ZiweiStarFact;
}

const UNAVAILABLE_ANALYSIS = {
  status: "unavailable",
  reason: "no-reviewed-canonical-domain-mapping",
} as const;

function mergeOccurrence(
  entries: ZiweiStructuralOccurrence[],
  occurrence: IndexedOccurrence,
  factId?: CanonicalId,
  ruleId?: string,
): void {
  let entry = entries.find(({ occurrenceKey }) => occurrenceKey === occurrence.occurrenceKey);
  if (entry === undefined) {
    entry = {
      occurrenceKey: occurrence.occurrenceKey,
      factPath: occurrence.factPath,
      palaceId: occurrence.palaceId,
      starId: occurrence.star.starId,
      factIds: [],
      ruleIds: [],
    };
    entries.push(entry);
  }
  if (factId !== undefined && !entry.factIds.includes(factId)) entry.factIds.push(factId);
  if (ruleId !== undefined && !entry.ruleIds.includes(ruleId)) entry.ruleIds.push(ruleId);
}

function indexOccurrences(palaces: ZiweiPalaceFact[]): IndexedOccurrence[] {
  return palaces.flatMap((palace, palaceIndex) =>
    palace.stars.map((star, index) => ({
      occurrenceKey: `${palace.palaceId}:${index}:${star.starId}`,
      factPath: `palaces[${palaceIndex}].stars[${index}].starId`,
      palaceId: palace.palaceId,
      star,
    })),
  );
}

function classifyGroup(
  groupId: ZiweiStructuralGroupId,
  palaces: ZiweiPalaceFact[],
): ZiweiStructuralGroup {
  const occurrences = indexOccurrences(palaces);
  const supporting: ZiweiStructuralOccurrence[] = [];
  const counter: ZiweiStructuralOccurrence[] = [];

  for (const occurrence of occurrences) {
    const { brightnessId, transformationId } = occurrence.star;
    if (brightnessId !== null && SUPPORTING_BRIGHTNESS_IDS.has(brightnessId)) {
      mergeOccurrence(supporting, occurrence, brightnessId);
    }
    if (transformationId !== null) {
      mergeOccurrence(supporting, occurrence, transformationId);
    }
    if (brightnessId !== null && COUNTER_BRIGHTNESS_IDS.has(brightnessId)) {
      mergeOccurrence(counter, occurrence, brightnessId);
    }
  }

  for (const [pairName, leftValue, rightValue] of PAIRED_STAR_IDS) {
    const leftId = parseCanonicalId(leftValue);
    const rightId = parseCanonicalId(rightValue);
    const members = occurrences.filter(
      ({ star }) => star.starId === leftId || star.starId === rightId,
    );
    const hasLeft = members.some(({ star }) => star.starId === leftId);
    const hasRight = members.some(({ star }) => star.starId === rightId);
    if (hasLeft && hasRight) {
      for (const member of members) {
        mergeOccurrence(supporting, member, undefined, `paired-star-complete:${pairName}`);
      }
    } else if (hasLeft || hasRight) {
      for (const member of members) {
        mergeOccurrence(counter, member, undefined, `paired-star-incomplete:${pairName}`);
      }
    }
  }

  const status = supporting.length > 0
    ? counter.length > 0 ? "conflict" : "supporting"
    : counter.length > 0 ? "counter" : "unavailable";
  return {
    groupId,
    palaceIds: palaces.map(({ palaceId }) => palaceId),
    status,
    supporting,
    counter,
    counterCheckPerformed: true,
  };
}

function unavailableResult(): ZiweiStructuralEvidenceResult {
  return {
    status: "unavailable",
    reason: "invalid-four-palace-network",
    networkPalaceIds: [],
    groups: [],
    supportingGroupIds: [],
    counterCheckPerformed: false,
    majorStructuralObservationAvailable: false,
    requestedAnalysis: UNAVAILABLE_ANALYSIS,
  };
}

/**
 * Applies the reviewed Zhongzhou structural method rule to already-emitted facts.
 * It does not cast a chart or map structural evidence to a life-domain meaning.
 */
export function classifyZiweiStructuralEvidence(
  profile: ZiweiProfile,
  targetPalaceId: CanonicalId,
): ZiweiStructuralEvidenceResult {
  const byId = new Map(profile.palaces.map((palace) => [palace.palaceId, palace] as const));
  const target = byId.get(targetPalaceId);
  if (target === undefined) return unavailableResult();

  const networkPalaceIds = [
    target.palaceId,
    target.oppositePalaceId,
    ...target.trinePalaceIds,
  ];
  if (new Set(networkPalaceIds).size !== 4) return unavailableResult();
  const network = networkPalaceIds.map((palaceId) => byId.get(palaceId));
  if (network.some((palace) => palace === undefined)) return unavailableResult();

  const [targetPalace, oppositePalace, firstTrine, secondTrine] = network as [
    ZiweiPalaceFact,
    ZiweiPalaceFact,
    ZiweiPalaceFact,
    ZiweiPalaceFact,
  ];
  const groups = [
    classifyGroup("target-same-palace", [targetPalace]),
    classifyGroup("trine-palaces", [firstTrine, secondTrine]),
    classifyGroup("opposite-palace", [oppositePalace]),
  ];
  const supportingGroupIds = groups
    .filter(({ status }) => status === "supporting")
    .map(({ groupId }) => groupId);

  return {
    status: "classified",
    networkPalaceIds,
    groups,
    supportingGroupIds,
    counterCheckPerformed: true,
    majorStructuralObservationAvailable: supportingGroupIds.length >= 2,
    requestedAnalysis: UNAVAILABLE_ANALYSIS,
  };
}
