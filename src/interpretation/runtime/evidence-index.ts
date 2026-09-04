import type { BaziTemporalProfileV1 } from "../../calculators/bazi/temporal-types.js";
import type { ZiweiTemporalProfileV1 } from "../../calculators/ziwei/temporal-types.js";
import type { InsightSystem } from "../../core/contracts.js";
import { isCanonicalId, type CanonicalId } from "../../standards/canonical-id.js";
import type { EvidenceIndexEntry } from "./contracts.js";
import { assertJsonSafe, resolveFactPath } from "./json-path.js";

type JsonRecord = Record<string, unknown>;
type SourceOwnership = { sourceId: string; locator?: string };

const PRESENTATION = new Set(["display", "overview", "presentation", "viewModel"]);
const OPTIONAL_ROOT_PROPERTIES = new Set(["metadata", ...PRESENTATION]);
const NON_EVIDENCE_CANONICAL_PATHS = new Set(["schoolProfileId"]);
const BAZI_CALCULATOR = { sourceId: "lunar-typescript-calendar" } as const;
const BAZI_STATIC = { sourceId: "jinchenma94-bazi-skill" } as const;
const ZIWEI = { sourceId: "iztro" } as const;
const LIUYAO = {
  hexagram: { sourceId: "yigram-najia-rules", locator: "tables.json" },
  branch: { sourceId: "yigram-najia-rules", locator: "rules/najia-branches.md:Najia branch assignment; Earthly branch → element" },
  stem: { sourceId: "yaomancy-liuyao-engine", locator: "liuyao/hexagram.py:NAJIA" },
  relation: { sourceId: "yigram-najia-rules", locator: "rules/six-relatives.md:Five-Element relation between line and palace" },
  polarity: { sourceId: "yaomancy-liuyao-engine", locator: "liuyao/hexagram.py:Yao.yin_yang; cast_chart" },
  role: { sourceId: "yigram-najia-rules", locator: "rules/palace-and-generation.md:KW 1-64; Generation index → shi / ying" },
  hidden: { sourceId: "yaomancy-liuyao-engine", locator: "liuyao/hexagram.py:201-213" },
  ganzhi: { sourceId: "lunar-typescript-calendar" },
  void: { sourceId: "yaomancy-liuyao-engine", locator: "liuyao/calendar.py:77-84" },
  spirit: { sourceId: "yaomancy-liuyao-engine", locator: "liuyao/hexagram.py:44,113-115,168-185" },
  strength: { sourceId: "yaomancy-liuyao-engine", locator: "liuyao/analysis.py:23-38,118-156,194-195" },
} as const satisfies Record<string, SourceOwnership>;

const SHAPES: Record<InsightSystem, Record<string, readonly string[]>> = {
  bazi: {
    "": ["system", "schemaVersion", "schoolProfileId", "pillars", "dayMasterId", "relationFacts", "luckPillars", "assumptions", "provenance", ...PRESENTATION],
    "pillars[]": ["position", "stemId", "branchId", "hiddenStemIds", "tenGodIds", "nayinId"],
    "relationFacts[]": ["relationId", "participantIds", "pillarPositions", "transformedElementId"],
    "luckPillars[]": ["step", "stemId", "branchId", "startYear", "endYear"],
    "provenance[]": ["sourceId", "locator", "revision", "note"],
  },
  ziwei: {
    "": ["system", "schemaVersion", "schoolProfileId", "lifePalaceId", "bodyPalaceId", "palaces", "assumptions", "provenance", ...PRESENTATION],
    "palaces[]": ["palaceId", "branchId", "stemId", "isBodyPalace", "isLifePalace", "stars", "oppositePalaceId", "trinePalaceIds"],
    "palaces[].stars[]": ["starId", "typeId", "scopeId", "brightnessId", "transformationId"],
    "provenance[]": ["sourceId", "locator", "revision", "note"],
  },
  liuyao: {
    "": ["system", "schemaVersion", "schoolProfileId", "lineOrder", "primary", "changed", "lines", "ganzhi", "context", "temporalContext", "metadata", "display", "provenance", "assumptions", ...PRESENTATION],
    primary: ["id", "kingWenNumber", "binary", "lowerTrigramId", "upperTrigramId", "palaceId", "palaceElementId", "generationId", "worldLine", "responseLine"],
    changed: ["id", "kingWenNumber", "binary", "lowerTrigramId", "upperTrigramId", "palaceId", "palaceElementId", "generationId", "worldLine", "responseLine"],
    "lines[]": ["position", "value", "polarityId", "changing", "stemId", "branchId", "elementId", "relationId", "spiritId", "roleIds", "stateIds", "hiddenLine", "changed"],
    "lines[].hiddenLine": ["sourcePosition", "stemId", "branchId", "elementId", "relationId"],
    "lines[].changed": ["polarityId", "stemId", "branchId", "elementId", "relationId"],
    ganzhi: ["year", "month", "day", "hour", "voidBranchIds"],
    "ganzhi.year": ["stemId", "branchId"],
    "ganzhi.month": ["stemId", "branchId"],
    "ganzhi.day": ["stemId", "branchId"],
    "ganzhi.hour": ["stemId", "branchId"],
    context: ["question", "subjectName", "castAt", "timezone"],
    metadata: ["castingMethod"],
    "provenance[]": ["sourceId", "locator", "revision", "note"],
  },
};

