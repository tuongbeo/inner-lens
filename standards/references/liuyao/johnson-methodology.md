# Johnson-Jia Liuyao methodology normalization

Repository: https://github.com/Johnson-Jia/liuyao-divination

Registered revision: `1a5a78b513c0e7b46dfb29f74043bcf978c32a3e`

Methodology review status remains `proposed`: byte and locator verification is complete, but the
semantic adaptations below have not yet received independent expert/source review.

## Provenance boundary

The complete pinned repository content at the registered revision above is owner-attested repository content: the repository owner has privately confirmed its origin and rights.

This attestation does not attest Inner Lens normalization. Every adopt/conditionalize/exclude
decision recorded in the table below is Inner Lens's own editorial judgment about how that
owner-attested repository content is retained, conditionalized, or excluded when building method
cards, and each such decision requires independent review before it can back an active method. No
owner name or private evidence is recorded here or elsewhere in this register.

The inspected files are checked in byte-for-byte under
`standards/vendor/liuyao/johnson-liuyao-divination/1a5a78b513c0e7b46dfb29f74043bcf978c32a3e/`.
The method pack retains only ordered procedure that can start from canonical facts present in
`LiuyaoReading`. `conditionalized` means that an upstream claim was rewritten as an if/then
test with explicit counter-checks and an unresolved state. `excluded` means that the section is
not represented by a method card because it is calculator material, depends on facts the reading
does not emit, or contains a prewritten interpretation, example, outcome, certainty, remediation,
or professional-advice pattern.

