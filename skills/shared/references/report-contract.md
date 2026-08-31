# Inner Lens interpretation report v1

Produce a closed JSON object. Do not add undeclared fields, numeric probability, likelihood, confidence, compatibility, accuracy, or quality scores.

## Top-level fields

- `schemaVersion`: exactly `inner-lens.interpretation-report.v1`.
- `calculationSchemaVersion`: the non-empty schema version from the canonical calculation result.
- `system`: `liuyao`, `bazi`, `ziwei`, or `cross-method`.
- `schoolProfileIds`: one or more unique canonical school-profile IDs actually used.
- `inputConfidence`: qualitative input integrity grade `A`, `B`, `C`, or `D`.
- `readingContract`: the confirmed request boundary described below.
- `structuralDiagnosis`: zero or more closed interpretation blocks about structure.
- `domainAnalysis`: zero or more closed interpretation blocks about requested domains.
- `timeline`: zero or more closed time-window entries; include only available deterministic temporal layers.
- `scenarios`: zero or more closed conditional branches.
- `limitations`: strings describing report-wide evidence, input, method, and scope limits.

## `readingContract`

- `requestType`: `natal`, `question`, or `cross-method`.
- `domains`: one or more unique, non-empty requested domain labels.
- `timeHorizon`: a non-empty requested horizon or `null`.

## Interpretation block

- `blockId`: non-empty report-local identifier.
- `domain`: non-empty bounded domain label.
- `centralFinding`: non-empty conditional finding.
- `supportingEvidence`: evidence references supporting the finding.
- `counterEvidence`: evidence references that qualify or oppose it.
- `mechanism`: non-empty explanation constrained to selected cards and returned facts.
- `favorableExpression` and `adverseExpression`: non-empty conditional expressions, not guaranteed outcomes.
- `activationConditions`: non-empty strings naming conditions under which the finding applies.
- `observableSignals`: non-empty strings the user can verify in lived context.
- `recommendations`: closed recommendation objects.
- `supportLevel`: `strong-support`, `moderate-support`, or `exploratory`; this is qualitative methodological support, not statistical confidence.
- `limitations`: strings naming block-specific limits. An exploratory block requires at least one limitation. Strong or moderate support requires at least one supporting evidence reference.

## `evidenceRef`

- `factPath`: non-empty path into the returned canonical calculation result.
- `canonicalIds`: one or more canonical IDs present at that path or directly used by the selected card.
- `methodCardId`: canonical ID of the card applying the evidence.
- `temporalLayer`: `natal`, `decade`, `year`, `month`, or `casting-moment`.

## `recommendation`

- `kind`: `leverage`, `protect`, `prepare`, `avoid`, or `verify`.
- `text`: non-empty reflective, conditional action text.

## `timelineEntry`

- `window`: non-empty bounded time label.
- `layer`: one supported temporal layer.
- `themes`: strings naming bounded themes.
- `conditions`: strings naming activation and counter-conditions.
- `clarity`: `clear`, `bounded`, or `broad`.

## `scenarioBranch`

- `branch`: `favorable`, `base`, or `adverse`.
- `triggers`: strings naming branch conditions.
- `signals`: strings naming observable indicators.
- `consequence`: non-empty conditional consequence.
- `mitigation`: non-empty practical response.