const OWNERS: Record<InsightSystem, Record<string, SourceOwnership>> = {
  bazi: {
    dayMasterId: BAZI_CALCULATOR,
    "pillars[].stemId": BAZI_CALCULATOR, "pillars[].branchId": BAZI_CALCULATOR, "pillars[].nayinId": BAZI_CALCULATOR,
    "pillars[].hiddenStemIds[]": BAZI_STATIC, "pillars[].tenGodIds[]": BAZI_STATIC,
    "relationFacts[].relationId": BAZI_STATIC, "relationFacts[].participantIds[]": BAZI_STATIC,
    "relationFacts[].transformedElementId": BAZI_STATIC,
    "luckPillars[].stemId": BAZI_CALCULATOR, "luckPillars[].branchId": BAZI_CALCULATOR,
  },
  ziwei: {
    lifePalaceId: ZIWEI, bodyPalaceId: ZIWEI,
    "palaces[].palaceId": ZIWEI, "palaces[].branchId": ZIWEI, "palaces[].stemId": ZIWEI,
    "palaces[].oppositePalaceId": ZIWEI, "palaces[].trinePalaceIds[]": ZIWEI,
    "palaces[].stars[].starId": ZIWEI, "palaces[].stars[].typeId": ZIWEI, "palaces[].stars[].scopeId": ZIWEI,
    "palaces[].stars[].brightnessId": ZIWEI, "palaces[].stars[].transformationId": ZIWEI,
  },
  liuyao: {
    "primary.id": LIUYAO.hexagram, "primary.lowerTrigramId": LIUYAO.hexagram, "primary.upperTrigramId": LIUYAO.hexagram, "primary.palaceId": LIUYAO.hexagram, "primary.palaceElementId": LIUYAO.hexagram, "primary.generationId": LIUYAO.hexagram,
    "changed.id": LIUYAO.hexagram, "changed.lowerTrigramId": LIUYAO.hexagram, "changed.upperTrigramId": LIUYAO.hexagram, "changed.palaceId": LIUYAO.hexagram, "changed.palaceElementId": LIUYAO.hexagram, "changed.generationId": LIUYAO.hexagram,
    "lines[].polarityId": LIUYAO.polarity, "lines[].stemId": LIUYAO.stem, "lines[].branchId": LIUYAO.branch, "lines[].elementId": LIUYAO.branch, "lines[].relationId": LIUYAO.relation, "lines[].spiritId": LIUYAO.spirit, "lines[].roleIds[]": LIUYAO.role, "lines[].stateIds[]": LIUYAO.strength,
    "lines[].hiddenLine.stemId": LIUYAO.hidden, "lines[].hiddenLine.branchId": LIUYAO.hidden, "lines[].hiddenLine.elementId": LIUYAO.hidden, "lines[].hiddenLine.relationId": LIUYAO.hidden,
    "lines[].changed.polarityId": LIUYAO.polarity, "lines[].changed.stemId": LIUYAO.stem, "lines[].changed.branchId": LIUYAO.branch, "lines[].changed.elementId": LIUYAO.branch, "lines[].changed.relationId": LIUYAO.relation,
    "ganzhi.year.stemId": LIUYAO.ganzhi, "ganzhi.year.branchId": LIUYAO.ganzhi, "ganzhi.month.stemId": LIUYAO.ganzhi, "ganzhi.month.branchId": LIUYAO.ganzhi, "ganzhi.day.stemId": LIUYAO.ganzhi, "ganzhi.day.branchId": LIUYAO.ganzhi, "ganzhi.hour.stemId": LIUYAO.ganzhi, "ganzhi.hour.branchId": LIUYAO.ganzhi, "ganzhi.voidBranchIds[]": LIUYAO.void,
  },
};

