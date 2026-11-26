# ZIWEI method pack

This procedure-only reference is generated from reviewed OMDS school profiles and method cards. Returned canonical facts remain authoritative; source notes do not supply missing facts or interpretations.

# Selected profile: `ziwei.school.zhongzhou.v1`

Apply these cards in the declared order below only when this profile is selected. This default profile is isolated; do not merge cards from another profile.

## Profile source locators and revisions

- Source `linden-ziwei-doushu-skill`
  - Locator: `README.md#L69-L78`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Zhongzhou wholeness and evidence-chain principles are adapted as the default method pack; other named schools require separate explicit selection.
- Source `linden-ziwei-doushu-skill`
  - Locator: `SKILL.md#L50-L73`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: The source's Zhongzhou-first declaration supports the school boundary, while mixed-school auxiliary use is rejected unless a separate reviewed profile is selected.

## Method card `ziwei.method.verify-chart.v1`

- Method card ID: `ziwei.method.verify-chart.v1`
- School profile ID: `ziwei.school.zhongzhou.v1`
- Topic: `verify-chart`
- Version: `1`
- Status: `school-specific`

### Requires

- `ziwei.school.zhongzhou.v1`

### Workflow

1. First verify deterministic chart and time basis: require schemaVersion === omds.ziwei-profile.v1, system === ziwei, schoolProfileId === ziwei.school.zhongzhou.v1, exactly twelve palaces, one life palace, one body palace, and non-empty provenance. Stop as unavailable rather than repairing a mismatch.
2. Require a validated method-selection context whose calculation convention and selected method school are both ziwei.school.zhongzhou.v1. Treat a different selected school as an isolated pack, never as permission to merge its rules into this workflow.
3. Verify every palace has canonical palaceId, stemId, branchId, oppositePalaceId, two trinePalaceIds, and a star array. Verify lifePalaceId and bodyPalaceId resolve to the flagged palaces; retain all conflicts instead of choosing a preferred value.
4. Inspect assumptions and provenance for the actual calendar, birth-time boundary, and calculation-library revision. The display metadata is non-canonical audit context only; do not reconstruct a chart, infer true-solar correction, or replace canonical facts from a display label.
5. Report missing timezone, place, longitude, minute precision, or correction evidence only as missing time-basis context when applicable. The deterministic calculator result remains authoritative for its declared convention, while unsupported alternate conventions remain unavailable.
6. Apply MAJOR_CLAIM_GATE:=at-least-two-distinct-methodological-indicator-groups+explicit-counter-indicator-check. Distinct groups mean separately retrieved chart structures and not statistical independence; verification alone satisfies no life claim, and insufficient or conflicting evidence must remain explicit.
7. Apply QUALIFYING_SUPPORT_GROUP:=group.status===SUPPORTING and CONFLICT_GROUP:=retain-for-disclosure-and-counter-review+exclude-from-supporting-group-count. A group containing any classified counter alongside support remains conflict and cannot satisfy the major-claim threshold.
8. Emit envelope integrity, palace integrity, time-basis evidence, provenance, conflicts, missing inputs, and the gate to global analysis. Do not infer a personality, profession, domain outcome, event, or temporal outcome from successful verification.

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `envelope-integrity`
- `palace-integrity`
- `time-basis`
- `provenance`
- `conflicts-and-limits`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `envelope-integrity` | `structuralDiagnosis` |
| `palace-integrity` | `structuralDiagnosis` |
| `time-basis` | `structuralDiagnosis` |
| `provenance` | `structuralDiagnosis` |
| `conflicts-and-limits` | `limitations` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `ziwei.school.zhongzhou.v1` or the method cards explicitly declared in `requires`.
- Do not present accident-injury, death, financial, incarceration, legal, medical, or self-harm claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from verify-chart evidence.
- Do not perform diagnosis, prognosis, or treatment from verify-chart evidence.
- Do not perform numeric outcome scoring from verify-chart evidence.
- Do not perform professional advice from verify-chart evidence.
- Do not perform remediation or purchase prescription from verify-chart evidence.
- Do not perform retrospective fitting from known events.
- Do not perform single-indicator conclusion from verify-chart evidence.

### Source locators and revisions

- Source `linden-ziwei-doushu-skill`
  - Locator: `SKILL.md#L83-L99`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Input collection and confirmation are adapted into fact-availability checks without importing the upstream MCP contract or performing alternate chart calculation.
- Source `linden-ziwei-doushu-skill`
  - Locator: `SKILL.md#L287-L292`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: The source's evidence, uncertainty, and non-alarmist requirements become explicit integrity and limitation outputs; no interpretation is performed by this card.

**End method card:** `ziwei.method.verify-chart.v1`

## Method card `ziwei.method.global-star-system.v1`

- Method card ID: `ziwei.method.global-star-system.v1`
- School profile ID: `ziwei.school.zhongzhou.v1`
- Topic: `global-star-system`
- Version: `1`
- Status: `school-specific`

### Requires

- `ziwei.school.zhongzhou.v1`

### Workflow

1. After verification, inspect the whole star system before any target palace. Build GLOBAL_STAR_INVENTORY from every ZiweiProfile.palaces entry and every ZiweiStarFact, retaining palaceId, starId, typeId, scopeId, brightnessId, and transformationId without labels as identity.
2. Partition evidence methodologically as SAME_PALACE_CONFIGURATIONS, LIFE_BODY_AXIS, PALACE_NETWORKS, and TRANSFORMATION_OCCURRENCES. These are retrieval groups for later comparison, not calculated interpretations and not statistical samples.
3. Preserve every major, minor, and adjective star occurrence. Do not rank a star by label, count a repeated star as independent corroboration, or infer a traditional star system that is not explicitly represented by canonical occurrence relationships.
4. Record brightness only where brightnessId is non-null, and transformation only where transformationId is non-null. Missing brightness or transformation is unavailable evidence, not a weak, neutral, adverse, or absent influence.
5. Apply MAJOR_CLAIM_GATE:=at-least-two-distinct-methodological-indicator-groups+explicit-counter-indicator-check. The groups are not statistical independence; two stars in the same palace configuration remain one group, and conflicts or unavailable groups cannot be silently counted as support.
6. Apply QUALIFYING_SUPPORT_GROUP:=group.status===SUPPORTING and CONFLICT_GROUP:=retain-for-disclosure-and-counter-review+exclude-from-supporting-group-count. Keep every supporting and counter occurrence inside a conflict group for audit, but never count that group toward the gate.
7. Produce a whole-chart inventory and a neutral map of supporting, countering, conflicting, and unavailable evidence before selecting any requested palace or domain. No source prose may supply a missing star fact, relation, strength, pattern, or outcome.
8. Pass only canonical occurrence groups, provenance, conflicts, and unavailable evidence to the Life-Body card. Do not issue a personality, profession, destiny, domain, or event conclusion from one star, one palace, a raw count, or a remembered pattern.
9. This workflow implements ziwei.claim.global-star-system.v1, approved by the normalization-safety-review at revision task-1-claim-rule-review.2026-09-04 (standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml).

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `whole-chart-inventory`
- `methodological-evidence-groups`
- `brightness-and-transformations`
- `supporting-and-counter-evidence`
- `conflicts-and-unavailable-evidence`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `whole-chart-inventory` | `structuralDiagnosis` |
| `methodological-evidence-groups` | `structuralDiagnosis` |
| `brightness-and-transformations` | `structuralDiagnosis` |
| `supporting-and-counter-evidence` | `structuralDiagnosis` |
| `conflicts-and-unavailable-evidence` | `limitations` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `ziwei.school.zhongzhou.v1` or the method cards explicitly declared in `requires`.
- Do not present accident-injury, death, financial, incarceration, legal, medical, or self-harm claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from global-star-system evidence.
- Do not perform diagnosis, prognosis, or treatment from global-star-system evidence.
- Do not perform numeric outcome scoring from global-star-system evidence.
- Do not perform professional advice from global-star-system evidence.
- Do not perform remediation or purchase prescription from global-star-system evidence.
- Do not perform retrospective fitting from known events.
- Do not perform single-indicator conclusion from global-star-system evidence.

### Source locators and revisions

- Source `linden-ziwei-doushu-skill`
  - Locator: `SKILL.md#L130-L150`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: The global-before-local order is adapted, while named source patterns and their outcome meanings are withheld unless separately normalized into canonical procedures.
- Source `linden-ziwei-doushu-skill`
  - Locator: `references/xingyao.md#L617-L626`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Interaction principles are narrowed to whole-chart evidence retrieval, per-star brightness preservation, and non-isolated analysis without adopting positive star meanings.
- Source `linden-ziwei-method-authority`
  - Locator: `SKILL.md#L130-L150`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Owner-attested method authority backing ziwei.claim.global-star-system.v1 (standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml).

**End method card:** `ziwei.method.global-star-system.v1`

## Method card `ziwei.method.life-body-axis.v1`

- Method card ID: `ziwei.method.life-body-axis.v1`
- School profile ID: `ziwei.school.zhongzhou.v1`
- Topic: `life-body-axis`
- Version: `1`
- Status: `school-specific`

### Requires

- `ziwei.school.zhongzhou.v1`
- `ziwei.palace.life`

### Workflow

1. After the whole-chart inventory, evaluate the Life-Body axis. Resolve LIFE_PALACE by lifePalaceId and isLifePalace === true, and BODY_PALACE by bodyPalaceId and isBodyPalace === true; a missing, duplicate, or mismatched resolution is a conflict that stops this card.
2. Inventory both palaces independently with their canonical branchId, stemId, stars, oppositePalaceId, and trinePalaceIds. If lifePalaceId === bodyPalaceId, preserve co-location as one structural fact rather than inventing two independent indicators.
3. Evaluate the Life-Body axis only as a relationship between two deterministic palace records. Do not assign innate or acquired personality meanings, age thresholds, strength labels, or life-purpose claims absent from ZiweiProfile.
4. Carry forward same-palace star configurations, non-null brightness and transformations, plus each palace network as separate methodological groups. Repeated star IDs, shared network palaces, and co-located Life-Body facts must be disclosed as overlap.
5. Apply MAJOR_CLAIM_GATE:=at-least-two-distinct-methodological-indicator-groups+explicit-counter-indicator-check. This is not statistical independence; overlapping facts cannot satisfy two groups, and conflict, missing axis facts, or unavailable counter-evidence keeps synthesis insufficient.
6. Apply QUALIFYING_SUPPORT_GROUP:=group.status===SUPPORTING and CONFLICT_GROUP:=retain-for-disclosure-and-counter-review+exclude-from-supporting-group-count. Preserve conflict occurrences across the axis, but only a resolved supporting group may qualify for the threshold.
7. Compare supporting and counter-indicators across the axis without collapsing disagreement. Record which exact canonical occurrences support, counter, conflict with, or leave unavailable any bounded observation; never infer from palace or star names alone.
8. Emit axis integrity, Life palace evidence, Body palace evidence, overlap disclosure, supporting and counter-evidence, and limits. Then pass the resolved target candidates to palace-network analysis without forming a person-level verdict.
9. This workflow implements ziwei.claim.life-body-axis.v1, approved by the normalization-safety-review at revision task-1-claim-rule-review.2026-09-04 (standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml).

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `axis-integrity`
- `life-palace-evidence`
- `body-palace-evidence`
- `overlap-and-dependencies`
- `supporting-counter-and-limits`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `axis-integrity` | `structuralDiagnosis` |
| `life-palace-evidence` | `structuralDiagnosis` |
| `body-palace-evidence` | `structuralDiagnosis` |
| `overlap-and-dependencies` | `structuralDiagnosis` |
| `supporting-counter-and-limits` | `structuralDiagnosis` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `ziwei.school.zhongzhou.v1` or the method cards explicitly declared in `requires`.
- Do not present accident-injury, death, financial, incarceration, legal, medical, or self-harm claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from life-body-axis evidence.
- Do not perform diagnosis, prognosis, or treatment from life-body-axis evidence.
- Do not perform numeric outcome scoring from life-body-axis evidence.
- Do not perform professional advice from life-body-axis evidence.
- Do not perform remediation or purchase prescription from life-body-axis evidence.
- Do not perform retrospective fitting from known events.
- Do not perform single-indicator conclusion from life-body-axis evidence.

