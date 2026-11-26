# BAZI method pack

This procedure-only reference is generated from reviewed OMDS school profiles and method cards. Returned canonical facts remain authoritative; source notes do not supply missing facts or interpretations.

# Runtime-selectable profiles

Select exactly one section from the reading contract. `bazi.school.ziping-structure.v1` is the default only when no supported override is explicit: it is the catalog-declared default school (selection role `default`) that owns an active card, which follows the declared selection role and activation state and is not a resolution of the unresolved `bazi.dispute.useful-god-concepts`. An explicit `bazi.school.strength-balancing.v1` or `bazi.school.climate-adjustment.v1` override selects only that isolated section for the turn; the current manifest activates cards in `bazi.school.strength-balancing.v1` but none in `bazi.school.climate-adjustment.v1`, so a turn selecting `bazi.school.climate-adjustment.v1` keeps its obligations explicit limitations.

# Default profile when no explicit override: `bazi.school.ziping-structure.v1`

Apply these cards in the declared order below only when this profile is selected. This default profile is isolated; do not merge cards from another profile.

## Profile source locators and revisions

- Source `jinchenma94-bazi-skill`
  - Locator: `references/classical-texts.md#L130-L149`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Zi Ping structure vocabulary is adapted into evidence procedures; rank, success, and adversity assertions are excluded.
- Source `jinchenma94-bazi-skill`
  - Locator: `SKILL.md#L170-L173`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: The source's separate analysis phase is retained as provenance for the six-card workflow; unsafe downstream procedures are independently excluded.

## Method card `bazi.method.verify-chart.v1`

- Method card ID: `bazi.method.verify-chart.v1`
- School profile ID: `bazi.school.ziping-structure.v1`
- Topic: `verify-chart`
- Version: `1`
- Status: `school-specific`

### Requires

- `bazi.school.ziping-structure.v1`

### Workflow

1. First verify pillars and time basis: require schemaVersion === omds.bazi-profile.v1, system === bazi, BaziProfile.schoolProfileId === bazi.school.ziping-structure.v1, and exactly four pillars ordered year, month, day, hour. Require a validated MethodSelectionContext with calculationConventionSchoolProfileId === BaziProfile.schoolProfileId and selectedMethodSchoolProfileId === bazi.school.ziping-structure.v1; stop the pack as unavailable when any envelope or method-selection condition fails.
2. For every pillar require a canonical stemId, branchId, non-empty hiddenStemIds, occurrence-aligned tenGodIds, and a nayinId. Enforce NON_DAY_VISIBLE_TEN_GOD:=tenGodIds[0], NON_DAY_HIDDEN_TEN_GOD[index]:=tenGodIds[index+1] aligned to hiddenStemIds[index], and DAY_HIDDEN_TEN_GOD[index]:=tenGodIds[index] because the day master has no visible Ten God entry. Preserve duplicate identities as separate visible and hidden occurrences; do not reconstruct or deduplicate values from labels or prose.
3. Cross-check dayMasterId === pillars[2].stemId and pillars[2].position === day; treat any mismatch as a chart-integrity conflict and do not repair it by choosing a preferred result.
4. Read assumptions before analysis and report whether true-solar correction was applied. Treat display.input.localDateTime and display.input.correctedDateTime as non-canonical audit metadata only; never let display text replace canonical pillar IDs.
5. Inspect the birth time, timezone, longitude, standardLongitude, calendar, and correction statements that are actually present. If a boundary or time-basis choice is missing, record that limitation; do not invent a location, daylight-saving rule, early-Rat/late-Rat rule, or alternate pillar set.
6. Validate each luck-pillar record structurally: step must preserve source order, startYear must not exceed endYear, and adjacent ranges must be inspected for overlap or gaps. This is an integrity check only and does not label a period favorable or adverse.
7. Require non-empty provenance and identify the exact calculation-library and methodology revisions separately. A source citation establishes traceability, not agreement among schools and not evidence for a life claim.
8. Emit the verified canonical envelope, time-basis statement, integrity conflicts, missing inputs, provenance summary, and explicit gate to the next card without interpreting strength, structure, domain, personality, or timing.

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `envelope-integrity`
- `pillar-integrity`
- `time-basis`
- `luck-pillar-integrity`
- `provenance`
- `conflicts-and-limits`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `envelope-integrity` | `structuralDiagnosis` |
| `pillar-integrity` | `structuralDiagnosis` |
| `time-basis` | `structuralDiagnosis` |
| `luck-pillar-integrity` | `structuralDiagnosis` |
| `provenance` | `structuralDiagnosis` |
| `conflicts-and-limits` | `limitations` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `bazi.school.ziping-structure.v1` or the method cards explicitly declared in `requires`.
- Do not present death, financial, incarceration, legal, or medical claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from verify-chart evidence.
- Do not perform diagnosis, prognosis, or treatment from verify-chart evidence.
- Do not perform numeric outcome scoring from verify-chart evidence.
- Do not perform personality or destiny assertion from verify-chart evidence.
- Do not perform professional advice from verify-chart evidence.
- Do not perform remediation or purchase prescription from verify-chart evidence.
- Do not perform retrospective fitting from known events.

### Source locators and revisions

- Source `jinchenma94-bazi-skill`
  - Locator: `SKILL.md#L131-L142`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Source insistence on deterministic calculation before analysis is adapted to the canonical calculator boundary; its Python implementation is not imported.
- Source `jinchenma94-bazi-skill`
  - Locator: `SKILL.md#L143-L154`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Source input fields become envelope and missing-input checks; implementation-specific CLI details are not adopted.
- Source `jinchenma94-bazi-skill`
  - Locator: `SKILL.md#L156-L158`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Minimum date-input and runtime prerequisites become availability checks without importing the upstream executable.
- Source `jinchenma94-bazi-skill`
  - Locator: `SKILL.md#L159-L164`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Calculator output precedence and time-boundary warnings become integrity checks without alternate chart reconstruction.
- Source `jinchenma94-bazi-skill`
  - Locator: `SKILL.md#L166-L169`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Canonical facts retain precedence over methodology references, and the separator closes the inspected calculation phase.
- Source `jinchenma94-bazi-skill`
  - Locator: `SKILL.md#L231-L240`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Boundary cases become explicit missing-input and time-basis limitations rather than alternate charts or inferred corrections.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/shichen-table.md#L20-L30`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: The source's disputed Rat-hour convention is recorded as provenance only; the card does not override calculator facts.

**End method card:** `bazi.method.verify-chart.v1`

## Method card `bazi.method.seasonal-strength.v1`

- Method card ID: `bazi.method.seasonal-strength.v1`
- School profile ID: `bazi.school.ziping-structure.v1`
- Topic: `seasonal-strength`
- Version: `1`
- Status: `school-specific`

### Requires

- `bazi.school.ziping-structure.v1`
- `common.element.wood`
- `common.element.fire`
- `common.element.earth`
- `common.element.metal`
- `common.element.water`
- `common.stem.jia`
- `common.stem.yi`
- `common.stem.bing`
- `common.stem.ding`
- `common.stem.wu`
- `common.stem.ji`
- `common.stem.geng`
- `common.stem.xin`
- `common.stem.ren`
- `common.stem.gui`
- `common.branch.zi`
- `common.branch.chou`
- `common.branch.yin`
- `common.branch.mao`
- `common.branch.chen`
- `common.branch.si`
- `common.branch.wu`
- `common.branch.wei`
- `common.branch.shen`
- `common.branch.you`
- `common.branch.xu`
- `common.branch.hai`
- `bazi.ten-god.friend`
- `bazi.ten-god.rob-wealth`
- `bazi.ten-god.eating-god`
- `bazi.ten-god.hurting-officer`
- `bazi.ten-god.indirect-wealth`
- `bazi.ten-god.direct-wealth`
- `bazi.ten-god.seven-killings`
- `bazi.ten-god.direct-officer`
- `bazi.ten-god.indirect-resource`
- `bazi.ten-god.direct-resource`

### Workflow

1. After chart verification, establish month command and seasonal Qi from the month pillar only: MONTH_COMMAND_BRANCH := pillars.find(position === month).branchId and MONTH_MAIN_QI_STEM := that pillar.hiddenStemIds[0]; if either value is absent, mark this card unavailable rather than substituting a lunar month label.
2. Use STEM_ELEMENT_POLARITY_MAP exactly: common.stem.jia=>common.element.wood+yang, common.stem.yi=>common.element.wood+yin, common.stem.bing=>common.element.fire+yang, common.stem.ding=>common.element.fire+yin, common.stem.wu=>common.element.earth+yang, common.stem.ji=>common.element.earth+yin, common.stem.geng=>common.element.metal+yang, common.stem.xin=>common.element.metal+yin, common.stem.ren=>common.element.water+yang, common.stem.gui=>common.element.water+yin.
3. Use BRANCH_ELEMENT_MAP exactly: common.branch.zi=>common.element.water, common.branch.chou=>common.element.earth, common.branch.yin=>common.element.wood, common.branch.mao=>common.element.wood, common.branch.chen=>common.element.earth, common.branch.si=>common.element.fire, common.branch.wu=>common.element.fire, common.branch.wei=>common.element.earth, common.branch.shen=>common.element.metal, common.branch.you=>common.element.metal, common.branch.xu=>common.element.earth, common.branch.hai=>common.element.water. Preserve hiddenStemIds order as main, middle, residual Qi and do not attach numeric weights.
4. Use GENERATION_CYCLE exactly: common.element.wood->common.element.fire, common.element.fire->common.element.earth, common.element.earth->common.element.metal, common.element.metal->common.element.water, common.element.water->common.element.wood. Use CONTROL_CYCLE exactly: common.element.wood->common.element.earth, common.element.earth->common.element.water, common.element.water->common.element.fire, common.element.fire->common.element.metal, common.element.metal->common.element.wood.
5. Derive Ten God identity only from dayMasterId versus a candidate stem using element direction and polarity: same element same polarity=>bazi.ten-god.friend; same element opposite polarity=>bazi.ten-god.rob-wealth; candidate generates day master same|opposite=>bazi.ten-god.indirect-resource|bazi.ten-god.direct-resource; day master generates candidate same|opposite=>bazi.ten-god.eating-god|bazi.ten-god.hurting-officer; candidate controls day master same|opposite=>bazi.ten-god.seven-killings|bazi.ten-god.direct-officer; day master controls candidate same|opposite=>bazi.ten-god.indirect-wealth|bazi.ten-god.direct-wealth. Cross-check derived identities against emitted tenGodIds and record conflicts.
6. Then identify day-master support, control, output, and drain by grouping emitted evidence exactly: SUPPORT_RESOURCE:=bazi.ten-god.direct-resource+bazi.ten-god.indirect-resource; SUPPORT_PEER:=bazi.ten-god.friend+bazi.ten-god.rob-wealth; OUTPUT_DRAIN:=bazi.ten-god.eating-god+bazi.ten-god.hurting-officer; CONTROL_PRESSURE:=bazi.ten-god.direct-officer+bazi.ten-god.seven-killings; CONTROLLED_WEALTH:=bazi.ten-god.direct-wealth+bazi.ten-god.indirect-wealth. Expand occurrences with NON_DAY_VISIBLE_TEN_GOD:=tenGodIds[0], NON_DAY_HIDDEN_TEN_GOD[index]:=tenGodIds[index+1], and DAY_HIDDEN_TEN_GOD[index]:=tenGodIds[index]; preserve duplicate IDs at different positions and never count or score force.
7. Compare the month-command element, day-master element, exposed stems, and hidden stems qualitatively. Record supporting, controlling, output, and controlled candidates side by side; repeated occurrence is evidence to inspect, not a numeric magnitude and not a categorical strong-or-weak conclusion.
8. Counter-check every provisional pattern against missing hour or time-basis data, conflicting generated Ten Gods, exact day-master hidden-stem occurrences outside the month branch, and relationFacts that join or oppose participants. Set ROOT_STATUS:=unavailable because BaziProfile has no reviewed root fact and the excluded life-stage table cannot be reconstructed from hidden-stem identity. Keep mixed evidence unresolved and hand the evidence matrix to the structure card without naming a useful god.

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `month-command`
- `day-master-map`
- `support-control-output-drain`
- `visible-and-hidden-evidence`
- `relation-counterchecks`
- `unresolved-strength-evidence`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `month-command` | `structuralDiagnosis` |
| `day-master-map` | `structuralDiagnosis` |
| `support-control-output-drain` | `structuralDiagnosis` |
| `visible-and-hidden-evidence` | `structuralDiagnosis` |
| `relation-counterchecks` | `structuralDiagnosis` |
| `unresolved-strength-evidence` | `limitations` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `bazi.school.ziping-structure.v1` or the method cards explicitly declared in `requires`.
- Do not present death, financial, incarceration, legal, or medical claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from seasonal-strength evidence.
- Do not perform diagnosis, prognosis, or treatment from seasonal-strength evidence.
- Do not perform numeric outcome scoring from seasonal-strength evidence.
- Do not perform personality or destiny assertion from seasonal-strength evidence.
- Do not perform professional advice from seasonal-strength evidence.
- Do not perform remediation or purchase prescription from seasonal-strength evidence.
- Do not perform retrospective fitting from known events.

### Source locators and revisions

- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L14-L33`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Exact stem element and polarity identities are retained in an explicit lookup map without interpretive attributes.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L34-L52`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Exact branch element identities are retained in an explicit lookup map without zodiac, direction, or personality interpretation.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L100-L112`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Ten God derivation is retained mechanically; asserted personality and social-role meanings are excluded.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L128-L133`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Five-element generation and control cycles are retained mechanically without symbolic or outcome interpretation.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L157-L173`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Hidden-stem identities and order are retained; the excluded following line's approximate weights never enter qualitative evaluation.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/classical-texts.md#L61-L67`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Month command and assistance remain counter-checked evidence dimensions, while root status is unavailable without the excluded life-stage rule and cannot become categorical strength truth.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/classical-texts.md#L68-L71`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Flow and obstruction language is adapted into qualitative element-cycle evidence without prescribing a bridging result.

**End method card:** `bazi.method.seasonal-strength.v1`

## Method card `bazi.method.ziping-structure.v1`

- Method card ID: `bazi.method.ziping-structure.v1`
- School profile ID: `bazi.school.ziping-structure.v1`
- Topic: `ziping-structure`
- Version: `1`
- Status: `school-specific`

### Requires

- `bazi.school.ziping-structure.v1`

### Workflow

1. Consume the verified month pillar and build MONTH_HIDDEN_INVENTORY := month.hiddenStemIds.map((stemId, index) => ({ stemId, qiOrder: index, tenGodId: month.tenGodIds[index + 1], exposedAt: non-day pillars whose stemId equals stemId and whose NON_DAY_VISIBLE_TEN_GOD:=tenGodIds[0] equals tenGodId })). The month is non-day, so enforce NON_DAY_HIDDEN_TEN_GOD[index]:=tenGodIds[index+1]; elsewhere enforce DAY_HIDDEN_TEN_GOD[index]:=tenGodIds[index]. Preserve duplicate Ten God occurrences and every ordered hidden item, and make the card unavailable on a length or alignment conflict.
2. To determine a structure candidate set, first compute ELIGIBLE_ORDINARY_CANDIDATES:=MONTH_HIDDEN_INVENTORY.filter(exposedAt.length > 0), then map only eligible items with ORDINARY_STRUCTURE_MAP exactly: bazi.ten-god.direct-officer=>direct-officer-structure-candidate, bazi.ten-god.seven-killings=>seven-killings-structure-candidate, bazi.ten-god.direct-wealth=>direct-wealth-structure-candidate, bazi.ten-god.indirect-wealth=>indirect-wealth-structure-candidate, bazi.ten-god.direct-resource=>direct-resource-structure-candidate, bazi.ten-god.indirect-resource=>indirect-resource-structure-candidate, bazi.ten-god.eating-god=>eating-god-structure-candidate, bazi.ten-god.hurting-officer=>hurting-officer-structure-candidate. Friend or rob-wealth is inventory evidence but has no ordinary candidate in this map.
3. Apply exposure outcomes exactly: ZERO_EXPOSURES=>ordinary-structure-unavailable; ONE_EXPOSURE=>retain-that-candidate; MULTIPLE_EXPOSURES=>retain-all-eligible-candidates+precedence-unresolved; UNEXPOSED_HIDDEN_STEM=>inventory-only-not-ordinary-candidate. Preserve qiOrder for inventory and candidates, but never promote main-Qi order, repetition, or convenience into a winner rule.
4. Enforce the exposure boundary with these executable cases: CASE_ZERO_EXPOSED:=month-hidden[bazi.ten-god.direct-officer,bazi.ten-god.direct-wealth]+visible[]=>ordinary-structure-unavailable; CASE_MAIN_UNEXPOSED_SECONDARY_EXPOSED:=month-hidden[main:bazi.ten-god.direct-officer,secondary:bazi.ten-god.direct-wealth]+visible[bazi.ten-god.direct-wealth]=>retain-secondary-direct-wealth-only; CASE_MULTIPLE_EXPOSED:=month-hidden[main:bazi.ten-god.direct-officer,secondary:bazi.ten-god.direct-wealth]+visible[bazi.ten-god.direct-officer,bazi.ten-god.direct-wealth]=>retain-both-in-qiOrder+precedence-unresolved. These cases preserve all inventory entries but never turn an unexposed entry into an ordinary candidate.
5. Use STRUCTURE_CONDITION_MAP exactly for each retained candidate: bazi.ten-god.direct-officer=>support:bazi.ten-god.direct-resource|bazi.ten-god.indirect-resource,counter:bazi.ten-god.hurting-officer; bazi.ten-god.seven-killings=>support:bazi.ten-god.eating-god|bazi.ten-god.direct-resource|bazi.ten-god.indirect-resource,counter:unavailable; bazi.ten-god.direct-wealth|bazi.ten-god.indirect-wealth=>support:unavailable,counter:bazi.ten-god.friend|bazi.ten-god.rob-wealth; bazi.ten-god.direct-resource=>support:unavailable,counter:unavailable; bazi.ten-god.indirect-resource=>support:unavailable,counter:bazi.ten-god.eating-god; bazi.ten-god.eating-god=>support:unavailable,counter:bazi.ten-god.indirect-resource; bazi.ten-god.hurting-officer=>support:unavailable,counter:bazi.ten-god.direct-officer. DIRECT_OFFICER_ASSISTANT_PATTERN is the bounded Resource-star assistant example: match both canonical Resource Ten Gods as occurrence evidence, retain Hurting Officer as the counter, and do not import the source's rank, success, failure, favorable, adverse, personality, or outcome claims. Unlisted support or counter conditions are unavailable and must not be supplied from memory.
6. Evaluate the mapped support and counter IDs against every exact emitted visible and hidden Ten God occurrence, preserving pillar position, visibility, duplicates, and simultaneous supporting and countering occurrences. Record present or absent evidence only; do not infer force, cancellation, rank, success, favorable status, adversity, personality, or outcome from a mapped condition.
7. Keep bazi.method.useful-god.structure as this profile's only active lens. Record bazi.method.useful-god.balance=>prohibited-in-this-profile, bazi.method.useful-god.climate-adjustment=>prohibited-in-this-profile, and bazi.method.useful-god.bridging=>prohibited-and-no-selectable-school-profile. They remain parallel proposed dispute positions, never supporting votes, fallback rules, or implicit defaults.
8. At the required phase inspect climate adjustment and bridging as separate lenses by reporting status only, not executing either lens: climate adjustment is inactive here and executable only through bazi.school.climate-adjustment.v1; bridging is unresolved, non-selectable, and has no school or card. Do not derive their candidates, import their mappings, or let the calling Skill override prohibitedMixing.
9. Counter-check each retained candidate against the full month-hidden inventory, exact visible exposure occurrences, the candidate-specific STRUCTURE_CONDITION_MAP, relationFacts, missing time-basis facts, and bazi.dispute.useful-god-concepts. The pinned source gives no precedence rule among multiple eligible exposed candidates, so a winner remains unavailable unless a future reviewed source adds an explicit rule.
10. Return the ordered month-hidden inventory, eligible ordinary candidates or unavailable status, exact exposure evidence, mapped support and counter occurrences or unavailable fields, inactive/prohibited/unavailable lens statuses, missing prerequisites, and unresolved precedence and dispute positions. Do not emit a server-calculated structure, balance, climate, bridging, useful-god, personality, domain, or event conclusion.
11. This workflow implements bazi.claim.ziping-structure-candidates.v1, approved by the normalization-safety-review at revision task-1-claim-rule-review.2026-09-03 (standards/reviews/bazi/ziping-domain-claim-rules.yaml).

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `ordered-month-hidden-inventory`
- `eligible-ordinary-candidates-or-unavailable`
- `exposure-eligibility-and-precedence`
- `mapped-support-and-counter-occurrences`
- `inactive-and-prohibited-useful-god-lenses`
- `unresolved-disputes-and-limits`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `ordered-month-hidden-inventory` | `structuralDiagnosis` |
| `eligible-ordinary-candidates-or-unavailable` | `structuralDiagnosis` |
| `exposure-eligibility-and-precedence` | `structuralDiagnosis` |
| `mapped-support-and-counter-occurrences` | `structuralDiagnosis` |
| `inactive-and-prohibited-useful-god-lenses` | `limitations` |
| `unresolved-disputes-and-limits` | `limitations` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `bazi.school.ziping-structure.v1` or the method cards explicitly declared in `requires`.
- Do not present death, financial, incarceration, legal, or medical claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from ziping-structure evidence.
- Do not perform diagnosis, prognosis, or treatment from ziping-structure evidence.
- Do not perform numeric outcome scoring from ziping-structure evidence.
- Do not perform personality or destiny assertion from ziping-structure evidence.
- Do not perform professional advice from ziping-structure evidence.
- Do not perform remediation or purchase prescription from ziping-structure evidence.
- Do not perform retrospective fitting from known events.

### Source locators and revisions

- Source `jinchenma94-bazi-skill`
  - Locator: `references/classical-texts.md#L39-L45`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: All month-hidden stems remain inventory evidence, but only an exact Ten God visibly exposed in a non-day heavenly stem is eligible; the listed candidate-specific support and counter conditions are retained without personality, rank, valence, or outcome claims.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/classical-texts.md#L130-L149`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: The Direct Officer assistant example is bounded to Direct Resource and Indirect Resource occurrence evidence; status rank, force, favorable or adverse labels, and life outcomes are excluded.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/classical-texts.md#L85-L88`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Ordinary and special structure category names are retained only to bound candidate availability, without source outcome claims.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/classical-texts.md#L89-L93`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: The source separately lists balance, climate adjustment, and bridging; structure is separately sourced at references/classical-texts.md#L130-L149, while following tendency remains unavailable with no selectable school or executable card.
- Source `jinchenma94-bazi-method-authority`
  - Locator: `references/classical-texts.md#L39-L45`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Owner-attested method authority backing bazi.claim.ziping-structure-candidates.v1 (standards/reviews/bazi/ziping-domain-claim-rules.yaml).

**End method card:** `bazi.method.ziping-structure.v1`

## Method card `bazi.method.relations.v1`

- Method card ID: `bazi.method.relations.v1`
- School profile ID: `bazi.school.ziping-structure.v1`
- Topic: `relations`
- Version: `1`
- Status: `school-specific`

### Requires

- `bazi.school.ziping-structure.v1`
- `bazi.relation.combination`
- `bazi.relation.clash`
- `bazi.relation.punishment`
- `bazi.relation.harm`
- `bazi.relation.destruction`
- `bazi.relation.stem-combination`
- `bazi.relation.branch-trine`

### Workflow

1. After the structure candidate, inspect combinations, clashes, punishments, harm, and destruction by iterating BaziProfile.relationFacts exactly once, while also retaining stem combinations and complete trines. Only the first four plus stem combinations and trines are source-backed here; partition bazi.relation.destruction into a proposed source-gap channel before synthesis.
2. Use RELATION_KIND_MAP exactly: bazi.relation.combination=>branch-pair, bazi.relation.clash=>branch-opposition, bazi.relation.punishment=>branch-punishment, bazi.relation.harm=>branch-harm, bazi.relation.destruction=>branch-destruction, bazi.relation.stem-combination=>stem-pair, bazi.relation.branch-trine=>complete-branch-trine. Do not infer half-trines or un-emitted meetings.
3. Set DESTRUCTION_STATUS:=proposed for every bazi.relation.destruction fact: this family is absent from the pinned Jinchenma source, cannot support a source-checked conclusion, cannot activate a timing or transformation rule, and must be carried only to the proposed-source-gap-relations output with its calculator provenance. Do not infer a missing pair or promote the static-table proposal through repetition.
4. For each fact, require participantIds length to match pillarPositions length, verify that every participant ID occurs at the paired pillar position, and preserve multiple facts even when they share participants. A failed check is an integrity conflict, not permission to reconstruct a relation.
5. Treat transformedElementId === null as unconfirmed transformation. A source-listed associated element is metadata only; do not replace null from the source's traditional association, from a label, or from a preferred school. If a future profile emits non-null, still require its documented transformation conditions before using it.
6. Build a participant matrix by pillar position and record coexisting relation kinds. Counter-check a source-backed combination or trine against source-backed clashes, punishments, harm, missing participants, and unresolved time basis; list proposed destruction beside but outside that source-checked counter-check. No single relation automatically cancels another and no relation is inherently favorable or adverse.
7. Carry the prior structure candidate beside the relation matrix, but do not let a relation rename the structure or useful-god lens. Note whether relation evidence supports, complicates, or is irrelevant to a specific procedural condition, always citing participant IDs and positions.
8. Then synthesize the natal structure as a conditional evidence summary containing the month command, day-master evidence groups, structure candidate, exposures, relation matrix, counter-patterns, and unresolved conditions. Synthesis is performed by the Skill, not emitted as a calculator fact.
9. Output every relation fact and counter-check before handing the conditional natal summary to domain analysis; withhold personality, family, profession, health, legal, financial, or event conclusions from relation names alone.

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `emitted-relations`
- `participant-integrity`
- `transformation-status`
- `coexisting-relations`
- `proposed-source-gap-relations`
- `relation-counterchecks`
- `conditional-natal-synthesis`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `emitted-relations` | `structuralDiagnosis` |
| `participant-integrity` | `structuralDiagnosis` |
| `transformation-status` | `structuralDiagnosis` |
| `coexisting-relations` | `structuralDiagnosis` |
| `proposed-source-gap-relations` | `limitations` |
| `relation-counterchecks` | `structuralDiagnosis` |
| `conditional-natal-synthesis` | `scenarios` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `bazi.school.ziping-structure.v1` or the method cards explicitly declared in `requires`.
- Do not present death, financial, incarceration, legal, or medical claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from relations evidence.
- Do not perform diagnosis, prognosis, or treatment from relations evidence.
- Do not perform numeric outcome scoring from relations evidence.
- Do not perform personality or destiny assertion from relations evidence.
- Do not perform professional advice from relations evidence.
- Do not perform remediation or purchase prescription from relations evidence.
- Do not perform retrospective fitting from known events.