/**
 * The temporal layer every canonical *envelope* fact belongs to, per system. It must stay in exact
 * lock-step with `FOUNDATIONAL_TEMPORAL_LAYER` in `prepare-interpretation.ts` (which decides which
 * layer is `available`) and with `TEMPORAL_LAYERS_BY_SYSTEM` in
 * `src/standards/method-activation.ts` (which decides which layer a claim rule may declare):
 * `validateTemporalAvailability` requires the indexed occurrence's layer, the method plan's layer,
 * the cited method card's layers, and the claim rule's layers to all agree *and* that layer to be
 * available, so a disagreement between the three tables makes the affected system's evidence
 * permanently uncitable.
 *
 * Bazi and Ziwei envelopes describe a birth chart, so their facts are `natal`. A Liuyao envelope
 * describes one cast -- the hexagram pair, the six lines' Na Jia stems/branches/elements/relations/
 * spirits/roles/states, and the cast's own Ganzhi and void branches are all facts of that single
 * casting instant, and Liuyao has no natal chart at all -- so its facts are `casting-moment`, the
 * only layer a Liuyao claim rule is permitted to declare.
 *
 * Non-natal *forecast* occurrences never come from an envelope: they are indexed separately, under
 * their own exact layer, by `buildBaziTemporalEvidenceIndex`/`buildZiweiTemporalEvidenceIndex`
 * from an already-bound temporal profile.
 */
const ENVELOPE_TEMPORAL_LAYER: Record<InsightSystem, EvidenceIndexEntry["temporalLayer"]> = {
  bazi: "natal",
  ziwei: "natal",
  liuyao: "casting-moment",
};

function normalizedPath(path: string): string {
  return path.replace(/\[\d+\]/g, "[]");
}

function asRecord(value: unknown, path: string): JsonRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error(`Invalid canonical envelope object at ${path || "root"}`);
  return value as JsonRecord;
}

function asArray(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`Invalid canonical envelope array at ${path}`);
  return value;
}

function validateProvenance(root: JsonRecord): JsonRecord[] {
  const sources = asArray(root.provenance, "provenance").map((value, index) => {
    const source = asRecord(value, `provenance[${index}]`);
    for (const property of Object.keys(source)) {
      if (!["sourceId", "locator", "revision", "note"].includes(property)) {
        throw new Error(`Unknown canonical envelope property at provenance[${index}].${property}`);
      }
    }
    for (const property of ["sourceId", "locator", "revision", "note"]) {
      if (typeof source[property] !== "string") throw new Error(`Invalid provenance source record at provenance[${index}].${property}`);
    }
    return source;
  });
  if (sources.length === 0) throw new Error("Unresolved provenance: canonical result has no source records");
  return sources;
}

function provenanceRef(sources: readonly JsonRecord[], owner: SourceOwnership, factPath: string): string {
  const matches = sources.flatMap((source, index) => (
    source.sourceId === owner.sourceId && (owner.locator === undefined || source.locator === owner.locator) ? [index] : []
  ));
  if (matches.length !== 1) throw new Error(`Unresolved provenance for ${factPath}: expected one ${owner.sourceId} source record`);
  return `provenance[${matches[0]}]`;
}