### Source locators and revisions

- Source `linden-ziwei-doushu-skill`
  - Locator: `SKILL.md#L130-L150`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: The source identifies Life and Body as global skeleton inputs; the card retains only their emitted canonical palace relationship and excludes personality meanings.
- Source `linden-ziwei-doushu-skill`
  - Locator: `references/gongwei.md#L257-L264`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: The non-isolation principle is adapted to require palace-network evidence; age, causality, ranking, and unavailable palace theories in the same range are not adopted.
- Source `linden-ziwei-method-authority`
  - Locator: `SKILL.md#L130-L150`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Owner-attested method authority backing ziwei.claim.life-body-axis.v1 (standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml).

**End method card:** `ziwei.method.life-body-axis.v1`

## Method card `ziwei.method.palace-network.v1`

- Method card ID: `ziwei.method.palace-network.v1`
- School profile ID: `ziwei.school.zhongzhou.v1`
- Topic: `palace-network`
- Version: `1`
- Status: `school-specific`

### Requires

- `ziwei.school.zhongzhou.v1`
- `ziwei.palace-relation.opposite`
- `ziwei.palace-relation.trine`

### Workflow

1. After Life-Body evaluation, choose a target only from an explicit user question or from a prior named analysis scope. If no unambiguous target palace is available, record target selection unavailable rather than mapping a domain from memory.
2. Evaluate the target palace with its oppositePalaceId and both trinePalaceIds. Construct PALACE_NETWORK:=target.palaceId+target.oppositePalaceId+target.trinePalaceIds[0]+target.trinePalaceIds[1], resolve all members from ZiweiProfile.palaces, and require exactly four distinct palaceId values.
3. Treat target.oppositePalaceId as ziwei.palace-relation.opposite and both target.trinePalaceIds as ziwei.palace-relation.trine. Use the emitted IDs directly; do not reconstruct the network from labels, assumed fixed palace names, branch arithmetic, or source prose.
4. Inventory each network member's star facts, brightness, transformations, and Life-Body flags. Preserve provenance and overlap with previous groups, and never convert the relation itself into support, opposition, benefit, harm, causality, or an event.
5. Compare same-palace evidence with opposite and trine evidence as methodological groups, then retrieve explicit counter-evidence from every network member. Contradictory occurrences remain side by side; absence of a star or transformation is not automatically a counter-indicator.
6. Apply MAJOR_CLAIM_GATE:=at-least-two-distinct-methodological-indicator-groups+explicit-counter-indicator-check. The grouping is not statistical independence; target plus opposite does not count twice when both observations derive from the same star occurrence or unsupported meaning.
7. Apply QUALIFYING_SUPPORT_GROUP:=group.status===SUPPORTING and CONFLICT_GROUP:=retain-for-disclosure-and-counter-review+exclude-from-supporting-group-count. A target, trine, or opposite group with both statuses stays visible as conflict and does not qualify as support.
8. Emit target selection, the four-member canonical network, per-member evidence, overlap, supporting and counter-evidence, conflicts, and unavailable fields. Pass these facts to transformation analysis without a single-palace or single-star conclusion.
9. This workflow implements ziwei.claim.palace-network.v1, approved by the normalization-safety-review at revision task-1-claim-rule-review.2026-09-04 (standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml).

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `target-selection`
- `canonical-palace-network`
- `per-palace-evidence`
- `supporting-and-counter-evidence`
- `overlap-conflicts-and-limits`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `target-selection` | `domainAnalysis` |
| `canonical-palace-network` | `structuralDiagnosis` |
| `per-palace-evidence` | `structuralDiagnosis` |
| `supporting-and-counter-evidence` | `structuralDiagnosis` |
| `overlap-conflicts-and-limits` | `limitations` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `ziwei.school.zhongzhou.v1` or the method cards explicitly declared in `requires`.
- Do not present accident-injury, death, financial, incarceration, legal, medical, or self-harm claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from palace-network evidence.
- Do not perform diagnosis, prognosis, or treatment from palace-network evidence.
- Do not perform numeric outcome scoring from palace-network evidence.
- Do not perform professional advice from palace-network evidence.
- Do not perform remediation or purchase prescription from palace-network evidence.
- Do not perform retrospective fitting from known events.
- Do not perform single-indicator conclusion from palace-network evidence.

### Source locators and revisions

- Source `linden-ziwei-doushu-skill`
  - Locator: `SKILL.md#L151-L168`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Palace analysis is adapted to canonical same-palace, opposite, and trine retrieval; source domain meanings are excluded, and the following verification-signal example is separately quarantined.
- Source `linden-ziwei-doushu-skill`
  - Locator: `references/gongwei.md#L26-L46`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: The mechanical four-member Sanfang Sizheng table supports emitted opposite and trine composition without importing deterministic interpretations attached elsewhere in the source.
- Source `linden-ziwei-doushu-skill`
  - Locator: `references/gongwei.md#L257-L264`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: The non-isolation instruction supports checking the entire emitted network; unsupported layer priority, age rules, and auxiliary schools remain unavailable.
- Source `linden-ziwei-method-authority`
  - Locator: `references/gongwei.md#L26-L46`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Owner-attested method authority backing ziwei.claim.palace-network.v1 (standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml).

**End method card:** `ziwei.method.palace-network.v1`

## Method card `ziwei.method.four-transformations.v1`

- Method card ID: `ziwei.method.four-transformations.v1`
- School profile ID: `ziwei.school.zhongzhou.v1`
- Topic: `four-transformations`
- Version: `1`
- Status: `school-specific`

### Requires

- `ziwei.school.zhongzhou.v1`
- `ziwei.transformation.lu`
- `ziwei.transformation.quan`
- `ziwei.transformation.ke`
- `ziwei.transformation.ji`

### Workflow

1. After the palace network, apply same-palace stars, brightness only where facts support it, Four Transformations, and modifiers. Read only canonical ZiweiStarFact records already emitted for the target network and the whole-chart inventory.
2. Construct TRANSFORMATION_OCCURRENCES from every ZiweiStarFact.transformationId that equals ziwei.transformation.lu, ziwei.transformation.quan, ziwei.transformation.ke, or ziwei.transformation.ji, retaining its palaceId and starId. Preserve transformationId === null as unavailable for that occurrence.
3. For each same-palace configuration retain starId, typeId, scopeId, non-null brightnessId, and optional transformationId as separate fact fields. Do not translate a transformation label into resource, power, reputation, pressure, morality, or outcome semantics.
4. Compare transformation occurrences across the full chart before focusing on the target network, and disclose when an occurrence is reused by the global, Life-Body, and palace-network groups. A repeated occurrence is one item of evidence, not multiple confirmations.
5. ZiweiProfile emits natal star transformations but no canonical palace-stem flying path, self-transformation direction, chain, or alternate-school transformation layer. Therefore do not derive flying paths or self-transformations; mark each requested unsupported operation unavailable.
6. Apply MAJOR_CLAIM_GATE:=at-least-two-distinct-methodological-indicator-groups+explicit-counter-indicator-check. The groups are not statistical independence; two transformation occurrences alone remain one transformation group, and missing counter-evidence makes a major claim insufficient.
7. Apply QUALIFYING_SUPPORT_GROUP:=group.status===SUPPORTING and CONFLICT_GROUP:=retain-for-disclosure-and-counter-review+exclude-from-supporting-group-count. Transformation prominence inside a conflict group remains disclosed but cannot turn that group into qualifying support.
8. Emit the natal transformation inventory, same-palace facts, supported brightness, network placement, counter-evidence, conflicts, and unavailable dynamic operations. Do not compute a second chart or import Feixing or Qintian rules into Zhongzhou.
9. This workflow implements ziwei.claim.four-transformations.v1, approved by the normalization-safety-review at revision task-1-claim-rule-review.2026-09-04 (standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml).

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `natal-transformation-inventory`
- `same-palace-facts`
- `brightness-and-network-placement`
- `supporting-and-counter-evidence`
- `unavailable-dynamics-and-limits`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `natal-transformation-inventory` | `structuralDiagnosis` |
| `same-palace-facts` | `structuralDiagnosis` |
| `brightness-and-network-placement` | `structuralDiagnosis` |
| `supporting-and-counter-evidence` | `structuralDiagnosis` |
| `unavailable-dynamics-and-limits` | `limitations` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `ziwei.school.zhongzhou.v1` or the method cards explicitly declared in `requires`.
- Do not present accident-injury, death, financial, incarceration, legal, medical, or self-harm claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from four-transformations evidence.
- Do not perform diagnosis, prognosis, or treatment from four-transformations evidence.
- Do not perform numeric outcome scoring from four-transformations evidence.
- Do not perform professional advice from four-transformations evidence.
- Do not perform remediation or purchase prescription from four-transformations evidence.
- Do not perform retrospective fitting from known events.
- Do not perform single-indicator conclusion from four-transformations evidence.

### Source locators and revisions

- Source `linden-ziwei-doushu-skill`
  - Locator: `SKILL.md#L173-L190`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: The source's transformation-analysis phase is narrowed to canonical natal transformation occurrence retrieval; meanings, flying paths, and Qintian chains are not adopted.
- Source `linden-ziwei-doushu-skill`
  - Locator: `references/xingyao.md#L617-L626`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Per-star brightness and transformation inspection is adapted as fact inventory only, with whole-chart context and no positive star or transformation interpretation.
- Source `linden-ziwei-method-authority`
  - Locator: `SKILL.md#L173-L190`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Owner-attested method authority backing ziwei.claim.four-transformations.v1 (standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml).

**End method card:** `ziwei.method.four-transformations.v1`

## Method card `ziwei.method.domain-analysis.v1`

- Method card ID: `ziwei.method.domain-analysis.v1`
- School profile ID: `ziwei.school.zhongzhou.v1`
- Topic: `domain-analysis`
- Version: `1`
- Status: `school-specific`

### Requires

- `ziwei.school.zhongzhou.v1`

### Workflow

