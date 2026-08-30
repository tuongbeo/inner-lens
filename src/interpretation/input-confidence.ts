export type InputConfidenceGrade = "A" | "B" | "C" | "D";

export interface InputConfidenceInput {
  /** True when the reading is missing a precision signal the user implied was available: a stated birthplace with no resolvable longitude for a birth chart, or no casting-time audit at all for a Liuyao cast. */
  reducedPrecisionSignal: boolean;
  materialChange: boolean;
}

/**
 * "D" is reserved for a future estimated/uncertain-time input path. It is not reachable
 * today: Zod schema validation already rejects incomplete birth/casting input before any
 * calculator runs, so no caller of this function can currently produce that case.
 */
export function computeInputConfidenceGrade(input: InputConfidenceInput): InputConfidenceGrade {
  if (input.reducedPrecisionSignal) return "C";
  if (input.materialChange) return "B";
  return "A";
}
