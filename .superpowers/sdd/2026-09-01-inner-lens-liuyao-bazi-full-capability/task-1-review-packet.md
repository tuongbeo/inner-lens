# Plan 3 Task 1 external claim-rule review packet

Status: **pending external review; this document is not an activation record**

This packet routes bounded claim-rule questions to real reviewers. It contains no approved decision, executable claim-rule ID, source quotation, interpretation corpus, or machine-readable review record. Candidate locators below remain unapproved until both required reviewers complete an explicit source decision.

## Reviewer instructions

For each review item:

1. Verify the pinned source itself at every listed locator. Do not approve from this packet, a model summary, or the existing method-card prose.
2. Decide whether the source qualifies as `method-authority` for the exact claim-rule scope. Calculation-library, oracle, static-table, normalization-note, dissent, and methodology-reference roles do not qualify by substitution.
3. State one bounded Vietnamese `allowedObservation` that can be supported from canonical facts, or choose `rejected`/`unavailable`.
4. Name all required canonical evidence groups, counterchecks, prohibited conclusions, school boundary, and unavailable behavior.
5. Record actual reviewer identity, required role, review revision, and decision. The two reviewers must be different people and must record separate review revisions.
6. Do not copy source prose into Inner Lens. The eventual production record should contain a bounded normalization decision and exact locator only.

## Liuyao review items

Registered candidate source for every row: `johnson-liuyao-divination@1a5a78b513c0e7b46dfb29f74043bcf978c32a3e`, currently `methodology-reference`, `reviewStatus: proposed`.

| Review item | Candidate method-card scope | Candidate locators to inspect | Allowed-observation boundary the reviewers must decide | Required evidence groups to verify | Counterchecks to require | Prohibited conclusions to preserve |
| --- | --- | --- | --- | --- | --- | --- |
| LY-01 | `liuyao.method.question-contract.v1` | `skill/liuyao-divination/SKILL.md#L14-L19`; `references/02-用神取用.md#L54-L63`; `skill/liuyao-divination/SKILL.md#L201-L203` | Whether canonical question fields and structural world/response roles may support a bounded scope observation before any focus selection | Explicit question, subject/object, declared relation, alternatives, horizon, world/response positions | Ambiguous object, unnamed counterpart, missing horizon, unsafe professional intent | Prediction, professional advice, motives, traits, unstated history, relation inferred from identity |
| LY-02 | `liuyao.method.use-spirit-selection.v1` | `references/02-用神取用.md#L5-L63`; `references/09-四神与有力无力.md#L7-L66` | Whether explicit question wording may select a candidate relation/role and how any observation must remain conditional | Explicit object wording, visible/hidden relation occurrences, role positions, line elements and emitted states | Multiple matching lines, hidden-only candidate, role/relation distinction, mixed support/counter states, unsupported object class | Gender/relationship defaults, diagnosis, legal merits, investment advice, guaranteed outcome, invented role or force |
| LY-03 | `liuyao.method.month-day-strength.v1` | `references/03-旺衰月日.md#L7-L12`; `#L50-L69`; `#L88-L101` | Whether separate emitted month/day/void markers and control-source inventory may support a bounded condition observation | Non-null Ganzhi, focus/world/response branch and element IDs, emitted month/day/void states, explicit control sources | Conflicting state markers, missing Ganzhi, duplicate source, exact branch/element mapping | Aggregate score, immunity, damage, force magnitude, favorable/adverse result, medical or event outcome |
| LY-04 | `liuyao.method.moving-line-effects.v1` | `references/04-动静暗破.md#L5-L79`; `references/05-进退神化.md#L5-L59`; `references/10-卦变反伏.md#L7-L46` | Whether exact primary/changed occurrences may support named conditional transition candidates | Changing status, complete changed facts, exact branch/element/relation/polarity occurrences, Ganzhi and emitted states | Missing changed object, static day clash, void/break/support conflicts, incomplete six-line aggregate, focus-line counterevidence | Hidden event activation, success/failure, overall trend, force, automatic fan-yin/fu-yin outcome |
| LY-05 | `liuyao.method.combinations.v1` | `references/04-动静暗破.md#L10-L22`; `references/06-三合六合.md#L5-L77` | Whether exact branch occurrences and activity prerequisites may support a conditional pair/triad observation | Source-keyed branches, changing/changed origin, exact pairs/triads, middle branch, emitted states | Unique active-source count, opposing participants, break/clash/void, competing candidates | Automatic transformation, resultant force, binding, favorable/adverse or social/event result |
| LY-06 | `liuyao.method.tomb-storage.v1` | `references/04-动静暗破.md#L10-L22`; `references/07-墓库论.md#L5-L74`; `#L86-L98` | Whether exact mapped tomb/release occurrences may support bounded candidate observations | Focus element, mapped tomb/release branch, source occurrence, emitted state and Ganzhi facts | Void, break/clash, mixed strength evidence, release element relation, missing occurrence | Constraint/release certainty, promised timing, favorable/adverse result, diagnosis or remediation |
| LY-07 | `liuyao.method.timing.v1` | `references/04-动静暗破.md#L10-L22`; `#L52-L79`; `references/05-进退神化.md#L5-L25`; `references/06-三合六合.md#L43-L77`; `references/07-墓库论.md#L45-L74`; `references/08-断卦步骤.md#L94-L123`; `#L135-L137` | Whether exact source-backed branch conditions may support a conditional trigger within the confirmed question horizon | Explicit horizon, resolved focus, Ganzhi, focus states, exact transition/pair/tomb candidate, canonical trigger branch | Competing triggers, support/counter states, missing horizon or Ganzhi, unavailable strength class | Gregorian date from symbolism, event guarantee, favorable/adverse window, certainty or professional recommendation |

