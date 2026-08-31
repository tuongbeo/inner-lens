# Inner Lens interpretation report v1

Produce a closed JSON object. Do not add undeclared fields, numeric probability, likelihood, confidence, compatibility, accuracy, or quality scores.

## Method-card output obligations

Every generated card maps each obligation label to exactly one existing field: `structuralDiagnosis`, `domainAnalysis`, `timeline`, `scenarios`, or `limitations`. Follow the per-card table; never use an obligation label as an additional JSON property.

- For `structuralDiagnosis` or `domainAnalysis`, create a block only for a material bounded finding. Put exact supporting occurrences in `supportingEvidence` and exact qualifying or opposing occurrences in `counterEvidence`.
- A conflict keeps both evidence chains visible: retain support in `supportingEvidence`, place the conflicting occurrence in `counterEvidence`, describe the unresolved conflict in the block `limitations`, and lower `supportLevel` when appropriate. Never count the conflicted group as support.
- For `timeline`, create an entry only from an available deterministic temporal fact. For `scenarios`, create a branch only from an explicit card condition plus compatible user context; do not invent a consequence, trigger, or meaning to fill the shape.
- When an obligation or prerequisite is unavailable, add a concise `limitations` item naming the method-card ID and obligation; do not create empty evidence or an extra property. If a whole mapped block, timeline, or scenario is unavailable, omit it and retain that limitation.
- Non-material inventories remain in the canonical calculation result. Cite only occurrences that become material evidence; otherwise retain completion or unavailability as a concise `limitations` item rather than copying raw inventory or manufacturing a finding.
- Labels mapped directly to `limitations` always become limitation strings. They never satisfy a supporting-evidence gate.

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
