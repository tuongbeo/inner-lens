# Plan 3 Task 1 readiness report

Date: 2026-09-01

Audited base: `1d2008c1fcf80ba1b9badf8901834f4c819b010d`

Decision: **externally blocked; do not create or activate claim rules**

## Gate tested

Task 1 may change production standards only when every required school profile has both:

1. an exact claim-rule source locator registered with role `method-authority`; and
2. two real approval records, from different people, with roles `domain-owner` and `independent-method-review`, actual review revisions, and `decision: approved`.

The audit treated implementation-plan approval, repository-owner collaboration, normalization notes, model or subagent review, calculation-oracle agreement, and a `methodology-reference` label as non-qualifying evidence.

## Repository evidence found

- `standards/sources/source-register.yaml` registers exact pinned repository revisions. Johnson and Jinchenma are both `methodology-reference` with `reviewStatus: proposed`; the register contains no `method-authority` source.
- Every Liuyao and Bazi method card has candidate upstream locators and a pinned revision. These locators are useful routing evidence, but their registered sources have not been promoted through a real method-authority decision.
- `standards/references/liuyao/johnson-methodology.md` and `standards/references/bazi/jinchenma94-normalization.md` record prior normalization boundaries. They are not reviewer identity/decision records.
- `standards/activation/method-activation.yaml` keeps all seven Liuyao and all eight Bazi cards `unavailable`, with empty `claimRules`, `oracleRefs`, and `reviews`.
- `standards/disputes/bazi-useful-god-concepts.yaml` is `proposed` and `unresolved: true` for the three selected Bazi positions, with no selectable bridging profile.
- `conformance/liuyao/disputes.json` contains resolved deterministic changed-line calculation disputes. It does not approve methodology or domain claims.
- There is no repository-owned `standards/reviews/` artifact and no record naming real domain-owner or independent-method reviewers for these profiles.

## Missing evidence by required profile

| Required profile | Method-card scope audited | Candidate registered evidence | Exact missing authority evidence | Missing real approvals | Gate result |
| --- | --- | --- | --- | --- | --- |
| `liuyao.school.jingfang-zengshan.v1` | `liuyao.method.question-contract.v1`; `liuyao.method.use-spirit-selection.v1`; `liuyao.method.month-day-strength.v1`; `liuyao.method.moving-line-effects.v1`; `liuyao.method.combinations.v1`; `liuyao.method.tomb-storage.v1`; `liuyao.method.timing.v1` | `johnson-liuyao-divination@1a5a78b513c0e7b46dfb29f74043bcf978c32a3e`, exact card locators present, registered only as proposed `methodology-reference` | A reviewed `method-authority` source record and exact locator decision for every claim-rule family: question contract, focus/use-spirit selection, month/day state use, moving/change conditions, pair/triad conditions, tomb/storage conditions, and bounded timing triggers | No real `domain-owner` record; no real `independent-method-review` record; no reviewer identities, review revisions, or decisions | Blocked |
| `bazi.school.ziping-structure.v1` | `bazi.method.verify-chart.v1`; `bazi.method.seasonal-strength.v1`; `bazi.method.ziping-structure.v1`; `bazi.method.relations.v1`; `bazi.method.domain-analysis.v1`; `bazi.method.timing.v1` | `jinchenma94-bazi-skill@112a5d84cd1a001a0038cafca3be68d93e4c0cc9`, exact card locators present, registered only as proposed `methodology-reference` | A reviewed `method-authority` source record and exact locator decision for chart prerequisites, month-command evidence, exposed structure candidates, relation counterchecks, any allowed domain observation, and occurrence-aware timing. No authority locator currently supplies an approved modern Ten-God-to-domain mapping | No real `domain-owner` record; no real `independent-method-review` record; no reviewer identities, review revisions, or decisions | Blocked |
| `bazi.school.strength-balancing.v1` | `bazi.method.strength-balancing.v1` | Same pinned Jinchenma source; candidate locators `references/classical-texts.md#L61-L71`, `references/wuxing-tables.md#L100-L112`, `#L128-L133`, and `#L157-L173`; source remains proposed `methodology-reference` | A reviewed `method-authority` decision for the allowed observation boundary, separate extreme-condition prerequisite, counterchecks, and explicit exclusions; the unresolved useful-god dispute must not be treated as approval | No real `domain-owner` record; no real `independent-method-review` record; no reviewer identities, review revisions, or decisions | Blocked |
| `bazi.school.climate-adjustment.v1` | `bazi.method.climate-adjustment.v1` | Same pinned Jinchenma source; candidate locators `references/wuxing-tables.md#L14-L52` and `references/classical-texts.md#L16-L31`; source remains proposed `methodology-reference` | A reviewed `method-authority` decision for the closed climate-condition/mapping scope, allowed observations, counterchecks, and missing-pair behavior; the unresolved useful-god dispute must not be treated as approval | No real `domain-owner` record; no real `independent-method-review` record; no reviewer identities, review revisions, or decisions | Blocked |