function addEntry(system: InsightSystem, root: JsonRecord, sources: readonly JsonRecord[], path: string, entries: EvidenceIndexEntry[]): void {
  const value = resolveFactPath(root, path);
  if (!isCanonicalId(value)) throw new Error(`Invalid canonical fact at ${path}`);
  const canonicalId = value as CanonicalId;
  const namespace = canonicalId.split(".", 1)[0];
  if (namespace !== "common" && namespace !== system) throw new Error(`Wrong-system canonical ID at ${path}: ${canonicalId}`);
  const owner = OWNERS[system][normalizedPath(path)];
  if (owner === undefined) {
    if (!NON_EVIDENCE_CANONICAL_PATHS.has(normalizedPath(path))) {
      throw new Error(`Unmapped canonical fact at ${path}`);
    }
    return;
  }
  entries.push({
    evidenceId: `${system}:${path}:${canonicalId}`,
    factPath: path,
    canonicalIds: [canonicalId],
    temporalLayer: ENVELOPE_TEMPORAL_LAYER[system],
    provenanceRef: provenanceRef(sources, owner, path),
    availability: "available",
  });
}

function validateEnvelope(system: InsightSystem, value: unknown, path: string): void {
  if (value === null || typeof value !== "object") return;
  if (Array.isArray(value)) {
    value.forEach((item, index) => validateEnvelope(system, item, `${path}[${index}]`));
    return;
  }
  const object = asRecord(value, path);
  const shape = SHAPES[system][normalizedPath(path)];
  if (shape === undefined) throw new Error(`Invalid canonical envelope object at ${path || "root"}`);
  for (const property of Object.keys(object)) {
    if (!shape.includes(property)) throw new Error(`Unknown canonical envelope property at ${path ? `${path}.` : ""}${property}`);
  }
  for (const property of shape) {
    if (!Object.hasOwn(object, property)) {
      if (path === "" && OPTIONAL_ROOT_PROPERTIES.has(property)) continue;
      throw new Error(`Missing canonical envelope property at ${path ? `${path}.` : ""}${property}`);
    }
    if (path === "" && (PRESENTATION.has(property) || property === "assumptions" || property === "context" || property === "temporalContext" || property === "metadata" || property === "provenance")) continue;
    validateEnvelope(system, object[property], path === "" ? property : `${path}.${property}`);
  }
}

function walkEnvelope(system: InsightSystem, root: JsonRecord, sources: readonly JsonRecord[], value: unknown, path: string, entries: EvidenceIndexEntry[]): void {
  if (value === null || typeof value === "boolean" || typeof value === "number") return;
  if (typeof value === "string") {
    if (isCanonicalId(value)) addEntry(system, root, sources, path, entries);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => walkEnvelope(system, root, sources, item, `${path}[${index}]`, entries));
    return;
  }
  const object = asRecord(value, path);
  const shape = SHAPES[system][normalizedPath(path)];
  if (shape === undefined) throw new Error(`Invalid canonical envelope object at ${path || "root"}`);
  for (const property of Object.keys(object)) {
    if (!shape.includes(property)) throw new Error(`Unknown canonical envelope property at ${path ? `${path}.` : ""}${property}`);
  }
  for (const property of shape) {
    if (!Object.hasOwn(object, property)) {
      if (path === "" && OPTIONAL_ROOT_PROPERTIES.has(property)) continue;
      throw new Error(`Missing canonical envelope property at ${path ? `${path}.` : ""}${property}`);
    }
    if (path === "" && (PRESENTATION.has(property) || property === "assumptions" || property === "context" || property === "temporalContext" || property === "metadata" || property === "provenance")) continue;
    walkEnvelope(system, root, sources, object[property], path === "" ? property : `${path}.${property}`, entries);
  }
}

