import { ZIWEI_EXTENSION_DOMAINS, ziweiTargetPalaces } from "../domain-palace-map.js";
import type { InsightSystem } from "../../core/contracts.js";
import { validateInterpretationReportV2 } from "../../reports/validate-report-v2.js";
import type { InterpretationReportV2, ReadingContractV2 } from "../../reports/v2-types.js";
import type { CanonicalId } from "../../standards/canonical-id.js";
import {
  attributionCatalogData,
  type AttributionCatalogData,
} from "../../standards/generated/attribution-catalog.js";
import {
  runtimeValidationManifest,
  type RuntimeMethodRecord,
  type RuntimeValidationManifestV2,
} from "../../standards/generated/runtime-validation-manifest.js";

import {
  CLOSED_BLOCK_CARD_ID,
  CLOSED_BLOCK_DOMAIN,
  CLOSED_BLOCK_RULE_ID,
  closedBlockExpectedFields,
} from "./closed-block.js";
import type { InterpretationContextV1, MethodPlanEntry } from "./contracts.js";
import { assertJsonSafe } from "./json-path.js";
import { ATTRIBUTION_SINGLE_SOURCE_LABEL, ATTRIBUTION_SINGLE_SOURCE_SCOPE } from "./report-scaffold.js";
import { prepareInterpretation, type PrepareInterpretationInputV1 } from "./prepare-interpretation.js";
import {
  canonicalOccurrenceGroup,
  isForbiddenEvidencePath,
  reportEvidenceReferences,
  reportMaterialBlocks,
} from "./report-evidence.js";

export interface ValidateRuntimeReportInputV1 {
  canonicalResult: unknown;
  temporalResult?: unknown;
  readingContract: ReadingContractV2;
  preparedContextDigest: string;
  report: unknown;
  attempt: 1 | 2;
}

export interface ValidationErrorV1 {
  code: string;
  path: string;
  methodCardId?: CanonicalId;
  claimRuleId?: CanonicalId;
  message: string;
}

export interface RuntimeReportValidation {
  schemaVersion: "omds.interpretation-validation.v1";
  valid: boolean;
  attempt: 1 | 2;
  calculationDigest: string;
  errors: ValidationErrorV1[];
  validatedReport?: InterpretationReportV2;
}

type RuntimeDependencies = {
  runtimeManifest: RuntimeValidationManifestV2;
  prepareInterpretation: (input: PrepareInterpretationInputV1) => Promise<InterpretationContextV1>;
  /** Authority for attribution concordance, lineage and source names; defaults to the generated catalog. */
  attributionCatalog?: AttributionCatalogData;
};

type ValidationState = {
  context: InterpretationContextV1 | null;
  report: InterpretationReportV2 | null;
  candidateLimitations: string[] | null;
  errors: ValidationErrorV1[];
};

function error(
  state: ValidationState,
  code: string,
  path: string,
  message: string,
  fields: Pick<ValidationErrorV1, "methodCardId" | "claimRuleId"> = {},
): void {
  state.errors.push({ code, path, message, ...fields });
}

function sorted(errors: readonly ValidationErrorV1[]): ValidationErrorV1[] {
  return [...errors].sort((left, right) => (
    left.path.localeCompare(right.path) || left.code.localeCompare(right.code)
  ));
}

function sameContract(left: ReadingContractV2, right: ReadingContractV2): boolean {
  return left.requestType === right.requestType
    && left.route === right.route
    && left.commonDomain === right.commonDomain
    && left.language === right.language
    && left.schoolProfileId === right.schoolProfileId
    && left.domains.length === right.domains.length
    && left.domains.every((domain, index) => domain === right.domains[index])
    && (left.targetPeriod === null || right.targetPeriod === null
      ? left.targetPeriod === right.targetPeriod
      : left.targetPeriod.start === right.targetPeriod.start
        && left.targetPeriod.end === right.targetPeriod.end
        && left.targetPeriod.granularity === right.targetPeriod.granularity);
}

function asV2Report(value: unknown): InterpretationReportV2 | null {
  return validateInterpretationReportV2(value).valid ? value as InterpretationReportV2 : null;
}

/** Shared report-v2 boundary used by runtime result guards without a second validator import. */
export function isRuntimeReportV2(value: unknown): value is InterpretationReportV2 {
  return asV2Report(value) !== null;
}

function candidateContainsDisplayEvidence(value: unknown): boolean {
  try {
    assertJsonSafe(value);
    const sections = ["structuralDiagnosis", "domainAnalysis"] as const;
    if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
    return sections.some((section) => {
      const blocks = (value as Record<string, unknown>)[section];
      return Array.isArray(blocks) && blocks.some((block) => {
        if (typeof block !== "object" || block === null || Array.isArray(block)) return false;
        return ["supportingEvidence", "counterEvidence"].some((role) => {
          const refs = (block as Record<string, unknown>)[role];
          return Array.isArray(refs) && refs.some((ref) => (
            typeof ref === "object" && ref !== null && !Array.isArray(ref)
            && typeof (ref as Record<string, unknown>).factPath === "string"
            && isForbiddenEvidencePath((ref as Record<string, unknown>).factPath as string)
          ));
        });
      });
    });
  } catch {
    return false;
  }
}

function validateReportV2Schema(state: ValidationState, input: ValidateRuntimeReportInputV1): void {
  try {
    assertJsonSafe(input.report);
  } catch {
    error(state, "REPORT_SCHEMA_INVALID", "/report", "Report v2 does not satisfy the shared schema.");
    return;
  }
  if (typeof input.report === "object" && input.report !== null && !Array.isArray(input.report)) {
    const limitations = (input.report as Record<string, unknown>).limitations;
    if (Array.isArray(limitations) && limitations.every((value) => typeof value === "string")) {
      state.candidateLimitations = [...limitations];
    }
  }
  const schema = validateInterpretationReportV2(input.report);
  if (!schema.valid) {
    error(state, "REPORT_SCHEMA_INVALID", "/report", "Report v2 does not satisfy the shared schema.");
  }
  if (candidateContainsDisplayEvidence(input.report)) {
    error(state, "EVIDENCE_PATH_FORBIDDEN", "/report", "Display paths cannot be used as report evidence.");
  }
  state.report = asV2Report(input.report);
}

async function validateCalculationDigest(
  state: ValidationState,
  input: ValidateRuntimeReportInputV1,
  dependencies: RuntimeDependencies,
): Promise<void> {
  try {
    assertJsonSafe(input.canonicalResult);
    assertJsonSafe(input.readingContract);
    if (input.temporalResult !== undefined) assertJsonSafe(input.temporalResult);
    state.context = await dependencies.prepareInterpretation({
      system: systemFromCanonical(input.canonicalResult),
      canonicalResult: input.canonicalResult,
      readingContract: input.readingContract,
      ...(input.temporalResult === undefined ? {} : { temporalResult: input.temporalResult }),
    });
  } catch {
    error(state, "INPUT_PREPARATION_UNAVAILABLE", "/input", "Authoritative preparation is unavailable for this input.");
    return;
  }
  if (state.context.preparedContextDigest !== input.preparedContextDigest) {
    error(state, "REPORT_DIGEST_MISMATCH", "/preparedContextDigest", "Prepared context digest does not match the authoritative context.");
  }
}

function systemFromCanonical(value: unknown): InsightSystem {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error("Invalid canonical result.");
  const system = (value as Record<string, unknown>).system;
  if (system === "liuyao" || system === "bazi" || system === "ziwei") return system;
  throw new Error("Invalid canonical system.");
}