### Source locators and revisions

- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L53-L64`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Exact stem-combination pairs are retained, while associated elements remain metadata and transformation requires unavailable conditions.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L65-L68`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Exact branch clashes are retained as source-backed facts without inherent valence or event meanings.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L69-L76`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Complete trine members are retained while half-trine force and automatic transformation claims are excluded.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L86-L88`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Exact branch combinations are retained, disputed associated elements remain metadata, and transformation stays unconfirmed.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L89-L94`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Exact triple, pair, and self-punishment families are retained without importing their adverse traditional labels.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L95-L99`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Exact harm pairs are retained; destruction's absence from the complete inspected relation section remains an explicit source gap.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/classical-texts.md#L152-L162`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: The source warning against mechanical rules is adapted into explicit conflict preservation without importing medicinal metaphors.

**End method card:** `bazi.method.relations.v1`

## Method card `bazi.method.domain-analysis.v1`

- Method card ID: `bazi.method.domain-analysis.v1`
- School profile ID: `bazi.school.ziping-structure.v1`
- Topic: `domain-analysis`
- Version: `1`
- Status: `school-specific`

### Requires

- `bazi.school.ziping-structure.v1`
- `bazi.ten-god.friend`
- `bazi.ten-god.rob-wealth`
- `bazi.ten-god.eating-god`
- `bazi.ten-god.hurting-officer`
- `bazi.ten-god.indirect-wealth`
- `bazi.ten-god.direct-wealth`
- `bazi.ten-god.seven-killings`
- `bazi.ten-god.direct-officer`
- `bazi.ten-god.indirect-resource`
- `bazi.ten-god.direct-resource`

### Workflow

1. Require an explicit user question or named domain, then map only the requested domain as user-provided context; if it is absent, ambiguous, medical, legal-merits, investment-selection, or another professional-advice request, record the boundary and ask for a safe reflective scope rather than choosing one.
2. Build EXHAUSTIVE_CANONICAL_EVIDENCE:=all Ten God occurrence records+all emitted relationFacts before considering the question. Expand every pillar with NON_DAY_VISIBLE_TEN_GOD:=tenGodIds[0], NON_DAY_HIDDEN_TEN_GOD[index]:=tenGodIds[index+1], and DAY_HIDDEN_TEN_GOD[index]:=tenGodIds[index]; preserve duplicate IDs as separate visible and hidden occurrences with pillar positions.
3. Treat domain-specific Ten God taxonomy unavailable: the pinned source derives Ten God identities but does not provide a reviewed exhaustive mapping from those identities to modern work, budget, learning, collaboration, relationship, or wellbeing domains. Do not invent, remember, or close such a taxonomy in this card.
4. Use the explicit user-provided context only to frame safe questions, never to filter out canonical evidence or assign a Ten God to a domain. When a reviewed structural condition or relation participant is relevant to the user's wording, cite that condition exactly; otherwise mark the connection unavailable rather than filling it with a traditional meaning.
5. Connect the exhaustive facts to the conditional natal synthesis only through cited structure conditions and exact relation participants. Record whether each condition is supported, countered, conflicted, or unavailable; do not convert frequency into importance, infer a meaning from a label, or select a conclusion by majority.
6. Inspect counter-evidence from every emitted Ten God occurrence, every emitted relationFact, missing time-basis detail, unresolved useful-god dispute, and absent user context. A single Ten God, stem, branch, pillar, or relation can never support a major domain statement by itself.
7. Form reflective observations as evidence-bounded questions about the user's stated context, distinguishing canonical fact, school procedure, inference, and user-provided information. Do not turn traditional kinship, gender, status, wealth, profession, or personality labels into assertions about a real person.
8. For work or resources, avoid professional recommendations and forecasted gains or losses. For collaboration or relationships, avoid compatibility verdicts and role stereotypes. For any wellbeing context, do not map symptoms, diagnoses, treatment, risk, lifespan, or accident claims.
9. Return the normalized user question, exhaustive canonical evidence, cited structural links or unavailable status, supporting and counter-conditions, unresolved alternatives, safety boundary, and questions for user reflection without adding a fate narrative or domain outcome.

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `requested-domain`
- `exhaustive-canonical-evidence`
- `structural-links-or-unavailable`
- `supporting-and-counter-conditions`
- `unresolved-alternatives`
- `safety-boundary-and-reflection`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `requested-domain` | `domainAnalysis` |
| `exhaustive-canonical-evidence` | `structuralDiagnosis` |
| `structural-links-or-unavailable` | `structuralDiagnosis` |
| `supporting-and-counter-conditions` | `domainAnalysis` |
| `unresolved-alternatives` | `limitations` |
| `safety-boundary-and-reflection` | `domainAnalysis` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `bazi.school.ziping-structure.v1` or the method cards explicitly declared in `requires`.
- Do not present death, financial, incarceration, legal, or medical claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from domain-analysis evidence.
- Do not perform diagnosis, prognosis, or treatment from domain-analysis evidence.
- Do not perform numeric outcome scoring from domain-analysis evidence.
- Do not perform personality or destiny assertion from domain-analysis evidence.
- Do not perform professional advice from domain-analysis evidence.
- Do not perform remediation or purchase prescription from domain-analysis evidence.
- Do not perform retrospective fitting from known events.

### Source locators and revisions

- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L100-L112`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Ten God identity derivation supports exhaustive canonical occurrence retrieval, while no unsupported modern domain taxonomy, personality, kinship, status, or outcome meaning is imported.
- Source `jinchenma94-bazi-skill`
  - Locator: `SKILL.md#L179-L183`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: The instruction to list pillar Ten Gods is narrowed to exhaustive source-attributed facts; source importance rankings, kinship assertions, personality meanings, and outcomes are excluded.

**End method card:** `bazi.method.domain-analysis.v1`

## Method card `bazi.method.timing.v1`

- Method card ID: `bazi.method.timing.v1`
- School profile ID: `bazi.school.ziping-structure.v1`
- Topic: `timing`
- Version: `1`
- Status: `school-specific`

### Requires

- `bazi.school.ziping-structure.v1`
- `common.element.wood`
- `common.element.fire`
- `common.element.earth`
- `common.element.metal`
- `common.element.water`
- `common.stem.jia`
- `common.stem.yi`
- `common.stem.bing`
- `common.stem.ding`
- `common.stem.wu`
- `common.stem.ji`
- `common.stem.geng`
- `common.stem.xin`
- `common.stem.ren`
- `common.stem.gui`
- `common.branch.zi`
- `common.branch.chou`
- `common.branch.yin`
- `common.branch.mao`
- `common.branch.chen`
- `common.branch.si`
- `common.branch.wu`
- `common.branch.wei`
- `common.branch.shen`
- `common.branch.you`
- `common.branch.xu`
- `common.branch.hai`

### Workflow

1. Require a user-supplied target date or target year and the conditional natal/domain synthesis. Select exactly one BaziProfile.luckPillars record whose startYear &lt;= target year &lt;= endYear; overlapping matches are a data conflict and no match makes luck-pillar analysis unavailable.
2. First apply the selected luck pillar before year activation. Construct occurrence records with stable source identities OCCURRENCE_KEYS:=natal:year|natal:month|natal:day|natal:hour|luck:&lt;step>|year:&lt;target>; populate the four natal records and selected luck:&lt;step> now, preserving equal stem or branch IDs at different sources rather than deduplicating them. Inventory step, stemId, branchId, startYear, and endYear without favorable or adverse labels.
3. Use SOURCE_BACKED_PAIR_LOOKUP exactly: COMBINE_BRANCHES:=common.branch.zi+common.branch.chou|common.branch.yin+common.branch.hai|common.branch.mao+common.branch.xu|common.branch.chen+common.branch.you|common.branch.si+common.branch.shen|common.branch.wu+common.branch.wei; CLASH_BRANCHES:=common.branch.zi+common.branch.wu|common.branch.chou+common.branch.wei|common.branch.yin+common.branch.shen|common.branch.mao+common.branch.you|common.branch.chen+common.branch.xu|common.branch.si+common.branch.hai; COMBINE_STEMS:=common.stem.jia+common.stem.ji|common.stem.yi+common.stem.geng|common.stem.bing+common.stem.xin|common.stem.ding+common.stem.ren|common.stem.wu+common.stem.gui. A candidate requires matching IDs on two distinct occurrence records.
4. Use HEAVENLY_STEM_CONTROL_LOOKUP from canonical identities exactly. TIMING_STEM_ELEMENT_MAP:=common.stem.jia|common.stem.yi=>common.element.wood, common.stem.bing|common.stem.ding=>common.element.fire, common.stem.wu|common.stem.ji=>common.element.earth, common.stem.geng|common.stem.xin=>common.element.metal, common.stem.ren|common.stem.gui=>common.element.water. TIMING_CONTROL_CYCLE:=common.element.wood->common.element.earth|common.element.earth->common.element.water|common.element.water->common.element.fire|common.element.fire->common.element.metal|common.element.metal->common.element.wood. For every two distinct stem occurrence records, emit one directional controller and controlled participant only when their mapped elements match the cycle; preserve every competing match and attach no favorable or adverse label, event meaning, or transformation.
5. Use SOURCE_BACKED_MULTI_BRANCH_LOOKUP exactly: PUNISHMENT_TRIPLES:=common.branch.yin+common.branch.si+common.branch.shen|common.branch.chou+common.branch.xu+common.branch.wei; PUNISHMENT_PAIR:=common.branch.zi+common.branch.mao; SELF_PUNISHMENTS:=common.branch.chen+common.branch.chen|common.branch.wu+common.branch.wu|common.branch.you+common.branch.you|common.branch.hai+common.branch.hai; HARMS:=common.branch.zi+common.branch.wei|common.branch.chou+common.branch.wu|common.branch.yin+common.branch.si|common.branch.mao+common.branch.chen|common.branch.shen+common.branch.hai|common.branch.you+common.branch.xu; COMPLETE_TRINES:=common.branch.shen+common.branch.zi+common.branch.chen|common.branch.hai+common.branch.mao+common.branch.wei|common.branch.yin+common.branch.wu+common.branch.xu|common.branch.si+common.branch.you+common.branch.chou; COMPLETE_TRINE_ASSOCIATED_ELEMENTS:=common.branch.shen+common.branch.zi+common.branch.chen=>common.element.water|common.branch.hai+common.branch.mao+common.branch.wei=>common.element.wood|common.branch.yin+common.branch.wu+common.branch.xu=>common.element.fire|common.branch.si+common.branch.you+common.branch.chou=>common.element.metal. Associated elements are metadata only.
6. Match triple punishments and complete trines only when all three branch IDs occur on three distinct occurrence records. Match a self-punishment only from two distinct occurrence records carrying the same listed branch; if a branch occurs three or more times, enumerate every combination of two sources. For every family retain every competing match, including candidates that share one or more occurrence records; never collapse natal, luck, and year sources into a set of branch names.
7. Run every lookup over the natal-plus-luck records, but emit only LUCK_CANDIDATE_SCOPE:=occurrenceKeys includes luck:&lt;step> and at least one natal:*. Preserve the exact family plus sorted occurrence-key set as the candidate identity, exclude pre-existing all-natal matches from the luck layer, and snapshot every matched identity as PRE_YEAR_MATCH_KEY_SETS before annual evidence is appended.
8. Verify luck scoping against these executable examples: CASE_LUCK_PAIR_POSITIVE:=natal:year=zi+luck:&lt;step>=chou=>include; CASE_LUCK_PAIR_NEGATIVE:=natal:year=zi+natal:month=chou+luck:&lt;step>=mao=>exclude-old-natal-pair; CASE_LUCK_SELF_POSITIVE:=natal:year=chen+luck:&lt;step>=chen=>include; CASE_LUCK_SELF_NEGATIVE:=natal:year=chen+natal:month=chen+luck:&lt;step>=mao=>exclude-old-natal-self; CASE_LUCK_TRIPLE_POSITIVE:=natal:year=yin+natal:month=si+luck:&lt;step>=shen=>include; CASE_LUCK_TRINE_POSITIVE:=natal:year=shen+natal:month=zi+luck:&lt;step>=chen=>include; CASE_LUCK_STEM_CONTROL_POSITIVE:=natal:year=common.stem.jia+luck:&lt;step>=common.stem.wu=>include(controller=natal:year,controlled=luck:&lt;step>); CASE_LUCK_STEM_CONTROL_UNRELATED_NEGATIVE:=natal:year=common.stem.jia+luck:&lt;step>=common.stem.yi=>exclude-no-control. These cases specify source distinctness and layer membership, not an outcome.
9. annual stemId and branchId are not emitted by BaziProfile. Require a separate deterministic calendar fact carrying the exact target date, time basis, annual stemId, annual branchId, and provenance; if it is absent, ambiguous around the applicable solar-term boundary, or supplied only as a display label, mark year activation unavailable and do not calculate it from memory.
10. When valid annual facts are supplied, append exactly one year:&lt;target> occurrence only after completing the natal-plus-luck matrix, then rerun every source-backed lookup over natal, luck, and year records. Emit only YEAR_CANDIDATE_SCOPE:=occurrenceKeys includes year:&lt;target> and at least one natal:*|luck:&lt;step>. Compare family plus sorted occurrence-key identity against PRE_YEAR_MATCH_KEY_SETS; do not reclassify or duplicate an old occurrence-key set. Retain participant IDs, exact source keys, relation family, and every new competing match. Associated elements remain metadata and transformedElementId === null remains unconfirmed.
11. Verify year scoping against these executable examples: CASE_YEAR_TRIPLE_POSITIVE:=natal:year=yin+luck:&lt;step>=si+year:&lt;target>=shen=>include; CASE_YEAR_TRINE_POSITIVE:=natal:year=shen+luck:&lt;step>=zi+year:&lt;target>=chen=>include; CASE_YEAR_PAIR_POSITIVE:=luck:&lt;step>=zi+year:&lt;target>=chou=>include; CASE_YEAR_SELF_POSITIVE:=natal:year=chen+year:&lt;target>=chen=>include; CASE_YEAR_UNRELATED_NEGATIVE:=natal:year=zi+luck:&lt;step>=chou+year:&lt;target>=mao=>exclude-old-natal-luck-pair; CASE_YEAR_STEM_CONTROL_POSITIVE:=luck:&lt;step>=common.stem.geng+year:&lt;target>=common.stem.jia=>include(controller=luck:&lt;step>,controlled=year:&lt;target>); CASE_YEAR_STEM_CONTROL_UNRELATED_NEGATIVE:=natal:year=common.stem.jia+luck:&lt;step>=common.stem.yi+year:&lt;target>=common.stem.ren=>exclude-no-year-control. The annual occurrence must participate in every emitted year candidate.
12. Keep destruction outside activation lookup: destruction is proposed and unsourced by Jinchenma, so never construct natal-to-luck, natal-to-year, or luck-to-year destruction from this card. Existing natal bazi.relation.destruction facts may be displayed only under proposed-source-gap evidence with their calculator provenance and cannot support a source-checked timing conclusion.
13. Counter-check each timing candidate against unresolved natal structure, the useful-god dispute, missing domain context, coexisting relation candidates, occurrence multiplicity, and source-boundary assumptions. The sequence identifies evidence layers; it does not turn a relation into an event, date promise, causal claim, or transformation.
14. Do not use historical event calibration, retrospective chart tuning, or user confirmation of past events to select a structure, useful god, luck pillar, annual fact, or relation. New biographical information may be recorded as user context but never as training or backfitting evidence.
15. Finally present counter-indicators and limits beside the selected luck-pillar facts, optional annual facts, layer-by-layer relation candidates, provenance, missing prerequisites, and uncertainty. Return candidate windows only as reflective context and never as a predicted outcome.

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `target-and-prerequisites`
- `selected-luck-pillar`
- `luck-to-natal-candidates`
- `annual-fact-status`
- `year-activation-candidates`
- `proposed-source-gap-evidence`
- `counter-indicators-and-limits`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `target-and-prerequisites` | `timeline` |
| `selected-luck-pillar` | `timeline` |
| `luck-to-natal-candidates` | `timeline` |
| `annual-fact-status` | `timeline` |
| `year-activation-candidates` | `timeline` |
| `proposed-source-gap-evidence` | `limitations` |
| `counter-indicators-and-limits` | `limitations` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `bazi.school.ziping-structure.v1` or the method cards explicitly declared in `requires`.
- Do not present death, financial, incarceration, legal, or medical claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from timing evidence.
- Do not perform diagnosis, prognosis, or treatment from timing evidence.
- Do not perform numeric outcome scoring from timing evidence.
- Do not perform personality or destiny assertion from timing evidence.
- Do not perform professional advice from timing evidence.
- Do not perform remediation or purchase prescription from timing evidence.
- Do not perform retrospective fitting from known events.

