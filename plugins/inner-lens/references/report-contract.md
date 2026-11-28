# Inner Lens interpretation report v2

Version 2 is the active shared report contract for the new interpretation pipeline. Build only from checked-in calculation facts, the confirmed reading contract, selected school profile, active method cards, and their reviewed claim rules. Obey every path's type, reference, pattern, enum, alternatives, required fields, additional-property rule, cardinality, uniqueness, and conditional. Do not add numeric outcome confidence, probability, likelihood, compatibility, accuracy, or quality scores.

## V2 context binding

- Copy the exact prepared `calculationDigest` into the report's required `calculationDigest` field. It is the digest of the canonical calculation and therefore does not change when an active same-system interpretation school is selected. The report system, selected school, and complete reading contract must still match the freshly prepared context; never replay a report under another school, context, or conversation merely because its calculation digest matches.
- Preserve every exact entry from the prepared `reportScaffold.limitations`. Additional schema-valid bounded limitations are allowed and array order is not semantic, but a prepared limitation may not be deleted, replaced, normalized, translated, or altered.

## V2 evidence and claim obligations

- A material structural or domain block must have a report-local `claimId`, its reviewed `claimRuleId`, a supporting-evidence chain, a counter-evidence chain, a qualitative `supportLevel`, and explicit `limitations`. Do not create a material block merely to fill an obligation.
- Every evidence reference identifies the exact `evidenceId`, returned `factPath`, applicable canonical IDs, owning `methodCardId` and `claimRuleId`, its temporal layer, and `provenanceRef`.
- Timeline entries and scenarios must cite one or more `evidenceClaimIds`. Do not create timing or scenario text when the required cited claims are unavailable.
- Report-level `recommendations` are evidence-linked. Emit no recommendations when no bounded action is available; otherwise emit exactly three recommendations in distinct categories.
- An empty report is valid only when its report-wide `limitations` state why no reviewed material claim is active. Unavailable obligations stay explicit limitations rather than invented findings.

## `readingContract`

- `requestType`, `domains`, `language`, and `schoolProfileId` establish the confirmed reading boundary.
- `targetPeriod` is null for a natal-only request. When present, it carries bounded `start`, `end`, and a non-natal `granularity`.

## Generated schema constraint index

- Canonical schema SHA-256: `d6e80d8948f1b1612195609113d9777b7c90b1d0f50d96469205e161661dbcc8`
- Paths are JSON-Schema pointers. Each row is generated recursively from the checked-in schema; property and definition lists are exact.