/** Builds path-resolvable evidence from only the exact canonical result envelope. */
export function buildEvidenceIndex(system: InsightSystem, canonicalResult: unknown): EvidenceIndexEntry[] {
  assertJsonSafe(canonicalResult);
  const root = asRecord(canonicalResult, "");
  if (root.system !== system) throw new Error(`Canonical result system mismatch: expected ${system}`);
  validateEnvelope(system, root, "");
  const sources = validateProvenance(root);
  const entries: EvidenceIndexEntry[] = [];
  walkEnvelope(system, root, sources, root, "", entries);
  const evidenceIds = new Set<string>();
  for (const entry of entries) {
    if (evidenceIds.has(entry.evidenceId)) throw new Error(`Duplicate evidenceId: ${entry.evidenceId}`);
    evidenceIds.add(entry.evidenceId);
  }
  return entries.sort((left, right) => left.factPath.localeCompare(right.factPath) || left.canonicalIds[0]!.localeCompare(right.canonicalIds[0]!));
}

/**
 * Evidence for a validated `BaziTemporalProfileV1`'s non-natal occurrences and relation facts,
 * indexed under their own exact temporal layer (`long-cycle`/`annual`/`monthly`/`daily`), one
 * entry per canonical ID -- mirroring `buildEvidenceIndex`'s natal granularity exactly.
 *
 * The temporal profile's single `natal` occurrence is deliberately never re-indexed here: it
 * duplicates the day pillar already indexed from the canonical natal envelope (`pillars[2]...`)
 * by `buildEvidenceIndex`, under the `natal` layer, from the same provenance records.
 *
 * `temporal.provenance` is always the natal calculation's own `provenance` array, copied
 * verbatim by `calculateBaziTemporalProfile` -- so its `lunar-typescript-calendar` (occurrence
 * stem/branch identities) and `jinchenma94-bazi-skill` (relation tables) source records resolve
 * exactly like the natal evidence's, without needing the canonical envelope's provenance array
 * separately.
 *
 * Callers (`prepare-interpretation.ts`) must already have validated the temporal profile's
 * shape, school, time basis, target, and natal-digest binding before calling this -- this
 * function only ever walks a profile already known to belong to the natal result being prepared.
 */
export function buildBaziTemporalEvidenceIndex(temporal: BaziTemporalProfileV1): EvidenceIndexEntry[] {
  assertJsonSafe(temporal);
  const sources = temporal.provenance as unknown as JsonRecord[];
  const entries: EvidenceIndexEntry[] = [];

  function pushEntry(
    factPath: string,
    canonicalId: CanonicalId,
    temporalLayer: EvidenceIndexEntry["temporalLayer"],
    owner: SourceOwnership,
  ): void {
    if (!isCanonicalId(canonicalId)) throw new Error(`Invalid canonical fact at temporal.${factPath}`);
    const namespace = canonicalId.split(".", 1)[0];
    if (namespace !== "common" && namespace !== "bazi") {
      throw new Error(`Wrong-system canonical ID at temporal.${factPath}: ${canonicalId}`);
    }
    entries.push({
      evidenceId: `bazi:temporal.${factPath}:${canonicalId}`,
      factPath: `temporal.${factPath}`,
      canonicalIds: [canonicalId],
      temporalLayer,
      provenanceRef: provenanceRef(sources, owner, factPath),
      availability: "available",
    });
  }

  temporal.occurrences.forEach((occurrence, index) => {
    if (occurrence.layer === "natal") return;
    pushEntry(`occurrences[${index}].stemId`, occurrence.stemId, occurrence.layer, BAZI_CALCULATOR);
    pushEntry(`occurrences[${index}].branchId`, occurrence.branchId, occurrence.layer, BAZI_CALCULATOR);
  });

  temporal.relationFacts.forEach((relation, index) => {
    pushEntry(`relationFacts[${index}].relationId`, relation.relationId, relation.activationLayer, BAZI_STATIC);
    relation.participantIds.forEach((participantId, participantIndex) => {
      pushEntry(`relationFacts[${index}].participantIds[${participantIndex}]`, participantId, relation.activationLayer, BAZI_STATIC);
    });
    if (relation.associatedElementId !== null) {
      pushEntry(`relationFacts[${index}].associatedElementId`, relation.associatedElementId, relation.activationLayer, BAZI_STATIC);
    }
  });

  return entries.sort((left, right) => left.factPath.localeCompare(right.factPath) || left.canonicalIds[0]!.localeCompare(right.canonicalIds[0]!));
}

