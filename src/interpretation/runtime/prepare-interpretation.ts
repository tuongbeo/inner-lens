import { validateBaziProfile } from "../../calculators/bazi/runtime-contract.js";
import { parseBaziTemporalProfile, type BaziTemporalProfileV1 } from "../../calculators/bazi/temporal-types.js";
import { validateLiuyaoReading } from "../../calculators/liuyao/runtime-contract.js";
import type { LiuyaoReading } from "../../calculators/liuyao/types.js";
import { validateZiweiProfile } from "../../calculators/ziwei/runtime-contract.js";
import { parseZiweiTemporalProfile, type ZiweiTemporalProfileV1 } from "../../calculators/ziwei/temporal-types.js";
import type { CanonicalCalculationResult, InsightSystem } from "../../core/contracts.js";
import type { ReadingContractV2, TargetPeriodV2, TemporalLayerV2 } from "../../reports/v2-types.js";
import type { CanonicalId } from "../../standards/canonical-id.js";
import {
  assertReleasePolicy,
  compatibilityManifest,
} from "../../standards/generated/compatibility-manifest.js";
import { attributionCatalogData, type AttributionCatalogData } from "../../standards/generated/attribution-catalog.js";
import {
  runtimeValidationManifest,
  type RuntimeMethodRecord,
} from "../../standards/generated/runtime-validation-manifest.js";

import type { AttributionRecord } from "../../standards/types.js";
import { routeSystemIssue } from "../routing.js";

import { matchAttributions } from "./attribution-matcher.js";
import { attributionRecordInScope, cardInScope } from "./attribution-scope.js";
import { calculationDigest } from "./calculation-digest.js";
import {
  interpretationContextSchema,
  parseReadingContract,
  systemTargetPeriodCompatibilityIssue,
  type InterpretationContextV1,
  type MethodPlanEntry,
  type TemporalAvailability,
} from "./contracts.js";
import { buildBaziTemporalEvidenceIndex, buildEvidenceIndex, buildZiweiTemporalEvidenceIndex } from "./evidence-index.js";
import { assertJsonSafe } from "./json-path.js";
import { buildReportScaffold, whenMatchedAttributionCardIds } from "./report-scaffold.js";
import { isActiveSchoolProfileForSystem } from "./school-profile-policy.js";
import { preparedContextDigest } from "./prepared-context-digest.js";

export interface PrepareInterpretationInputV1 {
  system: InsightSystem;
  canonicalResult: unknown;
  temporalResult?: unknown;
  readingContract: ReadingContractV2;
  /** Internal injection point for tests; deliberately not exposed by the MCP tool wrappers. */
  attributionRecords?: readonly AttributionRecord[];
  /** Internal injection point for tests: the source register entries giving each source's citeAs. */
  attributionSources?: AttributionCatalogData["sources"];
}

type CanonicalResultForSystem = Extract<CanonicalCalculationResult, { system: InsightSystem }>;

const ALL_TEMPORAL_LAYERS = [
  "natal", "long-cycle", "annual", "monthly", "daily", "casting-moment",
] as const satisfies readonly TemporalLayerV2[];

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Canonical result must be a JSON object.");
  }
  return value as Record<string, unknown>;
}

function assertSystemEnvelope(system: InsightSystem, canonicalResult: unknown): Record<string, unknown> {
  const canonical = asRecord(canonicalResult);
  if (canonical.system !== system) throw new Error(`Canonical result system mismatch: expected ${system}.`);
  return canonical;
}

function assertCalculationVersion(system: InsightSystem, canonical: Record<string, unknown>): void {
  const expected = compatibilityManifest.calculators[system].version;
  if (canonical.schemaVersion !== expected) {
    throw new Error(`Canonical calculation schema mismatch: expected ${expected}.`);
  }
}

function parseCanonicalResultForSystem(system: InsightSystem, canonicalResult: unknown): CanonicalResultForSystem {
  assertJsonSafe(canonicalResult);
  const canonical = assertSystemEnvelope(system, canonicalResult);
  assertCalculationVersion(system, canonical);
  if (system === "liuyao") {
    buildEvidenceIndex(system, canonicalResult);
    return validateLiuyaoReading(canonicalResult);
  }
  const parsed = system === "bazi"
    ? validateBaziProfile(canonicalResult)
    : validateZiweiProfile(canonicalResult);
  buildEvidenceIndex(system, parsed);
  return parsed;
}

