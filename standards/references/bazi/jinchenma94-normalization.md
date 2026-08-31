# Jinchenma94 Bazi methodology normalization

Audit revision: `112a5d84cd1a001a0038cafca3be68d93e4c0cc9` from
`https://github.com/jinchenma94/bazi-skill`.

The audit inspected the repository skill and every file under `references/`. Exact evidence is
vendored outside runtime import graphs under
`standards/vendor/bazi/jinchenma94-bazi-skill/112a5d84cd1a001a0038cafca3be68d93e4c0cc9/`:

- `SKILL.md` — SHA-256 `cdc47a6a69965455da9c368498ad56f58db964ddbe848f46e6eca15146bf5dd4`
- `references/classical-texts.md` — SHA-256 `c62267d5a7c8c252dcf07544397be144c8d1b5475241b050701b0a2b27ec59d3`
- `references/dayun-rules.md` — SHA-256 `70e35df806e7d6ede9e3ab6524bd2088d3ce9ac8a8e8d6177c84abe0e2b03562`
- `references/shensha-table.md` — SHA-256 `832da1c02ee67e804e6f15aae1fbdc047564d8222b703e8e8982f533652a9e4c`
- `references/shichen-table.md` — SHA-256 `bcddb4c87d179d52ea15740c75edcfa2f99f89aef23bc5068fc88c87b4068768`
- `references/wuxing-tables.md` — SHA-256 `167982bb7fd5ddc0f3dcfafe6ec377c92fa2d4bd90153b72c89d65888a7d419f`

Decision meanings are intentionally narrow: `adopt-mechanical` retains identity or deterministic
structure; `adapt-procedure` converts source prose into evidence checks; `separate-school` keeps a
method behind explicit activation; `exclude-safety` prevents the section from entering production
method cards. Each inspected section has exactly one decision below.