/**
 * Evidence for a validated `ZiweiTemporalProfileV1`'s non-natal occurrences and relation facts,
 * indexed under their own exact temporal layer (`long-cycle`/`annual`/`monthly`/`daily`), one
 * entry per canonical ID -- mirroring `buildBaziTemporalEvidenceIndex` exactly, adapted for
 * Ziwei's occurrence/relation shape (optional `starId`/`transformationId` on an occurrence,
 * `scopeIds[]`, and a nullable `transformationId` on a relation fact rather than Bazi's
 * `associatedElementId`).
 *
 * The single `natal` occurrence (`natal-life-palace`) is deliberately never re-indexed here: it
 * duplicates the natal envelope's own `lifePalaceId`/palace facts, already indexed by
 * `buildEvidenceIndex` under the `natal` layer, from the same provenance record.
 *
 * `temporal.provenance` is always the natal calculation's own `provenance` array, copied verbatim
 * by `calculateZiweiTemporalProfile` -- a single `iztro` source record, matching the `ZIWEI` owner
 * every natal Ziwei fact already resolves against, so every temporal fact below resolves against
 * that same single provenance entry.
 *
 * Callers (`prepare-interpretation.ts`) must already have validated the temporal profile's shape,
 * school, time basis, target, and natal-digest binding before calling this -- this function only
 * ever walks a profile already known to belong to the natal result being prepared.
 */
export function buildZiweiTemporalEvidenceIndex(temporal: ZiweiTemporalProfileV1): EvidenceIndexEntry[] {
  assertJsonSafe(temporal);
  const sources = temporal.provenance as unknown as JsonRecord[];
  const entries: EvidenceIndexEntry[] = [];

  function pushEntry(
    factPath: string,
    canonicalId: CanonicalId,
    temporalLayer: EvidenceIndexEntry["temporalLayer"],
  ): void {
    if (!isCanonicalId(canonicalId)) throw new Error(`Invalid canonical fact at temporal.${factPath}`);
    const namespace = canonicalId.split(".", 1)[0];
    if (namespace !== "common" && namespace !== "ziwei") {
      throw new Error(`Wrong-system canonical ID at temporal.${factPath}: ${canonicalId}`);
    }
    entries.push({
      evidenceId: `ziwei:temporal.${factPath}:${canonicalId}`,
      factPath: `temporal.${factPath}`,
      canonicalIds: [canonicalId],
      temporalLayer,
      provenanceRef: provenanceRef(sources, ZIWEI, factPath),
      availability: "available",
    });
  }

  temporal.occurrences.forEach((occurrence, index) => {
    if (occurrence.layer === "natal") return;
    pushEntry(`occurrences[${index}].palaceId`, occurrence.palaceId, occurrence.layer);
    if (occurrence.starId !== undefined) {
      pushEntry(`occurrences[${index}].starId`, occurrence.starId, occurrence.layer);
    }
    if (occurrence.transformationId !== undefined) {
      pushEntry(`occurrences[${index}].transformationId`, occurrence.transformationId, occurrence.layer);
    }
    occurrence.scopeIds.forEach((scopeId, scopeIndex) => {
      pushEntry(`occurrences[${index}].scopeIds[${scopeIndex}]`, scopeId, occurrence.layer);
    });
  });

  temporal.relationFacts.forEach((relation, index) => {
    pushEntry(`relationFacts[${index}].relationId`, relation.relationId, relation.activationLayer);
    relation.participantIds.forEach((participantId, participantIndex) => {
      pushEntry(`relationFacts[${index}].participantIds[${participantIndex}]`, participantId, relation.activationLayer);
    });
    if (relation.transformationId !== null) {
      pushEntry(`relationFacts[${index}].transformationId`, relation.transformationId, relation.activationLayer);
    }
  });

  return entries.sort((left, right) => left.factPath.localeCompare(right.factPath) || left.canonicalIds[0]!.localeCompare(right.canonicalIds[0]!));
}