## Bazi review items

Registered candidate source for every row: `jinchenma94-bazi-skill@112a5d84cd1a001a0038cafca3be68d93e4c0cc9`, currently `methodology-reference`, `reviewStatus: proposed`.

| Review item | Candidate method-card scope | Candidate locators to inspect | Allowed-observation boundary the reviewers must decide | Required evidence groups to verify | Counterchecks to require | Prohibited conclusions to preserve |
| --- | --- | --- | --- | --- | --- | --- | --- |
| BZ-ZP-01 | `bazi.method.verify-chart.v1` | `SKILL.md#L131-L169`; `#L231-L240`; `references/shichen-table.md#L20-L30` | Whether canonical envelope integrity may be reported as a prerequisite observation only | Schema/system/profile, four ordered pillars, Ten-God alignment, day master, time basis, luck ranges, provenance | Missing/approximate birth facts, boundary ambiguity, range overlap/gap, display-only labels | Recalculation from prose, chart meaning, personality, domain or timing conclusion |
| BZ-ZP-02 | `bazi.method.seasonal-strength.v1`; `bazi.method.ziping-structure.v1` | `references/wuxing-tables.md#L14-L52`; `#L100-L112`; `#L128-L133`; `#L157-L173`; `references/classical-texts.md#L39-L45`; `#L61-L71`; `#L85-L93`; `#L130-L149` | Whether month-command, occurrence, exposure, and candidate-condition evidence may support a bounded structural observation | Month branch/main Qi, day master, visible/hidden occurrences, exposed candidates, exact mapped support/counter IDs | Multiple exposures, unavailable precedence/root, relation facts, missing time basis, unresolved useful-god positions | Numeric strength, force, useful-god winner, rank, success/failure, personality, domain or event outcome |
| BZ-ZP-03 | `bazi.method.relations.v1` | `references/wuxing-tables.md#L53-L76`; `#L86-L99`; `references/classical-texts.md#L152-L162` | Whether exact emitted relation occurrences may support a bounded structural countercheck | Relation ID, participants, pillar positions, associated metadata, transformed-element status | Participant integrity, coexisting relations, source-gap destruction, missing facts | Automatic cancellation/transformation, inherent valence, family/profession/health/wealth/event meaning |
| BZ-ZP-04 | `bazi.method.domain-analysis.v1` | `references/wuxing-tables.md#L100-L112`; `SKILL.md#L179-L183`; any new authority proposed by reviewers | Whether any specific modern domain observation is source-supported; without a new exact authority decision this item must remain unavailable | Exhaustive canonical occurrences, exact structural links, explicit user context, source ownership for each domain mapping | All occurrences, relation conflicts, missing user context, unresolved useful-god dispute, unsafe intent | Ten-God label-to-personality/kinship/status/wealth/profession/relationship/wellbeing mapping from memory; advice or outcome |
| BZ-ZP-05 | `bazi.method.timing.v1` | `references/dayun-rules.md#L64-L99`; `references/wuxing-tables.md#L14-L33`; `#L53-L76`; `#L86-L99`; `#L128-L133` | Whether source-keyed natal/luck/annual occurrences may support bounded relation activation observations | Exact target, exact layer occurrences and boundaries, pair/triple identities, provenance, independent temporal oracle | Occurrence distinctness, old-match exclusion, coexisting candidates, unresolved natal structure, source-gap destruction | Integer-year certainty at boundaries, event/date promise, transformation, valence, retrospective fitting |
| BZ-SB-01 | `bazi.method.strength-balancing.v1` | `references/classical-texts.md#L61-L71`; `references/wuxing-tables.md#L100-L112`; `#L128-L133`; `#L157-L173` | Whether separately established extreme conditions may support only the reviewed conditional balance observation | Full occurrence ledger, support/resource/peer/output/control/wealth groups, separately reviewed condition, provenance | Duplicate occurrences, root unavailable, ordinary/mixed unresolved, relation facts, prohibited alternate schools | Count-based threshold, ordinary strong/weak label, root inference, useful-god outcome, cross-school conclusion |
| BZ-CA-01 | `bazi.method.climate-adjustment.v1` | `references/wuxing-tables.md#L14-L52`; `references/classical-texts.md#L16-L31` | Whether a closed exact source condition may support a bounded climate-candidate occurrence observation | Calculation/selection gate, month season, stem inventory, exact matched source case, visible/hidden status | Unlisted stem-month pair, condition not deterministically established, relations, time basis, competing school positions | Extrapolated table, temperature/diagnosis, prescription/remedy, useful-god winner, personality/domain/event outcome |

