# Inner Lens interpretation report v1

Build the report from the checked-in schema constraint index below. Obey every path's type, reference, pattern, enum, alternatives, required fields, additional-property rule, cardinality, uniqueness, and conditional. Do not add numeric outcome confidence, probability, likelihood, compatibility, accuracy, or quality scores.

## Method-card output obligations

Every generated card maps each obligation label to exactly one existing field: `structuralDiagnosis`, `domainAnalysis`, `timeline`, `scenarios`, or `limitations`. Follow the per-card table; never use an obligation label as an additional JSON property.

- For `structuralDiagnosis` or `domainAnalysis`, create a block only for a material bounded finding. Put exact supporting occurrences in `supportingEvidence` and exact qualifying or opposing occurrences in `counterEvidence`.
- A conflict keeps both evidence chains visible: retain support in `supportingEvidence`, place the conflicting occurrence in `counterEvidence`, describe the unresolved conflict in the block `limitations`, and lower `supportLevel` when appropriate. Never count the conflicted group as support.
- For `timeline`, create an entry only from an available deterministic temporal fact. For `scenarios`, create a branch only from an explicit card condition plus compatible user context; do not invent a consequence, trigger, or meaning to fill the shape.
- When an obligation or prerequisite is unavailable, add a concise `limitations` item naming the method-card ID and obligation; do not create empty evidence or an extra property. If a whole mapped block, timeline, or scenario is unavailable, omit it and retain that limitation.
- Non-material inventories remain in the canonical calculation result. Cite only occurrences that become material evidence; otherwise retain completion or unavailability as a concise `limitations` item rather than copying raw inventory or manufacturing a finding.
- Labels mapped directly to `limitations` always become limitation strings. They never satisfy a supporting-evidence gate.

## Top-level fields

- `schemaVersion`: report contract identifier.
- `calculationSchemaVersion`: schema version copied from the canonical calculation result.
- `system`: method system represented by this report.
- `schoolProfileIds`: method-school profiles actually used.
- `inputConfidence`: qualitative integrity grade for supplied inputs.
- `readingContract`: confirmed request boundary.
- `structuralDiagnosis`: bounded material structural blocks.
- `domainAnalysis`: bounded material blocks for requested domains.
- `timeline`: available deterministic temporal context only.
- `scenarios`: card-supported conditional branches only.
- `limitations`: report-wide evidence, input, method, and scope limits.

## `readingContract`

- `requestType`: kind of confirmed reading request.
- `domains`: confirmed requested domain labels.
- `timeHorizon`: confirmed requested horizon when supplied.

## Interpretation block

- `blockId`: report-local identifier.
- `domain`: bounded domain label.
- `centralFinding`: conditional finding.
- `supportingEvidence`: evidence references supporting the finding.
- `counterEvidence`: evidence references that qualify or oppose it.
- `mechanism`: explanation constrained to selected cards and returned facts.
- `favorableExpression` and `adverseExpression`: conditional expressions, not guaranteed outcomes.
- `activationConditions`: conditions under which the finding applies.
- `observableSignals`: signals the user can verify in lived context.
- `recommendations`: reflective actions allowed by the schema.
- `supportLevel`: qualitative methodological support, not statistical confidence.
- `limitations`: block-specific limits.

## `evidenceRef`

- `factPath`: path into the returned canonical calculation result.
- `canonicalIds`: canonical IDs present at that path or directly used by the selected card.
- `methodCardId`: canonical ID of the card applying the evidence.
- `temporalLayer`: temporal layer of the cited fact.

## `recommendation`

- `kind`: recommendation category.
- `text`: reflective, conditional action text.

## `timelineEntry`

- `window`: bounded time label.
- `layer`: supported temporal layer.
- `themes`: bounded themes.
- `conditions`: activation and counter-conditions.
- `clarity`: temporal precision category.

## `scenarioBranch`

- `branch`: conditional branch category.
- `triggers`: branch conditions.
- `signals`: observable indicators.
- `consequence`: conditional consequence.
- `mitigation`: practical response.

## Generated schema constraint index

- Canonical schema SHA-256: `6e0fe8c4bf505bfa1ccd6974661a69493282c57d4fa851a5faa4ee25c3550c1d`
- Paths are JSON-Schema pointers. Each row is generated recursively from the checked-in schema; property and definition lists are exact.