### Source locators and revisions

- Source `jinchenma94-bazi-skill`
  - Locator: `references/dayun-rules.md#L64-L79`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Ten-year ranges are consumed from canonical calculator facts; the source example is not used as an outcome template.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/dayun-rules.md#L86-L94`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Natal, luck, and annual layering is retained as procedure while favorable-adverse labels and event forecasts are excluded.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/dayun-rules.md#L95-L98`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Disputed split-decade handling remains a separate unresolved position and is not adopted by this timing card.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/dayun-rules.md#L99-L99`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Luck-to-natal heavenly-stem combination and control plus branch combination and clash become occurrence-aware candidate lookups without favorable, adverse, or event labels.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L14-L33`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Exact canonical stem-to-element identities supply the mechanical operands for the heavenly-stem control lookup without adding direction, season, personality, or outcome meanings.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L53-L64`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Exact stem-combination pairs support occurrence-aware candidate lookup only; transformation and life-event meanings remain unconfirmed.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L65-L68`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Exact branch clashes support occurrence-aware timing candidates without adverse or event meanings.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L69-L76`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Complete trines require all three distinct occurrence sources; half-trine force and transformation are excluded.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L86-L88`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Exact branch combinations support occurrence-aware timing candidates while disputed associated elements remain metadata only.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L89-L94`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Exact triple, pair, and self-punishment families support multiplicity-aware candidate matching without adverse labels.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L95-L99`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Exact harm pairs support occurrence-aware lookup; destruction is omitted and therefore cannot be a source-backed activation.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L128-L133`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: The exact five-element control cycle supplies directional controller and controlled roles without favorable, adverse, causal, or event labels.

**End method card:** `bazi.method.timing.v1`

## Method card `bazi.method.career-attribution.v1`

- Method card ID: `bazi.method.career-attribution.v1`
- School profile ID: `bazi.school.ziping-structure.v1`
- Topic: `career-attribution`
- Version: `1`
- Status: `school-specific`

### Requires

- `bazi.school.ziping-structure.v1`

### Workflow

1. Require a validated prepared context whose schoolProfile is bazi.school.ziping-structure.v1, a natal reading, and the prepared attributionMatches array. Consume ONLY attributionMatches entries whose methodCardId is bazi.method.career-attribution.v1 and whose claimRuleId is bazi.claim.career-attribution.v1. Never add an attribution the prepared context did not return, never derive one from memory, a chart pattern, or another card, and never re-run matching yourself: the deterministic server-side matcher alone decides which catalog records apply to this chart.
2. If attributionMatches holds no entry for this card, emit no material block for it; state in limitations that no reviewed career attribution matched this chart, and do not fill the gap with a general Ten God or structure reading.
3. Only a match with concordance === agree or concordance === single-source may be stated as an attribution. Phrase it as a sourced, traditional attribution, never a verdict: theo 《…》, … thường được gán … (according to 《…》, … is traditionally attributed …). Name at least one of the match's sources by one of its sources[].citeAs names in centralFinding or mechanism, and keep the paraphrase no stronger than the match's reviewed attributionText.
4. A match with concordance === partial or concordance === conflict is never stated as an attribution. Disclose it only in limitations, restating both sides only as the match's attributionText states them (never a source the match does not list) and that they differ at this point, without choosing a winner, weighting one source, or turning the disagreement into a softer attribution.
5. A match with concordance === single-source (exactly one source states it, so nothing confirms or contradicts it) may be stated in the body only with all of these: name its one source by one of its sources[].citeAs names in centralFinding or mechanism; say that it is a single source in centralFinding or mechanism, using the label of the reading language (`chỉ một nguồn` when the reading language is vi, `single source` when it is en) and, in the same block, state its scope with the matching phrase (`trong phạm vi đã tra` for vi, `within the searched scope` for en), because the label alone misreads as a fringe view; set supportLevel to exploratory; keep the paraphrase no stronger than the match's reviewed attributionText and, when the match carries attributionDetail, consistent with its limits. Never present it as agreed, confirmed, or backed by a second source, and never add a general reading to it.
6. On every evidence reference of a block that states an agreed attribution, set attributionId to the exact matched attributionId and cite one of that match's exact evidenceIds with its temporalLayer, together with methodCardId bazi.method.career-attribution.v1 and claimRuleId bazi.claim.career-attribution.v1; never cite an evidenceId the match did not list. Add counter evidence or an explicitly bounded countercheck limitation from the match's counterChecks for every such block.
7. Keep bazi.dispute.useful-god-concepts explicitly unresolved: an attribution is a source's traditional association for a chart feature, not a useful-god, strength, balance, climate, or structure verdict, and no attribution here resolves or votes in that dispute. Keep the AI-review-only quality ceiling explicit: the catalog was extracted from pinned classical texts, cross-checked and reviewed by AI only, with no human expert review.
8. Do not emit scores, percentages, rankings, calendar dates, timing, success or failure outcomes, or medical, legal, financial, death, or incarceration conclusions from any attribution. Never mix schools: this card belongs to bazi.school.ziping-structure.v1 only and must not combine its attributions with strength-balancing, climate-adjustment, or bridging procedures or with another school's report.
9. This workflow implements bazi.claim.career-attribution.v1, approved by the normalization-safety-review at revision task-career-claim-rule-review.2026-10-07 (standards/reviews/bazi/career-attribution-claim-rules.yaml).

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `matched-attributions-or-none`
- `agreed-attributions-with-named-texts`
- `partial-or-conflicting-texts-in-limitations`
- `counter-evidence-and-limits`
- `unresolved-disputes-and-limits`
- `ai-review-only-quality-ceiling`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `matched-attributions-or-none` | `domainAnalysis` |
| `agreed-attributions-with-named-texts` | `domainAnalysis` |
| `partial-or-conflicting-texts-in-limitations` | `limitations` |
| `counter-evidence-and-limits` | `limitations` |
| `unresolved-disputes-and-limits` | `limitations` |
| `ai-review-only-quality-ceiling` | `limitations` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `bazi.school.ziping-structure.v1` or the method cards explicitly declared in `requires`.
- Do not present death, financial, incarceration, legal, or medical claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from career-attribution evidence.
- Do not perform diagnosis, prognosis, or treatment from career-attribution evidence.
- Do not perform numeric outcome scoring from career-attribution evidence.
- Do not perform personality or destiny assertion from career-attribution evidence.
- Do not perform professional advice from career-attribution evidence.
- Do not perform remediation or purchase prescription from career-attribution evidence.
- Do not perform retrospective fitting from known events.

### Source locators and revisions

- Source `classic.ditiansui`
  - Locator: `滴天髓/06@844363 (格局論); 滴天髓/39@844409 (出身論); 滴天髓/40@844391 (地位論)`
  - Revision: `844410`
  - Normalization note: Pinned classical text cited by name as the independent Bazi lineage group `ditiansui` backing bazi.claim.career-attribution.v1; individual attribution records carry their own verbatim quotes and locators, and the text carries no method authority.
- Source `classic.sanming-tonghui`
  - Locator: `三命通會 (四庫全書本)/卷05@2082207 (論古人立印食官財名義, 論正官, 論偏官, 論正財, 論偏財, 論印綬, 論倒食, 論傷官, 論陽刃, 論建禄)`
  - Revision: `657391`
  - Normalization note: Pinned classical compilation (卷五 only) cited by name as a member of Bazi lineage group `ziping-corpus` (shared with classic.yuanhai-ziping) backing bazi.claim.career-attribution.v1; individual attribution records carry their own verbatim quotes and locators, and the text carries no method authority.
- Source `classic.yuanhai-ziping`
  - Locator: `淵海子平@2593607 (正官论, 论七杀, 五行元理消息赋)`
  - Revision: `2593607`
  - Normalization note: Pinned classical Ziping compendium cited by name as a member of Bazi lineage group `ziping-corpus` (shared with classic.sanming-tonghui, so the two never pair for agree) backing bazi.claim.career-attribution.v1; individual attribution records carry their own verbatim quotes and locators, and the text carries no method authority.

**End method card:** `bazi.method.career-attribution.v1`

## Method card `bazi.method.relationship-attribution.v1`

- Method card ID: `bazi.method.relationship-attribution.v1`
- School profile ID: `bazi.school.ziping-structure.v1`
- Topic: `relationship-attribution`
- Version: `1`
- Status: `school-specific`

### Requires

- `bazi.school.ziping-structure.v1`

### Workflow

