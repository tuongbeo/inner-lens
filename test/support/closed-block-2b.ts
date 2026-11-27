/**
 * Wave 2b closed-block specification, written LITERALLY. This file is the specification of the approved
 * design (docs/research/domain-phase2-2b-design-2026-11-27.md sections 2-4), not a mirror of src/: it imports
 * nothing from src/, so a drifting implementation cannot silently drag the expected text along with it.
 *
 * Names marked "(planned)" do not exist in the repository yet; they are used only as strings in tests.
 */

/** Planned method card and claim rule (design section 0, prompt of Task 3). Strings only. */
export const INNER_LIFE_CARD_ID = "ziwei.method.inner-life-structure.v1";
export const INNER_LIFE_RULE_ID = "ziwei.claim.inner-life-structure.v1";
/** Planned validator error code (design section 2a, M1). */
export const CLOSED_BLOCK_MISMATCH_CODE = "REPORT_CLOSED_BLOCK_MISMATCH";
/** Planned commonDomain value and, at the same time, the method domain of the block. Not in the CommonDomain type yet. */
export const INNER_LIFE_DOMAIN = "inner_life_leisure";
/** Planned card file; the card lint (forbidden-phrases-closed-block.test.ts) runs on it only once it exists. */
export const INNER_LIFE_CARD_FILE = "standards/method-cards/ziwei/inner-life-structure-v1.yaml";

export type ClosedLanguage = "vi" | "en";

export interface ClosedBlockText {
  /** `centralFinding` of the block. */
  readonly centralFinding: string;
  /** `mechanism` of the block. */
  readonly mechanism: string;
  /** N: both `favorableExpression` and `adverseExpression`. */
  readonly notApplicable: string;
  /** L: the block-level limitation (the only element) and a mandatory report-level limitation. */
  readonly limitation: string;
}

export const CLOSED_BLOCK_TEXT: Readonly<Record<ClosedLanguage, ClosedBlockText>> = {
  vi: {
    centralFinding: "Cung có nhãn Phúc Đức trong lá số này được liệt kê dưới đây như dữ kiện cấu trúc.",
    mechanism: "Tên cung chỉ là nhãn vị trí cấu trúc trong lá số.",
    notApplicable: "Không áp dụng cho khối cấu trúc này.",
    limitation: "Chỉ liệt kê dữ kiện cấu trúc của một cung; không kết luận về cảm xúc, tâm lý, sức khỏe, may rủi, quyết định hay người khác, và không thay thế chuyên gia.",
  },
  en: {
    centralFinding: "The palace labelled Phúc Đức in this chart is listed below as structural facts.",
    mechanism: "The palace name is only a structural position label in the chart.",
    notApplicable: "Not applicable to this structural block.",
    limitation: "Only the structural facts of one palace are listed; no conclusion about emotions, psychology, health, luck, decisions or other people, and this does not replace a professional.",
  },
};

/** Fixed fields of the block besides the text above. */
export const CLOSED_BLOCK_FIXED = {
  domain: INNER_LIFE_DOMAIN,
  supportLevel: "exploratory",
  activationConditions: [] as string[],
  observableSignals: [] as string[],
  counterEvidence: [] as unknown[],
} as const;
