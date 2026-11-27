/**
 * Neutral sentence N of the closed structural block (wave 2b), per report language. Browser-safe on purpose (no
 * imports): the widget renderer uses it to hide the panels that carry no content for such a block, and the runtime
 * validator imports the same constant, so there is one source for the text.
 */
export const CLOSED_BLOCK_NOT_APPLICABLE = Object.freeze({
  vi: "Không áp dụng cho khối cấu trúc này.",
  en: "Not applicable to this structural block.",
} as const);

export type ClosedBlockLanguage = keyof typeof CLOSED_BLOCK_NOT_APPLICABLE;