| upstream locator | decision | OMDS card | reason |
| --- | --- | --- | --- |
| `skill/liuyao-divination/SKILL.md#L1-L7` | conditionalized | liuyao.method.question-contract.v1 | Retains the declared Liuyao technique scope, while excluding requests for fortune, health, or categorical judgment as authority. |
| `skill/liuyao-divination/SKILL.md#L8-L13` | conditionalized | all seven cards | Retains the calculation-versus-reasoning boundary, while removing the source's direct judgment and timing claims. |
| `skill/liuyao-divination/SKILL.md#L14-L19` | conditionalized | liuyao.method.question-contract.v1 | Retains the Liuyao scope test, but excludes prediction requests and professional-domain examples as decision authority. |
| `skill/liuyao-divination/SKILL.md#L20-L36` | retained | all seven cards | Uses the board inventory only to name prerequisites already emitted by LiuyaoReading; no upstream engine output is trusted. |
| `skill/liuyao-divination/SKILL.md#L37-L76` | conditionalized | all seven cards | Retains the source order as card dependencies, replacing absolute evaluations with evidence checks and unresolved branches. |
| `skill/liuyao-divination/SKILL.md#L77-L118` | conditionalized | all seven cards | Converts listed distinctions into counter-check obligations and excludes examples, categorical valence, and fate language. |
| `skill/liuyao-divination/SKILL.md#L119-L161` | conditionalized | liuyao.method.use-spirit-selection.v1, liuyao.method.month-day-strength.v1, liuyao.method.tomb-storage.v1, liuyao.method.timing.v1 | Retains safe object, element, tomb, void, and timing lookups across the named cards, but excludes the twelve-growth table, Najia and Six Spirit construction, true-void seasons, gender defaults, diagnosis mappings, and every outcome mnemonic. |
| `skill/liuyao-divination/SKILL.md#L162-L174` | retained | all seven cards | Retains the error checklist as negative tests against conflation, single-marker reasoning, and unsupported void claims. |
| `skill/liuyao-divination/SKILL.md#L175-L186` | excluded | none | The Python engine invocation and its asserted derived fields are outside the stateless TypeScript reading contract. |
| `skill/liuyao-divination/SKILL.md#L187-L200` | retained | all seven cards | Retains the reference index solely to define the inspected-source boundary and trace each procedural card to a pinned file. |
| `skill/liuyao-divination/SKILL.md#L201-L203` | retained | all seven cards | Retains the non-prediction and professional-advice boundary as explicit prohibited inferences on every card. |
| `references/01-装卦排盘.md#L1-L6` | excluded | none | The file introduction describes deterministic board construction, which is already owned by the calculator rather than method cards. |
| `references/01-装卦排盘.md#L7-L21` | excluded | none | Trigram assembly is deterministic calculator work already represented in primary and changed hexagram facts. |
| `references/01-装卦排盘.md#L22-L51` | excluded | none | Palace and element assignment are emitted facts, so duplicating those tables in a reasoning card would create a second calculator. |
| `references/01-装卦排盘.md#L52-L72` | excluded | none | World and response placement is emitted in roleIds and hexagram positions; the method pack only consumes those results. |
| `references/01-装卦排盘.md#L73-L104` | excluded | none | Najia stem and branch construction belongs to the deterministic calculator and is not repeated as interpretive procedure. |
| `references/01-装卦排盘.md#L105-L120` | excluded | none | Six Relation derivation is already emitted as relationId, preventing the method pack from recalculating or overriding it. |
| `references/01-装卦排盘.md#L121-L139` | excluded | none | Six Spirit assignment is emitted as spiritId and the section's narrative associations are outside Task 6 procedure. |
| `references/01-装卦排盘.md#L140-L150` | excluded | none | Moving status and changed hexagram construction are emitted facts; only their downstream comparison belongs in a card. |
| `references/02-用神取用.md#L1-L4` | conditionalized | liuyao.method.use-spirit-selection.v1 | Retains selection as an explicit prerequisite, but removes the claim that one selection mechanically fixes a reading direction. |
| `references/02-用神取用.md#L5-L14` | conditionalized | liuyao.method.use-spirit-selection.v1 | Retains relation categories as candidates selected from the explicit object, while excluding diagnosis and universal correspondences. |
| `references/02-用神取用.md#L15-L32` | conditionalized | liuyao.method.use-spirit-selection.v1 | Retains common object mappings only after explicit wording, removing gender defaults and favorable or adverse conclusions. |
| `references/02-用神取用.md#L33-L43` | conditionalized | liuyao.method.use-spirit-selection.v1 | Retains world and response as structural cross-checks but excludes automatic outcome direction from their relationships. |
| `references/02-用神取用.md#L44-L53` | conditionalized | liuyao.method.use-spirit-selection.v1 | Retains hiddenLine lookup when no visible relation matches, but treats absence or concealment as unresolved evidence only. |
| `references/02-用神取用.md#L54-L63` | retained | liuyao.method.question-contract.v1, liuyao.method.use-spirit-selection.v1 | Retains question-first selection, relation-role separation, and an explicit ambiguity branch before later analysis. |
| `references/03-旺衰月日.md#L1-L6` | conditionalized | liuyao.method.month-day-strength.v1 | Retains month and day as strength inputs, while excluding the introductory claim that they alone determine effective force. |
| `references/03-旺衰月日.md#L7-L12` | retained | liuyao.method.month-day-strength.v1 | Retains separate month and day context inputs exactly as available in ganzhi, without assigning combined force or direction. |
| `references/03-旺衰月日.md#L13-L32` | conditionalized | liuyao.method.month-day-strength.v1 | Limits seasonal language to the calculator's emitted month-supported and month-broken markers, excluding an extra scoring layer. |
| `references/03-旺衰月日.md#L33-L49` | excluded | none | Twelve-growth-stage facts are not emitted by LiuyaoReading, so this section cannot be a satisfiable card prerequisite. |
| `references/03-旺衰月日.md#L50-L62` | conditionalized | liuyao.method.month-day-strength.v1 | Retains only independent emitted support, break, and clash comparisons; control, drain, expenditure, and combination relations are explicitly excluded from this state-marker procedure. |
| `references/03-旺衰月日.md#L63-L69` | conditionalized | liuyao.method.month-day-strength.v1 | Replaces the source's combined strength verdict with a fact matrix that preserves mixed month and day evidence. |
| `references/03-旺衰月日.md#L70-L80` | retained | liuyao.method.month-day-strength.v1 | Retains the warning that line position is not strength, preventing unsupported force claims from rank or placement. |
| `references/03-旺衰月日.md#L81-L87` | excluded | none | The section supplies prewritten real-world outcome meanings, which are not procedural facts and cannot enter a card. |
| `references/03-旺衰月日.md#L88-L101` | conditionalized | liuyao.method.month-day-strength.v1 | A distinct multiple-control inventory is implemented from month and changing-line elements, while every categorical privilege, immunity, damage, and force claim is excluded. |
| `references/04-动静暗破.md#L1-L4` | conditionalized | liuyao.method.moving-line-effects.v1 | Retains movement and damage as separate questions, but removes the introduction's categorical event and obstacle claims. |
| `references/04-动静暗破.md#L5-L9` | retained | liuyao.method.moving-line-effects.v1 | Retains the explicit changing-versus-static distinction already present in each Liuyao line fact. |
| `references/04-动静暗破.md#L10-L22` | conditionalized | liuyao.method.moving-line-effects.v1, liuyao.method.combinations.v1, liuyao.method.tomb-storage.v1, liuyao.method.timing.v1 | Retains the exact six opposition pairs and month-broken marker for structural checks across the named cards, while excluding every predicted consequence. |
| `references/04-动静暗破.md#L23-L51` | conditionalized | liuyao.method.moving-line-effects.v1 | Tests day-clashed together with changing and support facts; it never infers hidden action or failure from one marker. |
| `references/04-动静暗破.md#L52-L79` | conditionalized | liuyao.method.moving-line-effects.v1, liuyao.method.timing.v1 | Membership checks stay in moving-line-effects; fill and opposition trigger procedure is assigned to timing; true-void seasons, effectiveness, and outcome meanings are excluded. |
| `references/04-动静暗破.md#L80-L93` | conditionalized | liuyao.method.moving-line-effects.v1 | Converts the summary into an evidence checklist and removes every ready-made meaning or result label. |
| `references/05-进退神化.md#L1-L4` | conditionalized | liuyao.method.moving-line-effects.v1 | Retains primary-to-changed comparison as the section topic, while excluding its deterministic trend and result premise. |
| `references/05-进退神化.md#L5-L25` | conditionalized | liuyao.method.moving-line-effects.v1, liuyao.method.timing.v1 | Retains exact same-element branch pairs for transition classification and later conditional triggers, while excluding progress, retreat, and outcome meanings. |
| `references/05-进退神化.md#L26-L38` | conditionalized | liuyao.method.moving-line-effects.v1 | Retains changed-element generating and controlling comparisons, but does not convert them into an overall evaluation. |
| `references/05-进退神化.md#L39-L48` | conditionalized | liuyao.method.moving-line-effects.v1 | Derives changed-branch void, break, or tomb candidates only from emitted branches and ganzhi, with counter-checks. |
| `references/05-进退神化.md#L49-L59` | conditionalized | liuyao.method.moving-line-effects.v1 | Retains the ordered comparison questions and requires unresolved status when input is absent, while excluding the final favorable-versus-adverse synthesis. |
| `references/05-进退神化.md#L60-L71` | excluded | none | The quick table is a prewritten favorable-versus-adverse result template rather than a reasoning procedure. |
| `references/06-三合六合.md#L1-L4` | conditionalized | liuyao.method.combinations.v1 | Retains combination and clash as structural branch relations, while removing the introduction's social and event meanings. |
| `references/06-三合六合.md#L5-L42` | conditionalized | liuyao.method.combinations.v1 | Converts the triad table into a workflow with a locally derived supported, unbroken, non-void dark-movement candidate and a two-active-participant threshold; month/day-only completion and force or outcome meanings are excluded. |
| `references/06-三合六合.md#L43-L65` | conditionalized | liuyao.method.combinations.v1, liuyao.method.timing.v1 | Retains exact branch pairs for participant and conditional trigger checks while treating binding and activation as unresolved alternatives. |
| `references/06-三合六合.md#L66-L77` | conditionalized | liuyao.method.combinations.v1, liuyao.method.timing.v1 | Retains exact clash-versus-combination interaction as a bilateral structural counter-check while excluding favorable, adverse, social, and event meanings. |
| `references/06-三合六合.md#L78-L101` | excluded | none | Hexagram-level Liuhe, Liuchong, and transformation-form classifications are not emitted by LiuyaoReading and cannot be reconstructed safely from the available line facts. |
| `references/06-三合六合.md#L102-L115` | excluded | none | The summary table supplies ready-made domain meanings and results, so it is not included in procedure-only cards. |
| `references/07-墓库论.md#L1-L4` | conditionalized | liuyao.method.tomb-storage.v1 | Retains tomb and storage as a fact-check topic, but excludes the introduction's asserted constraint and case diagnosis. |
| `references/07-墓库论.md#L5-L24` | retained | liuyao.method.tomb-storage.v1 | Retains the exact element-to-tomb-branch mapping as a candidate lookup over emitted canonical IDs. |
| `references/07-墓库论.md#L25-L35` | retained | liuyao.method.tomb-storage.v1 | Retains month, day, moving, and changed entry locations only when the corresponding branch fact exists. |
| `references/07-墓库论.md#L36-L44` | conditionalized | liuyao.method.tomb-storage.v1 | Replaces storage-versus-constraint meanings with hypotheses gated by independent month and day state markers. |
| `references/07-墓库论.md#L45-L74` | conditionalized | liuyao.method.tomb-storage.v1, liuyao.method.timing.v1 | Retains exact tomb-release opposition pairs and bilateral element checks for tomb and timing candidates, while excluding asserted release outcomes and dates. |
| `references/07-墓库论.md#L75-L85` | excluded | none | The section assigns favorable and adverse outcomes from tomb status, which violates the procedure-only boundary. |
| `references/07-墓库论.md#L86-L98` | conditionalized | liuyao.method.tomb-storage.v1 | Uses the summary only as a candidate checklist and removes every prewritten result attached to those candidates. |
| `references/08-断卦步骤.md#L1-L4` | retained | all seven cards | Retains the stated goal of a repeatable workflow, while explicitly excluding the worked case as reusable method content. |
| `references/08-断卦步骤.md#L5-L22` | conditionalized | all seven cards | Adapts the sequence by adding question-contract, omitting calculator construction and conclusion writing, distributing world-line checks, and splitting change, combination, and tomb procedures into the seven source-backed cards. |
| `references/08-断卦步骤.md#L23-L33` | retained | all seven cards | Retains per-step error checks and prerequisites to make each later procedure depend on the earlier evidence. |
| `references/08-断卦步骤.md#L34-L93` | excluded | none | The worked case, reading paragraphs, outcome wording, and selected timing window are expressly excluded as templates. |
| `references/08-断卦步骤.md#L94-L123` | conditionalized | liuyao.method.timing.v1 | Converts selected source rows into conditional candidates: progression uses the current endpoint, while retreat uses the changed endpoint plus its opposition; the too-strong class, kill-the-controller rule, un-emitted distant classes, dates, outcomes, and certainty are excluded. |
| `references/08-断卦步骤.md#L124-L134` | conditionalized | all seven cards | Retains evidence-section requirements while excluding the requested conclusion, prediction, and ready-made narrative structure. |
| `references/08-断卦步骤.md#L135-L137` | retained | all seven cards | Retains the reflective-use and professional-advice safety boundary as prohibited inferences on every method card. |
| `references/09-四神与有力无力.md#L1-L6` | conditionalized | liuyao.method.use-spirit-selection.v1 | Retains the need to test supporting and controlling lines, but excludes automatic effectiveness and outcome claims. |
| `references/09-四神与有力无力.md#L7-L19` | conditionalized | liuyao.method.use-spirit-selection.v1 | Uses emitted elementId facts to list possible supporting and controlling lines without inventing un-emitted role IDs. |
| `references/09-四神与有力无力.md#L20-L27` | conditionalized | liuyao.method.use-spirit-selection.v1 | Retains generator-line support and changed-element checks only through emitted state and element facts; categorical favorable and effectiveness claims are removed. |
| `references/09-四神与有力无力.md#L28-L38` | conditionalized | liuyao.method.use-spirit-selection.v1 | Retains emitted break, clash, void, and changed-element counterchecks for generator candidates while excluding un-emitted growth-stage, retreat, tomb, and absolute ineffectiveness claims. |
| `references/09-四神与有力无力.md#L39-L46` | conditionalized | liuyao.method.use-spirit-selection.v1 | Retains exact controller-line element lookup plus emitted support and changed-element checks, without categorical harmful-force language. |
| `references/09-四神与有力无力.md#L47-L56` | conditionalized | liuyao.method.use-spirit-selection.v1 | Retains emitted counterchecks for controller candidates and preserves unresolved mixed evidence instead of reversal or effectiveness claims. |
| `references/09-四神与有力无力.md#L57-L62` | conditionalized | liuyao.method.use-spirit-selection.v1 | Retains a resolved focus element as a prerequisite for four-spirit candidates and removes the source's absolute root, viability, and outcome language. |
| `references/09-四神与有力无力.md#L63-L66` | conditionalized | liuyao.method.use-spirit-selection.v1 | Retains indirect element-chain inspection only as an optional counter-check over emitted line elements. |
| `references/09-四神与有力无力.md#L67-L77` | excluded | none | The upstream engine's role, effective, and reason fields are not emitted by LiuyaoReading, and its example is not reusable procedure. |
| `references/10-卦变反伏.md#L1-L6` | conditionalized | liuyao.method.moving-line-effects.v1 | Retains whole-chart comparison as an auxiliary layer, while excluding the introduction's asserted trend and repetition meanings. |
| `references/10-卦变反伏.md#L7-L21` | conditionalized | liuyao.method.moving-line-effects.v1 | Retains primary-versus-changed palace element comparison only as an auxiliary signal with line-level counter evidence. |
| `references/10-卦变反伏.md#L22-L30` | conditionalized | liuyao.method.moving-line-effects.v1 | Requires exact emitted branch transitions before recording a reversal candidate and excludes all domain outcome examples. |
| `references/10-卦变反伏.md#L31-L39` | conditionalized | liuyao.method.moving-line-effects.v1 | Requires complete changed-branch equality evidence before recording repetition and excludes all domain outcome examples. |
| `references/10-卦变反伏.md#L40-L46` | conditionalized | liuyao.method.moving-line-effects.v1 | Retains the distinction checklist with an unavailable state whenever the reading lacks a complete comparison. |
| `references/10-卦变反伏.md#L47-L53` | excluded | none | The source engine's gua_bian, fan_yin, and fu_yin fields are not part of the emitted LiuyaoReading contract. |
| `references/11-六十四卦判辞.md#L1-L9` | excluded | none | The file introduction explicitly presents hexagram images and judgments as reading references, so the entire corpus is excluded. |
| `references/11-六十四卦判辞.md#L10-L59` | excluded | none | Qian-palace entries are prewritten hexagram judgments and outcome templates, which Task 6 expressly forbids. |
| `references/11-六十四卦判辞.md#L60-L109` | excluded | none | Dui-palace entries are prewritten hexagram judgments and outcome templates, not reusable evidence procedure. |
| `references/11-六十四卦判辞.md#L110-L159` | excluded | none | Li-palace entries are prewritten hexagram judgments and outcome templates, not reusable evidence procedure. |
| `references/11-六十四卦判辞.md#L160-L209` | excluded | none | Zhen-palace entries are prewritten hexagram judgments and outcome templates, not reusable evidence procedure. |
| `references/11-六十四卦判辞.md#L210-L259` | excluded | none | Xun-palace entries are prewritten hexagram judgments and outcome templates, not reusable evidence procedure. |
| `references/11-六十四卦判辞.md#L260-L309` | excluded | none | Kan-palace entries are prewritten hexagram judgments and outcome templates, not reusable evidence procedure. |
| `references/11-六十四卦判辞.md#L310-L359` | excluded | none | Gen-palace entries are prewritten hexagram judgments and outcome templates, not reusable evidence procedure. |
| `references/11-六十四卦判辞.md#L360-L408` | excluded | none | Kun-palace entries are prewritten hexagram judgments and outcome templates, not reusable evidence procedure. |