function assertSchoolMatchesSystemAndCalculationConvention(
  contract: ReadingContractV2,
  system: InsightSystem,
  canonical: CanonicalResultForSystem,
): void {
  const selectedSchool = contract.schoolProfileId;
  if (!isActiveSchoolProfileForSystem(system, selectedSchool)) {
    throw new Error(`School profile ${selectedSchool} does not belong to ${system}.`);
  }
  if (system !== "bazi" && canonical.schoolProfileId !== selectedSchool) {
    throw new Error(`School profile ${selectedSchool} does not match the canonical calculation profile.`);
  }
}

function prerequisiteStatus(
  method: RuntimeMethodRecord,
  schoolProfileId: CanonicalId,
  evidenceIndex: readonly { canonicalIds: CanonicalId[] }[],
): MethodPlanEntry["prerequisites"] {
  return method.requires.map((id) => {
    const satisfied = id === schoolProfileId || evidenceIndex.some(({ canonicalIds }) => canonicalIds.includes(id));
    return { id, satisfied, reason: satisfied ? null : "Canonical prerequisite is unavailable." };
  });
}

function methodTemporalLayer(method: RuntimeMethodRecord): TemporalLayerV2 {
  return method.temporalLayers.includes("natal") || method.temporalLayers.length === 0
    ? "natal"
    : method.temporalLayers[0]!;
}

function resolveRuntimeMethodPlan(
  system: InsightSystem,
  schoolProfileId: CanonicalId,
  evidenceIndex: readonly { canonicalIds: CanonicalId[] }[],
): MethodPlanEntry[] {
  return runtimeValidationManifest.methods
    .filter((method) => method.system === system && method.schoolProfileId === schoolProfileId)
    .sort((left, right) => left.order - right.order)
    .map((method) => ({
      methodCardId: method.id,
      order: method.order,
      classification: method.classification,
      temporalLayer: methodTemporalLayer(method),
      status: method.state,
      prerequisites: prerequisiteStatus(method, schoolProfileId, evidenceIndex),
      obligations: [...method.obligationIds],
    }));
}

/** Reads the exact time basis the natal calculation used, from the calculator's own display audit -- never from user input. */
function baziNatalTimeBasis(canonical: Record<string, unknown>): string | undefined {
  const display = canonical.display;
  if (typeof display !== "object" || display === null) return undefined;
  const input = (display as Record<string, unknown>).input;
  if (typeof input !== "object" || input === null) return undefined;
  const timeAudit = (input as Record<string, unknown>).timeAudit;
  if (typeof timeAudit !== "object" || timeAudit === null) return undefined;
  const timeBasis = (timeAudit as Record<string, unknown>).timeBasis;
  return typeof timeBasis === "string" ? timeBasis : undefined;
}

function sameTargetPeriod(left: TargetPeriodV2, right: TargetPeriodV2): boolean {
  return left.start === right.start && left.end === right.end && left.granularity === right.granularity;
}

/**
 * Reads the exact time basis the natal calculation used, from the calculator's own display audit
 * -- never from user input. Unlike Bazi's `baziNatalTimeBasis` (which must reach into
 * `display.input.timeAudit.timeBasis` because Bazi's calculator only records `timeBasis` at all
 * when a confirmed timezone produced a real `timeAudit`), Ziwei's calculator
 * (`ziwei-calculator.ts`) always records `display.input.timeBasis` directly, independent of
 * whether `timeAudit` is present.
 */
function ziweiNatalTimeBasis(canonical: Record<string, unknown>): string | undefined {
  const display = canonical.display;
  if (typeof display !== "object" || display === null) return undefined;
  const input = (display as Record<string, unknown>).input;
  if (typeof input !== "object" || input === null) return undefined;
  const timeBasis = (input as Record<string, unknown>).timeBasis;
  return typeof timeBasis === "string" ? timeBasis : undefined;
}

/**
 * Validates and binds an optional exact Bazi temporal result (`omds.bazi-temporal-profile.v1`)
 * to the natal calculation being prepared. Only meaningful for `system === "bazi"` with a
 * reading-contract target period; every other system returns `null` here and is left to its own
 * binder (Ziwei's `bindZiweiTemporalResult` below) or, for Liuyao, stays entirely unused.
 *
 * Every check fails closed: a caller must never be able to smuggle in a temporal result
 * computed against a different school, time basis, target period, natal calculation, or a
 * schema version the oracle-approved compatibility manifest does not pin
 * (`compatibilityManifest.schemas["bazi-temporal-profile"]`) than the one actually being
 * interpreted here, and the still-`"unavailable"` `bazi.temporal` release policy must keep
 * holding while doing so.
 */