- `#`: `{"$defs":["canonicalId","evidenceRef","interpretationBlock","methodCardId","nonEmptyString","readingContract","recommendation","scenarioBranch","schoolProfileId","stringArray","temporalLayer","timelineEntry"],"$id":"https://inner.lens/omds/schemas/interpretation-report.schema.json","$schema":"https://json-schema.org/draft/2020-12/schema","additionalProperties":false,"properties":["calculationSchemaVersion","domainAnalysis","inputConfidence","limitations","readingContract","scenarios","schemaVersion","schoolProfileIds","structuralDiagnosis","system","timeline"],"required":["schemaVersion","calculationSchemaVersion","system","schoolProfileIds","inputConfidence","readingContract","structuralDiagnosis","domainAnalysis","timeline","scenarios","limitations"],"title":"Inner Lens interpretation report v1","type":"object"}`
- `#/$defs/canonicalId`: `{"pattern":"^(common|bazi|ziwei|liuyao)\\.[a-z0-9]+(?:-[a-z0-9]+)*(?:\\.[a-z0-9]+(?:-[a-z0-9]+)*)+$","type":"string"}`
- `#/$defs/evidenceRef`: `{"additionalProperties":false,"properties":["canonicalIds","factPath","methodCardId","temporalLayer"],"required":["factPath","canonicalIds","methodCardId","temporalLayer"],"type":"object"}`
- `#/$defs/evidenceRef/properties/canonicalIds`: `{"items":"child-schema","minItems":1,"type":"array"}`
- `#/$defs/evidenceRef/properties/canonicalIds/items`: `{"$ref":"#/$defs/canonicalId"}`
- `#/$defs/evidenceRef/properties/factPath`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/evidenceRef/properties/methodCardId`: `{"$ref":"#/$defs/methodCardId"}`
- `#/$defs/evidenceRef/properties/temporalLayer`: `{"$ref":"#/$defs/temporalLayer"}`
- `#/$defs/interpretationBlock`: `{"additionalProperties":false,"allOfCount":2,"properties":["activationConditions","adverseExpression","blockId","centralFinding","counterEvidence","domain","favorableExpression","limitations","mechanism","observableSignals","recommendations","supportLevel","supportingEvidence"],"required":["blockId","domain","centralFinding","supportingEvidence","counterEvidence","mechanism","favorableExpression","adverseExpression","activationConditions","observableSignals","recommendations","supportLevel","limitations"],"type":"object"}`
- `#/$defs/interpretationBlock/allOf`: `{"branchCount":2}`
- `#/$defs/interpretationBlock/allOf/0`: `{"if":"child-schema","then":"child-schema"}`
- `#/$defs/interpretationBlock/allOf/0/if`: `{"properties":["supportLevel"],"required":["supportLevel"]}`
- `#/$defs/interpretationBlock/allOf/0/if/properties/supportLevel`: `{"enum":["strong-support","moderate-support"]}`
- `#/$defs/interpretationBlock/allOf/0/then`: `{"properties":["supportingEvidence"]}`
- `#/$defs/interpretationBlock/allOf/0/then/properties/supportingEvidence`: `{"minItems":1,"type":"array"}`
- `#/$defs/interpretationBlock/allOf/1`: `{"if":"child-schema","then":"child-schema"}`
- `#/$defs/interpretationBlock/allOf/1/if`: `{"properties":["supportLevel"],"required":["supportLevel"]}`
- `#/$defs/interpretationBlock/allOf/1/if/properties/supportLevel`: `{"const":"exploratory"}`
- `#/$defs/interpretationBlock/allOf/1/then`: `{"properties":["limitations"]}`
- `#/$defs/interpretationBlock/allOf/1/then/properties/limitations`: `{"minItems":1,"type":"array"}`
- `#/$defs/interpretationBlock/properties/activationConditions`: `{"$ref":"#/$defs/stringArray"}`
- `#/$defs/interpretationBlock/properties/adverseExpression`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/interpretationBlock/properties/blockId`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/interpretationBlock/properties/centralFinding`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/interpretationBlock/properties/counterEvidence`: `{"items":"child-schema","type":"array"}`
- `#/$defs/interpretationBlock/properties/counterEvidence/items`: `{"$ref":"#/$defs/evidenceRef"}`
- `#/$defs/interpretationBlock/properties/domain`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/interpretationBlock/properties/favorableExpression`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/interpretationBlock/properties/limitations`: `{"$ref":"#/$defs/stringArray"}`
- `#/$defs/interpretationBlock/properties/mechanism`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/interpretationBlock/properties/observableSignals`: `{"$ref":"#/$defs/stringArray"}`
- `#/$defs/interpretationBlock/properties/recommendations`: `{"items":"child-schema","type":"array"}`
- `#/$defs/interpretationBlock/properties/recommendations/items`: `{"$ref":"#/$defs/recommendation"}`
- `#/$defs/interpretationBlock/properties/supportingEvidence`: `{"items":"child-schema","type":"array"}`
- `#/$defs/interpretationBlock/properties/supportingEvidence/items`: `{"$ref":"#/$defs/evidenceRef"}`
- `#/$defs/interpretationBlock/properties/supportLevel`: `{"enum":["strong-support","moderate-support","exploratory"]}`
- `#/$defs/methodCardId`: `{"pattern":"^(bazi|ziwei|liuyao)\\.method\\.[a-z0-9]+(?:-[a-z0-9]+)*(?:\\.[a-z0-9]+(?:-[a-z0-9]+)*)+$","type":"string"}`
- `#/$defs/nonEmptyString`: `{"minLength":1,"type":"string"}`
- `#/$defs/readingContract`: `{"additionalProperties":false,"properties":["domains","requestType","timeHorizon"],"required":["requestType","domains","timeHorizon"],"type":"object"}`
- `#/$defs/readingContract/properties/domains`: `{"items":"child-schema","minItems":1,"type":"array","uniqueItems":true}`
- `#/$defs/readingContract/properties/domains/items`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/readingContract/properties/requestType`: `{"enum":["natal","question","cross-method"]}`
- `#/$defs/readingContract/properties/timeHorizon`: `{"anyOfCount":2}`
- `#/$defs/readingContract/properties/timeHorizon/anyOf`: `{"branchCount":2}`
- `#/$defs/readingContract/properties/timeHorizon/anyOf/0`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/readingContract/properties/timeHorizon/anyOf/1`: `{"type":"null"}`
- `#/$defs/recommendation`: `{"additionalProperties":false,"properties":["kind","text"],"required":["kind","text"],"type":"object"}`
- `#/$defs/recommendation/properties/kind`: `{"enum":["leverage","protect","prepare","avoid","verify"]}`
- `#/$defs/recommendation/properties/text`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/scenarioBranch`: `{"additionalProperties":false,"properties":["branch","consequence","mitigation","signals","triggers"],"required":["branch","triggers","signals","consequence","mitigation"],"type":"object"}`
- `#/$defs/scenarioBranch/properties/branch`: `{"enum":["favorable","base","adverse"]}`
- `#/$defs/scenarioBranch/properties/consequence`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/scenarioBranch/properties/mitigation`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/scenarioBranch/properties/signals`: `{"$ref":"#/$defs/stringArray"}`
- `#/$defs/scenarioBranch/properties/triggers`: `{"$ref":"#/$defs/stringArray"}`
- `#/$defs/schoolProfileId`: `{"pattern":"^(bazi|ziwei|liuyao)\\.school\\.[a-z0-9]+(?:-[a-z0-9]+)*(?:\\.[a-z0-9]+(?:-[a-z0-9]+)*)+$","type":"string"}`
- `#/$defs/stringArray`: `{"items":"child-schema","type":"array"}`
- `#/$defs/stringArray/items`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/temporalLayer`: `{"enum":["natal","decade","year","month","casting-moment"]}`
- `#/$defs/timelineEntry`: `{"additionalProperties":false,"properties":["clarity","conditions","layer","themes","window"],"required":["window","layer","themes","conditions","clarity"],"type":"object"}`
- `#/$defs/timelineEntry/properties/clarity`: `{"enum":["clear","bounded","broad"]}`
- `#/$defs/timelineEntry/properties/conditions`: `{"$ref":"#/$defs/stringArray"}`
- `#/$defs/timelineEntry/properties/layer`: `{"$ref":"#/$defs/temporalLayer"}`
- `#/$defs/timelineEntry/properties/themes`: `{"$ref":"#/$defs/stringArray"}`
- `#/$defs/timelineEntry/properties/window`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/properties/calculationSchemaVersion`: `{"minLength":1,"type":"string"}`
- `#/properties/domainAnalysis`: `{"items":"child-schema","type":"array"}`
- `#/properties/domainAnalysis/items`: `{"$ref":"#/$defs/interpretationBlock"}`
- `#/properties/inputConfidence`: `{"enum":["A","B","C","D"]}`
- `#/properties/limitations`: `{"$ref":"#/$defs/stringArray"}`
- `#/properties/readingContract`: `{"$ref":"#/$defs/readingContract"}`
- `#/properties/scenarios`: `{"items":"child-schema","type":"array"}`
- `#/properties/scenarios/items`: `{"$ref":"#/$defs/scenarioBranch"}`
- `#/properties/schemaVersion`: `{"const":"inner-lens.interpretation-report.v1"}`
- `#/properties/schoolProfileIds`: `{"items":"child-schema","minItems":1,"type":"array","uniqueItems":true}`
- `#/properties/schoolProfileIds/items`: `{"$ref":"#/$defs/schoolProfileId"}`
- `#/properties/structuralDiagnosis`: `{"items":"child-schema","type":"array"}`
- `#/properties/structuralDiagnosis/items`: `{"$ref":"#/$defs/interpretationBlock"}`
- `#/properties/system`: `{"enum":["liuyao","bazi","ziwei","cross-method"]}`
- `#/properties/timeline`: `{"items":"child-schema","type":"array"}`
- `#/properties/timeline/items`: `{"$ref":"#/$defs/timelineEntry"}`
