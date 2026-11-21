import type { InsightSystem } from "../../core/contracts.js";
import type { CanonicalId } from "../../standards/canonical-id.js";
import type { AttributionDetail, AttributionRecord, AttributionRequirement } from "../../standards/types.js";
import { evaluateDayMasterStrength } from "./day-master-strength.js";
import { yangBladeBranchOf } from "./yang-blade.js";
import type { AttributionMatch, EvidenceIndexEntry } from "./contracts.js";

export type { AttributionMatch };


export interface MatchAttributionsInput {
  system: InsightSystem;
  canonical: unknown;
  evidenceIndex: readonly EvidenceIndexEntry[];
  records: readonly AttributionRecord[];
  /** Source register entries (the generated catalog's `sources`) used for each source's `citeAs`. */
  sources?: Readonly<Record<string, { readonly citeAs: readonly string[] }>>;
}

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value as JsonRecord : undefined;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

/** Subject gender from the calculator's audit input (`display.input.gender`); anything but "M"/"F" is undefined (fail closed). */
// Gender is read from `display.input.gender`. `calculationDigest` (calculation-digest.ts) strips
// `display` as presentation, so it does NOT cover this field; it IS covered, through the matches it
// decides, by `preparedContextDigest`. Do not "clean up" `display` out of the canonical envelope.
function canonicalGender(canonical: JsonRecord): "M" | "F" | undefined {
  const gender = asRecord(asRecord(canonical.display)?.input)?.gender;
  return gender === "M" || gender === "F" ? gender : undefined;
}

/** True when every `subject-gender` requirement holds for this chart (vacuously true when there is none). */
function genderRequirementsHold(canonical: JsonRecord, requires: readonly { kind: string; gender?: string }[] | undefined): boolean {
  return (requires ?? []).every((requirement) => requirement.kind !== "subject-gender" || canonicalGender(canonical) === requirement.gender);
}

/** Resolves the evidence entry for an exact fact path whose canonical ID is `canonicalId`; never hand-builds an id. */
function findEntry(
  byPath: ReadonlyMap<string, readonly EvidenceIndexEntry[]>,
  factPath: string,
  canonicalId: string,
): EvidenceIndexEntry | undefined {
  return byPath.get(factPath)?.find((entry) => entry.canonicalIds.includes(canonicalId as CanonicalId));
}

function tenGodOccurrences(
  canonical: JsonRecord,
  byPath: ReadonlyMap<string, readonly EvidenceIndexEntry[]>,
  subject: Extract<AttributionRecord["subject"], { kind: "ten-god-exposed" }>,
): EvidenceIndexEntry[] {
  const found: EvidenceIndexEntry[] = [];
  const wanted: readonly string[] = subject.tenGodIds ?? [subject.tenGodId];
  asArray(canonical.pillars).forEach((value, pillarIndex) => {
    const pillar = asRecord(value);
    if (pillar === undefined) return;
    if (subject.pillar !== undefined && pillar.position !== subject.pillar) return;
    const isDay = pillar.position === "day";
    // Ziping alignment: non-day pillars carry the stem Ten God at tenGodIds[0] and hidden-stem Ten Gods
    // from tenGodIds[1]; the day pillar has no stem Ten God, so tenGodIds[i] aligns with hiddenStemIds[i].
    // `any` covers the stem slot (non-day pillars) and every hidden slot; stem and hidden entries never overlap.
    const first = subject.visibility === "stem" ? (isDay ? undefined : 0) : (subject.visibility === "any" || isDay ? 0 : 1);
    if (first === undefined) return;
    const last = subject.visibility === "stem" ? 0 : asArray(pillar.tenGodIds).length - 1;
    const hiddenCount = asArray(pillar.hiddenStemIds).length;
    const hiddenStart = isDay ? 0 : 1;
    for (let index = first; index <= last; index += 1) {
      if (subject.visibility !== "stem" && index >= hiddenStart && index - hiddenStart >= hiddenCount) break;
      const actual = asArray(pillar.tenGodIds)[index];
      if (typeof actual !== "string" || !wanted.includes(actual)) continue;
      const entry = findEntry(byPath, `pillars[${pillarIndex}].tenGodIds[${index}]`, actual);
      if (entry !== undefined) found.push(entry);
    }
  });
  return found;
}

/**
 * Evidence for the `yang-blade` requirement: the day stem entry plus every pillar branch entry that is the
 * day stem's blade branch (in pillar order); undefined when the chart has no blade (yin day stem included).
 */