function bindBaziTemporalResult(
  system: InsightSystem,
  contract: ReadingContractV2,
  canonical: CanonicalResultForSystem,
  calculationDigestValue: string,
  temporalResult: unknown,
): BaziTemporalProfileV1 | null {
  if (temporalResult === undefined || system !== "bazi") return null;
  if (contract.targetPeriod === null) {
    throw new Error("temporalResult requires a reading contract target period.");
  }
  // Checked against the oracle-approved compatibility manifest before the full strict shape
  // parse below, so a stale or invented schema version is rejected on its own distinct manifest
  // mismatch, rather than surfacing only as a generic shape-validation failure.
  const pinnedSchemaVersion = compatibilityManifest.schemas["bazi-temporal-profile"].version;
  const suppliedSchemaVersion = typeof temporalResult === "object" && temporalResult !== null
    ? (temporalResult as Record<string, unknown>).schemaVersion
    : undefined;
  if (suppliedSchemaVersion !== pinnedSchemaVersion) {
    throw new Error(`temporalResult schema version does not match the oracle-approved compatibility manifest: expected ${pinnedSchemaVersion}.`);
  }
  const temporal = parseBaziTemporalProfile(temporalResult);
  // Mirrors `assertSchoolMatchesSystemAndCalculationConvention`'s Bazi exemption: Bazi's
  // calculation is school-invariant (`canonical-adapter.ts` always stamps
  // `bazi.school.ziping-structure.v1` as the calculation-convention school regardless of which
  // school the reading contract selects for interpretation), so `BaziTemporalProfileV1
  // .schoolProfileId` -- copied straight from that same natal profile in
  // `calculateBaziTemporalProfile` -- is compared against `canonical.schoolProfileId` (the
  // calculation-convention school), never against `contract.schoolProfileId` (the user-selected
  // method school). Requiring the latter would make a temporal reading structurally impossible
  // for every non-ziping-structure Bazi school (`strength-balancing`, `climate-adjustment`),
  // since their natal calculation still always reports the ziping-structure convention.
  if (temporal.schoolProfileId !== canonical.schoolProfileId) {
    throw new Error("temporalResult school profile does not match the natal calculation's calculation-convention school profile.");
  }
  const naturalTimeBasis = baziNatalTimeBasis(canonical as unknown as Record<string, unknown>);
  if (naturalTimeBasis === undefined || temporal.timeBasis !== naturalTimeBasis) {
    throw new Error("temporalResult time basis does not match the natal calculation's confirmed time basis.");
  }
  if (!sameTargetPeriod(temporal.target, contract.targetPeriod)) {
    throw new Error("temporalResult target period does not match the reading contract target period.");
  }
  if (temporal.natalCalculationDigest !== calculationDigestValue) {
    throw new Error("temporalResult natal calculation digest does not match the prepared canonical result.");
  }
  // Defense in depth: temporal facts are exposed here, but temporal *interpretation* stays
  // unavailable in every release channel except the allow-listed Ziwei decade window --
  // `assertReleasePolicy` dispatches on `compatibilityManifest.releasePolicy.channel` and requires
  // every `temporalSchemas` entry outside the allow-list to be `unavailable`. If a future manifest
  // edit ever weakened that requirement, fail closed here rather than silently proceeding to index
  // temporal evidence under it.
  assertReleasePolicy(compatibilityManifest);
  return temporal;
}

