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
- Activation state: `unavailable`

This method card is unavailable in this release: do not apply it or follow its procedure, and do not cite it; keep only the limitation the prepared scaffold gives for it. A report that cites it is rejected.

**End method card:** `bazi.method.verify-chart.v1`

## Method card `bazi.method.seasonal-strength.v1`

- Method card ID: `bazi.method.seasonal-strength.v1`
- School profile ID: `bazi.school.ziping-structure.v1`
- Topic: `seasonal-strength`
- Activation state: `unavailable`

This method card is unavailable in this release: do not apply it or follow its procedure, and do not cite it; keep only the limitation the prepared scaffold gives for it. A report that cites it is rejected.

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
- Activation state: `unavailable`

This method card is unavailable in this release: do not apply it or follow its procedure, and do not cite it; keep only the limitation the prepared scaffold gives for it. A report that cites it is rejected.

**End method card:** `bazi.method.relations.v1`

## Method card `bazi.method.domain-analysis.v1`

- Method card ID: `bazi.method.domain-analysis.v1`
- School profile ID: `bazi.school.ziping-structure.v1`
- Topic: `domain-analysis`
- Activation state: `unavailable`

This method card is unavailable in this release: do not apply it or follow its procedure, and do not cite it; keep only the limitation the prepared scaffold gives for it. A report that cites it is rejected.

**End method card:** `bazi.method.domain-analysis.v1`

## Method card `bazi.method.timing.v1`

- Method card ID: `bazi.method.timing.v1`
- School profile ID: `bazi.school.ziping-structure.v1`
- Topic: `timing`
- Activation state: `unavailable`

This method card is unavailable in this release: do not apply it or follow its procedure, and do not cite it; keep only the limitation the prepared scaffold gives for it. A report that cites it is rejected.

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
- Activation state: `unavailable`

This method card is unavailable in this release: do not apply it or follow its procedure, and do not cite it; keep only the limitation the prepared scaffold gives for it. A report that cites it is rejected.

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
- Activation state: `unavailable`

This method card is unavailable in this release: do not apply it or follow its procedure, and do not cite it; keep only the limitation the prepared scaffold gives for it. A report that cites it is rejected.

**End method card:** `bazi.method.climate-adjustment.v1`