function yangBladeEvidence(
  canonical: JsonRecord,
  byPath: ReadonlyMap<string, readonly EvidenceIndexEntry[]>,
): EvidenceIndexEntry[] | undefined {
  const pillars = asArray(canonical.pillars).map(asRecord);
  const dayIndex = pillars.findIndex((pillar) => pillar?.position === "day");
  const dayStemId = dayIndex < 0 ? undefined : pillars[dayIndex]?.stemId;
  if (typeof dayStemId !== "string") return undefined;
  const bladeBranchId = yangBladeBranchOf(dayStemId);
  if (bladeBranchId === undefined) return undefined;
  const dayStem = findEntry(byPath, `pillars[${dayIndex}].stemId`, dayStemId);
  if (dayStem === undefined) return undefined;
  const branches: EvidenceIndexEntry[] = [];
  pillars.forEach((pillar, pillarIndex) => {
    if (pillar?.branchId !== bladeBranchId) return;
    const entry = findEntry(byPath, `pillars[${pillarIndex}].branchId`, bladeBranchId);
    if (entry !== undefined) branches.push(entry);
  });
  return branches.length === 0 ? undefined : [dayStem, ...branches];
}

/**
 * Evidence for `day-master-strong`: the month command entry then every supporter entry, in the order the
 * evaluator returns them; undefined when the criterion does not hold or an entry is missing from the index.
 */
function dayMasterStrongEvidence(
  canonical: JsonRecord,
  byPath: ReadonlyMap<string, readonly EvidenceIndexEntry[]>,
  requirement: Extract<AttributionRequirement, { kind: "day-master-strong" }>,
): EvidenceIndexEntry[] | undefined {
  const result = evaluateDayMasterStrength(canonical, requirement.minSupporters);
  if (!result.strong || result.monthCommandPath === undefined) return undefined;
  const entries: EvidenceIndexEntry[] = [];
  for (const factPath of [result.monthCommandPath, ...result.supporterPaths]) {
    const tenGodId = factPathTenGod(canonical, factPath);
    const entry = tenGodId === undefined ? undefined : findEntry(byPath, factPath, tenGodId);
    if (entry === undefined) return undefined;
    entries.push(entry);
  }
  return entries;
}

/** Reads the Ten God id at a `pillars[i].tenGodIds[j]` fact path of the canonical envelope. */
function factPathTenGod(canonical: JsonRecord, factPath: string): string | undefined {
  const parts = /^pillars\[(\d+)\]\.tenGodIds\[(\d+)\]$/.exec(factPath);
  if (parts === null) return undefined;
  const value = asArray(asRecord(asArray(canonical.pillars)[Number(parts[1])])?.tenGodIds)[Number(parts[2])];
  return typeof value === "string" ? value : undefined;
}

/** Evidence for `ten-god-present`: every occurrence of the listed Ten Gods at the given visibility, in fact-path order. */
function tenGodPresentEvidence(
  canonical: JsonRecord,
  byPath: ReadonlyMap<string, readonly EvidenceIndexEntry[]>,
  requirement: Extract<AttributionRequirement, { kind: "ten-god-present" | "ten-god-absent" }>,
): EvidenceIndexEntry[] {
  return tenGodOccurrences(canonical, byPath, { kind: "ten-god-exposed", tenGodIds: [...requirement.tenGodIds], visibility: requirement.visibility });
}

function palaceStarEvidence(
  canonical: JsonRecord,
  byPath: ReadonlyMap<string, readonly EvidenceIndexEntry[]>,
  subject: Extract<AttributionRecord["subject"], { kind: "ziwei-palace-stars" }>,
): EvidenceIndexEntry[] | undefined {
  const palaces = asArray(canonical.palaces);
  const palaceIndex = palaces.findIndex((palace) => asRecord(palace)?.palaceId === subject.palaceId);
  if (palaceIndex < 0) return undefined;
  const stars = asArray(asRecord(palaces[palaceIndex])?.stars);
  const palaceEntry = findEntry(byPath, `palaces[${palaceIndex}].palaceId`, subject.palaceId);
  if (palaceEntry === undefined) return undefined;
  const entries = [palaceEntry];
  for (const starId of subject.starIds) {
    const starIndex = stars.findIndex((star) => asRecord(star)?.starId === starId);
    if (starIndex < 0) return undefined;
    const entry = findEntry(byPath, `palaces[${palaceIndex}].stars[${starIndex}].starId`, starId);
    if (entry === undefined) return undefined;
    entries.push(entry);
  }
  // Every `requires` entry must hold; the brightness entry of the star in THIS palace is cited.
  for (const requirement of subject.requires ?? []) {
    if (requirement.kind !== "star-brightness") continue; // subject-gender is evaluated before this and cites nothing
    const starIndex = stars.findIndex((star) => asRecord(star)?.starId === requirement.starId);
    if (starIndex < 0) return undefined;
    const brightnessId = asRecord(stars[starIndex])?.brightnessId;
    if (typeof brightnessId !== "string" || !requirement.brightnessIds.includes(brightnessId as CanonicalId)) return undefined;
    const entry = findEntry(byPath, `palaces[${palaceIndex}].stars[${starIndex}].brightnessId`, brightnessId);
    if (entry === undefined) return undefined;
    entries.push(entry);
  }
  return entries;
}