/**
 * Validates and binds an optional exact Ziwei temporal result (`omds.ziwei-temporal-profile.v1`)
 * to the natal calculation being prepared. Only meaningful for `system === "ziwei"` with a
 * reading-contract target period; every other combination is left exactly as before this task
 * (silently unused), never activating anything. Mirrors `bindBaziTemporalResult`'s checks
 * (pinned compatibility-manifest schema version, school, time basis, target period, natal
 * calculation digest, and the still-`"unavailable"` release policy) but simplified: Ziwei has only
 * one school (`ziwei.school.zhongzhou.v1`, per this plan's Global Constraints), and
 * `assertSchoolMatchesSystemAndCalculationConvention` already requires
 * `canonical.schoolProfileId === contract.schoolProfileId` for every non-Bazi system -- so, unlike
 * Bazi (whose natal calculation always stamps one fixed calculation-convention school regardless
 * of which of its three schools the reading contract selects), there is no calculation-convention
 * exemption to make here: the temporal result's school is compared directly against the reading
 * contract's own (already natal-verified) school.
 *
 * Every check fails closed: a caller must never be able to smuggle in a temporal result computed
 * against a different school, time basis, target period, natal calculation, or a schema version
 * the oracle-approved compatibility manifest does not pin
 * (`compatibilityManifest.schemas["ziwei-temporal-profile"]`) than the one actually being
 * interpreted here.
 */
function bindZiweiTemporalResult(
  system: InsightSystem,
  contract: ReadingContractV2,
  canonical: CanonicalResultForSystem,
  calculationDigestValue: string,
  temporalResult: unknown,
): ZiweiTemporalProfileV1 | null {
  if (temporalResult === undefined || system !== "ziwei") return null;
  if (contract.targetPeriod === null) {
    throw new Error("temporalResult requires a reading contract target period.");
  }
  // Checked against the oracle-approved compatibility manifest before the full strict shape parse
  // below, so a stale or invented schema version is rejected on its own distinct manifest
  // mismatch, rather than surfacing only as a generic shape-validation failure.
  const pinnedSchemaVersion = compatibilityManifest.schemas["ziwei-temporal-profile"].version;
  const suppliedSchemaVersion = typeof temporalResult === "object" && temporalResult !== null
    ? (temporalResult as Record<string, unknown>).schemaVersion
    : undefined;
  if (suppliedSchemaVersion !== pinnedSchemaVersion) {
    throw new Error(`temporalResult schema version does not match the oracle-approved compatibility manifest: expected ${pinnedSchemaVersion}.`);
  }
  const temporal = parseZiweiTemporalProfile(temporalResult);
  if (temporal.schoolProfileId !== contract.schoolProfileId) {
    throw new Error("temporalResult school profile does not match the reading contract's school profile.");
  }
  const naturalTimeBasis = ziweiNatalTimeBasis(canonical as unknown as Record<string, unknown>);
  if (naturalTimeBasis === undefined || temporal.timeBasis !== naturalTimeBasis) {
    throw new Error("temporalResult time basis does not match the natal calculation's confirmed time basis.");
  }
  if (!sameTargetPeriod(temporal.target, contract.targetPeriod)) {
    throw new Error("temporalResult target period does not match the reading contract target period.");
  }
  if (temporal.natalCalculationDigest !== calculationDigestValue) {
    throw new Error("temporalResult natal calculation digest does not match the prepared canonical result.");
  }
  // Defense in depth: temporal facts are exposed here, but temporal *interpretation* stays
  // unavailable in every release channel except the allow-listed Ziwei decade window --
  // `assertReleasePolicy` dispatches on `compatibilityManifest.releasePolicy.channel` and requires
  // every `temporalSchemas` entry outside the allow-list to be `unavailable`. If a future manifest
  // edit ever weakened that requirement, fail closed here rather than silently proceeding to index
  // temporal evidence under it.
  assertReleasePolicy(compatibilityManifest);
  return temporal;
}

/**
 * The one canonical temporal layer every system's *foundational* calculation always produces, and
 * which `buildEvidenceIndex` therefore always indexes its canonical envelope facts under.
 *
 * For Bazi and Ziwei that layer is `natal`: the birth chart is the foundational event and every
 * canonical fact in the envelope is a fact of it. For Liuyao it is `casting-moment`: a hexagram has
 * no birth chart at all -- the cast *is* the foundational event, and every canonical fact in a
 * Liuyao envelope (the hexagram pair, the six lines and their Na Jia stems/branches/relations/
 * spirits/states, and the cast's own Ganzhi and void branches) is a fact of that single casting
 * instant. `TEMPORAL_LAYERS_BY_SYSTEM.liuyao` (`src/standards/method-activation.ts`) reflects that:
 * `casting-moment` is the *only* layer a Liuyao claim rule is permitted to declare, and all seven
 * activated Liuyao claim rules declare it.
 *
 * This is deliberately not the same axis as *forecast* temporal layers. `long-cycle`, `annual`,
 * `monthly` and `daily` stay unavailable for every system: they require a bound temporal result and
 * a reviewed temporal claim rule, and no claim rule for them is activated on this release channel
 * (the exceptions, Ziwei's `long-cycle` and `annual` layers, are gated per layer by
 * `isForecastLayerOpen`, and `assertReleasePolicy` enforces the hard allow-list of active temporal schemas). Marking Liuyao's `casting-moment` available does not open
 * a forecasting layer -- it makes the foundational layer of a Liuyao reading reachable at all,
 * which is what the release's Liuyao activation already certifies.
 */