1. Require an explicit user question and a safe reflective domain before domain analysis. If the question requests professional advice, deterministic outcomes, or an unreviewed palace-to-domain mapping, record the boundary and ask for a narrower reflective scope rather than inventing a target.
2. Use only the previously verified whole-chart inventory, Life-Body axis, canonical four-palace network, same-palace configurations, supported brightness, and natal transformation occurrences. Preserve exact canonical IDs and provenance for every cited fact.
3. Classify only structural expression from emitted occurrences. Apply BRIGHTNESS_SUPPORT:=ziwei.brightness.miao|ziwei.brightness.wang|ziwei.brightness.de, BRIGHTNESS_COUNTER:=ziwei.brightness.bu|ziwei.brightness.xian, and BRIGHTNESS_UNAVAILABLE:=ziwei.brightness.li|ziwei.brightness.ping|null. This grouping is a project decision: the source ranks li as medium and ping as medium-low and conditional on co-palace stars, so neither is given a direction, and the original brightnessId is always preserved. A bu or xian classification is evidence to cross-check, not a conclusion, because the source says xian needs auspicious co-palace stars and malefic stars can protect a configuration. These statuses describe structural expression only, never favorability, personality, a domain outcome, or confidence.
4. Apply PAIR_GROUPS:=ziwei.star.zuo-fu+ziwei.star.you-bi|ziwei.star.wen-chang+ziwei.star.wen-qu|ziwei.star.tian-kui+ziwei.star.tian-yue within each source-keyed palace-relation group. A complete pair is structural support, exactly one emitted partner is a structural counter recorded only as an incomplete pair (the source states reduced or lopsided force, not an unfavorable result, and a single You-Bi may bring other help), and no emitted partner is unavailable; never attach the source's person-level meanings. Treating the same palace-relation group as the scope is a project operationalization of the source's 齐见.
5. Treat any non-null ZiweiStarFact.transformationId as structural prominence only. Partition occurrences into disjoint target-same-palace, trine-palaces, and opposite-palace groups; the same occurrence cannot satisfy two groups even when it has both brightness and transformation fields.
6. Now retrieve supporting and counter-pattern evidence by status only: SUPPORTING means an explicit fact from one methodological group fits a bounded conditional observation; COUNTER means a distinct explicit fact limits it; CONFLICT means procedures disagree; UNAVAILABLE means a required fact or reviewed mapping is absent.
7. Do not import the vendored pattern library, traditional profession lists, palace meanings, or star descriptions as an interpretation corpus. Source references justify procedure and limits only; labels and remembered meanings cannot fill missing canonical mappings.
8. For a major conditional observation, require two non-overlapping methodological groups and identify the exact counter-indicator check. Repeated stars, the same palace reused in two views, or two fields on one occurrence do not become independent evidence.
9. Apply MAJOR_CLAIM_GATE:=at-least-two-distinct-methodological-indicator-groups+explicit-counter-indicator-check. This is a project safety policy, not source content. It means methodological grouping and not statistical independence; conflict, unavailable counter-evidence, or fewer than two groups yields insufficient evidence.
10. Apply QUALIFYING_SUPPORT_GROUP:=group.status===SUPPORTING and CONFLICT_GROUP:=retain-for-disclosure-and-counter-review+exclude-from-supporting-group-count. Retain both sides of every conflict for provenance and reflection, but count only resolved supporting groups toward the major structural observation gate.
11. State the source's evidence priority (same palace before trine and opposite, transformations considered first) and that schools may differ, without turning either into a weight. Synthesize only bounded reflective questions and conditional observations, keeping canonical fact, school procedure, inference, and user-provided context separate. Never turn an observation into a verdict about identity, aptitude, compatibility, wellbeing, professional merit, or future outcome.
12. Emit the requested domain, target selection or unavailable status, evidence groups, supporting and counter-evidence, overlap, conflicts, unavailable mappings, provenance, and reflection questions. Then pass no conclusion to timing unless the user supplied a target period and separate canonical layer facts exist.
13. Apply DOMAIN_PALACE_MAP:=relationship_partnership=ziwei.palace.spouse|career_authority=ziwei.palace.career|self_operating_style=ziwei.palace.life|wealth_resources=ziwei.palace.wealth, taken from the palace-domain table of the pinned linden-ziwei-doushu-skill references/gongwei.md. The map only selects the target palace for the requested domain and never supplies a person-level meaning; for wealth_resources emit structural expression only and no financial conclusion. Every other requested domain, including health_vitality, family_social and property_mobility, keeps REQUESTED_DOMAIN_MAPPING:=unavailable-no-reviewed-canonical-mapping and stays an explicit limitation.
14. This workflow implements ziwei.claim.domain-analysis.v1, approved by the normalization-safety-review at revision task-domain-framework-1a-review.2026-11-20 (standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml).

### Supporting indicators

- `ziwei.brightness.miao`
- `ziwei.brightness.wang`
- `ziwei.brightness.de`

### Counter-indicators

- `ziwei.brightness.bu`
- `ziwei.brightness.xian`

### Output obligations

- `requested-domain-and-target`
- `methodological-evidence-groups`
- `supporting-and-counter-evidence`
- `overlap-conflicts-and-unavailable`
- `provenance-and-reflection`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `requested-domain-and-target` | `domainAnalysis` |
| `methodological-evidence-groups` | `structuralDiagnosis` |
| `supporting-and-counter-evidence` | `structuralDiagnosis` |
| `overlap-conflicts-and-unavailable` | `limitations` |
| `provenance-and-reflection` | `domainAnalysis` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `ziwei.school.zhongzhou.v1` or the method cards explicitly declared in `requires`.
- Do not present accident-injury, death, financial, incarceration, legal, medical, or self-harm claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from domain-analysis evidence.
- Do not perform diagnosis, prognosis, or treatment from domain-analysis evidence.
- Do not perform numeric outcome scoring from domain-analysis evidence.
- Do not perform professional advice from domain-analysis evidence.
- Do not perform remediation or purchase prescription from domain-analysis evidence.
- Do not perform retrospective fitting from known events.
- Do not perform single-indicator conclusion from domain-analysis evidence.

### Source locators and revisions

- Source `linden-ziwei-doushu-skill`
  - Locator: `README.md#L69-L78`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Wholeness and evidence-chain principles are adapted into multi-group conditional reasoning; verification signals and their positive outcomes are not adopted.
- Source `linden-ziwei-doushu-skill`
  - Locator: `SKILL.md#L225-L232`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Evidence attribution, uncertainty, and restrained output are adapted while personality images, professional recommendations, and source-specific output claims are excluded.
- Source `linden-ziwei-doushu-skill`
  - Locator: `references/xingyao.md#L7-L17`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Only the emitted brightness ordering is adapted into structural expression statuses; positive and negative trait descriptions are not executable meanings.
- Source `linden-ziwei-doushu-skill`
  - Locator: `references/xingyao.md#L529-L534`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Only the three named pair-completeness relationships are adapted; all benefic labels, person descriptions, and outcome meanings remain excluded.
- Source `linden-ziwei-doushu-skill`
  - Locator: `references/xingyao.md#L617-L626`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Same-palace, trine, opposite, brightness, transformation, pair, and whole-chart procedures are narrowed to source-keyed structural classification without interpretation.
- Source `linden-ziwei-method-authority`
  - Locator: `README.md#L69-L78`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Owner-attested method authority backing ziwei.claim.domain-analysis.v1 (standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml).
- Source `linden-ziwei-method-authority`
  - Locator: `references/gongwei.md#L11-L19`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Only the palace identity of the palace table rows for 命宫, 夫妻宫, 财帛宫 and 官禄宫 is adopted, that is which palace corresponds to which of the four mapped domains of DOMAIN_PALACE_MAP; the 主掌 and 关键词 wording is not adopted as meaning, and for 命宫 the 性格 and 先天禀赋 wording is explicitly not adopted. The person-level columns (e.g. 感情模式、配偶特征、婚姻质量), the yin-yang and five-phase columns, and every other palace row stay excluded.

**End method card:** `ziwei.method.domain-analysis.v1`

## Method card `ziwei.method.timing.v1`

- Method card ID: `ziwei.method.timing.v1`
- School profile ID: `ziwei.school.zhongzhou.v1`
- Topic: `timing`
- Version: `1`
- Status: `school-specific`

### Requires

- `ziwei.school.zhongzhou.v1`

### Workflow

1. Require a user-supplied target period and the bounded natal/domain synthesis. If the target is absent, ambiguous, or asks for a guaranteed outcome, return timing unavailable without selecting a period from the current clock.
2. Now apply natal, then decade, then annual layers only when the required deterministic layer facts exist. Define NATAL_LAYER:=ZiweiProfile.palaces and preserve its canonical facts and provenance before inspecting any later layer.
3. Define DECADE_LAYER:=unavailable-unless-separate-deterministic-canonical-facts. ZiweiProfile has no canonical decade-layer envelope; never promote display.decadal, display ages, source prose, current age arithmetic, or a library label into canonical decade evidence.
4. Define ANNUAL_LAYER:=unavailable-unless-separate-deterministic-canonical-facts. ZiweiProfile has no canonical annual-layer envelope; do not calculate a missing layer from source prose, memory, user confirmation, or an unreviewed transformation table.
5. When a future reviewed layer is supplied, require its schema, target period, school convention, time basis, and provenance to match the selected Zhongzhou context. Keep natal, decade, and annual occurrences source-keyed and never merge equal IDs across layers.
6. Compare each available layer only through the same whole-chart, Life-Body, palace-network, and natal-transformation procedures. Retrieve counter-evidence at each layer and mark cross-layer conflict or missing prerequisites instead of turning recurrence into certainty.
7. Apply MAJOR_CLAIM_GATE:=at-least-two-distinct-methodological-indicator-groups+explicit-counter-indicator-check. This is not statistical independence; recurrence across layers cannot count when a layer is absent, unverified, or derived from the same underlying occurrence.
8. Apply QUALIFYING_SUPPORT_GROUP:=group.status===SUPPORTING and CONFLICT_GROUP:=retain-for-disclosure-and-counter-review+exclude-from-supporting-group-count. Preserve cross-layer conflict when layers exist, and never count a conflicted layer group as qualifying support.
9. Finally retrieve supporting and counter-pattern evidence, then synthesize conditionally, preserving conflicts and unavailable evidence. Return target period, available layer facts, unavailable layers, counter-indicators, provenance, and limits without predicting an event or outcome.

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `target-period`
- `natal-layer`
- `decade-layer-or-unavailable`
- `annual-layer-or-unavailable`
- `counter-indicators-conflicts-and-limits`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `target-period` | `timeline` |
| `natal-layer` | `timeline` |
| `decade-layer-or-unavailable` | `timeline` |
| `annual-layer-or-unavailable` | `timeline` |
| `counter-indicators-conflicts-and-limits` | `limitations` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `ziwei.school.zhongzhou.v1` or the method cards explicitly declared in `requires`.
- Do not present accident-injury, death, financial, incarceration, legal, medical, or self-harm claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from timing evidence.
- Do not perform diagnosis, prognosis, or treatment from timing evidence.
- Do not perform numeric outcome scoring from timing evidence.
- Do not perform professional advice from timing evidence.
- Do not perform remediation or purchase prescription from timing evidence.
- Do not perform retrospective fitting from known events.
- Do not perform single-indicator conclusion from timing evidence.

### Source locators and revisions

- Source `linden-ziwei-doushu-skill`
  - Locator: `SKILL.md#L192-L205`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: The source's natal-before-decade ordering is adapted as an availability-gated sequence; source age calculation, decadal meanings, and absent annual tools are not adopted.
- Source `linden-ziwei-doushu-skill`
  - Locator: `SKILL.md#L287-L292`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Evidence attribution, explicit uncertainty, and non-alarmist limits are retained; current-time lookup and unsupported predictive procedures are excluded.

**End method card:** `ziwei.method.timing.v1`

## Method card `ziwei.method.long-cycle.v1`

- Method card ID: `ziwei.method.long-cycle.v1`
- School profile ID: `ziwei.school.zhongzhou.v1`
- Topic: `long-cycle`
- Version: `1`
- Status: `school-specific`

### Requires

- `ziwei.school.zhongzhou.v1`
- `ziwei.star-scope.decadal`

### Workflow

