# Validated source synthesis contract

The report-v2 contract is system-owned. Plan 2 has no standalone cross-method report schema or validator, so this procedure compares already validated per-system reports without creating a new report, claim, recommendation, or validation result. Plan 5 owns validated-only cross-method synthesis.

## Complete source gate

Accept exactly two or three source validation results from the same current conversation. Every accepted source must have `schemaVersion: omds.interpretation-validation.v1`, `valid: true`, `nextAction: render-validated`, a complete `validatedReport`, and a distinct report system among `liuyao`, `bazi`, and `ziwei`. The validated report must remain byte-for-byte attributable to that validation result.

Reject a source set when any candidate is a facts-only `fallback`, an attempt-one `repair-once` result, an unvalidated draft, remembered content, cross-conversation content, a duplicate system, or a report whose validation-result envelope is absent. If fewer than two sources survive, stop with an explicit limitation and no comparison.

## Bounded comparison

Compare only source-owned material that already shares a bounded question or request type, requested domain, compatible target period and temporal layer, and compatible input/time-basis assumptions. A missing or incompatible boundary is a difference or limitation, never an invitation to infer a bridge.

For each bounded overlap or difference, preserve the source systems and schools, exact source claim IDs, evidence and counter-evidence references, target and temporal layer, support level, and limitations. Describe only what the validated source reports already establish. Make no new method claim, chart fact, canonical ID, evidence path, causal explanation, action, or outcome.

## Terminal boundaries

- Do not call calculation, preparation, validation, chart, or export tools.
- Do not submit a fabricated cross-method system or report to a system validator.
- Do not treat a fallback or unvalidated draft as a validated report.
- Do not issue a compatibility verdict, score, probability, prediction, recommendation, professional guidance, or guaranteed outcome.
- Do not use remembered traditional meanings, vote across systems, rank them, suppress disagreements, or treat shared inputs as independent evidence.

Return a bounded metadata/evidence view or an explicit not-comparable limitation. Do not claim that the output is a validated report or authoritative report widget.