const FOUNDATIONAL_TEMPORAL_LAYER = {
  liuyao: "casting-moment",
  bazi: "natal",
  ziwei: "natal",
} as const satisfies Record<InsightSystem, TemporalLayerV2>;

function unavailableTemporalReason(
  system: InsightSystem,
  layer: TemporalLayerV2,
  requestedLayer: TargetPeriodV2["granularity"] | undefined,
): string {
  if (layer === "natal") {
    return `A ${system} reading has no natal layer; ${FOUNDATIONAL_TEMPORAL_LAYER[system]} is its foundational canonical layer.`;
  }
  return requestedLayer === undefined
    ? `No target period was requested for ${layer}.`
    : `No compatible canonical temporal layer is active for ${layer}.`;
}

/**
 * Forecast-axis layers that can ever open, each only for Ziwei and each gated independently by its
 * own method card. `monthly`, `daily` and every Bazi/Liuyao forecast layer stay unavailable.
 */
const OPENABLE_FORECAST_LAYERS = ["long-cycle", "annual"] as const;

/** The non-natal layers that the bound Ziwei temporal result actually carries occurrences for. */
function boundForecastLayers(temporal: ZiweiTemporalProfileV1 | null): ReadonlySet<TemporalLayerV2> {
  return new Set<TemporalLayerV2>(
    temporal === null
      ? []
      : temporal.occurrences.filter(({ layer }) => layer !== "natal").map(({ layer }) => layer),
  );
}

/**
 * A forecast layer opens only when (a) the system is Ziwei, (b) the layer is openable and the bound
 * Ziwei temporal result has occurrences for it, (c) the compatibility manifest marks `ziwei.temporal`
 * active, and (d) an active Ziwei method card owns that layer.
 */
function isForecastLayerOpen(
  system: InsightSystem,
  layer: TemporalLayerV2,
  bound: ReadonlySet<TemporalLayerV2>,
): boolean {
  return system === "ziwei"
    && (OPENABLE_FORECAST_LAYERS as readonly TemporalLayerV2[]).includes(layer)
    && bound.has(layer)
    && compatibilityManifest.temporalSchemas["ziwei.temporal"].state === "active"
    && runtimeValidationManifest.methods.some((method) => (
      method.system === "ziwei" && method.state === "active" && method.temporalLayers.includes(layer)
    ));
}

function resolveTemporalAvailability(
  system: InsightSystem,
  contract: ReadingContractV2,
  bound: ReadonlySet<TemporalLayerV2>,
): TemporalAvailability {
  const requestedLayer = contract.targetPeriod?.granularity;
  const foundationalLayer: TemporalLayerV2 = FOUNDATIONAL_TEMPORAL_LAYER[system];
  return Object.fromEntries(ALL_TEMPORAL_LAYERS.map((layer) => [
    layer,
    layer === foundationalLayer || isForecastLayerOpen(system, layer, bound)
      ? { available: true, reason: null }
      : { available: false, reason: unavailableTemporalReason(system, layer, requestedLayer) },
  ])) as TemporalAvailability;
}

/**
 * Prepares a closed-world, prose-free interpretation context from an exact canonical calculator
 * result. An optional exact Bazi or Ziwei temporal result is bound and indexed as calculated
 * evidence (`bindBaziTemporalResult`/`buildBaziTemporalEvidenceIndex`,
 * `bindZiweiTemporalResult`/`buildZiweiTemporalEvidenceIndex`) when the reading contract has a
 * target period; Liuyao's temporal input remains safety-checked shape only.
 *
 * `temporalAvailability` is computed by `resolveTemporalAvailability`: each system's foundational
 * canonical layer (`FOUNDATIONAL_TEMPORAL_LAYER` -- `natal` for Bazi/Ziwei, `casting-moment` for
 * Liuyao) is available, and Ziwei's `long-cycle` and `annual` each additionally open only when a
 * Ziwei temporal result bound to that layer exists, the manifest marks `ziwei.temporal` active and
 * the active card owning that layer exists (`isForecastLayerOpen`). `monthly`/`daily` and every
 * Bazi/Liuyao forecast layer stay unavailable.
 */