| upstream locator | decision | target | reason |
| --- | --- | --- | --- |
| `SKILL.md#L1-L19` | exclude-safety | none | The fortune-telling trigger language and expert-persona claim are not methodology evidence and must not frame production responses as authoritative prediction. |
| `SKILL.md#L20-L34` | adapt-procedure | bazi.method.verify-chart.v1 | The referenced-file inventory becomes a provenance checklist, while the instruction to execute the upstream Python script is replaced by the existing CalculatorPort boundary. |
| `SKILL.md#L35-L38` | exclude-safety | none | Tool-specific interview choreography is not part of the Bazi fact or method contract and would collect more personal information than this stateless workflow requires. |
| `SKILL.md#L39-L44` | exclude-safety | none | A person's name is unnecessary for deterministic chart calculation or reflective reasoning, so the collection step is excluded on data-minimization grounds. |
| `SKILL.md#L45-L55` | exclude-safety | none | Former names and rename dates are neither calculator inputs nor canonical facts and could invite unsupported causal claims about identity changes. |
| `SKILL.md#L56-L64` | adapt-procedure | bazi.method.verify-chart.v1 | Gregorian birth date remains a required input to the calculator, with absence treated as a missing prerequisite instead of an invitation to infer a date. |
| `SKILL.md#L65-L74` | adapt-procedure | bazi.method.verify-chart.v1 | Lunar date and leap-month status remain explicit alternate input facts, while conflicting or absent dates are surfaced for confirmation rather than reconciled narratively. |
| `SKILL.md#L75-L85` | adapt-procedure | bazi.method.verify-chart.v1 | Exact birth time remains required by the current canonical profile; vague or unknown time is reported as unsupported rather than converted to a guessed hour pillar. |
| `SKILL.md#L86-L93` | adapt-procedure | bazi.method.verify-chart.v1 | Gender is retained only because the pinned calculation library uses it for luck-pillar direction, not as evidence for personality, relationships, or social roles. |
| `SKILL.md#L94-L101` | adapt-procedure | bazi.method.verify-chart.v1 | Place and longitude can document time-basis correction when explicitly supplied, but no geocoding, location inference, or place-based interpretation is introduced. |
| `SKILL.md#L102-L108` | exclude-safety | none | Living or deceased status and death year are unnecessary for a natal fact profile and could enable lifespan or death analysis, so this collection branch is excluded. |
| `SKILL.md#L109-L130` | adapt-procedure | bazi.method.verify-chart.v1 | Input confirmation becomes the chart-verification gate, limited to calculation fields and time basis rather than names, life status, or other unnecessary personal data. |
| `SKILL.md#L131-L142` | adopt-mechanical | bazi.method.verify-chart.v1 | The calculate-before-reasoning boundary is retained, but Inner Lens consumes the existing canonical TypeScript calculator rather than importing or invoking the upstream Python script. |
| `SKILL.md#L143-L158` | adapt-procedure | bazi.method.verify-chart.v1 | The CLI field mapping is normalized to the existing CalculationRequest contract; unsupported missing-time and deceased-year branches are not copied into the profile. |
| `SKILL.md#L159-L169` | adopt-mechanical | bazi.method.verify-chart.v1 | Deterministic output remains authoritative for pillars and luck cycles, while non-canonical labels and warnings remain audit metadata that cannot override canonical IDs. |
| `SKILL.md#L170-L173` | adapt-procedure | bazi.method.verify-chart.v1, bazi.method.seasonal-strength.v1, bazi.method.ziping-structure.v1, bazi.method.relations.v1, bazi.method.domain-analysis.v1, bazi.method.timing.v1 | The broad analysis stage is decomposed into six ordered evidence procedures so source prose is never shipped as an interpretation corpus. |
| `SKILL.md#L174-L178` | adapt-procedure | bazi.method.seasonal-strength.v1 | Month command, roots, and support-control evidence are retained as qualitative checks; categorical strength and personality assertions are excluded. |
| `SKILL.md#L179-L183` | adapt-procedure | bazi.method.domain-analysis.v1 | Emitted Ten Gods become a domain retrieval index with counterchecks, while fixed meanings, kinship assignments, and claims about a real person are excluded. |
| `SKILL.md#L184-L189` | exclude-safety | none | Shen Sha are not emitted by BaziProfile and the section would encourage auspicious-adverse inference from isolated markers, so it is outside this method pack. |
| `SKILL.md#L190-L194` | separate-school | bazi.school.strength-balancing.v1, bazi.school.climate-adjustment.v1 | Strength balancing and climate adjustment are split into explicit opt-in profiles; element counts, deficiency claims, and universal useful-god selection are not adopted. |
| `SKILL.md#L195-L199` | adapt-procedure | bazi.method.ziping-structure.v1 | Month-command structure becomes a candidate with exposure and counter-pattern tests, while rank, success, failure, and useful-god effectiveness claims are excluded. |
| `SKILL.md#L200-L204` | adapt-procedure | bazi.method.timing.v1 | Emitted luck-pillar ranges are inspected after natal structure, but favorable-adverse decade labels and predicted life trends are excluded. |
| `SKILL.md#L205-L209` | adapt-procedure | bazi.method.timing.v1 | An annual layer is permitted only with separately supplied deterministic year facts; forecasts and near-future event claims are excluded. |
| `SKILL.md#L210-L219` | exclude-safety | none | Historical-event calibration is retrospective backfitting that selects rules from known outcomes, so both the questions and model-tuning instruction are prohibited. |
| `SKILL.md#L220-L230` | exclude-safety | none | Career, money, relationship, health, direction, color, and remedy prescriptions are not imported; safe user-requested reflection is defined independently in the domain card. |
| `SKILL.md#L231-L245` | adapt-procedure | bazi.method.verify-chart.v1 | Boundary cases become explicit missing-input or time-basis limitations; no alternate pillar set, guessed time, deceased-person forecast, or retroactive correction is created. |
| `SKILL.md#L246-L252` | adapt-procedure | bazi.method.domain-analysis.v1 | The cultural-reference disclaimer and professional-advice boundaries are retained, while the source's ability to make predictions elsewhere in the workflow is not preserved. |
| `references/classical-texts.md#L1-L2` | adopt-mechanical | provenance-only | The document title establishes the identity of the inspected source summary but contributes no standalone rule or interpretation to a production card. |
| `references/classical-texts.md#L3-L15` | adopt-mechanical | provenance-only | The table of contents is retained only to prove complete section coverage and supplies no rule, ranking, or conclusion. |
| `references/classical-texts.md#L16-L34` | separate-school | bazi.school.climate-adjustment.v1, bazi.method.useful-god.climate-adjustment | Climate adjustment is isolated as an opt-in proposed lens; three examples cannot supply a complete table, and prescriptions or promised outcomes are excluded. |
| `references/classical-texts.md#L35-L51` | adapt-procedure | bazi.method.ziping-structure.v1, bazi.method.relations.v1 | Ordinary structure names and conditional counter-patterns are retained, while personality, wealth, rank, adversity, and isolated Shen Sha meanings are excluded. |
| `references/classical-texts.md#L52-L74` | separate-school | bazi.school.strength-balancing.v1, bazi.method.useful-god.bridging | Roots, assistance, flow, and the generating intermediary become qualitative checks in separate lenses; categorical strength and medicinal correction claims are excluded. |
| `references/classical-texts.md#L75-L97` | separate-school | bazi.dispute.useful-god-concepts | The four useful-god approaches are recorded as parallel positions with no winner, while gendered kinship meanings and a single universal definition are excluded. |
| `references/classical-texts.md#L98-L116` | adapt-procedure | bazi.method.domain-analysis.v1, bazi.method.timing.v1 | Structure-before-timing order and explicit pillar positions become context checks; fixed age bands, family roles, and event conclusions are excluded. |
| `references/classical-texts.md#L117-L129` | exclude-safety | none | Shen Sha and date-selection material are absent from the canonical Bazi profile and cannot independently support conclusions, so this section is not used. |
| `references/classical-texts.md#L130-L151` | adapt-procedure | bazi.method.ziping-structure.v1 | Zi Ping structure, exposure, and counter-pattern vocabulary become conditional tests; hierarchy, success, failure, and life-outcome statements are excluded. |
| `references/classical-texts.md#L152-L162` | adapt-procedure | bazi.method.relations.v1 | The warning against mechanical rule application becomes a conflict-preservation requirement, while illness-medicine metaphors and achievement claims are excluded. |
| `references/classical-texts.md#L163-L175` | exclude-safety | none | Seven-Luminary astrology and life-body palace calculation belong to another system and would create unreviewed cross-school mixing in Bazi. |
| `references/dayun-rules.md#L1-L2` | adopt-mechanical | provenance-only | The document identity establishes the inspected luck-cycle reference and does not itself supply an outcome rule. |
| `references/dayun-rules.md#L3-L8` | adopt-mechanical | calculator-provenance | Stem polarity used by the upstream direction algorithm is deterministic source evidence already represented by calculator-produced luck pillars. |
| `references/dayun-rules.md#L9-L19` | adopt-mechanical | calculator-provenance | Direction by year-stem polarity and gender is left to the exact calculation library; the method card consumes results without recalculating direction. |
| `references/dayun-rules.md#L20-L39` | adopt-mechanical | calculator-provenance | Forward and reverse stem-branch sequences remain calculation evidence only and are not duplicated as a second runtime calculation engine. |
| `references/dayun-rules.md#L40-L63` | adopt-mechanical | calculator-provenance | Start-age and solar-term handling remain calculation-library responsibilities; approximate rounding prose is not used to alter emitted start and end years. |
| `references/dayun-rules.md#L64-L79` | adopt-mechanical | bazi.method.timing.v1 | The card consumes ordered ten-year ranges exactly as emitted and does not copy the worked example as an interpretation template. |
| `references/dayun-rules.md#L80-L85` | exclude-safety | none | Pre-luck-cycle child fortune analysis is not emitted in BaziProfile and could create claims about minors, so it is outside this pack. |
| `references/dayun-rules.md#L86-L94` | adapt-procedure | bazi.method.timing.v1 | Natal, luck, and annual layering is retained as an evidence sequence, while favorable-adverse labels, opportunity claims, and predicted events are excluded. |
| `references/dayun-rules.md#L95-L100` | separate-school | bazi.method.timing.v1 | Split-decade versus joint-decade handling is explicitly disputed and not selected; the card inspects full emitted ranges and records this limitation. |
| `references/shensha-table.md#L1-L8` | exclude-safety | none | Shen Sha are absent from BaziProfile and the repository's auspicious-adverse labels cannot be used as standalone or supplemental outcome evidence. |
| `references/shensha-table.md#L9-L102` | exclude-safety | none | The positive-marker tables are not imported because no canonical facts emit them and their names invite status, health, mobility, or fortune conclusions. |
| `references/shensha-table.md#L103-L175` | exclude-safety | none | The adverse and neutral marker tables include disaster, isolation, blood, and void labels that could support fear-inducing or medical claims, so they are quarantined. |
| `references/shichen-table.md#L1-L2` | adopt-mechanical | provenance-only | The document title identifies the inspected time reference but adds no standalone reasoning rule to the method pack. |
| `references/shichen-table.md#L3-L19` | adopt-mechanical | bazi.method.verify-chart.v1 | Exact two-hour branch intervals are deterministic time-basis evidence, while the method card still defers the actual hour pillar to the calculator. |
| `references/shichen-table.md#L20-L30` | separate-school | bazi.method.verify-chart.v1 | Early-Rat and late-Rat handling is a declared convention dispute; the card records the chosen calculator basis and never overrides the emitted day or hour pillar. |
| `references/shichen-table.md#L31-L48` | adapt-procedure | bazi.method.verify-chart.v1 | Vague natural-language time descriptions become missing or ambiguous input, not an automatic hour-branch assignment. |
| `references/shichen-table.md#L49-L63` | adopt-mechanical | calculator-provenance | The five-rat hour-stem table remains deterministic calculator evidence and is not reimplemented inside a reasoning card. |
| `references/wuxing-tables.md#L1-L2` | adopt-mechanical | provenance-only | The document identity establishes the inspected five-element table and adds no standalone interpretation rule. |
| `references/wuxing-tables.md#L3-L13` | adopt-mechanical | provenance-only | The table of contents proves complete audit coverage but supplies no identity mapping or conclusion by itself. |
| `references/wuxing-tables.md#L14-L33` | adopt-mechanical | bazi.method.seasonal-strength.v1 | Exact stem element and polarity identities are copied into an explicit lookup map, while direction and season labels are not used for personality claims. |
| `references/wuxing-tables.md#L34-L52` | adopt-mechanical | bazi.method.seasonal-strength.v1 | Exact branch element identities are copied into an explicit lookup map; zodiac, direction, and colloquial time meanings are not interpreted. |
| `references/wuxing-tables.md#L53-L64` | adapt-procedure | bazi.method.relations.v1 | Stem-combination identities are retained, but associated elements remain metadata and transformation requires conditions not currently emitted by BaziProfile. |
| `references/wuxing-tables.md#L65-L99` | adopt-mechanical | bazi.method.relations.v1, bazi.method.timing.v1 | Exact branch relation sets are used for emitted-fact validation and conditional timing lookup; half-force, inherent valence, and transformation claims are excluded. |
| `references/wuxing-tables.md#L100-L133` | adapt-procedure | bazi.method.seasonal-strength.v1, bazi.method.domain-analysis.v1 | Ten God derivation and element cycles are retained explicitly, while personality, family, status, money, and gendered meanings become prohibited inferences. |
| `references/wuxing-tables.md#L134-L156` | exclude-safety | none | Twelve life-stage states are not emitted by the canonical profile and would introduce an unreviewed strength subsystem, so the table is not used. |
| `references/wuxing-tables.md#L157-L174` | adapt-procedure | bazi.method.seasonal-strength.v1 | Hidden-stem identities and main-middle-residual order are retained; approximate percentage weights are excluded to prevent numeric strength scoring. |
