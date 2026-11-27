import { expect } from "vitest";

import type { ZiweiProfile } from "../../src/calculators/ziwei/types.js";
import type { InterpretationContextV1 } from "../../src/interpretation/runtime/contracts.js";
import { prepareInterpretation } from "../../src/interpretation/runtime/prepare-interpretation.js";
import { validateRuntimeReport } from "../../src/interpretation/runtime/validate-runtime-report.js";
import {
  CLOSED_BLOCK_FIXED,
  CLOSED_BLOCK_TEXT,
  INNER_LIFE_CARD_ID,
  INNER_LIFE_DOMAIN,
  INNER_LIFE_RULE_ID,
  type ClosedLanguage,
} from "./closed-block-2b.js";
import { buildInnerLifeFixtures, palaceIndex } from "./inner-life-fixture.js";

export const ZIWEI_SCHOOL = "ziwei.school.zhongzhou.v1";
export const BAZI_SCHOOL = "bazi.school.ziping-structure.v1";

export type ChartKey = "male" | "female" | "acentricMale";

/**
 * `inner_life_leisure` is not in the CommonDomain type yet (the enum gains it in the implementation task), so the
 * contract is built loosely and cast at the prepareInterpretation boundary. After the enum exists the cast is
 * harmless.
 */
export function ziweiContract(commonDomain: string | undefined, domains: string[], language: ClosedLanguage) {
  return {
    requestType: "natal" as const,
    domains,
    targetPeriod: null,
    language,
    schoolProfileId: ZIWEI_SCHOOL,
    route: "structure" as const,
    ...(commonDomain === undefined ? {} : { commonDomain }),
  };
}

export async function prepareZiwei(options: { chart?: ChartKey; language?: ClosedLanguage; commonDomain?: string; domains?: string[] }) {
  const fixtures = await buildInnerLifeFixtures();
  const canonicalResult = fixtures[options.chart ?? "male"];
  const language = options.language ?? "vi";
  const commonDomain = "commonDomain" in options ? options.commonDomain : INNER_LIFE_DOMAIN;
  const readingContract = ziweiContract(commonDomain, options.domains ?? [INNER_LIFE_DOMAIN], language);
  const context = await prepareInterpretation({
    system: "ziwei",
    canonicalResult: canonicalResult as never,
    // Cast: "inner_life_leisure" is outside the CommonDomain union until the enum is added.
    readingContract: readingContract as never,
  });
  return { canonicalResult, readingContract, context, language };
}

export type Prepared = Awaited<ReturnType<typeof prepareZiwei>>;

export interface EvidenceRef {
  evidenceId: string;
  factPath: string;
  canonicalIds: string[];
  methodCardId: string;
  claimRuleId: string;
  temporalLayer: string;
  provenanceRef: string;
}

function toRef(entry: InterpretationContextV1["evidenceIndex"][number], card = INNER_LIFE_CARD_ID, rule = INNER_LIFE_RULE_ID): EvidenceRef {
  return {
    evidenceId: entry.evidenceId,
    factPath: entry.factPath,
    canonicalIds: [...entry.canonicalIds],
    methodCardId: card,
    claimRuleId: rule,
    temporalLayer: entry.temporalLayer,
    provenanceRef: entry.provenanceRef,
  };
}

/** Evidence entry for an exact factPath; fails the test when the fixture lacks it. */
export function evidenceAt(context: InterpretationContextV1, factPath: string, card?: string, rule?: string): EvidenceRef {
  const entry = context.evidenceIndex.find((candidate) => candidate.factPath === factPath);
  expect(entry, factPath).toBeDefined();
  return toRef(entry!, card, rule);
}

/** `palaces[i]` prefix of the Phúc Đức palace of the prepared chart. */
export function fortunePrefix(value: Prepared): string {
  return `palaces[${palaceIndex(value.canonicalResult as ZiweiProfile, "ziwei.palace.fortune")}]`;
}

type RawStar = { starId: string; typeId: string };

/** starId evidence of the Phúc Đức stars of the given kind (E1: only `major` belongs in the block). */
export function fortuneStarEvidence(value: Prepared, kind: "major" | "non-major", card?: string, rule?: string): EvidenceRef[] {
  const profile = value.canonicalResult as unknown as { palaces: { stars: RawStar[] }[] };
  const prefix = fortunePrefix(value);
  const palace = profile.palaces[palaceIndex(value.canonicalResult as ZiweiProfile, "ziwei.palace.fortune")]!;
  return palace.stars.flatMap((star, index) =>
    (star.typeId === "ziwei.star-type.major") === (kind === "major")
      ? [evidenceAt(value.context, `${prefix}.stars[${index}].starId`, card, rule)]
      : []);
}

/** The id of palace `palaceId` as its own `palaces[i].palaceId` evidence. */
export function palaceIdEvidence(value: Prepared, palaceId: string, card?: string, rule?: string): EvidenceRef {
  return evidenceAt(value.context, `palaces[${palaceIndex(value.canonicalResult as ZiweiProfile, palaceId)}].palaceId`, card, rule);
}

export type Block = Record<string, unknown>;

/** The one correct closed block for the prepared language, citing every major star of Phúc Đức (none for vô chính diệu). */
export function closedBlock(value: Prepared, overrides: Block = {}): Block {
  const text = CLOSED_BLOCK_TEXT[value.language];
  return {
    claimId: "inner-life-1",
    claimRuleId: INNER_LIFE_RULE_ID,
    domain: CLOSED_BLOCK_FIXED.domain,
    centralFinding: text.centralFinding,
    supportingEvidence: fortuneStarEvidence(value, "major"),
    counterEvidence: [],
    mechanism: text.mechanism,
    favorableExpression: text.notApplicable,
    adverseExpression: text.notApplicable,
    activationConditions: [],
    observableSignals: [],
    supportLevel: CLOSED_BLOCK_FIXED.supportLevel,
    limitations: [text.limitation],
    ...overrides,
  };
}

/** The scaffold the server hands out (its limitations are the mandatory set) with `domainAnalysis` filled. */
export function reportWith(value: Prepared, blocks: Block[], overrides: Block = {}): Block {
  const report = structuredClone(value.context.reportScaffold) as unknown as Block;
  report.domainAnalysis = blocks;
  return { ...report, ...overrides };
}

export function validate(value: Prepared, report: unknown) {
  return validateRuntimeReport({
    canonicalResult: value.canonicalResult as never,
    readingContract: value.readingContract as never,
    preparedContextDigest: value.context.preparedContextDigest,
    report,
    attempt: 1,
  });
}

export const codesOf = (result: { errors: readonly { code: string }[] }) => result.errors.map(({ code }) => code);

/** The id of every plan entry. */
export const planIds = (context: InterpretationContextV1) => context.methodPlan.map(({ methodCardId }) => methodCardId);