export async function prepareInterpretation(input: PrepareInterpretationInputV1): Promise<InterpretationContextV1> {
  assertJsonSafe(input);
  const canonical = parseCanonicalResultForSystem(input.system, input.canonicalResult);
  const contract = parseReadingContract(input.readingContract);
  const targetCompatibilityIssue = systemTargetPeriodCompatibilityIssue(input.system, contract.targetPeriod);
  if (targetCompatibilityIssue !== null) throw new Error(targetCompatibilityIssue);
  const routeIssue = routeSystemIssue(input.system, contract.route);
  if (routeIssue !== null) throw new Error(routeIssue);
  assertSchoolMatchesSystemAndCalculationConvention(contract, input.system, canonical);
  const digest = await calculationDigest(canonical);
  const baziTemporal = bindBaziTemporalResult(input.system, contract, canonical, digest, input.temporalResult);
  const ziweiTemporal = bindZiweiTemporalResult(input.system, contract, canonical, digest, input.temporalResult);
  const evidenceIndex = [
    ...buildEvidenceIndex(input.system, canonical),
    ...(baziTemporal === null ? [] : buildBaziTemporalEvidenceIndex(baziTemporal)),
    ...(ziweiTemporal === null ? [] : buildZiweiTemporalEvidenceIndex(ziweiTemporal)),
  ];
  const attributionRecords = input.attributionRecords ?? attributionCatalogData.records;
  // I2 (server-side): relationship cards are planned only for relationship_partnership and the wave 2a
  // family/property card only for family_social and property_mobility; the validator re-prepares, so
  // citing one elsewhere is METHOD_SCHOOL_MISMATCH and omitting it is valid.
  const methodPlan = resolveRuntimeMethodPlan(input.system, contract.schoolProfileId, evidenceIndex)
    .filter(({ methodCardId }) => cardInScope(methodCardId, contract.commonDomain));
  // Final review I6: only a record whose owning card is active in this school's computed plan may
  // reach the model; a match for a card outside the plan (or unavailable in it) is dropped here.
  const activePlanCardIds = new Set(methodPlan.filter(({ status }) => status === "active").map(({ methodCardId }) => methodCardId));
  const attributionMatches = matchAttributions({
    system: input.system,
    canonical,
    evidenceIndex,
    records: attributionRecords.filter(
      (record) => activePlanCardIds.has(record.methodCardId) && attributionRecordInScope(record, contract.commonDomain),
    ),
    sources: input.attributionSources ?? attributionCatalogData.sources,
  });
  const temporalAvailability = resolveTemporalAvailability(input.system, contract, boundForecastLayers(ziweiTemporal));
  const schoolProfile = {
    id: contract.schoolProfileId,
    version: String(compatibilityManifest.schools[contract.schoolProfileId]!.version),
  };
  const contextDigest = await preparedContextDigest({
    calculation: {
      digest,
      schemaVersion: canonical.schemaVersion,
    },
    readingContract: contract,
    schoolProfile,
    evidenceIndex,
    attributionMatches,
    methodPlan,
    temporalAvailability,
    compatibility: compatibilityManifest,
  });
  const context: InterpretationContextV1 = {
    schemaVersion: "omds.interpretation-context.v1",
    system: input.system,
    calculationDigest: digest,
    preparedContextDigest: contextDigest,
    calculationSchemaVersion: canonical.schemaVersion,
    schoolProfile,
    readingContract: contract,
    evidenceIndex,
    attributionMatches,
    methodPlan,
    temporalAvailability,
    reportScaffold: buildReportScaffold({
      calculationDigest: digest,
      calculationSchemaVersion: canonical.schemaVersion,
      system: input.system,
      schoolProfileId: contract.schoolProfileId,
      inputConfidence: "D",
      readingContract: contract,
      temporalAvailability,
    }, methodPlan, undefined, { matches: attributionMatches, whenMatchedCardIds: whenMatchedAttributionCardIds }),
    compatibility: { schemaVersion: compatibilityManifest.schemaVersion },
  };
  return interpretationContextSchema.parse(context);
}