/** A deep copy of a record's detail layer, so a match or display never aliases the catalog. */
export function copyAttributionDetail(detail: AttributionDetail): AttributionDetail {
  return {
    searchScope: detail.searchScope,
    machineCondition: detail.machineCondition,
    variants: detail.variants.map((variant) => ({ ...variant })),
    limits: [...detail.limits],
  };
}

/** Pure matcher: natal attribution subjects against a canonical envelope and its evidence index. */
export function matchAttributions(input: MatchAttributionsInput): AttributionMatch[] {
  const canonical = asRecord(input.canonical);
  if (canonical === undefined) return [];
  const byPath = new Map<string, EvidenceIndexEntry[]>();
  for (const entry of input.evidenceIndex) {
    const bucket = byPath.get(entry.factPath);
    if (bucket === undefined) byPath.set(entry.factPath, [entry]);
    else bucket.push(entry);
  }

  const matches: AttributionMatch[] = [];
  for (const record of input.records) {
    if (record.methodCardId.split(".", 1)[0] !== input.system) continue;
    const subject = record.subject;
    let evidenceSets: EvidenceIndexEntry[][];
    switch (subject.kind) {
      case "ten-god-exposed":
        evidenceSets = genderRequirementsHold(canonical, subject.requires) ? tenGodOccurrences(canonical, byPath, subject).map((entry) => [entry]) : [];
        for (const requirement of subject.requires ?? []) {
          if (requirement.kind === "subject-gender") continue; // checked above; cites no evidence
          // `requires` is a closed set (schema-checked); each listed condition must hold or nothing matches.
          let extra: EvidenceIndexEntry[] | undefined;
          if (requirement.kind === "yang-blade") extra = yangBladeEvidence(canonical, byPath);
          else if (requirement.kind === "day-master-strong") extra = dayMasterStrongEvidence(canonical, byPath, requirement);
          else {
            const found = tenGodPresentEvidence(canonical, byPath, requirement);
            // Absence holds only when nothing was found and then cites nothing; presence needs at least one occurrence.
            extra = requirement.kind === "ten-god-absent" ? (found.length === 0 ? [] : undefined) : (found.length === 0 ? undefined : found);
          }
          evidenceSets = extra === undefined ? [] : evidenceSets.map((entries) => [...entries, ...extra]);
        }
        break;
      case "ziwei-palace-stars": {
        const entries = genderRequirementsHold(canonical, subject.requires) ? palaceStarEvidence(canonical, byPath, subject) : undefined;
        evidenceSets = entries === undefined ? [] : [entries];
        break;
      }
      case "ziwei-annual-transformation":
        throw new Error("unsupported subject kind: ziwei-annual-transformation");
    }
    const sourceIds = [...new Set(record.sources.map((source) => source.sourceId))];
    for (const entries of evidenceSets) {
      matches.push({
        attributionId: record.id,
        methodCardId: record.methodCardId,
        claimRuleId: record.claimRuleId,
        concordance: record.concordance,
        temporalLayer: "natal",
        evidenceIds: entries.map((entry) => entry.evidenceId),
        sourceIds: [...sourceIds],
        sources: sourceIds.map((sourceId) => ({
          sourceId,
          citeAs: input.sources !== undefined && Object.hasOwn(input.sources, sourceId)
            // Blank names never satisfy the validator's source-name check, so they are not offered.
            ? input.sources[sourceId]!.citeAs.filter((name) => name.trim().length > 0)
            : [],
        })),
        attributionText: record.attributionText,
        // Key absent when the record has no detail layer; the match owns a copy.
        ...(record.attributionDetail === undefined ? {} : { attributionDetail: copyAttributionDetail(record.attributionDetail) }),
        counterChecks: [...record.counterChecks],
      });
    }
  }
  return matches.sort((left, right) => (
    left.attributionId.localeCompare(right.attributionId) || left.evidenceIds[0]!.localeCompare(right.evidenceIds[0]!)
  ));
}
