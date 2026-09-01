# Interpretation accuracy and evidence plan

## Decision

Inner Lens remains a stateless, tool-only MCP app:

1. deterministic calculators produce chart facts;
2. deterministic feature extractors derive checkable relationships from those facts;
3. a versioned, cited rule corpus supplies traditional interpretive rules;
4. ChatGPT turns the selected facts and rules into careful language using only the current conversation.

The server will not add an LLM or persist profiles, conversations, or interpretations. The first release can guide ChatGPT through MCP server instructions and tool descriptions, but advanced interpretation should not rely on the model's uncited general knowledge.

This delivery pattern follows current guidance that tool-specific routing and error behavior belong in clear tool descriptions, while cross-tool policy belongs in server instructions. [OpenAI model guidance](https://developers.openai.com/api/docs/guides/latest-model) and [Cloudflare's MCP tool guidance](https://developers.cloudflare.com/agents/model-context-protocol/protocol/tools/) both emphasize precise tool descriptions. MCP server instructions remain host-dependent, so the same critical scope policy is also returned with each calculation result and must be validated in a real ChatGPT chat, not only through `tools/list`.

## What “accurate” can mean

There are three different claims and they must not be conflated:

| Layer | Verifiable target | Acceptance criterion |
| --- | --- | --- |
| Input and chart computation | The same confirmed input, school, library version, timezone data, and calendar convention produce the expected chart | Golden fixtures and differential tests match exactly |
| Traditional interpretation | A conclusion follows a documented rule from a named source/school and uses chart facts that are actually present | Every claim records evidence IDs, rule IDs, source edition, and confidence |
| Real-world prediction | A reading predicts personality or future events | Not claimed; these systems do not have an established scientific predictive basis |

Inner Lens therefore describes results as traditional reflective interpretations, never verified predictions or substitutes for consequential professional advice. A well-known double-blind test of natal astrology found no better-than-chance support for its tested claims, while research on horoscope acceptance documents Barnum/familiarity effects. These studies do not test every Chinese metaphysics tradition directly, but they are sufficient reason not to market subjective readings as scientifically validated forecasts.

## Current capability boundary

### Bazi

The current calculator returns the four pillars, day master, void branches, Na Yin, and Da Yun periods. It does not yet deterministically return hidden stems, Ten Gods, element-strength scoring, structure, useful god, or climate adjustment. Initial interpretation must not claim those missing features as calculated facts.

The migrated longitude-only adjustment, `(longitude - standardLongitude) * 4` minutes, is local mean solar time, not complete apparent solar time: it omits the Equation of Time. The shared implementation now converts lunar-calendar input to a civil Gregorian datetime before a correction that can cross a date boundary (`33cb00b`, Bazi integration).

### Ziwei

The current calculator returns twelve palaces, major/minor/adjective stars, brightness, origin mutagens, body/soul palaces, and decadal ranges using iztro's default configuration. Iztro documents that lineages can differ in Four Transformations and star brightness, so every chart and rule must state the selected school/configuration.

### Liuyao

The current calculator returns six line polarities, moving lines, trigrams, and primary/changed King Wen hexagrams. It does not yet compute Na Jia, Six Relations, Six Spirits, Shi/Ying, month/day strength, or void branches. A full Wen Wang Gua/Liuyao judgment is therefore out of scope until those features are implemented and fixture-tested. ChatGPT must state this limitation rather than invent the missing data.

The current structural cast has no calendrical input, so time normalization cannot change its six lines or hexagrams. A reproducible casting timestamp and normalized time audit are implemented in `575a90c`; a later Liuyao feature-completeness plan may use that audit for solar-term month boundaries, day/hour pillars, void branches, Six Spirits, and strength calculations. This time-normalization work does not claim those features already exist.

## True Solar Time architecture

### Terminology and source of truth

Inner Lens distinguishes three time bases and never uses “true solar time” as a label for longitude correction alone:

- `civil`: the confirmed wall-clock datetime under the supplied IANA timezone, including the historical UTC offset and daylight-saving rule for that instant;
- `local-mean-solar`: civil time plus the longitude correction relative to the meridian implied by the effective UTC offset, including DST;
- `apparent-solar`: local mean solar time plus the Equation of Time.

The deterministic implementation uses the [NOAA General Solar Position Calculations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) fractional-year Equation of Time formula as algorithm `noaa-gmd-fractional-year-v1` (`a2fe9b9`, primitives; `170438f`, normalizer). [NREL SPA](https://midcdmz.nrel.gov/spa/) and NOAA reference outputs are independent fixtures, not alternative production code paths. Longitude is positive east of Greenwich. Latitude is not required for the time correction itself because it is needed for solar elevation/azimuth, not for the Equation of Time or longitude offset.

Timezone conversion uses an exact, pinned Temporal-compatible dependency and runtime [IANA Time Zone Database](https://www.iana.org/time-zones) data (`170438f`). The output records `timezoneDataSource: runtime-intl-iana` and the Cloudflare compatibility date; it does not invent an IANA database version that the runtime does not expose.

### Shared normalizer contract

The request-independent `SolarTimeNormalizer` is consumed inside `CalculatorPort` implementations in `170438f`. It accepts a Gregorian civil datetime, IANA timezone, longitude when required, and a selected time basis. It returns an immutable audit record containing:

- input civil datetime and resolved UTC instant;
- effective UTC offset in minutes;
- longitude correction, Equation of Time, and total correction in unrounded minutes;
- normalized datetime with seconds;
- whether the civil date or two-hour branch changed;
- algorithm ID, timezone data source, and runtime compatibility date.

Invalid IANA zones, nonexistent civil times during a DST jump, and ambiguous repeated civil times are rejected (`da4f387`). The caller must provide an explicit earlier/later disambiguation for a repeated time; no calculator guesses.

`timeBasis` defaults to `apparent-solar` for a birth chart whenever a longitude is resolved or supplied, civil otherwise; it defaults to `civil` unconditionally for a Liuyao cast (`docs/superpowers/specs/2026-08-30-apparent-solar-default-for-birth-charts-design.md`) — the original backward-compatibility rationale for a blanket civil default no longer applies, since Inner Lens has no external integrators pinned to the prior schema. `local-mean-solar` and `apparent-solar` require both timezone and longitude. The existing `standardLongitude` tool field is removed: the meridian is implied by the resolved UTC offset, including DST (`45cd5a8`). New MCP calls do not emit the legacy field.

### Day-boundary conventions

There are two non-overlapping convention profiles:

- `civil-midnight`: 23:00–23:59 remains on the civil date; maps to `lunar-typescript` sect 2 and iztro `dayDivide: current`;
- `zi-hour-start`: 23:00–23:59 belongs to the next traditional day; maps to `lunar-typescript` sect 1 and iztro `dayDivide: forward`.

The convention is applied after the selected time-basis correction. It changes the traditional effective day, not the normalized Gregorian timestamp. Iztro's late-Zi index `12` is preserved; `00:00–00:59` uses index `0`. Because iztro configuration is global, the adapter sets, calls, and restores `dayDivide` synchronously so one request cannot leak its convention into another (`b96b2bd`, hardened by `d4830c3`, `05256e6`, and `8b04f7e`). See the [iztro configuration](https://www.iztro.com/posts/config-n-plugin) documentation for the underlying configuration surface.

### Per-system integration

**Bazi:** Implemented in `33cb00b`: lunar input is converted to its Gregorian civil datetime first, then normalized before constructing `lunar-typescript` `Solar` data from the normalized Gregorian components. Sect 1 or 2 is selected from `dayBoundaryConvention`; the raw-time regression remains under `timeBasis: civil` and the result records the full audit.

**Ziwei:** Implemented in `b96b2bd` and hardened by `d4830c3`, `05256e6`, and `8b04f7e`: normalize the Gregorian civil datetime before lunar conversion and time-index selection, map 23:00–23:59 to index `12`, and call iztro through a synchronous configuration-restoring adapter. The result persists the chosen school, day boundary, time basis, original timestamp, and corrected timestamp.

**Liuyao:** Implemented in `575a90c`: a newly randomized cast requires confirmed `castAtLocal` time and timezone; a historical/manual cast may omit them and remain structural-only with an explicit limitation. The service normalizes and returns a casting-time audit, but does not derive Na Jia, month/day strength, Six Spirits, void branches, or predictive claims.

### Boundary sensitivity

Every profile result compares the civil and selected normalized timestamps. If correction changes the civil date, traditional day, or two-hour branch, the result includes `boundarySensitivity.materialChange: true`, the changed fields, and both timestamps (`45cd5a8`, `33cb00b`, `b96b2bd`, and `575a90c`). For a birth or cast near 23:00 or 00:00, including `23:45`, ChatGPT must disclose the convention and correction before interpreting. It must not silently present one school as universally canonical.

### Compatibility and release rule

- Existing requests without `timeBasis` continue to use `civil`.
- Tool descriptions recommend `apparent-solar` only when timezone and longitude are confirmed.
- A material boundary change requires the result to expose an alternative summary or request confirmation before deep interpretation.
- The code implementation commits above do not establish release completion: direct calculator tests, MCP schema tests, Cloudflare build tests, and a real selected-app/new-chat invocation remain required.

## Source hierarchy

### Tier A — calendar and time facts

- [IANA Time Zone Database](https://www.iana.org/time-zones) for historical local offsets and timezone identifiers.
- [NOAA General Solar Position Calculations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) for the production Equation of Time and apparent-solar-time formula.
- [NREL SPA](https://midcdmz.nrel.gov/spa/) for high-precision independent validation fixtures.
- [Hong Kong Observatory: 24 Solar Terms](https://www.hko.gov.hk/en/gts/time/24solarterms.htm) and annual almanacs for independent solar-term/calendar fixtures.
- The exact version of [lunar-typescript](https://github.com/6tail/lunar-typescript) used by the build, its [6tail Ganzhi documentation](https://6tail.cn/calendar/lunar.ganzhi.html), and its tests, for the implemented calendar API.

These sources validate dates, offsets, solar terms, stems/branches, and conversion boundaries. They do not validate divinatory conclusions.

### Tier B — chart algorithms and declared schools

- [iztro configuration](https://www.iztro.com/posts/config-n-plugin) and the pinned [SylarLong/iztro](https://github.com/SylarLong/iztro) source/version for Ziwei chart generation.
- The pinned `mcp-tianji` source commit used for migration, with each extracted behavior covered by an Inner Lens fixture.
- A second independent calculator or hand-checked reference for differential tests at hour, day, solar-term, lunar/leap-month, timezone, and true-solar-time boundaries.

Library output is implementation evidence, not proof that one lineage is universally correct. Differences must be modeled as explicit school profiles, not silently merged.

### Tier C — traditional interpretation corpus

Use stable, page-addressable editions and store short normalized rules rather than copying entire copyrighted commentaries.

- Bazi baseline candidates: 《淵海子平》, 《三命通會》, 《滴天髓》, 《子平真詮》, and 《窮通寶鑑》.
- Ziwei baseline candidates: a specified edition of 《紫微斗數全書》 plus a separately identified modern school reference. Do not combine San He, Flying Star, Zhongzhou, or other lineages without attribution.
- Liuyao baseline candidates: the [Zhouyi text and scholarly editions indexed by the Chinese Text Project](https://ctext.org/book-of-changes/ens), then a specified edition of 《增刪卜易》 and 《卜筮正宗》 for Na Jia/Wen Wang Gua rules.

Every normalized rule record should contain:

```json
{
  "id": "bazi.zpzg.structure.001",
  "system": "bazi",
  "school": "ziping",
  "source": {
    "title": "子平真詮",
    "edition": "edition identifier",
    "chapter": "chapter identifier",
    "page": "page or stable locator"
  },
  "requires": ["deterministic feature IDs"],
  "claimTemplate": "normalized conditional interpretation",
  "exceptions": ["documented exceptions"],
  "confidence": "textual-consensus | school-specific | disputed"
}
```

### Tier D — practitioner material

Use only to identify candidate rules or edge cases. A rule enters production only after it is traced to a stable source or independently agreed by at least two named reviewers. Anonymous blogs, SEO pages, forum anecdotes, and AI-generated summaries are not production authorities.

## Why the upstream advanced harness should not be copied wholesale

The [`mcp-tianji` tool descriptions at the pinned source commit](https://github.com/tuongbeo/mcp-tianji/blob/96a427993bdc369a2e54a25832d497181c92450a/src/tools.ts) provide useful date parsing, full-input confirmation, and two-tier overview behavior and have been selectively ported. Its advanced harness bundle, however, mixes classical references with Zhihu, Baidu, blogs, forums, and locally named research notes; some numerical thresholds are explicitly marked uncertain or inferred. That material is useful as a backlog of hypotheses, not as a trusted knowledge base.

Porting it wholesale would also inherit storage/admin assumptions that conflict with Inner Lens's stateless calculator boundary. Each advanced rule should instead be normalized, sourced, reviewed, and tested before becoming callable.

## Target architecture for advanced questions

Add a read-only `get_interpretation_rules` tool only after the corpus exists. Suggested input:

- `system`: `bazi | ziwei | liuyao`
- `topic`: controlled enum such as `overview | career | wealth | relationship | wellbeing | timing | moving_lines`
- `featureIds`: deterministic feature IDs returned by the current chart/feature tools
- `school`: explicit school profile

The tool returns only matching rule records and citations. ChatGPT then composes the answer from the current conversation's chart facts plus those rule records. It must not search saved memory for personal context.

Do not add embeddings, profile storage, or cross-chat retrieval to the MVP. The corpus is product knowledge, not user memory; it is the same versioned reference set for every user.

## Validation program

### Calculation suite

- Golden fixtures for every supported system.
- Boundary matrix: timezone/DST, solar terms, `22:59`, `23:00`, `23:45`, `23:59`, `00:00`, `00:59`, both Zi-hour conventions, lunar leap months, and true-solar-time date/hour-branch rollover.
- Equation-of-Time fixtures across seasons and leap years, with intermediate correction components asserted independently of formatted output.
- Rejection fixtures for invalid IANA zones, DST gaps, and unresolved repeated civil times.
- Request-isolation tests proving an iztro day-boundary selection cannot leak to the next request.
- Differential comparison against pinned upstream/library outputs and hand-checked references.
- Property tests for invariant fields such as six Liuyao lines, bottom-to-top ordering, and valid palace/hexagram coverage.

### Interpretation suite

- Every generated factual statement must point to a tool-result JSON path.
- Every traditional claim must point to a rule ID and source locator.
- Unsupported-chart-fact rate: `0` in the evaluation set.
- Subject-mixing and external-memory leakage rate: `0` in multi-person/adversarial conversations.
- Ambiguous date and ambiguous pronoun gate pass rate: `100%`.
- School attribution rate: `100%` whenever schools can disagree.
- Blind expert review: at least two reviewers score rule application, missing exceptions, and narrative overclaiming without seeing each other's scores.

Use fixed adversarial prompts: two people in one chat, a follow-up with “người này”, a corrected birth time, a date such as `05/03/1990`, an absent chart in a new chat, and a request to make a medical/financial certainty claim.

## Delivery phases

1. **Conversation safety baseline:** clarification gate, subject labeling, current-conversation-only policy, automatic basic interpretation guidance, and transport tests.
2. **Shared time normalization:** implement civil/mean/apparent solar time, auditable correction components, DST rejection/disambiguation, day-boundary profiles, and boundary sensitivity.
3. **System time integration:** migrate Bazi and Ziwei to the shared normalizer; add reproducible normalized casting time to Liuyao without claiming unavailable Wen Wang Gua features.
4. **Deterministic feature completeness:** expand Bazi and Liuyao feature outputs before allowing deeper claims.
5. **Cited rule corpus:** implement versioned source records and `get_interpretation_rules`.
6. **Expert and regression evaluation:** build reviewed gold cases, disagreement labels, and release gates.
7. **Host validation:** refresh the ChatGPT app and verify real new-chat tool invocation and follow-up behavior; endpoint tests alone are insufficient.

## Product wording

Recommended disclosure:

> Inner Lens calculates chart structure deterministically and explains it through named traditional frameworks. Interpretations are reflective and conditional, not scientifically validated predictions. Personal details and chart evidence for a reading are taken only from this current conversation.

## Ziwei reading output maturity

The upgraded Ziwei path keeps four maturity levels visible:

1. **Deterministic chart facts:** the pinned calculator's dates, palaces, stars, separate per-star brightness, mutagens, identity, and time/boundary audit.
2. **Normalized interpretation brief:** evidence IDs select facts already present in that exact raw profile; a mechanism is either a cited normalized rule ID or `interpretation-rule-not-yet-sourced`.
3. **Host prose:** ChatGPT conditionally explains the five required domains and produces exactly three evidence-linked reflection/action points using only the current conversation.
4. **Future cited corpus:** reviewed, page-addressable traditional rules by declared school. Until such records exist, unsourced traditional prose is not described as validated.

The 12-cung SVG and text alternative present facts; they do not elevate traditional interpretation to scientific evidence. Private-beta human review must separately assess factual fidelity, clarity, usefulness, respectful Vietnamese, uncertainty calibration, and visual readability.