## Source authority decision required for each item

Each real review must record all of the following in its eventual reviewed artifact. None is currently recorded:

| Required field | Current status |
| --- | --- |
| Source identity and source ID | Candidate repository identified; authority status pending |
| Exact immutable revision | Candidate revision identified; authority approval pending |
| Exact locator for the bounded rule | Candidate locator identified; correctness and sufficiency pending |
| Source role | Must be explicitly accepted as `method-authority`; currently not accepted |
| Bounded Vietnamese `allowedObservation` | Pending real reviewer authorship |
| Required evidence groups | Pending real reviewer decision |
| Counterchecks and conflict behavior | Pending real reviewer decision |
| Prohibited conclusions | Candidate safety boundary listed above; reviewer decision pending |
| Rejection/unavailable behavior | Must be explicit; pending real reviewer decision |

## Required approval record A

- Required role: `domain-owner`
- Actual reviewer identity: not recorded; external reviewer must supply
- Review revision: not recorded; external reviewer must supply
- Decision for each review item: not recorded; allowed values are `approved`, `rejected`, or `unavailable`
- Source locator decision: not recorded
- Allowed-observation decision: not recorded
- Evidence/countercheck/safety decision: not recorded

## Required approval record B

- Required role: `independent-method-review`
- Actual reviewer identity: not recorded; must differ from approval record A
- Review revision: not recorded; external reviewer must supply a separate revision
- Decision for each review item: not recorded; allowed values are `approved`, `rejected`, or `unavailable`
- Independent verification of source sufficiency, prerequisites, counterchecks, school isolation, and safety: not recorded

## Decision handling

- `approved`: only after both distinct real reviewers approve the exact same bounded source decision may a later implementation create a production claim-rule review record and consider activation.
- `rejected`: no claim rule is created; the affected method obligation remains unavailable and records the rejection rationale.
- `unavailable`: no claim rule is created; the affected method obligation remains unavailable and identifies the missing authority, evidence, prerequisite, or unresolved dispute.
- Reviewer disagreement: treat as unresolved; do not choose by majority, owner status, or model judgment.
- Any source/revision/locator or allowed-observation change after review requires a new pair of review revisions.

Completing this Markdown packet alone never activates anything. The later production change must encode the accepted bounded decisions under the repository schema, pass identity/source/dispute checks, and receive an independent task review.