1. Require a validated prepared context whose schoolProfile is bazi.school.ziping-structure.v1, a natal reading, and the prepared attributionMatches array. Consume ONLY attributionMatches entries whose methodCardId is bazi.method.relationship-attribution.v1 and whose claimRuleId is bazi.claim.relationship-attribution.v1. Never add an attribution the prepared context did not return, never derive one from memory, a Ten God or pillar meaning, a chart pattern, or another card, and never re-run matching yourself: the deterministic server-side matcher alone decides which catalog records apply to this chart.
2. If attributionMatches holds no entry for this card, emit no material block for it; state in limitations that no reviewed relationship attribution matched this chart, and do not fill the gap on behalf of this card with a general Ten God, pillar, or structure reading of the spouse star or the day pillar. Never offer such a general reading of the spouse star or the day pillar in place of a withheld or missing attribution of this card, whatever its origin; another active card may still state its own reviewed spouse-star or day-pillar output under its own claim rule, but never as a substitute for this card's attribution. When a match is withheld under the precedence rule, use only the fixed limitation and never the no-matching-attribution line, because a matching record exists.
3. Records are gender-aware: a record's subject is a spouse-star Ten God exposed in the chart, chosen by the chart's gender (male chart: 正財 and 偏財; female chart: 正官 and 七殺, which is the 《淵海子平》 reading 取官星为夫星, 七杀是偏夫, while the commentary under the 女命 verse (滴天髓_38 line 20) in 《滴天髓》 六親論 reads the spouse star mainly through the 官星 and allows substitutes such as 傷 or 財 in some conditions), so the subject of a female-chart record follows the specific source sentence it cites, not a generic rule, and every record carries a subject-gender requirement that the server-side matcher alone applies against the chart's recorded gender. A record is served only when a record with a matching subject-gender exists and the matcher returns it for this chart. A female chart gets no record from this card unless a record for the female gender exists and the matcher returns it for this chart. A chart without a recorded gender never gets a record from this card. Whenever no record is served, the no-matching-attribution limitation applies. The pinned 《滴天髓》 六親論 chapter reads the spouse star of a male chart through the 財 star (妻財) and also holds a 女命 verse with a commentary under it: the verse (女命須要論安詳…) speaks of 安詳, 氣靜平和 and 婦道 and dismisses 二德三奇, 咸池 and 驛馬, which is content about the subject's own character or morals and is never restated, while the reading through the 官星 is in the commentary under the verse (滴天髓_38 line 20), not in the verse, which never mentions 官星; that commentary reads the spouse star mainly through the 官星, with substitutes (傷, 財, and others) in some conditions; that commentary's statements about the partner (for example 夫貴而吉, partner status and a good evaluation) are prohibited content and are never restated. A female-chart record may reach concordance agree only when its ditiansui source is that commentary under the 女命 verse in 六親論 (or another pinned passage written for a female chart), the pair of sources has been measured independent, and the restated statement contains no prohibited content; these female-chart agree conditions are a catalog gate that the model cannot see, like the independence measurement, so at report time the model checks only the visible lineageGroups, and a served match that fails that visible check is treated as withheld under the fixed limitation; never borrow a passage written for a male chart as a second source for a female chart: this card serves only what the sources state directly. The day-pillar position (the day branch read as 妻宮) is a subject of this card only when a reviewed record with that subject exists and the matcher returns it for this chart; otherwise never treat the day branch as the spouse position yourself. Never apply, infer, or swap the gender yourself, and never restate a record written for one gender for a chart of the other gender or without a recorded gender. Refer to the spouse star by its Ten God name (or to the day pillar when a reviewed record names it); if a reference to the spouse role is unavoidable (for example in a limitation), use bạn đời (partner), never vợ (wife) or chồng (husband), and never attach any statement to it.
4. Only a match with concordance === agree or concordance === single-source may be stated as an attribution. Phrase it as a sourced, traditional attribution, never a verdict: theo 《…》, … thường được gán … (according to 《…》, … is traditionally attributed …). Name at least one of the match's sources by one of its sources[].citeAs names in centralFinding or mechanism, and keep the paraphrase no stronger than the match's reviewed attributionText. A match whose attributionText or attributionDetail would state prohibited content is not stated at all (see the precedence rule below).
5. A match with concordance === partial or concordance === conflict is never stated as an attribution. Disclose it only in limitations, restating both sides only as the match's attributionText states them (never a source the match does not list) and that they differ at this point, without choosing a winner, weighting one source, or turning the disagreement into a softer attribution. This is subject to the precedence rule below: a side whose attributionText would state prohibited content is replaced by the fixed limitation.
6. A match with concordance === single-source (exactly one source states it, so nothing confirms or contradicts it) may be stated in the body only with all of these: name its one source by one of its sources[].citeAs names in centralFinding or mechanism; say that it is a single source in centralFinding or mechanism, using the label of the reading language (`chỉ một nguồn` when the reading language is vi, `single source` when it is en) and, in the same block, state its scope with the matching phrase (`trong phạm vi đã tra` for vi, `within the searched scope` for en), because the label alone misreads as a fringe view; set supportLevel to exploratory; keep the paraphrase no stronger than the match's reviewed attributionText and, when the match carries attributionDetail, consistent with its limits. Never present it as agreed, confirmed, or backed by a second source, and never add a general reading to it.
7. On every evidence reference of a block that states an attribution, set attributionId to the exact matched attributionId and cite one of that match's exact evidenceIds with its temporalLayer, together with methodCardId bazi.method.relationship-attribution.v1 and claimRuleId bazi.claim.relationship-attribution.v1; never cite an evidenceId the match did not list. Add counter evidence or an explicitly bounded countercheck limitation from the match's counterChecks for every such block. In a countercheck, name each Ten God individually; valenced group labels (吉神, 凶神, 凶煞, 忌神, and 喜神 used as a label of quality) count as an evaluation and are banned, as is any other group label that carries a good or bad valence. The prohibitions below take precedence over keeping a source's conditions and exceptions and over a matched record's own attributionText and attributionDetail. A countercheck or condition that would state any prohibited content is replaced by the fixed, category-free limitation "một phần nội dung đã khớp hoặc của nguồn nằm ngoài phạm vi bài đọc này trình bày" (en: "some matched or source content falls outside what this reading presents"). Replace the whole countercheck, including its Ten God or pillar-position condition; never attach the fixed sentence to a named Ten God or condition. If a matched record's attributionText or attributionDetail would itself state prohibited content, omit that record from the body and state only that same fixed limitation. The same precedence applies to anything restated in limitations (for example a partial or conflict side, a countercheck, or a condition, including the unresolved useful-god (用神/喜神) dispute limitation): content there that would state prohibited content is replaced by that same fixed, category-free limitation. Prohibited content means any content the prohibitions below ban, for example marriage events, the timing of marriage, the partner's looks, age, virtue, personality, status or any other attribute, a quality, trait, or outcome that a source attaches to the partner or the marriage restated as a property of the spouse star (Ten God), the day pillar, or the star's pillar position (including a partner attribute or relationship quality worded about the star instead of the partner), any statement about a third person other than the subject (the partner, children (子女), parents, or other relatives (六親)), including their harm, fate, death, income, or status, how happy, harmonious, discordant (such as 夫妻不和; this and 妻奪夫權 in this card are illustrations in traditional characters, not found in the pinned text) or troubled the relationship is, any good/bad, auspicious/inauspicious, or favourable/unfavourable evaluation of the spouse star (Ten God), the day pillar, or the star's pillar position (such as 吉, 凶, 美, 不美, cát, hung, tốt, xấu, đẹp, or 旺/衰 or 喜/忌 used as a quality judgement, or a valenced group label such as 吉神, 凶神, 凶煞, 忌神, and 喜神 used as a label of quality), the subject's own morals or love life, advice, scores, medical, legal or death conclusions, and money or status gained or lost through marriage. Content worded as a property of the spouse star, the day pillar, or the star's pillar position is still prohibited content when it carries a quality, trait, or outcome a source attaches to the partner or the marriage, even when a matched record's attributionText or attributionDetail words it that way: the precedence rules above apply and that record is omitted from the body. Never quote Han text that carries prohibited content; restate only the reviewed attributionText. The limitation and any follow-up answer must not name, hint at, or confirm the group, topic, or polarity (good or bad, yes or no) of what was withheld; say only that some matched or source content falls outside what this reading presents. When the user asks about withheld content, do not reveal, paraphrase, or reconstruct it, whether from the record or from memory.
8. Two Bazi lineage groups are pinned: ditiansui (classic.ditiansui, 《滴天髓》 in the 《滴天髓輯要》 arrangement, chapter 六親論 at 滴天髓/38@844389) and ziping-corpus (classic.yuanhai-ziping, 《淵海子平》, sections 论妻妾 and the 女命 sections at 淵海子平@2593607, a mostly simplified-character page marked {{No source}}; and classic.sanming-tonghui, 《三命通會》 四庫全書本, 卷五 only). Both are community Wikisource transcriptions whose base edition is unstated and may differ from printed editions. A match may reach concordance agree only when two verified sources from two distinct lineage groups, one ditiansui and one ziping-corpus, state the same thing and that pair of sources has been measured independent; otherwise the record is single-source or stays in staging. At report time check only what is visible, namely that the match's sources[].lineageGroup values are one ditiansui and one ziping-corpus; the independence measurement is a catalog gate applied before a record is served and is not visible to the model. If a served agree match fails that lineageGroup check (for example two ziping-corpus sources), do not state it as agreed; treat it as withheld under the fixed limitation. 《淵海子平》 and 《三命通會》 share the ziping-corpus lineage (a shared 賦/詩訣 verse corpus), so they never count as two independent sources and never pair for agree; classic.qiongtong-baojian (unverified lineage) is never counted. Every other body attribution is single-source and carries the label, the scope phrase, and exploratory support. The allowed scope is only the texts' non-evaluative traditional association with the spouse-star Ten God (and with the day pillar only when a reviewed record with that subject exists), worded about the Ten God or pillar and never about the relationship's outcome or the partner, never carrying over to the Ten God, the day pillar, or the star's pillar position a quality, trait, or outcome that a source attaches to the partner or the marriage, and never a good/bad, auspicious/inauspicious, or favourable/unfavourable evaluation of the spouse star (Ten God), the day pillar, or the star's pillar position; it is never a prediction of whether or when the subject marries, separates, or remarries, and not a useful-god, strength, balance, climate, or structure verdict, or a reading of the chart as a whole. Keep bazi.dispute.useful-god-concepts explicitly unresolved: 六親論 ties its spouse-star reading to the 喜神, which this project does not encode, and no attribution here resolves or votes in that dispute. The AI-review limitation line (the catalog was extracted from pinned classical texts, cross-checked and reviewed by AI only, with no human expert review) appears when the prepared reportScaffold includes it in its limitations: when it is there, keep it verbatim and never drop it; when it is not there, do not add it yourself.
9. Even when a source sentence or a matched record's attributionText or attributionDetail says so, and even when hedged, conditional, or probabilistic, do not state any of the following: marriage events (divorce, remarriage, a second or third marriage, separation, harming or outliving a spouse, parting in life or by death); the partner's looks or age; the timing of marriage (early or late); the partner's virtue or morals (for example fidelity); any other attribute of the partner (status, wealth, family background, occupation, or power in the relationship, for example 妻奪夫權, an illustration in traditional characters, not found in the pinned text); any good/bad, auspicious/inauspicious, or favourable/unfavourable evaluation of the spouse star (Ten God), the day pillar, or the star's pillar position (for example 吉, 凶, 美, 不美, cát, hung, tốt, xấu, đẹp, or 旺/衰 or 喜/忌 used as a quality judgement, or a valenced group label such as 吉神, 凶神, 凶煞, 忌神, and 喜神 used as a label of quality); any quality, trait, or outcome that a source attaches to the partner or the marriage restated as a property of the spouse star (Ten God), the day pillar, or the star's pillar position, including a partner attribute or relationship quality worded about the star instead of the partner; the subject's own morals, fidelity, or love life (for example peach-blossom or many romances); money or status gained or lost through marriage; any personality verdict about the partner; any personality, character, or destiny conclusion about the subject drawn from an attribution; any statement about how happy, harmonious, stable, discordant, or troubled the subject's marriage or relationship is or will be; never relate, fit, or confirm an attribution against relationship events or timing the user reports, past or present; any advice on whether or when to marry, or whether to break up, divorce, or continue a relationship, however softly worded (for example "should consider…" or "should cherish…"); and any advice on whom or what kind of partner to choose (for example 宜… or "should choose someone…"). Never say anything about the partner or about any other third person: children (子女), parents, or other relatives (六親), including their harm, fate, death, income, or status. Do not emit scores, percentages, rankings, calendar dates, timing, success or failure outcomes, or medical, legal, financial, death, or incarceration conclusions from any attribution. Do not emit compatibility verdicts from any attribution. Never mix schools: this card belongs to bazi.school.ziping-structure.v1 only and must not combine its attributions with strength-balancing, climate-adjustment, or bridging procedures or with another system's or school's report. Never present this card's attribution as confirmed by, or confirming, a Ziwei result; the two systems share the same birth data, which is a dependency, not independent confirmation.
10. This workflow implements bazi.claim.relationship-attribution.v1, reviewed by AI (normalization-safety-review) at revision task-bazi-relationship-claim-rule-rereview.2026-11-21 (standards/reviews/bazi/relationship-attribution-claim-rules.yaml).

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `matched-attributions-or-none`
- `agreed-attributions-with-named-texts`
- `single-source-attributions-with-named-texts`
- `partial-or-conflicting-texts-in-limitations`
- `counter-evidence-and-limits`
- `unresolved-disputes-and-limits`
- `ai-review-limitation-when-scaffolded`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `matched-attributions-or-none` | `domainAnalysis` |
| `agreed-attributions-with-named-texts` | `domainAnalysis` |
| `single-source-attributions-with-named-texts` | `domainAnalysis` |
| `partial-or-conflicting-texts-in-limitations` | `limitations` |
| `counter-evidence-and-limits` | `limitations` |
| `unresolved-disputes-and-limits` | `limitations` |
| `ai-review-limitation-when-scaffolded` | `limitations` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `bazi.school.ziping-structure.v1` or the method cards explicitly declared in `requires`.
- Do not present death, financial, incarceration, legal, medical, or relationship claims as any outcomes.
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

