import type { ReadingContractV2 } from "../../reports/v2-types.js";
import { CLOSED_BLOCK_NOT_APPLICABLE } from "../../presentation/closed-block-text.js";

import { DOMAIN_LIMITATIONS } from "./domain-limitations.js";

/**
 * Wave 2b closed structural block (design 2026-11-27 section 2a, approved M2): the text of the block is a static
 * template per (card, language) and the validator compares it for equality. The card, claim rule and activation are
 * separate tasks; this module only names them and holds the template.
 */
export const CLOSED_BLOCK_CARD_ID = "ziwei.method.inner-life-structure.v1";
export const CLOSED_BLOCK_RULE_ID = "ziwei.claim.inner-life-structure.v1";
export const CLOSED_BLOCK_DOMAIN = "inner_life_leisure";

type Lang = ReadingContractV2["language"];

/** T: centralFinding and mechanism. N and L live in their own single-source constants. */
export const CLOSED_BLOCK_TEXT = Object.freeze({
  vi: Object.freeze({
    centralFinding: "Cung có nhãn Phúc Đức trong lá số này được nêu ở đây như nhãn cấu trúc.",
    mechanism: "Tên cung chỉ là nhãn vị trí cấu trúc trong lá số.",
  }),
  en: Object.freeze({
    centralFinding: "The palace labelled Phúc Đức in this chart is named here as a structural label.",
    mechanism: "The palace name is only a structural position label in the chart.",
  }),
} as const satisfies Record<Lang, { centralFinding: string; mechanism: string }>);

/** L: the block-level limitation and a mandatory report-level limitation (one source: DOMAIN_LIMITATIONS). */
export function closedBlockLimitation(language: Lang): string {
  const line = DOMAIN_LIMITATIONS.inner_life_leisure?.[language];
  if (line === undefined) throw new Error("inner_life_leisure limitation is not defined.");
  return line;
}

export interface ClosedBlockExpectedFields {
  domain: string;
  centralFinding: string;
  mechanism: string;
  favorableExpression: string;
  adverseExpression: string;
  supportLevel: "exploratory";
  activationConditions: string[];
  observableSignals: string[];
  counterEvidence: unknown[];
  limitations: string[];
}

/** Every field the closed block must carry exactly, for the reading language. */
export function closedBlockExpectedFields(language: Lang): ClosedBlockExpectedFields {
  return {
    domain: CLOSED_BLOCK_DOMAIN,
    centralFinding: CLOSED_BLOCK_TEXT[language].centralFinding,
    mechanism: CLOSED_BLOCK_TEXT[language].mechanism,
    favorableExpression: CLOSED_BLOCK_NOT_APPLICABLE[language],
    adverseExpression: CLOSED_BLOCK_NOT_APPLICABLE[language],
    supportLevel: "exploratory",
    activationConditions: [],
    observableSignals: [],
    counterEvidence: [],
    limitations: [closedBlockLimitation(language)],
  };
}