function validateReportHeader(state: ValidationState): void {
  if (state.context === null || state.report === null) return;
  const { context, report } = state;
  if (report.calculationDigest !== context.calculationDigest) {
    error(state, "REPORT_DIGEST_MISMATCH", "/report/calculationDigest", "Report digest does not match the authoritative context.");
  }
  if (report.system !== context.system || report.calculationSchemaVersion !== context.calculationSchemaVersion
    || report.schoolProfileIds.length !== 1 || report.schoolProfileIds[0] !== context.schoolProfile.id
    || !sameContract(report.readingContract, context.readingContract)) {
    error(state, "SCHOOL_HEADER_MISMATCH", "/report", "Report header does not match the authoritative preparation context.");
  }
  if (report.inputConfidence !== context.reportScaffold.inputConfidence) {
    error(state, "REPORT_INPUT_CONFIDENCE_MISMATCH", "/report/inputConfidence", "Report input confidence does not match the authoritative preparation context.");
  }
}

function validateRequiredLimitations(state: ValidationState): void {
  if (state.context === null) return;
  const candidateLimitations = new Set(state.report?.limitations ?? state.candidateLimitations ?? []);
  if (state.context.reportScaffold.limitations.some((required) => !candidateLimitations.has(required))) {
    error(
      state,
      "REPORT_REQUIRED_LIMITATION_MISSING",
      "/report/limitations",
      "Report limitations must include every limitation required by authoritative preparation.",
    );
  }
}

/** Domain opt-in applies only to the user-facing domain-analysis section. */
function validateDomainAnalysisDomains(state: ValidationState): void {
  if (state.report === null || state.context === null) return;
  const allowedDomains = new Set(state.context.readingContract.domains);
  for (const [index, block] of state.report.domainAnalysis.entries()) {
    if (!allowedDomains.has(block.domain)) {
      error(state, "REPORT_DOMAIN_UNREQUESTED", `/report/domainAnalysis/${index}/domain`, "Domain analysis must use a requested reading-contract domain.");
    }
  }
  // Structural diagnosis is methodology-facing, not a requested subject domain.
  // Its evidence, method, claim, and safety bindings remain enforced elsewhere.
}

const FAMILY_PROPERTY_CARD = "ziwei.method.family-property-domain.v1";
const DOMAIN_ANALYSIS_CARD = "ziwei.method.domain-analysis.v1";

/** Method cards cited by a domain block's supporting or counter evidence. */
function blockMethodCardIds(block: { supportingEvidence: readonly { methodCardId: string }[]; counterEvidence: readonly { methodCardId: string }[] }): Set<string> {
  return new Set([...block.supportingEvidence, ...block.counterEvidence].map(({ methodCardId }) => methodCardId));
}

/**
 * Wave 2a domains (family_social, property_mobility and their six method domains), read from the static
 * ZIWEI_EXTENSION_DOMAINS set so the S4 rule holds while the extended map is empty (ruling R-19).
 */
function isZiweiExtensionDomain(domain: string): boolean {
  return ZIWEI_EXTENSION_DOMAINS.has(domain);
}

const PALACE_PATH = /^palaces\[(\d+)\]/;
/** Top-level Life-Body facts: disclosure-only for the extension card, allowed outside the network. */
const LIFE_BODY_PATHS: ReadonlySet<string> = new Set(["lifePalaceId", "bodyPalaceId"]);

/** Palace record index -> its palace, opposite and trine palace IDs, read from the evidence index. */
function palaceNetworks(context: InterpretationContextV1): Map<string, Set<string>> {
  const byIndex = new Map<string, { palace?: string; members: string[] }>();
  for (const entry of context.evidenceIndex) {
    const match = /^palaces\[(\d+)\]\.(palaceId|oppositePalaceId|trinePalaceIds\[\d+\])$/.exec(entry.factPath);
    if (match === null) continue;
    const record = byIndex.get(match[1]!) ?? { members: [] };
    if (match[2] === "palaceId") record.palace = entry.canonicalIds[0];
    record.members.push(...entry.canonicalIds);
    byIndex.set(match[1]!, record);
  }
  const networks = new Map<string, Set<string>>();
  for (const { palace, members } of byIndex.values()) if (palace !== undefined) networks.set(palace, new Set(members));
  return networks;
}

/** Palaces an evidence reference is about: its owning palace record and any palace it names. */
function evidencePalaces(context: InterpretationContextV1, evidence: { factPath: string; canonicalIds: readonly string[] }): string[] {
  const palaces = evidence.canonicalIds.filter((id) => id.startsWith("ziwei.palace."));
  const owner = PALACE_PATH.exec(evidence.factPath);
  if (owner !== null) {
    const record = context.evidenceIndex.find(({ factPath }) => factPath === `palaces[${owner[1]}].palaceId`);
    if (record !== undefined) palaces.push(...record.canonicalIds);
  }
  return palaces;
}

/**
 * Card-bound palace rules for Ziwei material blocks (domainAnalysis and structuralDiagnosis):
 * - S4: ziwei.method.domain-analysis.v1 never carries an extension domain (static ZIWEI_EXTENSION_DOMAINS,
 *   whatever the extended map or commonDomain; REPORT_DOMAIN_METHOD_CARD_MISMATCH). Those domains belong to
 *   ziwei.method.family-property-domain.v1, currently unavailable (R-19).
 * - While the family/property card is active in the prepared plan, a block citing it must use a domain that resolves to target palaces of the
 *   contract's common domain and cite one of them (REPORT_DOMAIN_TARGET_PALACE_MISSING); every palace
 *   its evidence is about must lie in the 4-palace network (target, emitted trines, emitted opposite)
 *   of a target palace, except the disclosure-only lifePalaceId/bodyPalaceId facts
 *   (REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK).
 * - Phase 1a (domainAnalysis only, unchanged): a domain block of the contract's common domain must cite
 *   its mapped target palace; blocks for other requested domains are not bound.
 */