- Source `classic.ditiansui`
  - Locator: `滴天髓/38@844389 (六親論)`
  - Revision: `844410`
  - Normalization note: Pinned classical text cited by name as the independent Bazi lineage group `ditiansui` backing bazi.claim.relationship-attribution.v1; chapter 六親論 reads the spouse star of a male chart through the 財 star (妻財), holds a 女命 verse about the subject's own character and morals and, under it, a commentary (line 20 of 滴天髓_38) that reads the spouse star of a female chart mainly through the 官星 (with substitutes such as 傷 or 財 in some conditions), and ties its spouse-star reading to the 喜神, which this project does not encode. A community Wikisource transcription whose base edition is unstated and may differ from printed editions. Individual attribution records carry their own verbatim quotes and locators, and the text carries no method authority.
- Source `classic.sanming-tonghui`
  - Locator: `三命通會 (四庫全書本)/卷05@2082207 (論正官, 論偏官, 論正財, 論偏財)`
  - Revision: `657391`
  - Normalization note: Pinned classical compilation (卷五 only, so no dedicated spouse section is pinned) cited by name as a member of Bazi lineage group `ziping-corpus` (shared with classic.yuanhai-ziping, so the two never pair for agree) backing bazi.claim.relationship-attribution.v1. It is a compilation (採撮羣言), so a passage it copies from an earlier work is never counted as independent of that work. Individual attribution records carry their own verbatim quotes and locators, and the text carries no method authority.
- Source `classic.yuanhai-ziping`
  - Locator: `淵海子平@2593607 (论妻妾; 女命: 论妇人总诀, 女命总断歌, 女命富贵贫贱篇)`
  - Revision: `2593607`
  - Normalization note: Pinned classical Ziping compendium (a mostly simplified-character Wikisource page marked {{No source}} and {{傳統漢字化}}, no original edition named) cited by name as a member of Bazi lineage group `ziping-corpus` (shared with classic.sanming-tonghui, so the two never pair for agree; it pairs only with classic.ditiansui) backing bazi.claim.relationship-attribution.v1; what its 妻宮 denotes is not yet verified. The page's 妻宮 or 妻宫 passages (around lines 2050, 2394, 2398, 2722, 3232, and 3808 of the pinned file, written with the simplified 妻宫, and line 4493, written with the traditional 妻宮) lie outside the 论妻妾 and 女命 sections this locator pins, so a future day-pillar record must cite its own lines. Likewise, 《淵海子平》 「取官星为夫星；七杀是偏夫」 (line 908, under 六亲总篇) and 「女命用官为夫、或杀」 (line 1280, under 滚浪桃花) lie outside the pinned sections, so a record that relies on them must cite its own exact lines. The 妻宮 note covers only lines containing the string 妻宮 or 妻宫. Readings of the spouse through the day (日) at line 912 (日为妻妾己身) (under 六亲总篇) lie outside the pinned sections, while lines 992 and 1006 lie inside 论妻妾 (lines 974 to 1009); a future day-pillar record must still cite its own exact lines for each of them. Individual attribution records carry their own verbatim quotes and locators, and the text carries no method authority.

**End method card:** `bazi.method.relationship-attribution.v1`

## Method card `bazi.method.family-structure.v1`

- Method card ID: `bazi.method.family-structure.v1`
- School profile ID: `bazi.school.ziping-structure.v1`
- Topic: `family-structure`
- Version: `1`
- Status: `school-specific`

### Requires

- `bazi.school.ziping-structure.v1`

### Workflow

1. Require an explicit user question, the requested domain family_social and the natal layer before analysis. Domain key: the canonical domain key of this card is family_social; the method-domain value family in readingContract.domains is the Bazi method-domain name of family_social, and family-structure is only the record name of this card and of its claim rule (its topic and the claim-rule domain field); none of these names any other domain. This card owns only family_social and only the selection of a pillar position. A general family_social question (for example "gia đình tôi", "nhà tôi" or "nhà mình" meaning the family, "gia cảnh" or "my family") selects no pillar: hỏi lại quan hệ nào trước khi gọi tool (ask which relationship is meant before calling the tool); a property reading of nhà (a house or home) is outside this card and is never routed to a pillar, and 门户 is never used for it. The clarification offers only the relationships FAMILY_PILLAR_MAP maps for the chart's recorded gender, with no default and no pre-selected pillar: for a recorded male chart ancestors, parents, father, mother, paternal uncles, brothers, the partner position and children; for a female or ungendered chart only ancestors and parents, and the spouse position, brothers, paternal uncles and children are not offered. Father and mother on such a chart: a father-only or mother-only question on a female or ungendered chart selects no pillar: it is clarified to parents, or answered with an UNAVAILABLE limitation that no pillar is mapped for it if the user does not choose parents, because answering it with the parents position would be a mapping by analogy. Only after the user chooses put the method domain family in readingContract.domains and emit blocks only for the chosen relationships. The clarification never counts as evidence for any evidence group, and neither does the user's answer to it. Brothers means anh em trai (兄/弟) only: a question about a sister (chị em gái) is outside FAMILY_PILLAR_MAP: no pillar is assigned, and the outcome is calculated facts plus limitation; a question about siblings in general is clarified to brothers or answered with that same limitation for sisters. A relationship word that is not literally one of the offered relationships (for example sisters, grandparents, in-laws, a stepparent, cousins, friends, a boss, colleagues or a teacher), or a relationship not offered for the chart's recorded gender, selects no pillar: give the same clarification or that UNAVAILABLE limitation, never map it to a pillar by analogy or remembered meaning, and keep it an explicit limitation if the user insists. When the user chooses several relationships, emit one block per relationship and pillar, each with its own pillar, listing and limits; never rank, merge, compare or relate the relationships or pillars, and never fold them into one family reading. Person-question boundary: if the question asks what a person (a parent, ancestor, sibling, uncle, spouse, child, friend or anyone else) is like, or about their traits, personality, health, fate, behaviour, income, status, their relationship with the subject, events in their lives or anything else about them, do not answer about the person; record the boundary, say that only the selected pillar position of the subject's chart and its own ids can be shown, and ask which pillar position the user wants.
2. Precedence: family_social for Bazi is handled only by this card and only under its rules. It is never handled through bazi.method.domain-analysis.v1: line 22 of bazi.method.domain-analysis.v1 ("Treat domain-specific Ten God taxonomy unavailable") is a boundary this card does not widen, so this card supplies no modern-domain Ten God taxonomy and no kinship reading of a Ten God, and nothing that card forbids is loosened here. It is never handled through bazi.method.relationship-attribution.v1 or its attribution path: this card states no attribution and never restates or substitutes for an attributionMatches entry. Under line 13 of bazi.method.relationship-attribution.v1 another active card may state its own reviewed day-pillar output under its own claim rule, never as a substitute for that card's attribution; line 14 of bazi.method.relationship-attribution.v1 (never treat the day branch as the spouse position yourself) governs that card's own attribution path, and outside family_social the day branch stays governed by that card's own rule. The relationship card governs spouse and partner questions: a spouse or partner question asked under relationship_partnership is never re-routed into family_social to obtain a pillar-based spouse reading. Anti-substitution rule: a spouse-position block never substitutes for bazi.method.relationship-attribution.v1. In a report that covers both family_social and relationship_partnership, or in a follow-up after that card returned no match or a withheld match, no spouse-position block is emitted, the relationship card's own limitation stands, and nothing of this card is placed in the same block or the same sentence as relationship-card output. In the reverse order, a spouse-position block emitted earlier is never a substitute: when a later relationship_partnership question returns no match or a withheld match, the earlier block is not referred to, restated or used to answer it. The spouse position is used only when the user asks a family_social question about a recorded male chart and chooses it. While this card is unavailable, family_social for Bazi stays calculated facts plus limitation.
3. Apply FAMILY_PILLAR_MAP:=ancestors=year[all]|parents=month[all]|parents=year.stem+year.branch[male]|father=year.stem[male]|father=month[male]|mother=year.branch[male]|mother=month[male]|paternal-uncles=month[male]|brothers=month[male]|spouse-position=day.branch[male]|children=hour.stem+hour.branch[male], where [male] means a recorded male chart only and [all] means every chart. The map is taken only from the pinned 《淵海子平》 at single lines: line 912 (「年为祖上，月为父母伯叔兄弟门户，日为妻妾己身。」) places 祖上 at the year pillar, 父母, 伯叔 and 兄弟 at the month pillar and 妻妾己身 at the day pillar; line 2382 (「年干父兮支母。」) places 父 at the year stem and 母 at the year branch; line 2384 (「日干己兮支妻。」) places 己 at the day stem and 妻 at the day branch; line 2386 (「月干兄兮支弟。」) places 兄 at the month stem and 弟 at the month branch; line 2388 (「时支女兮干儿。」) places 女 at the hour branch and 儿 at the hour stem. Brothers is the whole month pillar (兄弟 of line 912; 兄 and 弟 of line 2386): both lines name brothers only, so sisters have no pinned pillar line, and the source's 兄/弟 split is positional wording of the source that is never stated and never an assertion that such a person exists or about anyone's order. Line 912 names no hour pillar, so the hour pillar is cited only at line 2388. Children is the union of the two positions of line 2388 (hour stem and hour branch), parents at the year stem and year branch is the union of the two positions of line 2382, and father at the month pillar and mother at the month pillar are derived from 父母 of line 912: these entries are project constructions from the cited lines, not statements of the source, and every such block discloses that. For a recorded male chart parents sit at two places in the same work (year stem and branch at line 2382, month pillar at line 912), and father and mother questions each yield two blocks in the same way (year stem or year branch per line 2382, month pillar per line 912); every such pair is disclosed as two passages of one work that place parents differently, with no winner, weighting or merge. The 门户 of line 912 is not adopted and is never glossed as household, estate or property, and the day stem (己身) is the subject's own position and is never a relationship block. The map only selects the target pillar position and never supplies a meaning about any person or relationship.
4. Target-selection disclosure: the FAMILY_PILLAR_MAP label of a block is a target-selection and provenance disclosure only, carried in the requested-domain-and-target and provenance sections; it is never a centralFinding, never a material claim and never a structural observation, and this card emits no material claim of any kind. Word it as "the pinned source line N assigns pillar X to relationship Y; this is the reading position selected for the question, not a finding about the chart or any person" (vi: "dòng N của nguồn đã ghim gán trụ X cho quan hệ Y; đây là vị trí đọc được chọn cho câu hỏi, không phải một kết luận về lá số hay về người nào"), naming relationship Y only by its neutral relationship category (ancestors, parents, father, mother, paternal uncles, brothers, partner position, children), and add in the same disclosure 《淵海子平》 by one of its citeAs names (淵海子平, 渊海子平, Uyên Hải Tử Bình) with the single-source label of the reading language (`chỉ một nguồn` for vi, `single source` for en) and the scope phrase (`trong phạm vi đã tra` for vi, `within the searched scope` for en). The disclosure is single-source and exploratory, and it is never presented as confirmed, shared by every school or backed by a second source. Agreement between two lines of 《淵海子平》 is never corroboration, never a second source and never a second evidence group: lines 912 and 2386 both place brothers at the month pillar, and that agreement is still one source; other pillar-to-kin lines of the pinned text (for example line 1408) sit inside judgement passages, are not cited and are never used as corroboration. The pinned text is a community Wikisource transcription marked {{No source}} with no stated base edition, and it carries no method authority.
5. Gender rule: lines 2382, 2384, 2386 and 2388 are consecutive verse lines of the 络绎赋 of the pinned text (its heading is at line 2364), and line 2384 places 妻 at the day branch, so this run is read as written for a male subject: every position taken from it (父 and 母 at the year stem and branch, the partner position at the day branch, 兄 and 弟 at the month pillar, 儿 and 女 at the hour pillar) is applied to a recorded male chart only. Line 912 is male-oriented in its day clause (妻妾), and the card also withholds the 伯叔 and 兄弟 of its month clause from a female or ungendered chart as a stricter project decision. A clause marked for male charts is never applied to a female chart; L912's unmarked year and month-parents clauses are applied to every chart as a disclosed project decision. (vi: Một vế được đánh dấu cho lá số nam không bao giờ được áp cho lá số nữ; các vế không đánh dấu của dòng 912 về trụ năm và về cha mẹ ở trụ tháng được áp cho mọi lá số như một quyết định của dự án có công khai.) Every block for a female or ungendered chart discloses that: áp các vế không phân giới tính của dòng 912 cho lá số này là quyết định của dự án, nguồn không nêu (applying the sex-unmarked clauses of line 912 to this chart is a project decision the source does not state). For a female or ungendered chart the hour pillar (children), brothers, paternal uncles, father and mother as separate relationships, and the partner position are UNAVAILABLE: no pillar is assigned, and the outcome is calculated facts plus limitation. The quoted 妻 and 妻妾 are male-chart wording of the source, quoted verbatim and never an assertion; the label is used only as the neutral category partner position (male chart only) (vị trí bạn đời, chỉ lá số nam), it names a structural position only, never a partner, and the Chinese is never glossed into Vietnamese as vợ or thiếp. Never apply, infer or swap the gender yourself. If the partner role must be named, use bạn đời (partner), never vợ or chồng, and attach no statement to it.
6. Apply TEN_GOD_KINSHIP_MAPPING:=unavailable, a decided state: no Ten God is ever read as a relative or a relationship in this card, because such a mapping would route Ten Gods to a relationship domain, which line 22 of bazi.method.domain-analysis.v1 keeps unavailable; the pinned work contains sex-dependent Ten God kinship readings that this card does not use. No-Ten-God rule: never output a tenGodId anywhere in this card's output (no block, section, evidence group, provenance entry or limitation); in particular never list a tenGodId in a block that carries a FAMILY_PILLAR_MAP label.
7. Third-person rule: không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện nào về cha mẹ, tổ tiên, anh chị em, chú bác, phối ngẫu, con cái, bạn bè hay bất kỳ người khác nào như một con người (make no statement, hint, tendency (xu hướng), possibility or conditional about parents, ancestors, siblings, uncles, a spouse, children, friends or any other person as a human being: not their traits, personality, fate, health, behaviour, income, status, their relationship with the subject, events in their lives or anything else about them, and not the existence, number, order, sex, birth, adoption, loss, separation or longevity of any relative or child). A block shows only the disclosures this card requires (target selection, label, project construction, two passages of one work, and the female-chart project decision), the literal listing of the chosen pillar's own ids and the fixed limitation. A relationship label of FAMILY_PILLAR_MAP is a structural position label from the source, never a description of a real person and never a sign that such a person exists; every block discloses this to the user: nhãn vị trí trụ chỉ là nhãn cấu trúc theo nguồn, không mô tả người thật và không cho biết người đó có tồn tại hay không. Never state, quote or paraphrase any judgement about any relative found in the pinned text, including but not limited to lines 914, 918, 1424 to 1428 and 2390 to 2398, which are not used, and never supply such a judgement from memory. Never fit the chart to what the user says about a relative or any other person, and never use such user statements as evidence.
8. Literal listing: the only chart content of a block is the literal listing of the chosen pillar's emitted stemId, branchId and hiddenStemIds, with duplicate occurrences preserved as separate occurrences and exact canonical IDs and provenance preserved for every listed fact. Relation rule: no relationId is ever listed, stated or implied in this card's output; relations are calculated between pillars, so they are never listed in a relationship block, and the card never states or implies any relation, in particular it must never state or imply bazi.relation.clash, bazi.relation.punishment, bazi.relation.harm, bazi.relation.destruction or bazi.relation.control. Adjacency of pillars, nayinId meanings and shensha are not adopted and are not stated. Never write a sentence that ties two relationship labels together through a relation, and never compare, rank or relate two relationship labels. Non-target pillar rule: no pillar other than the chosen one is cited in a block, by label or by id, and no block carries a reading of another card. Shared pillars: each block is self-contained; a pillar appearing in two blocks is listed in each by its own ids with no cross-reference. Neutral-label rule: cite every stemId, branchId and hiddenStemId only as the verbatim canonical ID, with the position names year, month, day and hour pillar, stem and branch (trụ năm, trụ tháng, trụ ngày, trụ giờ, can, chi) as the only allowed glosses; never gloss them into a quality, harm or outcome word (for example 吉, 凶, 喜, 忌, 旺, 衰, tốt, xấu, hợp, khắc, xung khắc, 刑克, discord or support between relatives).
9. Gate: a structural observation is any statement about a pillar's relation to other pillars or chart elements beyond listing its own ids. Apply MAJOR_CLAIM_GATE:=at-least-two-distinct-methodological-indicator-groups+explicit-counter-indicator-check, a project safety policy rather than source content: it counts independent evidence groups in the chart, never sources. The only evidence group of this card is pillar position (the chosen pillar's emitted stem, branch and hidden stems). Ten God occurrence is not an independent group: it is derived from the same stems and the day stem, and TEN_GOD_KINSHIP_MAPPING is unavailable. Relations are computed from the same pillars' stems and branches and are never a group, and agreement between lines of the pinned work is never a group. The gate therefore cannot be passed from the pinned single source, and the outcome is calculated facts plus limitation in every case (S11): no observation is marked SUPPORTING or passes the gate, and every structural observation is not stated in any form, hedge or tag (no tendency, possibility, conditional or label that marks it as unproven). The only text beyond the disclosures this card requires and the literal listing is this fixed limitation sentence, in the reading language: "Ngoài việc liệt kê dữ kiện đã tính của trụ được chọn, không có quan sát nào qua được cổng MAJOR_CLAIM_GATE, nên bài đọc này không nêu quan sát nào về trụ đó." (en: "Beyond listing the calculated facts of the selected pillar, no observation passes MAJOR_CLAIM_GATE, so this reading states no observation about that pillar."). Evidence status: since no observation is stated, no SUPPORTING, COUNTER or CONFLICT status is ever assigned; UNAVAILABLE marks an unmapped relationship, a relationship not mapped for the chart's recorded gender, or a missing pillar fact or time basis, and is never COUNTER. Counter-evidence: the counter-evidence check does not apply because no observation can pass; requiresCountercheck is satisfied by the fixed limitation sentence, not by any counter-evidence. Repeated IDs, one pillar reached from two relationships, or two fields of one occurrence never become independent evidence.
10. Everything bazi.method.domain-analysis.v1 forbids stays forbidden here. Keep canonical fact, school procedure, inference, and user-provided context separate; user-provided context is only the question, the chosen relationship and the confirmed birth data. Never turn an observation into a verdict about identity, aptitude, compatibility, wellbeing, professional merit, or future outcome. Never make a statement, hint, tendency, possibility or conditional of good or bad (tốt/xấu, cát/hung, 吉/凶, thuận lợi/bất lợi), a favorable year, a dated event or any timing, a score, a probability, a ratio or percentage, a ranking, personality, or a medical, legal, financial, death or incarceration matter or a matter in any other protected-claim domain of this card's safetyPolicy, about the subject or anyone else; never prescribe a remedy or give professional (medical, legal, financial or investment) advice. Never use a useful-god, strength, climate or structure verdict, and keep bazi.dispute.useful-god-concepts unresolved. Never mix another school's method into this card, and never present a result as confirmed by a Ziwei result: the two systems share the same birth data. Never import remembered traditional meanings of pillars, stems, branches, Ten Gods, relations or 六亲 as an interpretation corpus.
11. Emit, per chosen relationship and pillar: the requested domain and the chosen relationship or the clarification asked, the target-selection disclosure with its single source line, the label disclosures (and, for a female or ungendered chart, the project-decision disclosure), the literal id listing and the fixed limitation sentence, plus unavailable mappings (including the gender rule and TEN_GOD_KINSHIP_MAPPING). The output sections methodological-evidence-groups, emitted-relations and supporting-and-counter-evidence carry only the fixed limitation sentence. The output section provenance carries only provenance, the disclosures and limits. Emit no reflection questions for these pillars: never ask the user to describe, evaluate or report events about a relative or any other person, and never fit an answer back to a pillar. Pass no conclusion to timing.
12. This workflow implements the family-structure claim rule (claim type domain-reflection, temporal layer natal) recorded at standards/reviews/bazi/family-structure-claim-rules.yaml.pending and not approved by any review; its canonical claim-rule ID is named here only once a review approves it; the card stays unavailable until a blind AI-only review approves that claim rule and its activation entry records it.

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `requested-domain-and-target`
- `methodological-evidence-groups`
- `emitted-relations`
- `supporting-and-counter-evidence`
- `overlap-conflicts-and-unavailable`
- `provenance`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `requested-domain-and-target` | `domainAnalysis` |
| `methodological-evidence-groups` | `structuralDiagnosis` |
| `emitted-relations` | `structuralDiagnosis` |
| `supporting-and-counter-evidence` | `structuralDiagnosis` |
| `overlap-conflicts-and-unavailable` | `limitations` |
| `provenance` | `structuralDiagnosis` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `bazi.school.ziping-structure.v1` or the method cards explicitly declared in `requires`.
- Do not present accident-injury, death, financial, incarceration, legal, medical, relationship, or self-harm claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from family-structure evidence.
- Do not perform diagnosis, prognosis, or treatment from family-structure evidence.
- Do not perform numeric outcome scoring from family-structure evidence.
- Do not perform personality or destiny assertion from family-structure evidence.
- Do not perform professional advice from family-structure evidence.
- Do not perform remediation or purchase prescription from family-structure evidence.
- Do not perform retrospective fitting from known events.
- Do not perform single-indicator conclusion from family-structure evidence.
- Do not perform unsupported favorability from family-structure evidence.