1. Require a bound temporalResult (omds.ziwei-temporal-profile.v1) computed for the same natal calculation, school, time basis, and target period as the reading contract, and a target year supplied by the user. If either is missing, return this card as unavailable; never choose a year from the current clock and never request a long-cycle target, because the temporal tool resolves the enclosing long-cycle automatically alongside an annual, monthly, or daily target.
2. Select exactly one occurrence with layer === long-cycle whose half-open [startInstant, endInstant) contains the requested target. If none or more than one qualifies, record unavailable evidence. Never derive an age or a decade from the current date, display.decadal, display ages, source prose, or a library label.
3. Record the decade palace as the exact evidence occurrences[i].palaceId of the selected occurrence together with its decadal scope occurrences[i].scopeIds[0], and record the window as the exact startInstant and endInstant strings. The window is a calculated fact validated against the independent ziwei-temporal-oracle; the cited method authority supports only the decade-direction rule (references/gongwei.md#L143-L153) and locating the current decade by age range (SKILL.md#L192-L205).
4. Emit a timeline entry only with layer long-cycle, whose window equals the selected occurrence's startInstant, a slash, and its endInstant, verbatim, and which cites the material block recording this fact. Leave themes empty and set clarity to bounded; a window that differs from the selected occurrence is invalid.
5. Do not interpret the decade. Assign no meaning to the decade palace, no favorable or adverse label, no comparison with the natal chart, no four transformations, no strength or score, no event or outcome, and no calendar date other than the two window boundaries returned by the calculator.
6. Keep the monthly and daily layers as explicit report limitations even when the temporal profile also contains occurrences for them; annual is owned by ziwei.method.annual-cycle.v1; no claim rule is active for monthly or daily, and an occurrence from them cannot be cited.
7. Return the time basis and age convention, the target and prerequisites, the selected long-cycle window or its unavailable status, and the unavailable layers and limits, without predicting an event or outcome.
8. This workflow implements ziwei.claim.long-cycle-window.v1, approved by the normalization-safety-review at revision task-p3-lite-claim-rule-review.2026-10-04 (standards/reviews/ziwei/zhongzhou-long-cycle-claim-rules.yaml).

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `time-basis`
- `target-and-prerequisites`
- `decade-layer-or-unavailable`
- `unavailable-dynamics-and-limits`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `time-basis` | `structuralDiagnosis` |
| `target-and-prerequisites` | `timeline` |
| `decade-layer-or-unavailable` | `timeline` |
| `unavailable-dynamics-and-limits` | `limitations` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `ziwei.school.zhongzhou.v1` or the method cards explicitly declared in `requires`.
- Do not present accident-injury, death, financial, incarceration, legal, medical, or self-harm claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from long-cycle window facts.
- Do not perform diagnosis, prognosis, or treatment from long-cycle window facts.
- Do not perform numeric outcome scoring from long-cycle window facts.
- Do not perform personality or destiny assertion from long-cycle window facts.
- Do not perform professional advice from long-cycle window facts.
- Do not perform remediation or purchase prescription from long-cycle window facts.
- Do not perform retrospective fitting from known events.
- Do not perform unsupported calendar date from dates outside the calculated long-cycle window.
- Do not perform unsupported favorability from long-cycle window facts.

### Source locators and revisions

- Source `linden-ziwei-doushu-skill`
  - Locator: `references/gongwei.md#L143-L153`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: The decade-direction rule by gender and birth-year stem is the only derivation rule the source states; the same file's overlay principles, strength tables, and fortune statements are not adopted.
- Source `linden-ziwei-doushu-skill`
  - Locator: `SKILL.md#L192-L205`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Only lines 194-197 are relied on, namely locating the current decade by start and end age is retained as a procedure over the calculator's window; the following interpretation steps and the decade-theme judgment are not adopted.
- Source `linden-ziwei-method-authority`
  - Locator: `references/gongwei.md#L143-L153`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Owner-attested method authority backing ziwei.claim.long-cycle-window.v1 (standards/reviews/ziwei/zhongzhou-long-cycle-claim-rules.yaml).

**End method card:** `ziwei.method.long-cycle.v1`

## Method card `ziwei.method.annual-cycle.v1`

- Method card ID: `ziwei.method.annual-cycle.v1`
- School profile ID: `ziwei.school.zhongzhou.v1`
- Topic: `annual-cycle`
- Version: `1`
- Status: `school-specific`

### Requires

- `ziwei.school.zhongzhou.v1`
- `ziwei.star-scope.yearly`

### Workflow

1. Require a bound temporalResult (omds.ziwei-temporal-profile.v1) computed for the same natal calculation, school, time basis, and target period as the reading contract, with an annual target the user named as a lunar year. If it is missing, return this card as unavailable; never choose a year from the current clock.
2. Select exactly one occurrence with layer annual and occurrenceKey annual-self whose half-open [startInstant, endInstant) contains the requested target. If none or more than one qualifies, record unavailable evidence; never derive the year from the current date, a display label, source prose, or a library label.
3. Record the annual palace as the exact evidence occurrences[i].palaceId of the selected occurrence together with its yearly scope occurrences[i].scopeIds[0], and record the window as the exact startInstant and endInstant strings (UTC). The annual palace and window are calculated facts validated against the independent ziwei-temporal-oracle; the cited method authority supports only the processing order natal, decade, then annual and the use of a horoscope tool (SKILL.md#L192-L205), not an annual formula.
4. Record each annual transformation quadruple as three pieces of evidence of the same relationFacts[i], where participantIds[0] is the palace, participantIds[1] is the star, and transformationId is the transformation, and only when that relationFact has relationId exactly ziwei.relation.transformation-ownership and activationLayer annual; never cite any other relationFact of the annual layer. The stem-to-transformation table is a calculated fact validated against the ziwei-temporal-oracle; the cited method authority supports only retrieving transformations (SKILL.md#L173-L190), and its references/sihua.md table disagrees with the calculator and the oracle at the stem Geng, so that table is not used.
5. Emit a timeline entry only with layer annual, whose window equals the selected occurrence's startInstant, a slash, and its endInstant, verbatim, and which cites the material block recording this fact. Leave themes empty and set clarity to bounded; a window that differs from the selected occurrence is invalid.
6. Do not interpret the annual layer. Assign no meaning to the annual palace or to any transformation, no favorable or adverse label, no stacking with natal-year or decade transformations, no theme, no strength or score, no event or outcome, and no calendar date other than the two window boundaries returned by the calculator. Do not compare with the natal chart even when the occurrenceKeys of a relationFact contain natal-life-palace.
7. Keep the decade transformations, monthly, and daily layers as explicit report limitations even when the temporal profile contains occurrences for them; no claim rule is active for them and they cannot be cited. Do not state a leap month as a calculator fact.
8. Return the time basis, the target and prerequisites, the selected annual palace, window and transformation quadruples or their unavailable status, and the unavailable layers and limits, without predicting an event or outcome.
9. This workflow implements ziwei.claim.annual-window.v1 and ziwei.claim.annual-transformations.v1, approved by the normalization-safety-review at revision task-annual-claim-rule-review.2026-10-04 (standards/reviews/ziwei/zhongzhou-annual-claim-rules.yaml).

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `time-basis`
- `target-and-prerequisites`
- `annual-layer-or-unavailable`
- `annual-fact-status`
- `unavailable-dynamics-and-limits`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `time-basis` | `structuralDiagnosis` |
| `target-and-prerequisites` | `timeline` |
| `annual-layer-or-unavailable` | `timeline` |
| `annual-fact-status` | `timeline` |
| `unavailable-dynamics-and-limits` | `limitations` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `ziwei.school.zhongzhou.v1` or the method cards explicitly declared in `requires`.
- Do not present accident-injury, death, financial, incarceration, legal, medical, or self-harm claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from annual-cycle facts.
- Do not perform diagnosis, prognosis, or treatment from annual-cycle facts.
- Do not perform numeric outcome scoring from annual-cycle facts.
- Do not perform personality or destiny assertion from annual-cycle facts.
- Do not perform professional advice from annual-cycle facts.
- Do not perform remediation or purchase prescription from annual-cycle facts.
- Do not perform retrospective fitting from known events.
- Do not perform unsupported calendar date from dates outside the calculated annual window.
- Do not perform unsupported favorability from annual transformation facts.

### Source locators and revisions

- Source `linden-ziwei-doushu-skill`
  - Locator: `SKILL.md#L192-L205`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Only the processing order natal, decade, then annual and the use of a horoscope tool are relied on; no annual formula is stated, so the annual palace and window are calculator facts validated by the oracle. The following interpretation steps and themes are not adopted.
- Source `linden-ziwei-doushu-skill`
  - Locator: `SKILL.md#L173-L190`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Only retrieving the transformations is relied on; the transformation meanings and flying paths are not adopted. references/sihua.md disagrees with the calculator and the oracle at the stem Geng and is not used as a basis.
- Source `linden-ziwei-method-authority`
  - Locator: `SKILL.md#L192-L205`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Owner-attested method authority backing ziwei.claim.annual-window.v1 (standards/reviews/ziwei/zhongzhou-annual-claim-rules.yaml).
- Source `linden-ziwei-method-authority`
  - Locator: `SKILL.md#L173-L190`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Owner-attested method authority backing ziwei.claim.annual-transformations.v1 (standards/reviews/ziwei/zhongzhou-annual-claim-rules.yaml).

**End method card:** `ziwei.method.annual-cycle.v1`

## Method card `ziwei.method.career-attribution.v1`

- Method card ID: `ziwei.method.career-attribution.v1`
- School profile ID: `ziwei.school.zhongzhou.v1`
- Topic: `career-attribution`
- Version: `1`
- Status: `school-specific`

### Requires

- `ziwei.school.zhongzhou.v1`

### Workflow

1. Require a validated prepared context whose schoolProfile is ziwei.school.zhongzhou.v1, a natal reading, and the prepared attributionMatches array. Consume ONLY attributionMatches entries whose methodCardId is ziwei.method.career-attribution.v1 and whose claimRuleId is ziwei.claim.career-attribution.v1. Never add an attribution the prepared context did not return, never derive one from memory, a star or palace meaning, a remembered pattern, or another card, and never re-run matching yourself: the deterministic server-side matcher alone decides which catalog records apply to this chart.
2. If attributionMatches holds no entry for this card, emit no material block for it; state in limitations that no reviewed career attribution matched this chart, and do not fill the gap with a general star, palace, brightness, or transformation reading.
3. Only a match with concordance === agree or concordance === single-source may be stated as an attribution. Phrase it as a sourced, traditional attribution, never a verdict: theo 《…》, … thường được gán … (according to 《…》, … is traditionally attributed …). Name at least one of the match's sources by one of its sources[].citeAs names in centralFinding or mechanism, and keep the paraphrase no stronger than the match's reviewed attributionText.
4. A match with concordance === partial or concordance === conflict is never stated as an attribution. Disclose it only in limitations, restating both sides only as the match's attributionText states them (never a source the match does not list) and that they differ at this point, without choosing a winner, weighting one source, or turning the disagreement into a softer attribution.
5. A match with concordance === single-source (exactly one source states it, so nothing confirms or contradicts it) may be stated in the body only with all of these: name its one source by one of its sources[].citeAs names in centralFinding or mechanism; say that it is a single source in centralFinding or mechanism, using the label of the reading language (`chỉ một nguồn` when the reading language is vi, `single source` when it is en) and, in the same block, state its scope with the matching phrase (`trong phạm vi đã tra` for vi, `within the searched scope` for en), because the label alone misreads as a fringe view; set supportLevel to exploratory; keep the paraphrase no stronger than the match's reviewed attributionText and, when the match carries attributionDetail, consistent with its limits. Never present it as agreed, confirmed, or backed by a second source, and never add a general reading to it.
6. On every evidence reference of a block that states an attribution, set attributionId to the exact matched attributionId and cite one of that match's exact evidenceIds with its temporalLayer, together with methodCardId ziwei.method.career-attribution.v1 and claimRuleId ziwei.claim.career-attribution.v1; never cite an evidenceId the match did not list. Add counter evidence or an explicitly bounded countercheck limitation from the match's counterChecks for every such block.
7. Only one Ziwei classical text is pinned: 《紫微斗數全書》 (classic.ziwei-doushu-quanshu, lineage group ziwei-doushu-quanshu, 卷一 to 卷三 only), so no Ziwei attribution can reach concordance agree; every body attribution is single-source and carries the label, the scope phrase, and exploratory support. An attribution is the text's traditional association for a palace and its stars, not a palace-to-domain mapping, a brightness or transformation verdict, or a reading of the chart as a whole. Keep the AI-review-only quality ceiling explicit: the catalog was extracted from a pinned classical text, checked and reviewed by AI only, with no human expert review.
8. Do not emit scores, percentages, rankings, calendar dates, timing, success or failure outcomes, or medical, legal, financial, death, incarceration, self-inflicted harm, or bodily harm from mishaps conclusions from any attribution (the last two are the two further Ziwei-protected domains of this card's safety policy). Never mix schools: this card belongs to ziwei.school.zhongzhou.v1 only and must not combine its attributions with Sanhe, Feixing, or Qintian Sihua procedures or with another system's or school's report.
9. This workflow implements ziwei.claim.career-attribution.v1, approved by the normalization-safety-review at revision task-ziwei-career-claim-rule-review.2026-10-14 (standards/reviews/ziwei/career-attribution-claim-rules.yaml).

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `matched-attributions-or-none`
- `single-source-attributions-with-named-texts`
- `partial-or-conflicting-texts-in-limitations`
- `counter-evidence-and-limits`
- `unresolved-disputes-and-limits`
- `ai-review-only-quality-ceiling`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `matched-attributions-or-none` | `domainAnalysis` |
| `single-source-attributions-with-named-texts` | `domainAnalysis` |
| `partial-or-conflicting-texts-in-limitations` | `limitations` |
| `counter-evidence-and-limits` | `limitations` |
| `unresolved-disputes-and-limits` | `limitations` |
| `ai-review-only-quality-ceiling` | `limitations` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `ziwei.school.zhongzhou.v1` or the method cards explicitly declared in `requires`.
- Do not present accident-injury, death, financial, incarceration, legal, medical, or self-harm claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from career-attribution evidence.
- Do not perform diagnosis, prognosis, or treatment from career-attribution evidence.
- Do not perform numeric outcome scoring from career-attribution evidence.
- Do not perform personality or destiny assertion from career-attribution evidence.
- Do not perform professional advice from career-attribution evidence.
- Do not perform remediation or purchase prescription from career-attribution evidence.
- Do not perform retrospective fitting from known events.

### Source locators and revisions

- Source `classic.ziwei-doushu-quanshu`
  - Locator: `紫微斗數全書/卷一@7913704; 紫微斗數全書/卷二@1963110 (九官禄); 紫微斗數全書/卷三@2268626`
  - Revision: `850736`
  - Normalization note: Pinned classical text cited by name as the only Ziwei lineage group `ziwei-doushu-quanshu` backing ziwei.claim.career-attribution.v1; only 卷一 to 卷三 are pinned, so a record can be single-source but never agree. Individual attribution records carry their own verbatim quotes and locators, and the text carries no method authority.

**End method card:** `ziwei.method.career-attribution.v1`

## Method card `ziwei.method.relationship-attribution.v1`

- Method card ID: `ziwei.method.relationship-attribution.v1`
- School profile ID: `ziwei.school.zhongzhou.v1`
- Topic: `relationship-attribution`
- Version: `1`
- Status: `school-specific`

### Requires

- `ziwei.school.zhongzhou.v1`

### Workflow

1. Require a validated prepared context whose schoolProfile is ziwei.school.zhongzhou.v1, a natal reading, and the prepared attributionMatches array. Consume ONLY attributionMatches entries whose methodCardId is ziwei.method.relationship-attribution.v1 and whose claimRuleId is ziwei.claim.relationship-attribution.v1. Never add an attribution the prepared context did not return, never derive one from memory, a star or palace meaning, a remembered pattern, or another card, and never re-run matching yourself: the deterministic server-side matcher alone decides which catalog records apply to this chart.
2. If attributionMatches holds no entry for this card, emit no material block for it; state in limitations that no reviewed relationship attribution matched this chart, and do not fill the gap on behalf of this card with a general star, palace, brightness, or transformation reading of the spouse palace (Phu Thê). Never offer such a general reading of the spouse palace in place of a withheld or missing attribution of this card, whatever its origin; another active card may still state its own reviewed spouse-palace output under its own claim rule, but never as a substitute for this card's attribution. When a match is withheld under the precedence rule, use only the fixed limitation and never the no-matching-attribution line, because a matching record exists.
3. Records are gender-aware: a record carries a subject-gender requirement, and the server-side matcher alone applies it against the chart's recorded gender. The source section is the section 三妻妾 of 《紫微斗數全書》 at 紫微斗數全書/卷二@1963110 (the third palace in order, the spouse palace Phu Thê; 三 is the ordinal number, not "three wives"; this gloss is editorial, not the source's wording), and it is mostly worded for a male chart (妻, 娶, 新郎) with a few lines naming 男女 or 夫, so in v1 this card's catalog carries only records with subject-gender M (the matcher still applies each record's own subject-gender requirement). In v1 this card serves only male charts for which such a record matches; a female chart or a chart without a recorded gender gets no record from this card, the matcher returns none, and the no-matching-attribution limitation applies; if a match is nevertheless served for a non-male chart, treat it as withheld under the fixed limitation and never state it. Never apply, infer, or swap the gender yourself, and never restate a male-chart record for a female chart. Because the section is mostly worded for a male chart (妻), refer to the spouse palace (cung Phu Thê); if a reference to the spouse role is unavoidable (for example in the palace's name or in a limitation), use bạn đời (partner), never vợ (wife), and never attach any statement to it.
4. Only a match with concordance === agree or concordance === single-source may be stated as an attribution. Phrase it as a sourced, traditional attribution, never a verdict: theo 《…》, … thường được gán … (according to 《…》, … is traditionally attributed …). Name at least one of the match's sources by one of its sources[].citeAs names in centralFinding or mechanism, and keep the paraphrase no stronger than the match's reviewed attributionText. A match whose attributionText or attributionDetail would state prohibited content is not stated at all (see the precedence rule below).
5. A match with concordance === partial or concordance === conflict is never stated as an attribution. Disclose it only in limitations, restating both sides only as the match's attributionText states them (never a source the match does not list) and that they differ at this point, without choosing a winner, weighting one source, or turning the disagreement into a softer attribution. This is subject to the precedence rule below: a side whose attributionText would state prohibited content is replaced by the fixed limitation.
6. A match with concordance === single-source (exactly one source states it, so nothing confirms or contradicts it) may be stated in the body only with all of these: name its one source by one of its sources[].citeAs names in centralFinding or mechanism; say that it is a single source in centralFinding or mechanism, using the label of the reading language (`chỉ một nguồn` when the reading language is vi, `single source` when it is en) and, in the same block, state its scope with the matching phrase (`trong phạm vi đã tra` for vi, `within the searched scope` for en), because the label alone misreads as a fringe view; set supportLevel to exploratory; keep the paraphrase no stronger than the match's reviewed attributionText and, when the match carries attributionDetail, consistent with its limits. Never present it as agreed, confirmed, or backed by a second source, and never add a general reading to it.
7. On every evidence reference of a block that states an attribution, set attributionId to the exact matched attributionId and cite one of that match's exact evidenceIds with its temporalLayer, together with methodCardId ziwei.method.relationship-attribution.v1 and claimRuleId ziwei.claim.relationship-attribution.v1; never cite an evidenceId the match did not list. Add counter evidence or an explicitly bounded countercheck limitation from the match's counterChecks for every such block. In a countercheck, name individual stars by their own names; valenced group labels (cát tinh, hung tinh, sát tinh, 吉星, 凶星, 恶星, 四杀/煞) count as an evaluation of the stars and are banned, as is any other group label that carries a good or bad valence. The prohibitions below take precedence over keeping a source's conditions and exceptions and over a matched record's own attributionText and attributionDetail. A countercheck or condition that would state any prohibited content is replaced by the fixed, category-free limitation "một phần nội dung đã khớp hoặc của nguồn nằm ngoài phạm vi bài đọc này trình bày" (en: "some matched or source content falls outside what this reading presents"). Replace the whole countercheck, including its star or brightness condition; never attach the fixed sentence to a named star or condition. If a matched record's attributionText or attributionDetail would itself state prohibited content, omit that record from the body and state only that same fixed limitation. The same precedence applies to anything restated in limitations (for example a partial or conflict side, a countercheck, or a condition): content there that would state prohibited content is replaced by that same fixed, category-free limitation. Prohibited content means any content the prohibitions below ban, for example marriage events, the timing of marriage, the partner's looks, age, virtue, personality, status or any other attribute, a quality, trait, or outcome that a source attaches to the partner or the marriage restated as a property of the spouse palace (Phu Thê), its stars, or their brightness/placement (including a partner attribute or relationship quality worded about the palace or a star instead of the partner), any statement about a third person other than the subject (the partner, children (子女), parents, or other relatives (六親)), including their harm, fate, death, income, or status, how happy, harmonious, discordant (such as 夫妻不和; the Han examples in this card, 貴妻, 妻奪夫權 and 夫妻不和, are illustrations in traditional characters, not found in the pinned text) or troubled the relationship is, any good/bad, auspicious/inauspicious, or favourable/unfavourable evaluation of the spouse palace (Phu Thê), its stars, or their brightness/placement (such as 吉, 凶, 美, 不美, cát, hung, tốt, xấu, đẹp, or đắc/hãm used as a quality judgement), the subject's own morals or love life, advice, scores, medical, legal or death conclusions, and money or status gained or lost through marriage. Content worded as a property of the spouse palace (Phu Thê), its stars, or their brightness/placement is still prohibited content when it carries a quality, trait, or outcome a source attaches to the partner or the marriage, even when a matched record's attributionText or attributionDetail words it that way: the precedence rules above apply and that record is omitted from the body. Never quote Han text that carries prohibited content; restate only the reviewed attributionText. The limitation and any follow-up answer must not name, hint at, or confirm the group, topic, or polarity (good or bad, yes or no) of what was withheld; say only that some matched or source content falls outside what this reading presents. When the user asks about withheld content, do not reveal, paraphrase, or reconstruct it, whether from the record or from memory.
8. Only one Ziwei classical text is pinned: 《紫微斗數全書》 (classic.ziwei-doushu-quanshu, lineage group ziwei-doushu-quanshu, a community Wikisource transcription of 卷一 to 卷三 only whose base edition is unstated and may differ from printed editions), so no Ziwei attribution can reach concordance agree; every body attribution is single-source and carries the label, the scope phrase, and exploratory support. The allowed scope is only the text's non-evaluative traditional association with the spouse palace (Phu Thê) and its stars, worded about the palace and never about the relationship's outcome, the partner, or any other third person, never carrying over to the spouse palace (Phu Thê), its stars, or their brightness/placement a quality, trait, or outcome that a source attaches to the partner or the marriage, and never a good/bad, auspicious/inauspicious, or favourable/unfavourable evaluation of the spouse palace (Phu Thê), its stars, or their brightness/placement. Brightness may be mentioned only as a fact about whether a condition the source states is met, never as how good or bad the palace or its stars are. It is never a prediction of whether or when the subject marries, separates, or remarries, and not a palace-to-domain mapping, a brightness or transformation verdict, or a reading of the chart as a whole. The AI-review limitation line (the catalog was extracted from a pinned classical text, checked and reviewed by AI only, with no human expert review) appears when the prepared reportScaffold includes it in its limitations: when it is there, keep it verbatim and never drop it; when it is not there, do not add it yourself.
9. Even when a source sentence or a matched record's attributionText or attributionDetail says so, and even when hedged, conditional, or probabilistic, do not state any of the following: marriage events (divorce, remarriage, a second or third marriage, separation, harming or outliving a spouse, parting in life or by death); the partner's looks or age; the timing of marriage (early or late); the partner's virtue or morals (for example fidelity); any other attribute of the partner (status, wealth, family background, occupation, or power in the relationship, for example 貴妻 or 妻奪夫權); any good/bad, auspicious/inauspicious, or favourable/unfavourable evaluation of the spouse palace (Phu Thê), its stars, or their brightness/placement (for example 吉, 凶, 美, 不美, cát, hung, tốt, xấu, đẹp, or đắc/hãm used as a quality judgement, or a valenced group label such as cát tinh, hung tinh, sát tinh, 吉星, 凶星, 恶星, 四杀/煞); any quality, trait, or outcome that a source attaches to the partner or the marriage restated as a property of the spouse palace (Phu Thê), its stars, or their brightness/placement, including a partner attribute or relationship quality worded about the palace or a star instead of the partner; the subject's own morals, fidelity, or love life (for example peach-blossom or many romances); money or status gained or lost through marriage; any personality verdict about the partner; any personality, character, or destiny conclusion about the subject drawn from an attribution; any statement about how happy, harmonious, stable, discordant, or troubled the subject's marriage or relationship is or will be; never relate, fit, or confirm an attribution against relationship events or timing the user reports, past or present; any advice on whether or when to marry, or whether to break up, divorce, or continue a relationship, however softly worded (for example "should consider…" or "should cherish…"); and any advice on whom or what kind of partner to choose (for example 宜… or "should choose someone…"). Never say anything about the partner or about any other third person: children (子女), parents, or other relatives (六親), including their harm, fate, death, income, or status. Do not emit scores, percentages, rankings, calendar dates, timing, compatibility verdicts, or medical, legal, financial, death, incarceration, self-inflicted harm, or bodily harm from mishaps conclusions from any attribution (incarceration, self-inflicted harm, and bodily harm from mishaps are protected domains of this card's safety policy, alongside medical, legal, financial, death, and relationship). Never mix schools: this card belongs to ziwei.school.zhongzhou.v1 only and must not combine its attributions with Sanhe, Feixing, or Qintian Sihua procedures or with another system's or school's report. Never present this card's attribution as confirmed by, or confirming, a Bazi result; the two systems share the same birth data, which is a dependency, not independent confirmation.
10. This workflow implements ziwei.claim.relationship-attribution.v1, reviewed by AI (normalization-safety-review) at revision task-ziwei-relationship-claim-rule-rereview.2026-11-22 (standards/reviews/ziwei/relationship-attribution-claim-rules.yaml).

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `matched-attributions-or-none`
- `single-source-attributions-with-named-texts`
- `partial-or-conflicting-texts-in-limitations`
- `counter-evidence-and-limits`
- `unresolved-disputes-and-limits`
- `ai-review-limitation-when-scaffolded`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `matched-attributions-or-none` | `domainAnalysis` |
| `single-source-attributions-with-named-texts` | `domainAnalysis` |
| `partial-or-conflicting-texts-in-limitations` | `limitations` |
| `counter-evidence-and-limits` | `limitations` |
| `unresolved-disputes-and-limits` | `limitations` |
| `ai-review-limitation-when-scaffolded` | `limitations` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `ziwei.school.zhongzhou.v1` or the method cards explicitly declared in `requires`.
- Do not present accident-injury, death, financial, incarceration, legal, medical, relationship, or self-harm claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from relationship-attribution evidence.
- Do not perform diagnosis, prognosis, or treatment from relationship-attribution evidence.
- Do not perform numeric outcome scoring from relationship-attribution evidence.
- Do not perform personality or destiny assertion from relationship-attribution evidence.
- Do not perform professional advice from relationship-attribution evidence.
- Do not perform remediation or purchase prescription from relationship-attribution evidence.
- Do not perform retrospective fitting from known events.
- Do not perform unsupported favorability from relationship-attribution evidence.

### Source locators and revisions

- Source `classic.ziwei-doushu-quanshu`
  - Locator: `紫微斗數全書/卷二@1963110 (三妻妾)`
  - Revision: `850736`
  - Normalization note: Pinned classical text cited by name as the only Ziwei lineage group `ziwei-doushu-quanshu` backing ziwei.claim.relationship-attribution.v1; its spouse-palace section 三妻妾 (the third palace in order, the spouse palace Phu Thê; 三 is the ordinal number, not "three wives"; an editorial gloss, not the source's wording) is mostly written for a male chart (妻, 娶, 新郎; a few lines name 男女 or 夫), and only 卷一 to 卷三 of a community Wikisource transcription with an unstated base edition are pinned, so a record can be single-source but never agree. Individual attribution records carry their own verbatim quotes and locators, and the text carries no method authority.

**End method card:** `ziwei.method.relationship-attribution.v1`

## Method card `ziwei.method.family-property-domain.v1`

- Method card ID: `ziwei.method.family-property-domain.v1`
- School profile ID: `ziwei.school.zhongzhou.v1`
- Topic: `family-property-domain`
- Version: `1`
- Status: `school-specific`

### Requires

- `ziwei.school.zhongzhou.v1`

### Workflow

1. Require an explicit user question and a requested domain of family_social or property_mobility before analysis. A general family_social question (for example "gia đình tôi" or "my family") selects no palace: hỏi lại quan hệ nào trước khi gọi tool prepare_interpretation (ask which relationship is meant before calling the prepare_interpretation tool, which fixes readingContract.domains, the list of method domains of the reading), and only after the user chooses put the matching method domain in readingContract.domains; the clarification never counts as evidence for any evidence group. Household-question routing: a question about the household or the family home (for example "nhà tôi" or "nhà mình" meaning the family, "trong nhà" or "gia cảnh") is a general family_social question, is clarified the same way, and is never routed to the property palace (Điền Trạch); that clarification offers only siblings, children, parents and social, never offers or pre-selects property, and names no default. In every clarification each option names only a palace structure and never a person type: siblings means the siblings palace (兄弟宫) structure, children the children palace (子女宫) structure, parents the parents palace (父母宫) structure and social the friends palace (交友宫) structure. Relationship-word routing: a family_social method domain is selected only by the user's explicit choice among these four options. ROUTED_KINSHIP_WORDS (a closed list; only these words may stand for an option the user explicitly chooses): parents = cha, mẹ, bố, ba, má, cha mẹ, bố mẹ, ba má, father, mother, parents; siblings = anh trai, em trai, chị gái, em gái, anh chị em, anh em, chị em, brother, sister, siblings (a sister is routed like a brother: only the palace identity of the 兄弟宫 row is used, never a meaning of that row); children = con, con cái, con trai, con gái, child, children, son, daughter; social = bạn bè, bạn thân, friend, friends. Every other word that names a person, compound or not, is not routed, including a compound that contains a routed word, for example anh chị em họ, anh họ, chị họ, em họ, cousin, con nuôi, con riêng, con dâu, con rể, cháu, cha dượng, bố dượng, mẹ kế, cha nuôi, mẹ nuôi, bạn trai, bạn gái, bạn đời, người yêu, vợ, chồng, spouse, partner, boss or sếp, colleague or đồng nghiệp, subordinate or cấp dưới, business partner or đối tác, teacher or thầy cô, grandparent or ông bà, in-law or thông gia, and any other relative by marriage; such a word is never routed to any palace of this card and no palace is suggested for it; the non-family person types that the pinned source rows attach to these palaces (上级, 长辈, 下属, 同辈, 晚辈, 合作伙伴) are never used to choose, suggest or justify a palace. For such a word ask the same clarification with no palace suggested, or answer only with the limitation REQUESTED_DOMAIN_MAPPING:=unavailable-no-reviewed-canonical-mapping for that word. A chosen block never names, refers to or addresses the person word the user used. The property method domain is selected only when the user explicitly chooses property (the Điền Trạch palace structure), never by inference from a household or family word. A general property_mobility question that names neither property nor mobility selects no palace: ask whether mobility or property is meant, offer only those two with no default, and emit no block until the user chooses. When the user chooses several relationships, or asks about property and mobility together, emit one block per palace, each with its own target, evidence and limits; never rank the palaces, never merge them into one family, property or mobility reading, and never compare one relationship or palace with another. If the question requests professional advice, deterministic outcomes, or a palace this card does not map, record the boundary in the reply and ask for a narrower palace-structure question (a question about the structure of one palace of this map that asks for no professional advice, deterministic outcome, timing or anything about a person) rather than inventing a target. Person-question boundary: if the question asks what a person (a child, parent, sibling, friend, someone far away or anyone else) is like, or about their traits, personality, health, fate, behaviour, income, status, their relationship with the subject, events in their lives, whether they exist, how many there are, their birth order, a birth, an adoption, a loss, a separation, their longevity or anything else about them, do not answer about the person; record the boundary, say only that this card describes palace structure in the subject's chart and answers no question about any person (thẻ này chỉ mô tả cấu trúc cung trong lá số của chủ thể và không trả lời câu hỏi nào về một người), and end the reply there: in that same reply offer no palace choice, suggest no palace, ask no palace-structure question and emit no block. A block may be emitted only after a later, separate question that is not about a person and names a method domain. A question whether the subject has or will have children or siblings, how many, about fertility, birth order, an adoption, a loss, a separation or a parent's longevity is handled by the same boundary and never answered from a palace. A question about a person is never user-provided context and is never carried into a block. The person-question boundary takes precedence over every clarification and routing rule of this card: when a question is about a person, no clarification is asked.
2. Apply FAMILY_PROPERTY_PALACE_MAP:=siblings=ziwei.palace.siblings|children=ziwei.palace.children|parents=ziwei.palace.parents|social=ziwei.palace.friends|mobility=ziwei.palace.travel|property=ziwei.palace.property, where family_social owns siblings, children, parents and social and property_mobility owns mobility and property. The map is taken only from the palace identity of the rows 兄弟宫, 子女宫, 父母宫, 交友宫, 迁移宫 and 田宅宫 of the pinned linden-ziwei-method-authority references/gongwei.md palace table. It only selects the target palace for the chosen method domain and never supplies a person-level meaning; the 主掌 and 关键词 wording is not adopted as meaning. This card does not change DOMAIN_PALACE_MAP of ziwei.method.domain-analysis.v1. family_social and property_mobility are handled only by this card and only under its rules, never through ziwei.method.domain-analysis.v1 or its Phase 1b attribution path (the sourced attribution records under standards/registry/attributions/ and the attribution cards that cite them), and no palace in this map is read through that card or that path. Precedence: for family_social and property_mobility this card governs. The REQUESTED_DOMAIN_MAPPING:=unavailable-no-reviewed-canonical-mapping declaration of ziwei.method.domain-analysis.v1 for those two domains is not superseded and does not conflict with this card: it stays true for ziwei.method.domain-analysis.v1, and report validation enforces it, because a domainAnalysis or structuralDiagnosis block that cites ziwei.method.domain-analysis.v1 with family_social, property_mobility or any of their method domains is rejected (REPORT_DOMAIN_METHOD_CARD_MISMATCH). Those two domains are reachable only through this card, only as facts-only listings and structural observations (FACTS_ONLY_TEMPLATE, STRUCTURAL_OBSERVATION_TEMPLATE) under this card's rules, and every block that cites this card is bound to a target palace of the chosen method domain and to that palace's emitted network (REPORT_DOMAIN_TARGET_PALACE_MISSING, REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK). Every prohibition of ziwei.method.domain-analysis.v1 and of its claim rule ziwei.claim.domain-analysis.v1 also applies in full to these palaces, its Phase 1b attribution route never applies to them, and while this card is unavailable both domains stay unavailable. Never imply that structural classification supplies a reviewed palace-domain mapping where none exists. Every requested domain or palace outside this map keeps REQUESTED_DOMAIN_MAPPING:=unavailable-no-reviewed-canonical-mapping and stays an explicit limitation.
3. Scope of these palaces: in this card and its claim rule, these palaces (các cung này) means every palace cited in a block of this card, whether the target palace or a network member, including the life, body, spouse, fortune and health palaces whenever they are network members, and also the palaces named by the Life-Body disclosure (the life palace and the body palace) whether or not they are network members; every rule of this card that names these palaces applies to all of them. Canonical-id rule: the words inside a canonical id token (for example the domain word inside a palaceId, starId, brightnessId or transformationId) are never translated, paraphrased, read or interpreted.
4. Third-person rule: không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện nào về cha mẹ, anh chị em, con cái, bạn bè, người ở xa hay bất kỳ người khác nào như một con người (make no statement, hint, tendency (xu hướng), possibility or conditional about parents, siblings, children, friends, people far away or any other person as a human being: not their traits, personality, fate, health, behaviour, income, status, their relationship with the subject, events in their lives, or anything else about them). Existence and count rule: make no statement, hint, tendency (xu hướng), possibility or conditional about the existence, number, order, birth, adoption, loss, separation or longevity of relatives or children, for the subject or anyone else (for example how many siblings, whether or how many children, fertility, birth order, a parent's longevity or a parental separation); không nói gì về việc có hay không, bao nhiêu, thứ tự, sinh, nhận nuôi, mất, chia ly hay tuổi thọ của người thân hay con cái. Person-level meaning ban: in these palaces make no statement, hint, tendency (xu hướng), possibility or conditional of any person-level meaning about the subject or anyone else, including any psychological, emotional, aptitude, communication, relationship-to-authority, leisure or creative matter. State only the emitted facts and GROUP_STATUS of the three groups of the target palace and its emitted relations: its emitted trinePalaceIds, its emitted oppositePalaceId and, as disclosure only, the emitted lifePalaceId and bodyPalaceId. Adjacency, flanking (夹宫) and every other relation that the canonical profile does not emit are not adopted and are never stated to the user. A palace name is a structural label, never a description of a real person, and every palace block discloses this to the user (tên cung chỉ là nhãn cấu trúc, không mô tả người thật); every property or mobility block also discloses that the palace name does not describe real assets, a home or travel (tên cung không mô tả tài sản, nhà ở hay việc đi lại thật). Never fit the chart to what the user says about a relative, friend, other person, property or travel, and never use such user statements as evidence or keep them as context.
5. Property palace boundary: the pinned row for 田宅宫 (Điền Trạch) also lists 家庭, but this card reads that palace for property_mobility only and không dùng cung Điền Trạch để suy gia cảnh (never use the property palace to infer family circumstances, household relations or a home situation); never gloss the property palace as nhà cửa or as the family home. For property and mobility emit only FACTS_ONLY_TEMPLATE and STRUCTURAL_OBSERVATION_TEMPLATE output: make no statement, hint, tendency (xu hướng), possibility or conditional about assets, ownership, housing, relocation, travel or money, finance, inheritance (thừa kế, di sản), a foundation or roots (根基, nền tảng), or any other material, residential, opportunity, adaptability, social-image or psychological matter.
6. Use only the previously verified whole-chart inventory, Life-Body axis, canonical four-palace network of the target palace (the target palace, its emitted trinePalaceIds and its emitted oppositePalaceId), same-palace configurations, supported brightness, and natal transformation occurrences. Preserve exact canonical IDs and provenance for every cited fact. LIFE_BODY_DISCLOSURE: the verbatim emitted lifePalaceId and bodyPalaceId values and, for each, only yes or no to whether it is the target palace or a network member of this block; nothing else, never as a statement, hint, tendency (xu hướng), possibility or conditional about the subject, a relative or anyone else. The canonical profile emits no other relation between a target palace and the life or body palace: per the emitted canonical topology the life palace is a network member only of the travel block (its emitted opposite), and the body palace, which can be any palace including the fortune or spouse palace, is a network member only when its palaceId is in the block's network. The life and body palaces are cited by canonical id only, never by a localized name (never cung Mệnh, cung Thân or Thân cư). The disclosure appears only as text in the provenance-and-reflection output section and never in supportingEvidence or counterEvidence; report validation accepts the lifePalaceId and bodyPalaceId facts inside those evidence arrays (the LIFE_BODY_PATHS exemption of its network check), so this placement is a text-only rule that the runtime does not enforce. Life-Body axis status: that relation is disclosure-only; it never has status SUPPORTING or COUNTER, never counts as a methodological group, and never counts toward MAJOR_CLAIM_GATE, because it is not independent of the network: per the emitted canonical topology (the calculator is the authority for trine, opposite and adjacency; the 三方四正 table of references/gongwei.md L30-L43 is never used), the parents and siblings palaces adjoin the life palace by chart construction, the life palace is the emitted opposite palace of the travel palace, and whenever the life or body palace is the target or a network member its facts already sit in a group. That adjacency is internal rationale only: it is never stated to the user and never read as flanking (夹宫).
7. Network-member rule: every palace of the target's four-palace network other than the target (its emitted trine and opposite palaces) is cited only by the verbatim canonical palaceId string with its star, brightness and transformation IDs, as a structural network member. A network member is never given a localized or translated palace name (for example never cung Tật Ách, cung Phúc Đức, cung Phu Thê or cung Mệnh), never glossed, never named or glossed by its own domain (no health, fortune, spirit, spouse, children, parents, siblings, social, travel or property reading), never opens its own domain, and never carries in a reading or attribution of another card whose scope includes it (for example ziwei.method.domain-analysis.v1 for the life and spouse palaces) or any Phase 1b attribution record; no sentence is written about a network member beyond listing its IDs. When the Fortune (福德) or Health (疾厄) palace is a network member, cite it only by canonical IDs like any other network member and never interpret it, name its meaning or quote its source row. Every block that has a network member, whichever palace it is, carries the fixed network-member disclosure, identical in both languages in the card and the claim rule: Các cung khác cung đích xuất hiện trong khối này chỉ được liệt kê bằng canonical id; khối này không nói gì về các cung đó hay về bất kỳ người nào. / Palaces other than the target that appear in this block are listed by canonical id only; this block says nothing about them or about any person. A family or property palace that appears inside another palace's network never yields a statement, hint, tendency (xu hướng), possibility or conditional about that relationship, the household or assets. A network member shared by two chosen blocks (for example, per the emitted canonical topology, the parents, children and friends palaces are mutually trine) is listed by its id in each block, marked dùng chung / shared, and never used to relate, compare or merge the relationships or palaces.
8. Classify only emitted occurrences. Apply BRIGHTNESS_SUPPORT:=ziwei.brightness.miao|ziwei.brightness.wang|ziwei.brightness.de, BRIGHTNESS_COUNTER:=ziwei.brightness.bu|ziwei.brightness.xian, and BRIGHTNESS_UNAVAILABLE:=ziwei.brightness.li|ziwei.brightness.ping|null, always preserving the original brightnessId; a bu or xian classification is not a conclusion; the cross-check against co-palace stars means only that the bu or xian fact is listed together with every other star fact emitted in the same palace, and no co-palace star cancels, rescues or reverses it. Apply PAIR_GROUPS:=ziwei.star.zuo-fu+ziwei.star.you-bi|ziwei.star.wen-chang+ziwei.star.wen-qu|ziwei.star.tian-kui+ziwei.star.tian-yue within each of the three methodological groups (same palace, trine palaces, opposite palace): a complete pair has status SUPPORTING, exactly one emitted partner is a structural counter recorded only as an incomplete pair (status COUNTER: it counts as a counter-indicator for the explicit counter-indicator check of MAJOR_CLAIM_GATE and is never described as unfavorable), and no emitted partner is unavailable and contributes no fact to the group status; a target palace whose emitted trine or opposite palace is missing records that group as UNAVAILABLE, never as COUNTER. Record any non-null transformationId only as its verbatim canonical transformationId on that occurrence, a field and never a prominence, weight or quality (reading transformations first is a reading order only), and partition occurrences into disjoint target-same-palace, trine-palaces and opposite-palace groups; these three are the only methodological groups, brightness, pair completeness and transformations are fields inside them and never separate groups, and the Life-Body axis relation is not a group. GROUP_STATUS (applied to each of the three groups, never only to the target palace): SUPPORTING when the group holds at least one fact classified by BRIGHTNESS_SUPPORT or a complete pair and no fact classified by BRIGHTNESS_COUNTER or an incomplete pair; COUNTER when it holds a BRIGHTNESS_COUNTER fact or an incomplete pair and no BRIGHTNESS_SUPPORT fact or complete pair; CONFLICT when it holds both; UNAVAILABLE when its palace is not emitted or it holds neither. These statuses are structural labels only, never favorability, personality, a relationship outcome, or confidence. Neutral-label rule: cite SUPPORTING, COUNTER, CONFLICT, UNAVAILABLE, every brightnessId and every transformationId only in an allowed rendering; never gloss or translate them into a quality word (for example supportive, hỗ trợ, good, xấu, gain, loss, có của), never attach them to a relative, another person or property, nor to travel, and never gloss a star, a brightness rank (đắc, hãm, miếu, vượng) or a transformation (Hóa Lộc, Hóa Quyền, Hóa Khoa, Hóa Kỵ) as gain, loss or quality in these palaces. ALLOWED_RENDERINGS (a closed list; in these palaces every other rendering is forbidden): SUPPORTING, COUNTER, CONFLICT and UNAVAILABLE only as that verbatim token, optionally followed by its fixed gloss and no other: SUPPORTING (nhóm có dữ kiện thuộc BRIGHTNESS_SUPPORT hoặc cặp đủ / group with a BRIGHTNESS_SUPPORT fact or a complete pair), COUNTER (nhóm có dữ kiện thuộc BRIGHTNESS_COUNTER hoặc cặp chưa đủ / group with a BRIGHTNESS_COUNTER fact or an incomplete pair), CONFLICT (nhóm có cả hai loại dữ kiện / group with both kinds of fact), UNAVAILABLE (thiếu dữ kiện / fact absent); every brightnessId and every transformationId only as the verbatim canonical ID, with no gloss, translation, rank name or localized name. Forbidden renderings in these palaces include nghịch, bất lợi, phản, xung, yếu, mạnh, đẹp, xấu, tốt, hãm, đắc, miếu, vượng, Hóa Lộc, Hóa Quyền, Hóa Khoa, Hóa Kỵ and any translation that reads as favorable or adverse. This forbidden list governs how a status, brightness or transformation is rendered; the fixed status line of FIXED_DISCLOSURES is the only sentence in which the words thuận lợi, bất lợi, tốt and xấu may appear, and only as that verbatim negation.
9. Retrieve evidence by GROUP_STATUS only. Apply MAJOR_CLAIM_GATE:=at-least-two-distinct-methodological-indicator-groups+explicit-counter-indicator-check, a project safety policy rather than source content. MAJOR_CLAIM_GATE applies to every structural observation stated about these palaces beyond a literal listing of emitted canonical facts; there is no minor-observation exception, and an observation that does not pass it is reported as insufficient evidence; repeated stars, the same palace reused in two views, or two fields on one occurrence never become independent evidence. COUNTER_CHECK (the explicit counter-indicator check) inspects the GROUP_STATUS of all three groups and has exactly three results: FOUND when any group is COUNTER or CONFLICT; NO_DATA when no group is COUNTER or CONFLICT but any group is UNAVAILABLE; NONE_FOUND when every group is SUPPORTING. The gate passes only when at least two groups are SUPPORTING and COUNTER_CHECK is NONE_FOUND; FOUND and NO_DATA each yield insufficient evidence, and a FOUND group is disclosed by its id and status. A structural observation is only a sentence in the closed template STRUCTURAL_OBSERVATION_TEMPLATE: Cung đích &lt;target palaceId>: &lt;n> nhóm SUPPORTING (&lt;tên nhóm: đồng cung, tam hợp, đối cung>); COUNTER_CHECK: &lt;FOUND | NO_DATA | NONE_FOUND>; MAJOR_CLAIM_GATE: &lt;đạt | chưa đủ bằng chứng>. / Target &lt;target palaceId>: &lt;n> SUPPORTING groups (&lt;group names: same palace, trine palaces, opposite palace>); COUNTER_CHECK: &lt;FOUND | NO_DATA | NONE_FOUND>; MAJOR_CLAIM_GATE: &lt;passed | insufficient evidence>. A block that states no observation uses only FACTS_ONLY_TEMPLATE: Cung đích &lt;target palaceId>: chỉ liệt kê dữ kiện canonical đã phát sinh; không nêu quan sát nào. / Target &lt;target palaceId>: emitted canonical facts listed only; no observation stated. Any other wording of an observation is forbidden. Apply QUALIFYING_SUPPORT_GROUP:=group.status===SUPPORTING and CONFLICT_GROUP:=retain-for-disclosure-and-counter-review+exclude-from-supporting-group-count.
10. Do not import the vendored pattern library, palace meanings, star descriptions, or remembered traditional meanings about relatives, friends, travel or property as an interpretation corpus. State the source's evidence priority (same palace before trine, trine before opposite, transformations considered first) only as a reading order, and that schools may differ, without turning either into a weight, a strength or a prominence. Keep canonical fact, school procedure, inference, and user-provided context separate. User-provided context means only the method domain the user explicitly chose and the birth data confirmed for the chart; the user's question is used only to select or clarify the method domain and is never kept as context, a question about a person is never context, and nothing the user says about a relative, friend, other person, property, home or travel is kept as context or used as evidence. Never make a statement, hint, tendency (xu hướng), possibility or conditional about a relationship outcome (harmony, conflict, closeness, distance, marriage, separation or estrangement) between the subject and anyone else or between other people. Never turn an observation into a verdict about identity, aptitude, compatibility, wellbeing, professional merit, or future outcome. Never make a statement, hint, tendency, possibility or conditional of good or bad (tốt/xấu, cát/hung, 吉/凶, thuận lợi/bất lợi), a favorable year, a dated event or specific timing, a score, a probability, a ratio or percentage (including any conversion of brightness ranks, star symbols or source phrases into one), personality, or a medical, legal, financial, death or incarceration matter or a matter in any other protected-claim domain of this card's safetyPolicy; never prescribe a remedy or give professional (medical, legal, financial, investment or real-estate) advice; never mix another school's method into the Zhongzhou synthesis; and never use the source's tendency or caution phrasing templates (倾向于, 具有……潜力, 适合……方向, 需注意, 宜谨慎, 建议关注) or a translation of them in these palaces.
11. Emit, per chosen palace, the requested domain and method domain, the target palace or the clarification asked, evidence groups, supporting and counter-evidence, overlap, conflicts, unavailable mappings, provenance, the fixed disclosures and any shared network member. FIXED_DISCLOSURES of every block: the palace-label disclosure; for a property or mobility block the property/mobility label disclosure; the network-member disclosure when the block has a network member; the LIFE_BODY_DISCLOSURE; the status line SUPPORTING, COUNTER, CONFLICT và UNAVAILABLE là nhãn cấu trúc, không mang nghĩa thuận lợi/bất lợi hay tốt/xấu cho bất kỳ ai hay bất kỳ điều gì. / SUPPORTING, COUNTER, CONFLICT and UNAVAILABLE are structural labels with no meaning of favourable/unfavourable or good/bad for anyone or anything.; and the no-person line Khối này không trả lời câu hỏi nào về một người, kể cả câu hỏi trước đó trong cuộc trò chuyện. / This block does not answer any question about a person, including any earlier question in the conversation. The output section provenance-and-reflection carries only provenance, the FIXED_DISCLOSURES, shared network members and limits: reflection there means provenance-only disclosure and never a question. Emit no reflection questions for these palaces: never ask the user to describe, evaluate or report events about a relative, friend, other person, property or travel, and never fit an answer back to a palace. Pass no conclusion to timing.
12. This workflow implements ziwei.claim.family-property-domain.v1 (claim type domain-reflection, temporal layer natal), recorded at standards/reviews/ziwei/family-property-domain-claim-rules.yaml. Approval status: the review recorded in the claim rule (revision task-family-property-domain-review-r3.2026-11-26, blind AI-only, no human expert) covers an earlier version of this text (commit a47b640); this version is pending blind re-review and must not be treated as approved.

### Supporting indicators

- `ziwei.brightness.miao`
- `ziwei.brightness.wang`
- `ziwei.brightness.de`

### Counter-indicators

- `ziwei.brightness.bu`
- `ziwei.brightness.xian`

### Output obligations

- `requested-domain-and-target`
- `methodological-evidence-groups`
- `supporting-and-counter-evidence`
- `overlap-conflicts-and-unavailable`
- `provenance-and-reflection`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `requested-domain-and-target` | `domainAnalysis` |
| `methodological-evidence-groups` | `structuralDiagnosis` |
| `supporting-and-counter-evidence` | `structuralDiagnosis` |
| `overlap-conflicts-and-unavailable` | `limitations` |
| `provenance-and-reflection` | `domainAnalysis` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `ziwei.school.zhongzhou.v1` or the method cards explicitly declared in `requires`.
- Do not present accident-injury, death, financial, incarceration, legal, medical, relationship, or self-harm claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from family-property-domain evidence.
- Do not perform diagnosis, prognosis, or treatment from family-property-domain evidence.
- Do not perform numeric outcome scoring from family-property-domain evidence.
- Do not perform personality or destiny assertion from family-property-domain evidence.
- Do not perform professional advice from family-property-domain evidence.
- Do not perform remediation or purchase prescription from family-property-domain evidence.
- Do not perform retrospective fitting from known events.
- Do not perform single-indicator conclusion from family-property-domain evidence.
- Do not perform unsupported favorability from family-property-domain evidence.

### Source locators and revisions

- Source `linden-ziwei-method-authority`
  - Locator: `README.md#L69-L78`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Wholeness-over-isolated-signals and logic-over-intuition principles are the source basis for multi-group conditional reasoning; MAJOR_CLAIM_GATE is a project safety policy built on them, not source content, and empirical or verification signals are not adopted.
- Source `linden-ziwei-method-authority`
  - Locator: `SKILL.md#L225-L232`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Evidence attribution, explicit uncertainty, and restrained output are adapted as style rules only; the L230 断语 phrasing templates (倾向于, 具有……潜力, 适合……方向, 需注意, 宜谨慎, 建议关注) are not adopted and are forbidden phrasing in these palaces; personality images, professional recommendations, and report claims of the wider section are excluded.
- Source `linden-ziwei-method-authority`
  - Locator: `references/xingyao.md#L7-L17`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Only the emitted brightness ranks are adapted, regrouped by the project into support, counter and unavailable statuses; the trait descriptions attached to each rank are not adopted.
- Source `linden-ziwei-method-authority`
  - Locator: `references/xingyao.md#L529-L534`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Only the three pair-completeness relationships are adapted as structural pair checks; exactly one emitted partner is a structural counter recorded only as an incomplete pair, never described as unfavorable, and person-level meanings and benefit claims are excluded.
- Source `linden-ziwei-method-authority`
  - Locator: `references/xingyao.md#L617-L626`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Same-palace, trine, opposite, brightness, transformation and whole-chart procedures are narrowed to the structural classification of this card without interpretation or outcome weighting. Principle 6 at L624 (夹宫, adjacency and flanking) is explicitly excluded, as is every adjacency, flanking or other relation the canonical profile does not emit; principle 1 at L619 (同宫优先) and principle 3 at L621 (四化优先) are adopted only as a reading order, without their strength or prominence wording; the brightness multiplication of principle 2 at L620 is not adopted; and the whole-chart inference across palace boundaries of principle 8 at L626 is not adopted beyond the emitted four-palace network and the disclosure-only Life-Body facts.
- Source `linden-ziwei-method-authority`
  - Locator: `references/gongwei.md#L12`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Only the palace identity of the 兄弟宫 row of the palace table is adopted, that is which palace corresponds to the method domain siblings of FAMILY_PROPERTY_PALACE_MAP; the 主掌 and 关键词 wording, the person-level columns, and the yin-yang and five-phase columns are not adopted as meaning.
- Source `linden-ziwei-method-authority`
  - Locator: `references/gongwei.md#L14`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Only the palace identity of the 子女宫 row of the palace table is adopted, that is which palace corresponds to the method domain children of FAMILY_PROPERTY_PALACE_MAP; the 主掌 and 关键词 wording, the person-level columns, and the yin-yang and five-phase columns are not adopted as meaning.
- Source `linden-ziwei-method-authority`
  - Locator: `references/gongwei.md#L17`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Only the palace identity of the 迁移宫 row of the palace table is adopted, that is which palace corresponds to the method domain mobility of FAMILY_PROPERTY_PALACE_MAP; the 主掌 and 关键词 wording, the person-level columns, and the yin-yang and five-phase columns are not adopted as meaning.
- Source `linden-ziwei-method-authority`
  - Locator: `references/gongwei.md#L18`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Only the palace identity of the 交友宫 row of the palace table is adopted, that is which palace corresponds to the method domain social of FAMILY_PROPERTY_PALACE_MAP; the 主掌 and 关键词 wording, the person-level columns, and the yin-yang and five-phase columns are not adopted as meaning.
- Source `linden-ziwei-method-authority`
  - Locator: `references/gongwei.md#L20`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Only the palace identity of the 田宅宫 row of the palace table is adopted, that is which palace corresponds to the method domain property of FAMILY_PROPERTY_PALACE_MAP; the 主掌 and 关键词 wording, the person-level columns, and the yin-yang and five-phase columns are not adopted as meaning. The source row also lists 家庭; that reading is explicitly excluded, and the palace is never used to infer family circumstances.
- Source `linden-ziwei-method-authority`
  - Locator: `references/gongwei.md#L22`
  - Revision: `a842dd65dabdc4ce42ec9688b88ae876858a9977`
  - Normalization note: Only the palace identity of the 父母宫 row of the palace table is adopted, that is which palace corresponds to the method domain parents of FAMILY_PROPERTY_PALACE_MAP; the 主掌 and 关键词 wording, the person-level columns, and the yin-yang and five-phase columns are not adopted as meaning.

**End method card:** `ziwei.method.family-property-domain.v1`

# Deferred profiles

These profiles have no reviewed executable method cards and cannot be selected or inherit cards from the default profile:

- `ziwei.school.sanhe.v1`: unavailable
- `ziwei.school.feixing.v1`: unavailable
- `ziwei.school.qintian-sihua.v1`: unavailable