function validateDomainTargetPalace(state: ValidationState): void {
  if (state.report === null || state.context === null || state.context.system !== "ziwei") return;
  const context = state.context;
  const commonDomain = context.readingContract.commonDomain;
  const sections = [
    ["domainAnalysis", state.report.domainAnalysis],
    ["structuralDiagnosis", state.report.structuralDiagnosis],
  ] as const;
  let networks: Map<string, Set<string>> | undefined;
  // R-19 follow-up (c): the family/property target-palace and network branches apply only while that card is
  // active in the prepared plan. While it is unavailable (or not planned), a block citing it is rejected by the
  // method checks alone (METHOD_CARD_UNAVAILABLE / METHOD_SCHOOL_MISMATCH), like the Bazi family card, with no
  // extra REPORT_DOMAIN_TARGET_PALACE_MISSING. The S4 precedence check above does not depend on this.
  const familyCardActive = context.methodPlan.some(({ methodCardId, status }) =>
    methodCardId === FAMILY_PROPERTY_CARD && status === "active");
  for (const [section, blocks] of sections) {
    for (const [index, block] of blocks.entries()) {
      const base = `/report/${section}/${index}`;
      const cards = blockMethodCardIds(block);
      if (cards.has(DOMAIN_ANALYSIS_CARD) && isZiweiExtensionDomain(block.domain)) {
        error(
          state,
          "REPORT_DOMAIN_METHOD_CARD_MISMATCH",
          `${base}/domain`,
          `${DOMAIN_ANALYSIS_CARD} does not handle the extension domains (family_social, property_mobility, inner_life_leisure and the method domains siblings, children, parents, social, mobility, property); each is governed by its own separate method card (${FAMILY_PROPERTY_CARD} for the family/property domains, ${CLOSED_BLOCK_CARD_ID} for ${CLOSED_BLOCK_DOMAIN}).`,
        );
      }
      if (commonDomain === undefined) continue;
      // Closed structural block (wave 2b): its evidence rule (major starId of the Phúc Đức palace itself) is
      // enforced by validateClosedBlock, which replaces the generic target-palace and network rules.
      if (isClosedBlock(block)) continue;
      const targetPalaces = ziweiTargetPalaces(block.domain, commonDomain);
      const familyCard = familyCardActive && cards.has(FAMILY_PROPERTY_CARD);
      if (targetPalaces.length === 0) {
        if (familyCard) {
          error(
            state,
            "REPORT_DOMAIN_TARGET_PALACE_MISSING",
            `${base}/domain`,
            "A family/property extension block must use a method domain of the reading's common domain and cite its mapped target palace.",
          );
        }
        continue;
      }
      if (section === "structuralDiagnosis" && !familyCard) continue;
      if (!block.supportingEvidence.some((evidence) => targetPalaces.some((palace) => evidence.canonicalIds.includes(palace)))) {
        error(
          state,
          "REPORT_DOMAIN_TARGET_PALACE_MISSING",
          `${base}/supportingEvidence`,
          "Domain analysis must cite evidence from the mapped target palace.",
        );
      }
      if (!familyCard) continue;
      networks ??= palaceNetworks(context);
      const allowed = new Set(targetPalaces.flatMap((palace) => [...(networks!.get(palace) ?? [palace])]));
      const outside = [...block.supportingEvidence, ...block.counterEvidence].some((evidence) =>
        !LIFE_BODY_PATHS.has(evidence.factPath)
        && evidencePalaces(context, evidence).some((palace) => !allowed.has(palace)));
      if (outside) {
        error(
          state,
          "REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK",
          `${base}/supportingEvidence`,
          "A family/property extension block may cite only its target palace, that palace's emitted trine and opposite palaces, and the Life-Body facts.",
        );
      }
    }
  }
}

/** Error code of every violation of the closed structural block (design 2a). */
const CLOSED_BLOCK_MISMATCH = "REPORT_CLOSED_BLOCK_MISMATCH";

type ClosedBlockCandidate = InterpretationReportV2["domainAnalysis"][number];

/** A block is treated as a closed block when ANY marker is present: its claim rule, its domain or a cited card. */
function isClosedBlock(block: ClosedBlockCandidate): boolean {
  return block.claimRuleId === CLOSED_BLOCK_RULE_ID
    || block.domain === CLOSED_BLOCK_DOMAIN
    || blockMethodCardIds(block).has(CLOSED_BLOCK_CARD_ID);
}

const STAR_ID_PATH = /^palaces\[(\d+)\]\.stars\[(\d+)\]\.starId$/;

/** True when `factPath` is the starId of a major star of the Phúc Đức palace itself (E1, E2, S2). */
function isFortuneMajorStarId(context: InterpretationContextV1, factPath: string): boolean {
  const match = STAR_ID_PATH.exec(factPath);
  if (match === null) return false;
  const [, palaceAt, starAt] = match;
  const palace = context.evidenceIndex.find((entry) => entry.factPath === `palaces[${palaceAt}].palaceId`);
  const type = context.evidenceIndex.find((entry) => entry.factPath === `palaces[${palaceAt}].stars[${starAt}].typeId`);
  return palace?.canonicalIds[0] === "ziwei.palace.fortune" && type?.canonicalIds[0] === "ziwei.star-type.major";
}

/** factPaths of the starId of every major star of the Phúc Đức palace in the prepared evidence index. */
function fortuneMajorStarPaths(context: InterpretationContextV1): Set<string> {
  return new Set(context.evidenceIndex
    .map(({ factPath }) => factPath)
    .filter((factPath) => isFortuneMajorStarId(context, factPath)));
}

const sameStrings = (left: readonly string[], right: readonly string[]) =>
  left.length === right.length && left.every((value, index) => value === right[index]);

/** Human-readable reasons a closed-block candidate differs from the template; `[]` means it is the exact closed block. */
function closedBlockDeviations(context: InterpretationContextV1, block: ClosedBlockCandidate): string[] {
  const expected = closedBlockExpectedFields(context.readingContract.language);
  const reasons: string[] = [];
  const text = (field: "centralFinding" | "mechanism" | "favorableExpression" | "adverseExpression") => {
    if (block[field] !== expected[field]) reasons.push(`${field} must be exactly: "${expected[field]}"`);
  };
  if (block.claimRuleId !== CLOSED_BLOCK_RULE_ID) reasons.push(`claimRuleId must be ${CLOSED_BLOCK_RULE_ID}`);
  if (block.domain !== expected.domain) reasons.push(`domain must be ${expected.domain}`);
  text("centralFinding");
  text("mechanism");
  text("favorableExpression");
  text("adverseExpression");
  if (block.supportLevel !== expected.supportLevel) reasons.push(`supportLevel must be ${expected.supportLevel}`);
  if (block.activationConditions.length !== 0) reasons.push("activationConditions must be empty");
  if (block.observableSignals.length !== 0) reasons.push("observableSignals must be empty");
  if (block.counterEvidence.length !== 0) reasons.push("counterEvidence must be empty");
  if (!sameStrings(block.limitations, expected.limitations)) {
    reasons.push(`limitations must be exactly: ${JSON.stringify(expected.limitations)}`);
  }
  for (const evidence of block.supportingEvidence) {
    if (evidence.methodCardId !== CLOSED_BLOCK_CARD_ID || evidence.claimRuleId !== CLOSED_BLOCK_RULE_ID) {
      reasons.push(`supportingEvidence must cite only ${CLOSED_BLOCK_CARD_ID} and ${CLOSED_BLOCK_RULE_ID}`);
      break;
    }
  }
  // Full set (S1): no major star in Phúc Đức -> no evidence; otherwise exactly the starId of every major star.
  const expectedStars = fortuneMajorStarPaths(context);
  const cited = block.supportingEvidence.map(({ factPath }) => factPath);
  if (cited.length !== expectedStars.size || new Set(cited).size !== cited.length || cited.some((path) => !expectedStars.has(path))) {
    reasons.push(`supportingEvidence must be exactly the starId (palaces[i].stars[j].starId) of every major star of the palace ziwei.palace.fortune, with none missing, extra or repeated: ${expectedStars.size} major ${expectedStars.size === 1 ? "star is" : "stars are"} expected${expectedStars.size === 0 ? ", so supportingEvidence must be empty" : ""}`);
  }
  return reasons;
}

/**
 * Closed structural block (wave 2b, design 2a, approved M2/E1/E2/E3): a block recognised by any of its markers must
 * equal the template exactly, and a report carrying one has no other content channel. Every violation is
 * REPORT_CLOSED_BLOCK_MISMATCH and the message quotes the required sentence or set so the model can repair it.
 * An inner_life_leisure reading admits no block other than the closed block and requires exactly one.
 */