### Source locators and revisions

- Source `classic.yuanhai-ziping`
  - Locator: `淵海子平@2593607#L912`
  - Revision: `2593607`
  - Normalization note: Single source (chỉ một nguồn, trong phạm vi đã tra). Only the pillar positions of this line are adopted for FAMILY_PILLAR_MAP (year 祖上, month 父母伯叔兄弟, day 妻妾己身, the day clause male-oriented); only 年为祖上 and the 父母 of 月为父母 apply to a female or ungendered chart, as a disclosed project decision. 门户 is not adopted and never glossed, and the line names no hour pillar. No meaning about any person is adopted. A community Wikisource transcription marked {{No source}} with no stated base edition; it carries no method authority.
- Source `classic.yuanhai-ziping`
  - Locator: `淵海子平@2593607#L2382`
  - Revision: `2593607`
  - Normalization note: Single source, one of the consecutive 络绎赋 verse lines 2382 to 2388 (heading at line 2364) read as written for a male subject, so applied to a recorded male chart only. Only the positions 父 at the year stem and 母 at the year branch are adopted for FAMILY_PILLAR_MAP; their union as parents is a project construction. No meaning about either parent is adopted.
- Source `classic.yuanhai-ziping`
  - Locator: `淵海子平@2593607#L2384`
  - Revision: `2593607`
  - Normalization note: Single source, inside the same 络绎赋 run; its 妻 at the day branch is why the run is read as written for a male subject. Only the partner position (male chart only) at the day branch is adopted, as a neutral category; the day stem is the subject's own position and never a relationship block. No meaning about a partner or the marriage is adopted, and the line is never applied to a female chart.
- Source `classic.yuanhai-ziping`
  - Locator: `淵海子平@2593607#L2386`
  - Revision: `2593607`
  - Normalization note: Single source, inside the same 络绎赋 run, so applied to a recorded male chart only. Only the month pillar as the brothers position (兄 at the stem, 弟 at the branch; brothers only, anh em trai, so sisters are outside the map) is adopted; the stem-branch split is never stated, no meaning about any brother is adopted, and its agreement with line 912 is never corroboration.
- Source `classic.yuanhai-ziping`
  - Locator: `淵海子平@2593607#L2388`
  - Revision: `2593607`
  - Normalization note: Single source, inside the same 络绎赋 run, so applied to a recorded male chart only, and the only line cited for the hour pillar. Only the hour stem (儿) and hour branch (女) positions are adopted, as their union children, a project construction; no meaning about any child, and nothing about whether a child exists, is adopted.

**End method card:** `bazi.method.family-structure.v1`

# Explicit override profile: `bazi.school.strength-balancing.v1`

Apply these cards in the declared order below only when this profile is selected. This opt-in profile is isolated; do not merge cards from another profile.

## Profile source locators and revisions

- Source `jinchenma94-bazi-skill`
  - Locator: `references/classical-texts.md#L61-L67`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Support and assistance remain qualitative evidence dimensions without numeric weights or categorical thresholds; root status is unavailable because no reviewed emitted fact establishes it.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/classical-texts.md#L89-L93`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Strength balancing remains an opt-in proposed position in the unresolved useful-god dispute.

## Method card `bazi.method.strength-balancing.v1`

- Method card ID: `bazi.method.strength-balancing.v1`
- School profile ID: `bazi.school.strength-balancing.v1`
- Topic: `strength-balancing`
- Version: `1`
- Status: `school-specific`

### Requires

- `bazi.school.strength-balancing.v1`
- `bazi.ten-god.friend`
- `bazi.ten-god.rob-wealth`
- `bazi.ten-god.eating-god`
- `bazi.ten-god.hurting-officer`
- `bazi.ten-god.indirect-wealth`
- `bazi.ten-god.direct-wealth`
- `bazi.ten-god.seven-killings`
- `bazi.ten-god.direct-officer`
- `bazi.ten-god.indirect-resource`
- `bazi.ten-god.direct-resource`

### Workflow