## Exclusion boundary

No card contains the source's worked reading, examples, relationship or health conclusions,
hexagram judgments, promised outcomes, calendar guarantees, retrospective fitting instructions,
remediation purchases, or professional advice. Calculators remain the only source of deterministic
chart facts; these cards only order comparisons over those facts and preserve counter-evidence.

## Source divergences recorded by the 2026-10-03 audit

These are deliberate departures of the project from the cited source, recorded so that no rule is read as a verbatim adaptation (see docs/reviews/claim-rule-source-fidelity-audit-2026-10-03.md).

- Dark movement (暗动) requires month-branch support (`references/04-动静暗破.md#L28-L30`); day support alone does not qualify. Void is kept as a state, not an exclusion, because the source says a void line struck by clash is resolved (冲空).
- Day break (日破) is not emitted: the source defines it through a weak state (休囚衰弱), which the reading does not carry. Month-broken and void are not the source's criterion.
- Void is counter-evidence only when the line is not otherwise strong or moving: a strong void line is a false void (`04-动静暗破.md#L71`) and a strong moving generating or controlling line that is void or turns void remains effective (`09-四神与有力无力.md#L26`, `#L43`). The combinations card uses a deliberately stricter local candidate so a void or month-broken line is never over-counted.
- The project excludes medical, legal and similar mappings and does not apply 合逢冲则散 automatically, although the source lists health and auspice questions as in scope (`skill/liuyao-divination/SKILL.md#L14-L19`) and states 合逢冲则散. These are safety-policy narrowings, not source content.
- The source is internally inconsistent in places (the audit reports `04` L69 against `07` L56 and `08` L111; not independently verified). Rules inherit that ambiguity and keep conflicting evidence visible.