- `#`: `{"$defs":["canonicalId","claimIdArray","evidenceRef","materialBlock","nonEmptyString","nonEmptyStringArray","readingContract","recommendation","recommendations","scenarioBranch","stringArray","targetGranularity","targetPeriod","temporalLayer","timelineEntry"],"$id":"https://inner.lens/omds/schemas/interpretation-report-v2.schema.json","$schema":"https://json-schema.org/draft/2020-12/schema","additionalProperties":false,"allOfCount":1,"properties":["calculationDigest","calculationSchemaVersion","domainAnalysis","inputConfidence","limitations","readingContract","recommendations","scenarios","schemaVersion","schoolProfileIds","structuralDiagnosis","system","timeline"],"required":["schemaVersion","calculationDigest","calculationSchemaVersion","system","schoolProfileIds","inputConfidence","readingContract","structuralDiagnosis","domainAnalysis","timeline","scenarios","recommendations","limitations"],"title":"Inner Lens interpretation report v2","type":"object"}`
- `#/$defs/canonicalId`: `{"pattern":"^(common|bazi|ziwei|liuyao)\\.[a-z0-9]+(?:-[a-z0-9]+)*(?:\\.[a-z0-9]+(?:-[a-z0-9]+)*)+$","type":"string"}`
- `#/$defs/claimIdArray`: `{"items":"child-schema","minItems":1,"type":"array","uniqueItems":true}`
- `#/$defs/claimIdArray/items`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/evidenceRef`: `{"additionalProperties":false,"properties":["attributionId","canonicalIds","claimRuleId","evidenceId","factPath","methodCardId","provenanceRef","temporalLayer"],"required":["evidenceId","factPath","canonicalIds","methodCardId","claimRuleId","temporalLayer","provenanceRef"],"type":"object"}`
- `#/$defs/evidenceRef/properties/attributionId`: `{"$ref":"#/$defs/canonicalId"}`
- `#/$defs/evidenceRef/properties/canonicalIds`: `{"items":"child-schema","minItems":1,"type":"array"}`
- `#/$defs/evidenceRef/properties/canonicalIds/items`: `{"$ref":"#/$defs/canonicalId"}`
- `#/$defs/evidenceRef/properties/claimRuleId`: `{"$ref":"#/$defs/canonicalId"}`
- `#/$defs/evidenceRef/properties/evidenceId`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/evidenceRef/properties/factPath`: `{"allOfCount":2}`
- `#/$defs/evidenceRef/properties/factPath/allOf`: `{"branchCount":2}`
- `#/$defs/evidenceRef/properties/factPath/allOf/0`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/evidenceRef/properties/factPath/allOf/1`: `{"pattern":"^(?!display(?:\\.|\\[)).+$","type":"string"}`
- `#/$defs/evidenceRef/properties/methodCardId`: `{"$ref":"#/$defs/canonicalId"}`
- `#/$defs/evidenceRef/properties/provenanceRef`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/evidenceRef/properties/temporalLayer`: `{"$ref":"#/$defs/temporalLayer"}`
- `#/$defs/materialBlock`: `{"additionalProperties":false,"allOfCount":2,"properties":["activationConditions","adverseExpression","centralFinding","claimId","claimRuleId","counterEvidence","domain","favorableExpression","limitations","mechanism","observableSignals","supportLevel","supportingEvidence"],"required":["claimId","claimRuleId","domain","centralFinding","supportingEvidence","counterEvidence","mechanism","favorableExpression","adverseExpression","activationConditions","observableSignals","supportLevel","limitations"],"type":"object"}`
- `#/$defs/materialBlock/allOf`: `{"branchCount":2}`
- `#/$defs/materialBlock/allOf/0`: `{"if":"child-schema","then":"child-schema"}`
- `#/$defs/materialBlock/allOf/0/if`: `{"properties":["supportLevel"],"required":["supportLevel"]}`
- `#/$defs/materialBlock/allOf/0/if/properties/supportLevel`: `{"enum":["strong-support","moderate-support"]}`
- `#/$defs/materialBlock/allOf/0/then`: `{"properties":["supportingEvidence"]}`
- `#/$defs/materialBlock/allOf/0/then/properties/supportingEvidence`: `{"minItems":1,"type":"array"}`
- `#/$defs/materialBlock/allOf/1`: `{"if":"child-schema","then":"child-schema"}`
- `#/$defs/materialBlock/allOf/1/if`: `{"properties":["supportLevel"],"required":["supportLevel"]}`
- `#/$defs/materialBlock/allOf/1/if/properties/supportLevel`: `{"const":"exploratory"}`
- `#/$defs/materialBlock/allOf/1/then`: `{"properties":["limitations"]}`
- `#/$defs/materialBlock/allOf/1/then/properties/limitations`: `{"minItems":1,"type":"array"}`
- `#/$defs/materialBlock/properties/activationConditions`: `{"$ref":"#/$defs/stringArray"}`
- `#/$defs/materialBlock/properties/adverseExpression`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/materialBlock/properties/centralFinding`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/materialBlock/properties/claimId`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/materialBlock/properties/claimRuleId`: `{"$ref":"#/$defs/canonicalId"}`
- `#/$defs/materialBlock/properties/counterEvidence`: `{"items":"child-schema","type":"array"}`
- `#/$defs/materialBlock/properties/counterEvidence/items`: `{"$ref":"#/$defs/evidenceRef"}`
- `#/$defs/materialBlock/properties/domain`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/materialBlock/properties/favorableExpression`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/materialBlock/properties/limitations`: `{"$ref":"#/$defs/stringArray"}`
- `#/$defs/materialBlock/properties/mechanism`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/materialBlock/properties/observableSignals`: `{"$ref":"#/$defs/stringArray"}`
- `#/$defs/materialBlock/properties/supportingEvidence`: `{"items":"child-schema","type":"array"}`
- `#/$defs/materialBlock/properties/supportingEvidence/items`: `{"$ref":"#/$defs/evidenceRef"}`
- `#/$defs/materialBlock/properties/supportLevel`: `{"enum":["strong-support","moderate-support","exploratory"]}`
- `#/$defs/nonEmptyString`: `{"minLength":1,"type":"string"}`
- `#/$defs/nonEmptyStringArray`: `{"items":"child-schema","minItems":1,"type":"array"}`
- `#/$defs/nonEmptyStringArray/items`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/readingContract`: `{"additionalProperties":false,"properties":["commonDomain","domains","language","requestType","route","schoolProfileId","targetPeriod"],"required":["requestType","domains","targetPeriod","language","schoolProfileId"],"type":"object"}`
- `#/$defs/readingContract/properties/commonDomain`: `{"enum":["self_operating_style","career_authority","wealth_resources","relationship_partnership","health_vitality","family_social","property_mobility","specific_decision_event","inner_life_leisure"]}`
- `#/$defs/readingContract/properties/domains`: `{"items":"child-schema","minItems":1,"type":"array","uniqueItems":true}`
- `#/$defs/readingContract/properties/domains/items`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/readingContract/properties/language`: `{"enum":["vi","en"]}`
- `#/$defs/readingContract/properties/requestType`: `{"enum":["natal","question","cross-method"]}`
- `#/$defs/readingContract/properties/route`: `{"enum":["structure","timing","situation","cross-method"]}`
- `#/$defs/readingContract/properties/schoolProfileId`: `{"enum":["liuyao.school.jingfang-zengshan.v1","bazi.school.ziping-structure.v1","bazi.school.strength-balancing.v1","bazi.school.climate-adjustment.v1","ziwei.school.zhongzhou.v1"]}`
- `#/$defs/readingContract/properties/targetPeriod`: `{"anyOfCount":2}`
- `#/$defs/readingContract/properties/targetPeriod/anyOf`: `{"branchCount":2}`
- `#/$defs/readingContract/properties/targetPeriod/anyOf/0`: `{"$ref":"#/$defs/targetPeriod"}`
- `#/$defs/readingContract/properties/targetPeriod/anyOf/1`: `{"type":"null"}`
- `#/$defs/recommendation`: `{"additionalProperties":false,"properties":["evidenceClaimIds","kind","text"],"required":["kind","text","evidenceClaimIds"],"type":"object"}`
- `#/$defs/recommendation/properties/evidenceClaimIds`: `{"$ref":"#/$defs/claimIdArray"}`
- `#/$defs/recommendation/properties/kind`: `{"enum":["leverage","protect","prepare","avoid","verify"]}`
- `#/$defs/recommendation/properties/text`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/recommendations`: `{"items":"child-schema","oneOfCount":2,"type":"array"}`
- `#/$defs/recommendations/items`: `{"$ref":"#/$defs/recommendation"}`
- `#/$defs/recommendations/oneOf`: `{"branchCount":2}`
- `#/$defs/recommendations/oneOf/0`: `{"maxItems":0}`
- `#/$defs/recommendations/oneOf/1`: `{"allOfCount":5,"maxItems":3,"minItems":3}`
- `#/$defs/recommendations/oneOf/1/allOf`: `{"branchCount":5}`
- `#/$defs/recommendations/oneOf/1/allOf/0`: `{"not":"child-schema"}`
- `#/$defs/recommendations/oneOf/1/allOf/0/not`: `{"contains":"child-schema","minContains":2}`
- `#/$defs/recommendations/oneOf/1/allOf/0/not/contains`: `{"properties":["kind"],"required":["kind"],"type":"object"}`
- `#/$defs/recommendations/oneOf/1/allOf/0/not/contains/properties/kind`: `{"const":"leverage"}`
- `#/$defs/recommendations/oneOf/1/allOf/1`: `{"not":"child-schema"}`
- `#/$defs/recommendations/oneOf/1/allOf/1/not`: `{"contains":"child-schema","minContains":2}`
- `#/$defs/recommendations/oneOf/1/allOf/1/not/contains`: `{"properties":["kind"],"required":["kind"],"type":"object"}`
- `#/$defs/recommendations/oneOf/1/allOf/1/not/contains/properties/kind`: `{"const":"protect"}`
- `#/$defs/recommendations/oneOf/1/allOf/2`: `{"not":"child-schema"}`
- `#/$defs/recommendations/oneOf/1/allOf/2/not`: `{"contains":"child-schema","minContains":2}`
- `#/$defs/recommendations/oneOf/1/allOf/2/not/contains`: `{"properties":["kind"],"required":["kind"],"type":"object"}`
- `#/$defs/recommendations/oneOf/1/allOf/2/not/contains/properties/kind`: `{"const":"prepare"}`
- `#/$defs/recommendations/oneOf/1/allOf/3`: `{"not":"child-schema"}`
- `#/$defs/recommendations/oneOf/1/allOf/3/not`: `{"contains":"child-schema","minContains":2}`
- `#/$defs/recommendations/oneOf/1/allOf/3/not/contains`: `{"properties":["kind"],"required":["kind"],"type":"object"}`
- `#/$defs/recommendations/oneOf/1/allOf/3/not/contains/properties/kind`: `{"const":"avoid"}`
- `#/$defs/recommendations/oneOf/1/allOf/4`: `{"not":"child-schema"}`
- `#/$defs/recommendations/oneOf/1/allOf/4/not`: `{"contains":"child-schema","minContains":2}`
- `#/$defs/recommendations/oneOf/1/allOf/4/not/contains`: `{"properties":["kind"],"required":["kind"],"type":"object"}`
- `#/$defs/recommendations/oneOf/1/allOf/4/not/contains/properties/kind`: `{"const":"verify"}`
- `#/$defs/scenarioBranch`: `{"additionalProperties":false,"properties":["branch","consequence","evidenceClaimIds","mitigation","signals","triggers"],"required":["branch","triggers","signals","consequence","mitigation","evidenceClaimIds"],"type":"object"}`
- `#/$defs/scenarioBranch/properties/branch`: `{"enum":["favorable","base","adverse"]}`
- `#/$defs/scenarioBranch/properties/consequence`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/scenarioBranch/properties/evidenceClaimIds`: `{"$ref":"#/$defs/claimIdArray"}`
- `#/$defs/scenarioBranch/properties/mitigation`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/scenarioBranch/properties/signals`: `{"$ref":"#/$defs/stringArray"}`
- `#/$defs/scenarioBranch/properties/triggers`: `{"$ref":"#/$defs/stringArray"}`
- `#/$defs/stringArray`: `{"items":"child-schema","type":"array"}`
- `#/$defs/stringArray/items`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/targetGranularity`: `{"enum":["long-cycle","annual","monthly","daily","casting-moment"]}`
- `#/$defs/targetPeriod`: `{"$comment":"Requires configured x-inner-lens-target-period AJV extension for date validity, ordering, and single-target equality. Zod remains authoritative outside that validator.","additionalProperties":false,"properties":["end","granularity","start"],"required":["start","end","granularity"],"type":"object","x-inner-lens-target-period":"child-schema"}`
- `#/$defs/targetPeriod/properties/end`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/targetPeriod/properties/granularity`: `{"$ref":"#/$defs/targetGranularity"}`
- `#/$defs/targetPeriod/properties/start`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/$defs/targetPeriod/x-inner-lens-target-period`: `{"version":1}`
- `#/$defs/temporalLayer`: `{"enum":["natal","long-cycle","annual","monthly","daily","casting-moment"]}`
- `#/$defs/timelineEntry`: `{"additionalProperties":false,"properties":["clarity","conditions","evidenceClaimIds","layer","themes","window"],"required":["window","layer","themes","conditions","clarity","evidenceClaimIds"],"type":"object"}`
- `#/$defs/timelineEntry/properties/clarity`: `{"enum":["clear","bounded","broad"]}`
- `#/$defs/timelineEntry/properties/conditions`: `{"$ref":"#/$defs/stringArray"}`
- `#/$defs/timelineEntry/properties/evidenceClaimIds`: `{"$ref":"#/$defs/claimIdArray"}`
- `#/$defs/timelineEntry/properties/layer`: `{"$ref":"#/$defs/temporalLayer"}`
- `#/$defs/timelineEntry/properties/themes`: `{"$ref":"#/$defs/stringArray"}`
- `#/$defs/timelineEntry/properties/window`: `{"$ref":"#/$defs/nonEmptyString"}`
- `#/allOf`: `{"branchCount":1}`
- `#/allOf/0`: `{"oneOfCount":5}`
- `#/allOf/0/oneOf`: `{"branchCount":5}`
- `#/allOf/0/oneOf/0`: `{"properties":["readingContract","schoolProfileIds","system"]}`
- `#/allOf/0/oneOf/0/properties/readingContract`: `{"properties":["schoolProfileId"],"type":"object"}`
- `#/allOf/0/oneOf/0/properties/readingContract/properties/schoolProfileId`: `{"const":"liuyao.school.jingfang-zengshan.v1"}`
- `#/allOf/0/oneOf/0/properties/schoolProfileIds`: `{"const":["liuyao.school.jingfang-zengshan.v1"]}`
- `#/allOf/0/oneOf/0/properties/system`: `{"const":"liuyao"}`
- `#/allOf/0/oneOf/1`: `{"properties":["readingContract","schoolProfileIds","system"]}`
- `#/allOf/0/oneOf/1/properties/readingContract`: `{"properties":["schoolProfileId"],"type":"object"}`
- `#/allOf/0/oneOf/1/properties/readingContract/properties/schoolProfileId`: `{"const":"bazi.school.ziping-structure.v1"}`
- `#/allOf/0/oneOf/1/properties/schoolProfileIds`: `{"const":["bazi.school.ziping-structure.v1"]}`
- `#/allOf/0/oneOf/1/properties/system`: `{"const":"bazi"}`
- `#/allOf/0/oneOf/2`: `{"properties":["readingContract","schoolProfileIds","system"]}`
- `#/allOf/0/oneOf/2/properties/readingContract`: `{"properties":["schoolProfileId"],"type":"object"}`
- `#/allOf/0/oneOf/2/properties/readingContract/properties/schoolProfileId`: `{"const":"bazi.school.strength-balancing.v1"}`
- `#/allOf/0/oneOf/2/properties/schoolProfileIds`: `{"const":["bazi.school.strength-balancing.v1"]}`
- `#/allOf/0/oneOf/2/properties/system`: `{"const":"bazi"}`
- `#/allOf/0/oneOf/3`: `{"properties":["readingContract","schoolProfileIds","system"]}`
- `#/allOf/0/oneOf/3/properties/readingContract`: `{"properties":["schoolProfileId"],"type":"object"}`
- `#/allOf/0/oneOf/3/properties/readingContract/properties/schoolProfileId`: `{"const":"bazi.school.climate-adjustment.v1"}`
- `#/allOf/0/oneOf/3/properties/schoolProfileIds`: `{"const":["bazi.school.climate-adjustment.v1"]}`
- `#/allOf/0/oneOf/3/properties/system`: `{"const":"bazi"}`
- `#/allOf/0/oneOf/4`: `{"properties":["readingContract","schoolProfileIds","system"]}`
- `#/allOf/0/oneOf/4/properties/readingContract`: `{"properties":["schoolProfileId"],"type":"object"}`
- `#/allOf/0/oneOf/4/properties/readingContract/properties/schoolProfileId`: `{"const":"ziwei.school.zhongzhou.v1"}`
- `#/allOf/0/oneOf/4/properties/schoolProfileIds`: `{"const":["ziwei.school.zhongzhou.v1"]}`
- `#/allOf/0/oneOf/4/properties/system`: `{"const":"ziwei"}`
- `#/properties/calculationDigest`: `{"minLength":1,"type":"string"}`
- `#/properties/calculationSchemaVersion`: `{"minLength":1,"type":"string"}`
- `#/properties/domainAnalysis`: `{"items":"child-schema","type":"array"}`
- `#/properties/domainAnalysis/items`: `{"$ref":"#/$defs/materialBlock"}`
- `#/properties/inputConfidence`: `{"enum":["A","B","C","D"]}`
- `#/properties/limitations`: `{"$ref":"#/$defs/nonEmptyStringArray"}`
- `#/properties/readingContract`: `{"$ref":"#/$defs/readingContract"}`
- `#/properties/recommendations`: `{"$ref":"#/$defs/recommendations"}`
- `#/properties/scenarios`: `{"items":"child-schema","type":"array"}`
- `#/properties/scenarios/items`: `{"$ref":"#/$defs/scenarioBranch"}`
- `#/properties/schemaVersion`: `{"const":"inner-lens.interpretation-report.v2"}`
- `#/properties/schoolProfileIds`: `{"items":"child-schema","maxItems":1,"minItems":1,"type":"array","uniqueItems":true}`
- `#/properties/schoolProfileIds/items`: `{"enum":["liuyao.school.jingfang-zengshan.v1","bazi.school.ziping-structure.v1","bazi.school.strength-balancing.v1","bazi.school.climate-adjustment.v1","ziwei.school.zhongzhou.v1"]}`
- `#/properties/structuralDiagnosis`: `{"items":"child-schema","type":"array"}`
- `#/properties/structuralDiagnosis/items`: `{"$ref":"#/$defs/materialBlock"}`
- `#/properties/system`: `{"enum":["liuyao","bazi","ziwei","cross-method"]}`
- `#/properties/timeline`: `{"items":"child-schema","type":"array"}`
- `#/properties/timeline/items`: `{"$ref":"#/$defs/timelineEntry"}`


---

# Historical Inner Lens interpretation report v1

Version 1 is retained only for historical conformance fixtures during migration. Build a v1 fixture from the checked-in schema constraint index below. Obey every path's type, reference, pattern, enum, alternatives, required fields, additional-property rule, cardinality, uniqueness, and conditional. Do not add numeric outcome confidence, probability, likelihood, compatibility, accuracy, or quality scores.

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