## Candidate locator inventory for human routing

This inventory records where the current cards point. It does not approve a source or claim.

### Liuyao

| Method card | Candidate locators in current card |
| --- | --- |
| `liuyao.method.question-contract.v1` | `skill/liuyao-divination/SKILL.md#L14-L19`; `references/02-用神取用.md#L54-L63`; `skill/liuyao-divination/SKILL.md#L201-L203` |
| `liuyao.method.use-spirit-selection.v1` | `references/02-用神取用.md#L5-L63`; `references/09-四神与有力无力.md#L7-L66` |
| `liuyao.method.month-day-strength.v1` | `references/03-旺衰月日.md#L7-L12`; `#L50-L69`; `#L88-L101` |
| `liuyao.method.moving-line-effects.v1` | `references/04-动静暗破.md#L5-L79`; `references/05-进退神化.md#L5-L59`; `references/10-卦变反伏.md#L7-L46` |
| `liuyao.method.combinations.v1` | `references/04-动静暗破.md#L10-L22`; `references/06-三合六合.md#L5-L77` |
| `liuyao.method.tomb-storage.v1` | `references/04-动静暗破.md#L10-L22`; `references/07-墓库论.md#L5-L74`; `#L86-L98` |
| `liuyao.method.timing.v1` | `references/04-动静暗破.md#L10-L22`; `#L52-L79`; `references/05-进退神化.md#L5-L25`; `references/06-三合六合.md#L43-L77`; `references/07-墓库论.md#L45-L74`; `references/08-断卦步骤.md#L94-L123`; `#L135-L137` |

### Bazi

| Method card | Candidate locators in current card |
| --- | --- |
| `bazi.method.verify-chart.v1` | `SKILL.md#L131-L169`; `#L231-L240`; `references/shichen-table.md#L20-L30` |
| `bazi.method.seasonal-strength.v1` | `references/wuxing-tables.md#L14-L52`; `#L100-L112`; `#L128-L133`; `#L157-L173`; `references/classical-texts.md#L61-L71` |
| `bazi.method.ziping-structure.v1` | `references/classical-texts.md#L39-L45`; `#L85-L93`; `#L130-L149` |
| `bazi.method.relations.v1` | `references/wuxing-tables.md#L53-L76`; `#L86-L99`; `references/classical-texts.md#L152-L162` |
| `bazi.method.domain-analysis.v1` | `references/wuxing-tables.md#L100-L112`; `SKILL.md#L179-L183` |
| `bazi.method.timing.v1` | `references/dayun-rules.md#L64-L99`; `references/wuxing-tables.md#L14-L33`; `#L53-L76`; `#L86-L99`; `#L128-L133` |
| `bazi.method.strength-balancing.v1` | `references/classical-texts.md#L61-L71`; `references/wuxing-tables.md#L100-L112`; `#L128-L133`; `#L157-L173` |
| `bazi.method.climate-adjustment.v1` | `references/wuxing-tables.md#L14-L52`; `references/classical-texts.md#L16-L31` |

All candidate Liuyao locators use revision `1a5a78b513c0e7b46dfb29f74043bcf978c32a3e`. All candidate Bazi locators use revision `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`.

## Why existing sources cannot be promoted automatically

- A repository implementation or Skill can demonstrate a calculation or workflow, but the approved design requires a separately reviewed method authority for domain claims.
- Normalization decisions deliberately remove outcomes, categorical valence, unsupported modern domain mappings, and unsafe meanings. They therefore cannot be reverse-expanded into approved interpretations.
- Owner collaboration or approval of the architecture does not identify which exact rule text, locator, boundary, countercheck, or prohibited conclusion was approved.
- Oracle agreement establishes deterministic fact parity, not the meaning of those facts.
- Model or subagent judgment cannot supply a real reviewer identity, review revision, or source decision.

## External unblock condition

Real reviewers must complete `task-1-review-packet.md`. For every required profile, the repository then needs exact method-authority source decisions plus two distinct approved reviewer records. Rejected or unavailable items must stay absent from claim rules and keep their affected method cards unavailable. Until that evidence exists, Tasks 2–8 must not start under this plan.