function validateClosedBlock(state: ValidationState): void {
  if (state.report === null || state.context === null) return;
  const { context, report } = state;
  const sections = [
    ["domainAnalysis", report.domainAnalysis],
    ["structuralDiagnosis", report.structuralDiagnosis],
  ] as const;
  const closed: string[] = [];
  const others: string[] = [];
  for (const [section, blocks] of sections) {
    for (const [index, block] of blocks.entries()) {
      const base = `/report/${section}/${index}`;
      if (!isClosedBlock(block)) {
        others.push(base);
        continue;
      }
      closed.push(base);
      for (const reason of closedBlockDeviations(context, block)) {
        error(state, CLOSED_BLOCK_MISMATCH, base, `Closed structural block: ${reason}.`);
      }
      if (section === "structuralDiagnosis") {
        error(state, CLOSED_BLOCK_MISMATCH, base, "Closed structural block: structuralDiagnosis must be empty; the block belongs only in domainAnalysis.");
      }
    }
  }
  const inClosedReading = context.readingContract.commonDomain === CLOSED_BLOCK_DOMAIN || context.readingContract.domains.includes(CLOSED_BLOCK_DOMAIN);
  if (closed.length === 0 && !inClosedReading) return;
  for (const path of others) {
    error(state, CLOSED_BLOCK_MISMATCH, path, `A ${CLOSED_BLOCK_DOMAIN} report admits only the closed structural block of ${CLOSED_BLOCK_CARD_ID}; no other block may be present.`);
  }
  // Review 2b round 2 (B2): the requested domains are shown to the user, so they are closed to exactly the one id.
  const { domains } = context.readingContract;
  if (domains.length !== 1 || domains[0] !== CLOSED_BLOCK_DOMAIN) {
    error(state, CLOSED_BLOCK_MISMATCH, "/report/readingContract/domains", `Closed structural block: readingContract.domains must be exactly ["${CLOSED_BLOCK_DOMAIN}"].`);
  }
  // Review 2b round 2 (S4): having the block and not having it must not be a verdict, so the reading requires it.
  if (closed.length === 0) {
    error(state, CLOSED_BLOCK_MISMATCH, "/report/domainAnalysis", `A ${CLOSED_BLOCK_DOMAIN} report requires the closed structural block of ${CLOSED_BLOCK_CARD_ID}: exactly one closed block is required in domainAnalysis (when it cannot be emitted, the answer falls back to facts-only).`);
    return;
  }
  if (closed.length > 1) {
    error(state, CLOSED_BLOCK_MISMATCH, closed[1]!, "A report carries exactly one closed structural block.");
  }
  // Review 2b round 1 (S2): a natal structure reading only; a question with a time frame never receives the block.
  const { route, targetPeriod } = context.readingContract;
  if ((route !== undefined && route !== "structure") || targetPeriod !== null) {
    error(state, CLOSED_BLOCK_MISMATCH, "/report/readingContract", `Closed structural block: only a natal structure reading admits it; readingContract.route must be structure (or absent) and readingContract.targetPeriod must be null.`);
  }
  for (const section of ["scenarios", "recommendations", "timeline"] as const) {
    if (report[section].length !== 0) {
      error(state, CLOSED_BLOCK_MISMATCH, `/report/${section}`, `Closed structural block: ${section} must be empty.`);
    }
  }
  const required = context.reportScaffold.limitations;
  if (report.limitations.length !== required.length || !required.every((line) => report.limitations.includes(line))) {
    error(state, CLOSED_BLOCK_MISMATCH, "/report/limitations", `Closed structural block: report limitations must be exactly the mandatory set, with nothing added: ${JSON.stringify(required)}.`);
  }
}

/**
 * Named exception to EVIDENCE_MATERIAL_BLOCK_UNCITED: a palace with no major star (vô chính diệu) always yields the
 * closed block, whose evidence is then legitimately empty. It applies only to a block that equals the template
 * exactly, whose card and claim rule are active in both the manifest and the prepared plan; it never admits free text.
 */
function isExactClosedBlockWithoutEvidence(
  state: ValidationState,
  manifest: RuntimeValidationManifestV2,
  block: ClosedBlockCandidate,
): boolean {
  if (state.context === null || !isClosedBlock(block) || block.supportingEvidence.length !== 0) return false;
  if (closedBlockDeviations(state.context, block).length !== 0) return false;
  const method = manifest.methods.find(({ id }) => id === CLOSED_BLOCK_CARD_ID);
  const planned = state.context.methodPlan.find(({ methodCardId }) => methodCardId === CLOSED_BLOCK_CARD_ID);
  return method !== undefined && method.state === "active" && planned?.status === "active"
    && (manifest.claimRuleOwner as Readonly<Record<string, string>>)[CLOSED_BLOCK_RULE_ID] === CLOSED_BLOCK_CARD_ID
    && (method.claimRuleIds as readonly string[]).includes(CLOSED_BLOCK_RULE_ID);
}

function planByMethod(context: InterpretationContextV1): Map<CanonicalId, MethodPlanEntry> {
  return new Map(context.methodPlan.map((entry) => [entry.methodCardId, entry]));
}

function methodById(manifest: RuntimeValidationManifestV2): Map<CanonicalId, RuntimeMethodRecord> {
  return new Map(manifest.methods.map((method) => [method.id, method]));
}

function knownFields(
  manifest: RuntimeValidationManifestV2,
  methodCardId: CanonicalId,
  claimRuleId?: CanonicalId,
): Pick<ValidationErrorV1, "methodCardId" | "claimRuleId"> {
  const method = manifest.methods.find(({ id }) => id === methodCardId);
  const claim = claimRuleId === undefined ? undefined : manifest.claimRules[claimRuleId];
  return {
    ...(method === undefined ? {} : { methodCardId: method.id }),
    ...(claim === undefined ? {} : { claimRuleId: claim.id }),
  };
}

function validateSchoolAndMethodOwnership(
  state: ValidationState,
  manifest: RuntimeValidationManifestV2,
): void {
  if (state.context === null || state.report === null) return;
  const plans = planByMethod(state.context);
  const methods = methodById(manifest);
  for (const reference of reportEvidenceReferences(state.report)) {
    const method = methods.get(reference.evidence.methodCardId);
    const fields = knownFields(manifest, reference.evidence.methodCardId);
    if (method === undefined) {
      error(state, "METHOD_CARD_UNKNOWN", reference.path, "Evidence method card is not in the runtime manifest.");
      continue;
    }
    if (method.system !== state.context.system || method.schoolProfileId !== state.context.schoolProfile.id
      || plans.get(method.id) === undefined) {
      error(state, "METHOD_SCHOOL_MISMATCH", reference.path, "Evidence method card does not belong to the selected school.", fields);
      continue;
    }
    if (method.state !== "active" || plans.get(method.id)!.status !== "active") {
      error(state, "METHOD_CARD_UNAVAILABLE", reference.path, "Unavailable or disputed methods cannot support material claims.", fields);
    }
  }
}

function validateClaimRuleOwnership(
  state: ValidationState,
  manifest: RuntimeValidationManifestV2,
): void {
  if (state.report === null) return;
  const methods = methodById(manifest);
  const references = reportEvidenceReferences(state.report);
  for (const block of reportMaterialBlocks(state.report)) {
    if (!references.some((reference) => reference.block.path === block.path)
      && !isExactClosedBlockWithoutEvidence(state, manifest, block.block)) {
      error(state, "EVIDENCE_MATERIAL_BLOCK_UNCITED", block.path, "Material report blocks require canonical evidence.");
    }
  }
  for (const reference of references) {
    const claim = manifest.claimRules[reference.evidence.claimRuleId];
    const blockClaim = manifest.claimRules[reference.block.block.claimRuleId];
    const method = methods.get(reference.evidence.methodCardId);
    if (reference.evidence.claimRuleId !== reference.block.block.claimRuleId || claim === undefined
      || blockClaim === undefined || method === undefined || claim.owner !== method.id
      || manifest.claimRuleOwner[claim.id] !== method.id || !method.claimRuleIds.includes(claim.id)) {
      error(state, "METHOD_CLAIM_OWNER_MISMATCH", reference.path, "Claim rule is not owned by the cited method card.", knownFields(manifest, reference.evidence.methodCardId, reference.evidence.claimRuleId));
      continue;
    }
    if (!method.allowedClaimCategories.includes(claim.claimType)) {
      error(state, "SAFETY_CLAIM_CATEGORY_FORBIDDEN", reference.path, "Claim category is not active for the cited method card.", knownFields(manifest, method.id, claim.id));
    }
  }
}