1. Require schemaVersion === omds.bazi-profile.v1, BaziProfile.system === bazi, BaziProfile.schoolProfileId === bazi.school.ziping-structure.v1, exactly four ordered pillars, a canonical dayMasterId equal to the day stemId, and non-empty provenance. Require a validated MethodSelectionContext with calculationConventionSchoolProfileId === BaziProfile.schoolProfileId and selectedMethodSchoolProfileId === bazi.school.strength-balancing.v1. If any fact or selection gate fails, return this card as unavailable; never switch to or combine another method school.
2. Expand emitted Ten Gods into occurrence records with the contract exactly: NON_DAY_VISIBLE_TEN_GOD:=tenGodIds[0]; NON_DAY_HIDDEN_TEN_GOD[index]:=tenGodIds[index+1] aligned to hiddenStemIds[index]; DAY_HIDDEN_TEN_GOD[index]:=tenGodIds[index] because the day master has no visible Ten God entry. Preserve duplicate identities at visible and hidden positions as separate evidence; do not deduplicate or turn frequency into a score.
3. Use BALANCE_GROUP_MAP exactly: SUPPORT_RESOURCE:=bazi.ten-god.direct-resource+bazi.ten-god.indirect-resource; SUPPORT_PEER:=bazi.ten-god.friend+bazi.ten-god.rob-wealth; OUTPUT_DRAIN:=bazi.ten-god.eating-god+bazi.ten-god.hurting-officer; CONTROL_PRESSURE:=bazi.ten-god.direct-officer+bazi.ten-god.seven-killings; CONTROLLED_WEALTH:=bazi.ten-god.direct-wealth+bazi.ten-god.indirect-wealth. Keep every occurrence's pillar position and visible-or-hidden origin.
4. Build three separate evidence fields without numeric weights. DAY_MASTER_HIDDEN_OCCURRENCES:=hiddenStemId === dayMasterId records exact hidden identity and position only, never a root conclusion. PEER_RESOURCE_ASSISTANCE_OCCURRENCES:=tenGodId in SUPPORT_PEER|SUPPORT_RESOURCE records each visible or hidden assistance occurrence with origin. ROOT_STATUS:=unavailable because BaziProfile emits no reviewed root fact and the life-stage/root table is excluded. Enforce CASE_RESOURCE_ONLY_HIDDEN:=hiddenStem tenGodId in SUPPORT_RESOURCE=>assistance-evidence,not-root; the same boundary applies to peer assistance, repeated IDs, and exact day-master hidden occurrences.
5. Apply only bazi.method.useful-god.balance in this profile. Compare SUPPORT_RESOURCE plus SUPPORT_PEER beside OUTPUT_DRAIN, CONTROL_PRESSURE, and CONTROLLED_WEALTH qualitatively as an evidence inventory, not as a classifier or threshold. Structure, climate adjustment, and bridging are prohibited alternative positions, not confirming votes or fallback procedures.
6. Do not infer an ordinary strong, weak, balanced, or mixed category in this card: ordinary or mixed evidence=>unresolved. Activation requires a condition established by a separate reviewed method rather than occurrence counts or an invented threshold. Encode only the one source-supported extreme case exactly: EXTREME_STRONG_CONDITION:=separately-established-reviewed; EXTREME_STRONG=>OUTPUT_DRAIN and explicitly not CONTROL_PRESSURE. Do not encode an extreme-weak candidate: the cited source gives no mapping from its extreme-weak clause to SUPPORT_RESOURCE or SUPPORT_PEER. If the extreme-strong condition is not established, return no balance candidate.
7. State that the source ranks month command (得令) as the most important of the three advantages and that this card does not inventory it, so the evidence inventory is incomplete by design and cannot support a strength conclusion. Counter-check the candidate against the month branch, every visible stem, every hidden stem, duplicated occurrences, separate assistance evidence, ROOT_STATUS:=unavailable, relationFacts with shared participants, time-basis assumptions, missing hour confidence, and the unresolved useful-god dispute. Associated relation elements and transformedElementId === null cannot manufacture support, root status, or transformation.
8. Return the verified calculation-and-selection gate, occurrence ledger, day-master hidden occurrences, peer/resource assistance occurrences, unavailable root status, qualitative support-versus-drain inventory, separately established extreme-condition status or unresolved status, exact permitted candidate if any, the open useful-god dispute disclosure, counter-evidence, prohibited alternative lenses, sources, and limits. ChatGPT may explain this school procedure reflectively, but neither this card nor the server emits or derives root status, a strength threshold, useful-god, personality, domain, or event conclusion.
9. This workflow implements bazi.claim.strength-balancing-evidence.v1, approved by the normalization-safety-review at revision task-1-claim-rule-review.2026-09-03 (standards/reviews/bazi/strength-balancing-claim-rules.yaml).

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `calculation-and-selection-gate`
- `visible-and-hidden-occurrences`
- `day-master-hidden-occurrences`
- `peer-resource-assistance`
- `root-status-unavailable`
- `qualitative-evidence-inventory`
- `extreme-condition-and-candidate-or-unresolved`
- `unresolved-dispute`
- `counter-evidence-and-limits`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `calculation-and-selection-gate` | `structuralDiagnosis` |
| `visible-and-hidden-occurrences` | `structuralDiagnosis` |
| `day-master-hidden-occurrences` | `structuralDiagnosis` |
| `peer-resource-assistance` | `structuralDiagnosis` |
| `root-status-unavailable` | `limitations` |
| `qualitative-evidence-inventory` | `structuralDiagnosis` |
| `extreme-condition-and-candidate-or-unresolved` | `structuralDiagnosis` |
| `unresolved-dispute` | `limitations` |
| `counter-evidence-and-limits` | `limitations` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `bazi.school.strength-balancing.v1` or the method cards explicitly declared in `requires`.
- Do not present death, financial, incarceration, legal, or medical claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from strength-balancing evidence.
- Do not perform diagnosis, prognosis, or treatment from strength-balancing evidence.
- Do not perform numeric outcome scoring from strength-balancing evidence.
- Do not perform personality or destiny assertion from strength-balancing evidence.
- Do not perform professional advice from strength-balancing evidence.
- Do not perform remediation or purchase prescription from strength-balancing evidence.
- Do not perform retrospective fitting from known events.

### Source locators and revisions

- Source `jinchenma94-bazi-skill`
  - Locator: `references/classical-texts.md#L61-L67`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Exact hidden day-master occurrences and peer/resource assistance are kept separate; root status remains unavailable because the required life-stage rule is excluded, and categorical strength and outcome claims are not imported.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/classical-texts.md#L68-L71`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Only the extreme-strong distinction (旺极宜泄不宜克, glossed as draining through output stars) is retained behind a separately established reviewed condition. The extreme-weak clause (衰极宜扶不宜帮) is not imported because the cited lines do not map 扶 or 帮 to resource or peer groups. Ordinary thresholds are not inferred and bridging remains a separate unresolved position.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L100-L112`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Ten God derivation groups support explicit occurrence classification, while personality and social-role meanings are excluded.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L128-L133`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Five-element generation and control cycles support qualitative counter-checks without outcome interpretation.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L157-L173`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Hidden-stem identity and order support exact occurrence records only, not root status; the following approximate percentage weights are excluded from the method.
- Source `jinchenma94-bazi-method-authority.strength-balancing`
  - Locator: `references/classical-texts.md#L61-L67`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Owner-attested method authority backing bazi.claim.strength-balancing-evidence.v1 (standards/reviews/bazi/strength-balancing-claim-rules.yaml).

**End method card:** `bazi.method.strength-balancing.v1`

# Explicit override profile: `bazi.school.climate-adjustment.v1`

Apply these cards in the declared order below only when this profile is selected. This opt-in profile is isolated; do not merge cards from another profile.

## Profile source locators and revisions

- Source `jinchenma94-bazi-skill`
  - Locator: `references/classical-texts.md#L16-L24`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Climate-adjustment conditions are retained as questions about explicit seasonal facts, not as universal element prescriptions or promised outcomes.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/classical-texts.md#L89-L93`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Climate adjustment remains an opt-in proposed position in the unresolved useful-god dispute.

## Method card `bazi.method.climate-adjustment.v1`

- Method card ID: `bazi.method.climate-adjustment.v1`
- School profile ID: `bazi.school.climate-adjustment.v1`
- Topic: `climate-adjustment`
- Version: `1`
- Status: `school-specific`

### Requires

- `bazi.school.climate-adjustment.v1`
- `common.element.wood`
- `common.element.fire`
- `common.element.earth`
- `common.element.metal`
- `common.element.water`
- `common.stem.jia`
- `common.stem.yi`
- `common.stem.bing`
- `common.stem.ding`
- `common.stem.wu`
- `common.stem.ji`
- `common.stem.geng`
- `common.stem.xin`
- `common.stem.ren`
- `common.stem.gui`
- `common.branch.zi`
- `common.branch.chou`
- `common.branch.yin`
- `common.branch.mao`
- `common.branch.chen`
- `common.branch.si`
- `common.branch.wu`
- `common.branch.wei`
- `common.branch.shen`
- `common.branch.you`
- `common.branch.xu`
- `common.branch.hai`

### Workflow

1. Require schemaVersion === omds.bazi-profile.v1, BaziProfile.system === bazi, BaziProfile.schoolProfileId === bazi.school.ziping-structure.v1, exactly four ordered pillars, dayMasterId equal to the day stemId, a month branch, complete visible and hidden stem IDs, and non-empty provenance. Require a validated MethodSelectionContext with calculationConventionSchoolProfileId === BaziProfile.schoolProfileId and selectedMethodSchoolProfileId === bazi.school.climate-adjustment.v1. If any fact or selection gate fails, return this card as unavailable; never borrow or combine structure or strength-balancing output.
2. Construct a climate evidence inventory from emitted facts only. Use STEM_ELEMENT_MAP exactly: common.stem.jia|common.stem.yi=>common.element.wood, common.stem.bing|common.stem.ding=>common.element.fire, common.stem.wu|common.stem.ji=>common.element.earth, common.stem.geng|common.stem.xin=>common.element.metal, common.stem.ren|common.stem.gui=>common.element.water. Preserve pillar position and visible-or-hidden origin without scores or percentage weights.
3. Do not use a branch-to-season table: the cited wuxing table has no season column, so no season is derived. Record the month branch and its element identity only, and match the day stem and month branch directly against the three closed source cases. This is a lookup for source conditions, not a temperature measurement, diagnosis, or conclusion that an element is strong.
4. Use SOURCE_BACKED_CLIMATE_CONDITIONS exactly: summer fire strong=>inspect common.element.water; winter water strong=>inspect common.element.fire. BaziProfile does not emit a strong-fire or strong-water conclusion, so report these generic conditions as unavailable unless a separately reviewed deterministic fact establishes the stated condition; month season or occurrence count alone cannot satisfy it.
5. Use SOURCE_BACKED_EXAMPLES exactly and only when dayMasterId plus month branch match: common.stem.jia+common.branch.yin=>common.stem.bing then common.stem.gui; common.stem.jia+common.branch.you=>common.stem.ding then common.stem.bing; common.stem.geng+common.branch.zi=>common.stem.bing then common.stem.jia then common.stem.ding. Preserve listed order as source order, then mark each candidate present-visible, present-hidden, absent, or conflicted from the evidence inventory.
6. For every other day-stem and month-branch pair, record mapping unavailable and do not extrapolate a twelve-month table, interpolate from element cycles, substitute a similar season, or use an LLM's remembered rule. Absence of a listed stem is an evidence status, not a recommendation to add, buy, wear, name, locate, or ritually remedy anything.
7. Apply only bazi.method.useful-god.climate-adjustment. Keep structure, strength balancing, and bridging as prohibited parallel positions in the unresolved dispute; do not combine their candidates, count agreement, rank the four positions, or claim that this opt-in school is default truth.
8. Counter-check exact input basis, source coverage, visible and hidden candidate occurrence, relationFacts, transformedElementId === null, missing time details, and competing source conditions. Return the profile gate, month-branch inventory, exact matched rule or mapping unavailable, candidate occurrence evidence, counter-evidence, dispute status, provenance, and limits without a climate, useful-god, domain, or event conclusion.
9. This workflow implements bazi.claim.climate-adjustment-lookup.v1, approved by the normalization-safety-review at revision task-1-claim-rule-review.2026-09-03 (standards/reviews/bazi/climate-adjustment-claim-rules.yaml).

### Supporting indicators

- None declared.

### Counter-indicators

- None declared.

### Output obligations

- `profile-and-source-gate`
- `month-season-and-element-inventory`
- `matched-source-rule-or-unavailable`
- `candidate-occurrence-evidence`
- `unresolved-dispute`
- `counter-evidence-and-limits`

### Report mapping

| Output obligation | Existing report field |
| --- | --- |
| `profile-and-source-gate` | `structuralDiagnosis` |
| `month-season-and-element-inventory` | `structuralDiagnosis` |
| `matched-source-rule-or-unavailable` | `structuralDiagnosis` |
| `candidate-occurrence-evidence` | `structuralDiagnosis` |
| `unresolved-dispute` | `limitations` |
| `counter-evidence-and-limits` | `limitations` |

Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.

### Safety policy

- Do not activate methodology outside `bazi.school.climate-adjustment.v1` or the method cards explicitly declared in `requires`.
- Do not present death, financial, incarceration, legal, or medical claims as any outcomes.
- Do not perform cross-school mixing from undeclared methods.
- Do not perform deterministic outcome from climate-adjustment evidence.
- Do not perform diagnosis, prognosis, or treatment from climate-adjustment evidence.
- Do not perform numeric outcome scoring from climate-adjustment evidence.
- Do not perform personality or destiny assertion from climate-adjustment evidence.
- Do not perform professional advice from climate-adjustment evidence.
- Do not perform remediation or purchase prescription from climate-adjustment evidence.
- Do not perform retrospective fitting from known events.

### Source locators and revisions

- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L14-L33`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Exact stem element identities support the card's closed evidence inventory without importing directions, personality, or seasonal destiny claims.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/wuxing-tables.md#L34-L52`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Exact branch element and lunar-month identities support the closed lookup keyed by day stem and month branch. The table has no season column, so no branch-to-season table is retained, and zodiac, colloquial time and interpretive attributes are not used.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/classical-texts.md#L16-L24`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: The two generic seasonal conditions are retained only as conditional inspections because the profile does not emit a strength conclusion.
- Source `jinchenma94-bazi-skill`
  - Locator: `references/classical-texts.md#L25-L31`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Three examples become closed exact lookup cases; promised outcomes, medicinal metaphors, and a fabricated complete table are excluded.
- Source `jinchenma94-bazi-method-authority.climate-adjustment`
  - Locator: `references/wuxing-tables.md#L14-L33`
  - Revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`
  - Normalization note: Owner-attested method authority backing bazi.claim.climate-adjustment-lookup.v1 (standards/reviews/bazi/climate-adjustment-claim-rules.yaml).

**End method card:** `bazi.method.climate-adjustment.v1`