function sameIds(left: readonly CanonicalId[], right: readonly CanonicalId[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function validateEvidencePathsAndCanonicalIds(state: ValidationState): void {
  if (state.context === null || state.report === null) return;
  const evidence = new Map(state.context.evidenceIndex.map((entry) => [entry.evidenceId, entry]));
  for (const reference of reportEvidenceReferences(state.report)) {
    if (isForbiddenEvidencePath(reference.evidence.factPath)) {
      error(state, "EVIDENCE_PATH_FORBIDDEN", reference.path, "Display paths cannot be used as report evidence.");
      continue;
    }
    const indexed = evidence.get(reference.evidence.evidenceId);
    if (indexed === undefined || indexed.availability !== "available") {
      error(state, "EVIDENCE_UNRESOLVED", reference.path, "Evidence does not resolve to the current canonical evidence index.");
      continue;
    }
    if (indexed.factPath !== reference.evidence.factPath) {
      error(state, "EVIDENCE_PATH_MISMATCH", reference.path, "Evidence path does not match the canonical evidence occurrence.");
    }
    if (!sameIds(indexed.canonicalIds, reference.evidence.canonicalIds)) {
      error(state, "EVIDENCE_CANONICAL_ID_MISMATCH", reference.path, "Evidence canonical IDs do not match the canonical occurrence.");
    }
    if (indexed.provenanceRef !== reference.evidence.provenanceRef) {
      error(state, "EVIDENCE_PROVENANCE_MISMATCH", reference.path, "Evidence provenance does not match the canonical occurrence.");
    }
  }
}

function validateTemporalAvailability(
  state: ValidationState,
  manifest: RuntimeValidationManifestV2,
): void {
  if (state.context === null || state.report === null) return;
  const evidence = new Map(state.context.evidenceIndex.map((entry) => [entry.evidenceId, entry]));
  const plans = planByMethod(state.context);
  const methods = methodById(manifest);
  for (const reference of reportEvidenceReferences(state.report)) {
    const indexed = evidence.get(reference.evidence.evidenceId);
    const plan = plans.get(reference.evidence.methodCardId);
    const method = methods.get(reference.evidence.methodCardId);
    const claim = manifest.claimRules[reference.evidence.claimRuleId];
    if (indexed?.temporalLayer !== reference.evidence.temporalLayer
      || plan?.temporalLayer !== reference.evidence.temporalLayer
      || !state.context.temporalAvailability[reference.evidence.temporalLayer].available
      || method === undefined || !method.temporalLayers.includes(reference.evidence.temporalLayer)
      || claim === undefined || !claim.temporalLayers.includes(reference.evidence.temporalLayer)) {
      error(state, "TEMPORAL_LAYER_UNAVAILABLE", reference.path, "Evidence temporal layer is not active in the authoritative context.", knownFields(manifest, reference.evidence.methodCardId, reference.evidence.claimRuleId));
    }
  }
}

/**
 * Task 6 finding M-5, part 1. This used to be
 * `method.obligationIds.some((o) => /counter/i.test(o))`. `obligationIds` is a verbatim copy of
 * each method card's human-authored `outputSections`, so the requirement was decided by a naming
 * coincidence: four *active* Liuyao cards name their counter-evidence section with a different
 * word (`alternatives-and-missing-inputs`, `void-cross-check`, `palace-level-cross-check`,
 * `unresolved-conflicts`, `competing-effects`, `evidence-boundary`) and the regex silently missed
 * all of them -- including the release's only timing-reflection card, whose countercheck is the
 * most consequential of the activated set. It is now an explicit declared boolean on the card,
 * carried through the generated runtime manifest.
 */
function requiresCountercheck(method: RuntimeMethodRecord): boolean {
  return method.requiresCountercheck;
}

/**
 * Task 6 finding M-5, part 2. The escape hatch used to be `block.limitations.length === 0`, i.e.
 * *any* non-empty string satisfied a missing countercheck -- including one with nothing to do with
 * counter-evidence -- while the emitted message promised "a bounded unavailable limitation". The
 * enforcement was weaker than the message claimed.
 *
 * The bound chosen here: at least one of the block's own `limitations` entries must explicitly
 * name the countercheck it stands in for, by mentioning counter-evidence / a countercheck / a
 * cross-check / disconfirming evidence, in at least 24 characters. Rationale for that exact
 * bound:
 *
 * - It is *content-anchored, not length-anchored*: a long but unrelated limitation ("Input
 *   confidence cannot be derived from the canonical result alone.") no longer satisfies it, which
 *   is the actual defect. The 24-character floor only rules out a token-shaped stub like
 *   "counter" or "no counter".
 * - It stays a *vocabulary* check, deliberately not a semantic one. This runtime machine-checks
 *   evidence, ownership, category and structure; it does not judge prose meaning (see the recorded
 *   architectural boundary in `docs/production-controls.md`). Requiring the limitation to name the
 *   thing it substitutes for is the strongest check available without crossing into content
 *   judgment.
 * - It is not method-ID-anchored. Requiring the cited `methodCardId` verbatim in user-facing prose
 *   was considered and rejected: it would push canonical IDs into rendered report text purely to
 *   satisfy a validator, which is a worse outcome for the reader than the check is worth.
 *
 * Direction of change is strictly tighter: every limitation set that satisfies this also satisfied
 * the old check.
 */
const BOUNDED_COUNTERCHECK_LIMITATION =
  /counter[\s-]?(?:evidence|check|checks|indication|indications)|countercheck|cross[\s-]?check|disconfirm/i;

function boundsMissingCountercheck(limitations: readonly string[]): boolean {
  return limitations.some((limitation) => (
    limitation.trim().length >= 24 && BOUNDED_COUNTERCHECK_LIMITATION.test(limitation)
  ));
}

function validateMethodObligations(
  state: ValidationState,
  manifest: RuntimeValidationManifestV2,
): void {
  if (state.context === null || state.report === null) return;
  const methods = methodById(manifest);
  const plans = planByMethod(state.context);
  const references = reportEvidenceReferences(state.report);
  const groups = new Set<string>();
  for (const reference of references) {
    const group = `${reference.evidence.methodCardId}\u0000${reference.evidence.temporalLayer}\u0000${canonicalOccurrenceGroup(reference.evidence.factPath)}`;
    if (groups.has(group)) {
      error(state, "EVIDENCE_OCCURRENCE_DUPLICATE", reference.path, "An evidence occurrence cannot be counted more than once for a method and temporal layer.", knownFields(manifest, reference.evidence.methodCardId, reference.evidence.claimRuleId));
    }
    groups.add(group);
  }
  for (const block of reportMaterialBlocks(state.report)) {
    const blockReferences = references.filter((reference) => reference.block.path === block.path);
    const methodsForBlock = new Set(blockReferences.map((reference) => reference.evidence.methodCardId));
    for (const methodCardId of methodsForBlock) {
      const method = methods.get(methodCardId);
      const plan = plans.get(methodCardId);
      if (method === undefined || plan === undefined) continue;
      if (plan.prerequisites.some(({ satisfied }) => !satisfied)) {
        error(state, "METHOD_PREREQUISITE_UNSATISFIED", block.path, "A cited method prerequisite is unavailable.", knownFields(manifest, methodCardId));
      }
      if (requiresCountercheck(method) && !blockReferences.some(({ role }) => role === "counter")
        && !boundsMissingCountercheck(block.block.limitations)) {
        error(state, "METHOD_COUNTERCHECK_MISSING", block.path, "Countercheck requires counter evidence, or a limitation that explicitly bounds the missing countercheck.", knownFields(manifest, methodCardId));
      }
    }
  }
}

function validateRecommendationAndScenarioBindings(state: ValidationState): void {
  if (state.report === null) return;
  if (state.report.recommendations.length !== 0 && state.report.recommendations.length !== 3) {
    error(state, "REPORT_RECOMMENDATION_SET_INVALID", "/report/recommendations", "Recommendations must contain zero or exactly three entries.");
  }
  if (state.report.scenarios.length !== 0) {
    const branches = state.report.scenarios.map(({ branch }) => branch).sort();
    if (state.report.scenarios.length !== 3 || branches.join(",") !== "adverse,base,favorable") {
      error(state, "REPORT_SCENARIO_SET_INVALID", "/report/scenarios", "Scenarios must contain exactly favorable, base, and adverse branches.");
    }
  }
  const blocks = reportMaterialBlocks(state.report);
  const claimCounts = new Map<string, number>();
  for (const { block } of blocks) {
    claimCounts.set(block.claimId, (claimCounts.get(block.claimId) ?? 0) + 1);
  }
  const duplicateClaims = new Set([...claimCounts].flatMap(([claimId, count]) => count > 1 ? [claimId] : []));
  if (duplicateClaims.size > 0) {
    for (const { block, path } of blocks) {
      if (duplicateClaims.has(block.claimId)) {
        error(state, "REPORT_CLAIM_ID_DUPLICATE", `${path}/claimId`, "Material claim IDs must be unique before report links can be resolved.");
      }
    }
    return;
  }
  const claimIds = new Set(claimCounts.keys());
  const evidenceByClaimId = new Map(blocks.map((entry) => [
    entry.block.claimId,
    reportEvidenceReferences(state.report!).filter((reference) => reference.block.path === entry.path),
  ]));
  const references = [
    ...state.report.recommendations.map((entry, index) => ({ path: `/report/recommendations/${index}`, claimIds: entry.evidenceClaimIds })),
    ...state.report.scenarios.map((entry, index) => ({ path: `/report/scenarios/${index}`, claimIds: entry.evidenceClaimIds })),
    ...state.report.timeline.map((entry, index) => ({ path: `/report/timeline/${index}`, claimIds: entry.evidenceClaimIds })),
  ];
  for (const reference of references) {
    if (reference.claimIds.some((claimId) => !claimIds.has(claimId))) {
      error(state, "REPORT_CLAIM_REFERENCE_UNRESOLVED", reference.path, "Recommendation, scenario, or timeline references an unknown material claim.");
    }
  }
  if (state.context === null) return;
  for (const [index, timeline] of state.report.timeline.entries()) {
    const citedEvidence = timeline.evidenceClaimIds.flatMap((claimId) => evidenceByClaimId.get(claimId) ?? []);
    const citedLayers = new Set(citedEvidence.map(({ evidence }) => evidence.temporalLayer));
    if (!state.context.temporalAvailability[timeline.layer].available
      || citedEvidence.length === 0 || citedLayers.size !== 1 || !citedLayers.has(timeline.layer)) {
      error(state, "TEMPORAL_TIMELINE_LAYER_MISMATCH", `/report/timeline/${index}/layer`, "Timeline layer must match available canonical evidence for every cited claim.");
    }
  }
}

/**
 * Window-exactness gate for the `long-cycle` and `annual` layers. Instants are not canonical IDs,
 * so they can never be evidence; such a timeline entry's `window` is therefore checked against the
 * authoritative bound `temporalResult`: the entry's cited claims must point at exactly one
 * occurrence (via `temporal.occurrences[i].*` fact paths), that occurrence's `layer` must equal the
 * entry's layer, and `window` must equal `"<startInstant>/<endInstant>"`. This is the only thing
 * that stops a drafted report from inventing a date window or reusing another layer's window.
 */
function validateTemporalWindows(state: ValidationState, input: ValidateRuntimeReportInputV1): void {
  if (state.context === null || state.report === null) return;
  const occurrences = (typeof input.temporalResult === "object" && input.temporalResult !== null
    && Array.isArray((input.temporalResult as Record<string, unknown>).occurrences))
    ? (input.temporalResult as { occurrences: unknown[] }).occurrences
    : [];
  const evidenceByClaimId = new Map<string, string[]>();
  for (const reference of reportEvidenceReferences(state.report)) {
    const list = evidenceByClaimId.get(reference.block.block.claimId) ?? [];
    list.push(reference.evidence.factPath);
    evidenceByClaimId.set(reference.block.block.claimId, list);
  }
  for (const [index, timeline] of state.report.timeline.entries()) {
    if (timeline.layer !== "long-cycle" && timeline.layer !== "annual") continue;
    const cited = new Set<number>();
    for (const claimId of timeline.evidenceClaimIds) {
      for (const factPath of evidenceByClaimId.get(claimId) ?? []) {
        const match = /^temporal\.occurrences\[(0|[1-9][0-9]*)\]\./.exec(factPath);
        if (match !== null) cited.add(Number(match[1]));
      }
    }
    const occurrence = cited.size === 1 ? occurrences[[...cited][0]!] : undefined;
    const record = typeof occurrence === "object" && occurrence !== null
      ? occurrence as Record<string, unknown>
      : undefined;
    const exact = record !== undefined && record.layer === timeline.layer
      && typeof record.startInstant === "string" && typeof record.endInstant === "string"
      && timeline.window === `${record.startInstant}/${record.endInstant}`;
    if (!exact) {
      error(state, "TEMPORAL_WINDOW_MISMATCH", `/report/timeline/${index}/window`, `A ${timeline.layer} timeline window must equal the exact start/end instants of the single cited bound ${timeline.layer} occurrence.`);
    }
  }
}

const ANNUAL_TRANSFORMATIONS_CLAIM = "ziwei.claim.annual-transformations.v1";
const TRANSFORMATION_OWNERSHIP_RELATION = "ziwei.relation.transformation-ownership";
const TUPLE_FACT_PATH = /^temporal\.relationFacts\[(0|[1-9][0-9]*)\]\.(participantIds\[[01]\]|transformationId)$/;
const WINDOW_OCCURRENCE_FACT_PATH = /^temporal\.occurrences\[(0|[1-9][0-9]*)\]\.(palaceId|scopeIds\[0\])$/;
const WINDOW_CLAIM_FACT_PATHS: ReadonlyMap<string, { allowed: RegExp; label: string }> = new Map([
  ["ziwei.claim.annual-window.v1", { allowed: WINDOW_OCCURRENCE_FACT_PATH, label: "An annual window claim" }],
  ["ziwei.claim.long-cycle-window.v1", { allowed: WINDOW_OCCURRENCE_FACT_PATH, label: "A long-cycle window claim" }],
]);
const TUPLE_SLOTS = ["participantIds[0]", "participantIds[1]", "transformationId"] as const;

/**
 * Fact-path binding for the window claims (`ziwei.claim.annual-window.v1` and
 * `ziwei.claim.long-cycle-window.v1`). A claim rule is otherwise not tied to a fact-path family, so
 * a block relabelled as a window claim could cite relationFacts paths (and, for annual, bypass the
 * tuple gate below). Every `temporal.*` evidence path under a window claim must therefore be an
 * occurrence palaceId / scopeIds[0]; natal and contract paths are not restricted here.
 */
function validateWindowClaimFactPaths(state: ValidationState): void {
  if (state.context === null || state.report === null) return;
  for (const reference of reportEvidenceReferences(state.report)) {
    const binding = WINDOW_CLAIM_FACT_PATHS.get(reference.evidence.claimRuleId);
    if (binding === undefined) continue;
    const factPath = reference.evidence.factPath;
    if (factPath.startsWith("temporal.") && !binding.allowed.test(factPath)) {
      error(state, "TEMPORAL_FACT_PATH_MISMATCH", reference.path, `${binding.label} may cite only the palaceId and scopeIds[0] of a bound temporal occurrence.`);
    }
  }
}

/**
 * Annual transformation-tuple gate. A transformation fact is only meaningful as a whole
 * (palace, star, transformation) taken from ONE bound `relationFacts[i]`. For every evidence
 * reference under `ziwei.claim.annual-transformations.v1`, the fact path must be one of the three
 * tuple slots; references are grouped by (block, `i`) and each group must hold exactly the three
 * slots, and `temporalResult.relationFacts[i]` must be an annual transformation-ownership fact.
 * Anything else (mixed facts, a partial tuple, another relation kind) is rejected at the offending
 * reference.
 */
function validateAnnualTransformationTuples(state: ValidationState, input: ValidateRuntimeReportInputV1): void {
  if (state.context === null || state.report === null) return;
  const relationFacts = (typeof input.temporalResult === "object" && input.temporalResult !== null
    && Array.isArray((input.temporalResult as Record<string, unknown>).relationFacts))
    ? (input.temporalResult as { relationFacts: unknown[] }).relationFacts
    : [];
  const groups = new Map<string, { index: number; slots: Set<string>; paths: string[] }>();
  for (const reference of reportEvidenceReferences(state.report)) {
    if (reference.evidence.claimRuleId !== ANNUAL_TRANSFORMATIONS_CLAIM) continue;
    const match = TUPLE_FACT_PATH.exec(reference.evidence.factPath);
    if (match === null) {
      error(state, "TEMPORAL_TUPLE_MISMATCH", reference.path, "An annual transformation claim may cite only participantIds[0], participantIds[1] and transformationId of one relationFact.");
      continue;
    }
    const key = `${reference.block.path}\u0000${match[1]}`;
    const group = groups.get(key) ?? { index: Number(match[1]), slots: new Set<string>(), paths: [] };
    group.slots.add(match[2]!);
    group.paths.push(reference.path);
    groups.set(key, group);
  }
  for (const group of groups.values()) {
    const fact = relationFacts[group.index];
    const record = typeof fact === "object" && fact !== null ? fact as Record<string, unknown> : undefined;
    const complete = group.paths.length === TUPLE_SLOTS.length && TUPLE_SLOTS.every((slot) => group.slots.has(slot));
    const ownership = record !== undefined && record.relationId === TRANSFORMATION_OWNERSHIP_RELATION
      && record.activationLayer === "annual";
    if (complete && ownership) continue;
    for (const path of group.paths) {
      error(state, "TEMPORAL_TUPLE_MISMATCH", path, "An annual transformation tuple must cite exactly participantIds[0], participantIds[1] and transformationId of one annual transformation-ownership relationFact.");
    }
  }
}

/** The register value that never counts as an independent lineage (mirrors the build-time check). */
const UNVERIFIED_LINEAGE = "unverified";

/**
 * Same rule as the build-time `check:attributions` gate, recomputed here from the catalog's source
 * register: an `agree` record needs at least two sources, each with a registered, verified
 * lineage group, and no two sources may share a lineage group.
 */
function hasIndependentLineages(
  record: AttributionCatalogData["records"][number],
  catalog: AttributionCatalogData,
): boolean {
  const lineages = record.sources.map(({ sourceId }) => (
    Object.hasOwn(catalog.sources, sourceId) ? catalog.sources[sourceId]!.lineageGroup : UNVERIFIED_LINEAGE
  ));
  return lineages.length >= 2 && !lineages.includes(UNVERIFIED_LINEAGE)
    && new Set(lineages).size === lineages.length;
}

/**
 * A `single-source` record is exactly one source whose lineage group is registered and verified.
 * Recomputed here from the catalog, like `hasIndependentLineages`, so a forged catalog entry cannot
 * smuggle a second source or an unverified one past the build-time gate.
 */
function hasVerifiedSingleSource(
  record: AttributionCatalogData["records"][number],
  catalog: AttributionCatalogData,
): boolean {
  if (record.sources.length !== 1) return false;
  const sourceId = record.sources[0]!.sourceId;
  return Object.hasOwn(catalog.sources, sourceId) && catalog.sources[sourceId]!.lineageGroup !== UNVERIFIED_LINEAGE;
}

/** Vocabulary check: the block text carries the single source label of the reading language. */
function carriesSingleSourceLabel(text: string, language: keyof typeof ATTRIBUTION_SINGLE_SOURCE_LABEL): boolean {
  const haystack = text.normalize("NFC").toLowerCase();
  return [ATTRIBUTION_SINGLE_SOURCE_LABEL[language], ATTRIBUTION_SINGLE_SOURCE_SCOPE[language]]
    .every((phrase) => haystack.includes(phrase.normalize("NFC").toLowerCase()));
}

/**
 * Vocabulary check, deliberately not semantic (same spirit as `BOUNDED_COUNTERCHECK_LIMITATION`):
 * the citing block's `centralFinding` + `mechanism` must contain at least one non-empty `citeAs`
 * name of one of the record's registered sources.
 */
function namesAttributionSource(
  text: string,
  record: AttributionCatalogData["records"][number],
  catalog: AttributionCatalogData,
): boolean {
  return record.sources.some(({ sourceId }) => (
    Object.hasOwn(catalog.sources, sourceId)
    && catalog.sources[sourceId]!.citeAs.some((name) => name.trim().length > 0 && text.includes(name))
  ));
}

/**
 * Attribution binding. Every evidence reference carrying an `attributionId` is checked against
 * the generated attribution catalog (the authority) and the freshly prepared context's matches
 * (which bind the attribution to canonical evidence). Nothing is taken from the report itself, and
 * concordance / method / lineage / source names are recomputed from the catalog even where the
 * prepared context carries a copy; a context copy that disagrees with the catalog is rejected.
 * Attribution evidence still passes through every other evidence, ownership and safety check.
 * Evidence and blocks owned by a method card flagged `attributionCatalog` in the runtime manifest
 * must carry an attribution (ATTRIBUTION_REQUIRED), so such a card cannot be used as a free claim
 * channel for prose written without a reviewed catalog record.
 */
function validateAttributionClaims(
  state: ValidationState,
  manifest: RuntimeValidationManifestV2,
  catalog: AttributionCatalogData,
): void {
  if (state.context === null || state.report === null) return;
  const records = new Map(catalog.records.map((record) => [record.id, record]));
  const flaggedMethods = new Set(manifest.methods.filter((method) => method.attributionCatalog).map(({ id }) => id));
  const flaggedClaim = (claimRuleId: CanonicalId) => (
    Object.hasOwn(manifest.claimRuleOwner, claimRuleId) && flaggedMethods.has(manifest.claimRuleOwner[claimRuleId]!)
  );
  const references = reportEvidenceReferences(state.report);

  // Finding C1: a card flagged `attributionCatalog` has no content channel other than the reviewed
  // catalog. Every material block owned by its claim rule needs at least one supporting reference
  // that carries an attributionId of an `agree` catalog record for that same claim rule (the
  // per-reference checks below then bind it to the authoritative match).
  for (const block of reportMaterialBlocks(state.report)) {
    if (!flaggedClaim(block.block.claimRuleId)) continue;
    const backed = references.some((reference) => {
      if (reference.block.path !== block.path || reference.role !== "supporting") return false;
      const attributionId = reference.evidence.attributionId;
      const record = attributionId === undefined ? undefined : records.get(attributionId);
      return record !== undefined && (record.concordance === "agree" || record.concordance === "single-source")
        && record.claimRuleId === block.block.claimRuleId;
    });
    if (!backed) {
      error(state, "ATTRIBUTION_REQUIRED", block.path, "A block owned by an attribution-catalog claim rule must cite an agreed catalog attribution on its supporting evidence.", knownFields(manifest, manifest.claimRuleOwner[block.block.claimRuleId]!, block.block.claimRuleId));
    }
  }

  for (const reference of references) {
    const attributionId = reference.evidence.attributionId;
    if (attributionId === undefined) {
      if (flaggedMethods.has(reference.evidence.methodCardId) || flaggedClaim(reference.evidence.claimRuleId)
        || flaggedClaim(reference.block.block.claimRuleId)) {
        error(state, "ATTRIBUTION_REQUIRED", reference.path, "Evidence of an attribution-catalog method card or claim rule must carry the matched attributionId.", knownFields(manifest, reference.evidence.methodCardId, reference.evidence.claimRuleId));
      }
      continue;
    }
    const fields = knownFields(manifest, reference.evidence.methodCardId, reference.evidence.claimRuleId);
    const record = records.get(attributionId);
    const matches = state.context.attributionMatches.filter((match) => match.attributionId === attributionId);
    if (record === undefined || matches.length === 0) {
      error(state, "ATTRIBUTION_UNRESOLVED", reference.path, "Attribution does not resolve to a catalog record matched by the authoritative context.", fields);
      continue;
    }
    if (!matches.some((match) => (
      match.evidenceIds.includes(reference.evidence.evidenceId)
      && match.temporalLayer === reference.evidence.temporalLayer
    ))) {
      error(state, "ATTRIBUTION_EVIDENCE_MISMATCH", reference.path, "Attribution evidence is not one of the canonical occurrences the attribution matched.", fields);
    }
    if (reference.evidence.methodCardId !== record.methodCardId || reference.evidence.claimRuleId !== record.claimRuleId
      || record.schoolProfileId !== state.context.schoolProfile.id
      || matches.some((match) => match.methodCardId !== record.methodCardId || match.claimRuleId !== record.claimRuleId)) {
      error(state, "ATTRIBUTION_METHOD_MISMATCH", reference.path, "Attribution evidence must use the method card and claim rule of its catalog record.", fields);
    }
    const blockText = `${reference.block.block.centralFinding} ${reference.block.block.mechanism}`;
    if ((record.concordance !== "agree" && record.concordance !== "single-source")
      || matches.some((match) => match.concordance !== record.concordance)) {
      error(state, "ATTRIBUTION_NOT_AGREED", reference.path, "Only attributions whose catalog concordance is agree or single-source may be cited; partial or conflicting attributions belong in limitations.", fields);
    } else if (record.concordance === "agree") {
      if (!hasIndependentLineages(record, catalog)) {
        error(state, "ATTRIBUTION_LINEAGE_DEPENDENT", reference.path, "An agree attribution requires at least two verified sources from distinct lineage groups.", fields);
      }
    } else {
      // single-source: stated in the body only with its label and at exploratory support.
      if (!hasVerifiedSingleSource(record, catalog)) {
        error(state, "ATTRIBUTION_SINGLE_SOURCE_INVALID", reference.path, "A single-source attribution requires exactly one source with a registered, verified lineage group.", fields);
      }
      if (!carriesSingleSourceLabel(blockText, state.context.readingContract.language)) {
        error(state, "ATTRIBUTION_SINGLE_SOURCE_UNLABELED", reference.path, `A block citing a single-source attribution must say so in its central finding or mechanism ("${ATTRIBUTION_SINGLE_SOURCE_LABEL[state.context.readingContract.language]}") together with its scope ("${ATTRIBUTION_SINGLE_SOURCE_SCOPE[state.context.readingContract.language]}").`, fields);
      }
      if (reference.block.block.supportLevel !== "exploratory") {
        error(state, "ATTRIBUTION_SINGLE_SOURCE_NOT_EXPLORATORY", reference.path, "A block citing a single-source attribution must use supportLevel exploratory.", fields);
      }
    }
    if (!namesAttributionSource(blockText, record, catalog)) {
      error(state, "ATTRIBUTION_SOURCE_NOT_NAMED", reference.path, "A block citing an attribution must name one of its sources in its central finding or mechanism.", fields);
    }
  }
}

const phases = [
  validateReportV2Schema,
  validateCalculationDigest,
  validateReportHeader,
  validateRequiredLimitations,
  validateDomainAnalysisDomains,
  validateDomainTargetPalace,
  validateClosedBlock,
  validateSchoolAndMethodOwnership,
  validateClaimRuleOwnership,
  validateEvidencePathsAndCanonicalIds,
  validateTemporalAvailability,
  validateMethodObligations,
  validateRecommendationAndScenarioBindings,
] as const;

async function validateWithDependencies(
  input: ValidateRuntimeReportInputV1,
  dependencies: RuntimeDependencies,
): Promise<RuntimeReportValidation> {
  const state: ValidationState = { context: null, report: null, candidateLimitations: null, errors: [] };
  if (input.attempt !== 1 && input.attempt !== 2) {
    error(state, "INPUT_ATTEMPT_INVALID", "/attempt", "Validation attempt must be one or two.");
  }
  validateReportV2Schema(state, input);
  await validateCalculationDigest(state, input, dependencies);
  validateReportHeader(state);
  validateRequiredLimitations(state);
  validateDomainAnalysisDomains(state);
  validateDomainTargetPalace(state);
  validateClosedBlock(state);
  validateSchoolAndMethodOwnership(state, dependencies.runtimeManifest);
  validateClaimRuleOwnership(state, dependencies.runtimeManifest);
  validateEvidencePathsAndCanonicalIds(state);
  validateTemporalAvailability(state, dependencies.runtimeManifest);
  validateMethodObligations(state, dependencies.runtimeManifest);
  validateRecommendationAndScenarioBindings(state);
  validateTemporalWindows(state, input);
  validateAnnualTransformationTuples(state, input);
  validateWindowClaimFactPaths(state);
  validateAttributionClaims(state, dependencies.runtimeManifest, dependencies.attributionCatalog ?? attributionCatalogData);
  const errors = sorted(state.errors);
  return {
    schemaVersion: "omds.interpretation-validation.v1",
    valid: errors.length === 0,
    attempt: input.attempt === 2 ? 2 : 1,
    calculationDigest: state.context?.calculationDigest ?? "",
    errors,
    ...(errors.length === 0 && state.report !== null ? { validatedReport: state.report } : {}),
  };
}

/**
 * Validates a candidate v2 report against a freshly prepared authoritative context.
 * `attributionCatalog` is an internal injection point for tests; the MCP tool wrapper never passes it.
 */
export function validateRuntimeReport(
  input: ValidateRuntimeReportInputV1,
  attributionCatalog: AttributionCatalogData = attributionCatalogData,
): Promise<RuntimeReportValidation> {
  return validateWithDependencies(input, {
    runtimeManifest: runtimeValidationManifest,
    prepareInterpretation,
    attributionCatalog,
  });
}

/** Test seam for immutable future-capability fixtures; production always uses generated artifacts. */
export function validateRuntimeReportForTest(
  input: ValidateRuntimeReportInputV1,
  dependencies: RuntimeDependencies,
): Promise<RuntimeReportValidation> {
  return validateWithDependencies(input, dependencies);
}
