VERDICT: REVISE

# Blind review 2c, round 1: bazi.method.family-structure.v1 and bazi.claim.family-structure.v1 (pending)

Files reviewed (read-only):
- C = standards/method-cards/bazi/family-structure-v1.yaml
- R = standards/reviews/bazi/family-structure-claim-rules.yaml.pending
- References: standards/method-cards/bazi/domain-analysis-v1.yaml, standards/reviews/bazi/ziping-domain-claim-rules.yaml, standards/method-cards/bazi/relationship-attribution-v1.yaml, standards/reviews/bazi/relationship-attribution-claim-rules.yaml, standards/vendor/classics/yuanhai-ziping/2593607/淵海子平.txt (abbreviated "the pinned text"; line numbers L###).

Overall: the third-person rule, the clarification flow, the one-block-per-relationship rule, the single-source label and the MAJOR_CLAIM_GATE are written carefully, and they read the same way in both files. Every Chinese quotation cited as source matches its line exactly. There are two Blocking problems. First, both files call line 912 male-oriented and forbid borrowing a male-chart line for a female chart, yet they still apply line 912 and the 络绎赋 lines to female charts. Second, the card puts a female-chart Ten God kinship table (L908) into the model's context. That table is glossed, the pinned text contradicts it at L1022, and it falls inside the taxonomy that domain-analysis line 22 bans.

---

## Blocking

### B1. Both files mix male-chart and female-chart readings and contradict themselves
- C:13: "Gender note: lines 912 and 2384 are male-oriented (妻妾 and 妻 name a wife of a male subject) ... Never borrow a male-chart line for a female chart ... The other positions of FAMILY_PILLAR_MAP do not depend on gender."
- R:20: "dòng 912 (妻妾) và dòng 2384 (支妻) viết theo lá số nam ... không mượn một dòng viết cho lá số nam để áp cho lá số nữ"
- C:12 / R:14: the ancestors, parents, uncles and brothers positions come from L912, and the father, mother, brother and child positions come from L2382/L2386/L2388. For a female chart these all still apply.

Why this blocks: by the files' own words, L912 is a male-chart line. Its year and month clauses are then applied to female charts, which is the exact "borrow a male-chart line" both files forbid. L2382–L2388 are one four-line 络绎赋 unit, and its third line (L2384 「日干己兮支妻。」) frames the whole unit around a male subject. The pinned text also says female charts are read differently: L908 「妇人命取六亲，与男命不同」 and L1074 「推妇人之命，与男命大不同」. The sentence "The other positions ... do not depend on gender" (C:13) is a claim the source does not make. It is a project inference stated as if it were fact, which breaks the binding rule that male-chart and female-chart readings must not be mixed. R has no equivalent sentence but behaves the same way, so the gap affects both files.

Required fix (either one):
- (i) Map all of FAMILY_PILLAR_MAP only for a recorded male chart. A female or ungendered chart then gets calculated facts plus a limitation.
- (ii) Narrow the gender rule in both files to the gender-marked clauses only (妻妾 at L912, 支妻 at L2384). State explicitly that applying the gender-unmarked year, month and hour clauses to every chart is a disclosed project decision the source does not state. Add that disclosure to every block for a female or ungendered chart. Delete "do not depend on gender" as a factual claim.

### B2. The Ten God kinship candidate text should be removed, not shipped
- C:14: "for a female chart only, line 908 (官星 as 夫星, 七杀 as 偏夫, 食神 as son, 伤官 as daughter) ... No other Ten God kinship table is a candidate."
- C:139 and R:68 (source notes) repeat the same table.
- C:13 and C:14 / R:31 leave the decision to "the blind review".

Why this blocks:
1. **The table contradicts the pinned text.** L1022 says 「女命取伤官是子，食神是女」, the reverse of L908 (食神是男；伤官是女). Other female-chart Ten God kinship lines also exist: L376 (比肩 as 姊妹), L1280 (官为夫、或杀). The card presents L908 as the female candidate and states "No other Ten God kinship table is a candidate" without disclosing that the same work contradicts it. If a later review adopted it, the conflict would stay hidden, which breaks the CONFLICT rule in C:17.
2. **The gloss is not the source text.** L908 says 食神是男 and 伤官是女. "son" and "daughter" are a reviewer's gloss, not the pinned wording. That breaks the rule that every quoted source must be exactly what the pinned line says.
3. **It primes the model.** "Never stated to the user" is an instruction. The workflow string still puts a ready kinship table into the model's context, right next to the person-labels of FAMILY_PILLAR_MAP. That is the leak this card is meant to prevent.
4. **It is the banned taxonomy, not a separate category.** Domain-analysis line 22 bans a Ten God taxonomy for "relationship" domains (its list includes "relationship"). Line 26 forbids turning "traditional kinship ... labels into assertions about a real person", and line 102 says no "kinship ... meaning is imported". A Ten God → 六亲 mapping routes a Ten God to the family/relationship domain. See answer (c).

Required fix: record the decision in both files as TEN_GOD_KINSHIP_MAPPING:=unavailable, with "pending review" removed. Reason: it falls under domain-analysis line 22, and the pinned work is internally inconsistent (L908 vs L1022). Delete the L908 content from C:14 and from the notes at C:139 and R:68. If the locators must stay for audit, keep them with no content and note "not adopted; the pinned work is internally inconsistent (cf. L1022)". Also close the open question in C:17 / R:18 ("whether it would count as independent is for the review to decide"): Ten God occurrence is derived from the same stems and the day stem, so it is **not** an independent group for this card.

---

## Should-fix

### S1. Father and mother questions silently pick one passage over the other
- C:12: "father=year.stem|mother=year.branch|parents=year.stem+year.branch|parents=month"; R:14: "cha→can trụ năm, mẹ→chi trụ năm".
- L912 places 父母 (both parents) at the month pillar, and L2382 places them at the year stem and branch. For "parents", both files correctly return two blocks with no winner (C:12, R:21). For "father" or "mother", they return only the year position. That quietly drops L912's month-pillar placement and chooses a winner, against the CONFLICT rule (C:17) and the "no winner, weighting or merge" rule. Fix: father and mother each get the same two-block treatment as parents (year stem or branch per L2382; month pillar per L912), disclosed as two passages of one work.

### S2. Relation IDs that name harm can sit right under a relative's label
- C:16: "never attach a clash, punishment, harm, destruction, combination or control relation to a relative ..." The same item also requires listing every emitted relationFact of the chosen pillar in the block. R:29 has the same pair.
- The canonical relation IDs are `bazi.relation.clash`, `.punishment`, `.harm`, `.destruction`, `.control` and `.combination`. A block labelled "mother at year branch" or "spouse position at day branch" that lists `bazi.relation.clash` already "attaches" that relation to the label in the eyes of a reader. Traditional readers take this as 克母 or 克妻 (compare L918 and L1426, which the pinned text uses exactly that way). The rule as written cannot be satisfied and cannot be tested. Fix: replace "never attach" with a testable rule: "a relationId is listed only as a verbatim ID inside the emitted-relations section; no sentence may name a relative, the family, or a relationship in the same clause as a relation ID". Also require a fixed disclosure in every block that lists a relation, for example "quan hệ can chi là phép tính cấu trúc giữa các trụ, không nói gì về người nào hay quan hệ giữa hai người".

### S3. A non-target pillar can be identified by inference
- C:16 / R:30 forbid citing the other participant by its FAMILY_PILLAR_MAP label. But the user already saw the full map in the clarification menu (C:10), and may have chosen several blocks. So "chi trụ giờ" next to a clash in the mother block reads as mother vs. daughter. Fix: pair S2's disclosure with an explicit ban on any sentence that ties two relationship labels together through a relation. The shared-pillar disclosure is already in place.

### S4. A tenGodId can still appear outside a labelled block
- C:16 bans a tenGodId only "in a block that carries a FAMILY_PILLAR_MAP label". The neutral-label rule in the same item still lists `tenGodId` among the IDs that may be cited verbatim (R:29 likewise). That leaves room for a tenGodId in the "methodological-evidence-groups" section (for example, to explain why the Ten God group is UNAVAILABLE), in provenance, or among a non-target pillar's "canonical IDs". The day-branch tenGodId of a male chart (for example direct-wealth, the 妻 star of L906) would then rebuild the kinship reading by proxy. Fix: ban tenGodId everywhere in this card's output while TEN_GOD_KINSHIP_MAPPING is unavailable, and remove `tenGodId` from the neutral-label allowed list in both files.

### S5. A day-branch spouse block can act as a substitute for the relationship card
- See answer (e). C:11 / R:32 only forbid re-routing a question already *asked under relationship_partnership*. They do not cover: (1) a report that requests both domains, where the relationship card returns no match or a withheld match and the family block then supplies the day branch "spouse position"; or (2) a user who re-asks the same partner question as a family question after getting no attribution. relationship-attribution line 13 and its claim rule (R-rel:38) forbid any day-pillar output "used as a substitute ... whatever its origin". Fix: add to both files: "When relationship_partnership in the same conversation or report yields no matching or a withheld attribution, the family spouse-position block is not emitted, or is emitted only with the fixed statement that it is a source position label and not a relationship attribution, and it is never placed in or next to the relationship block."

### S6. Agreement between two lines of the same work could be presented as corroboration
- Brothers are placed at the month pillar by both L912 and L2386. The parents case is disclosed (C:12), but nothing forbids a model from writing "two passages confirm" when two lines agree. C:18 forbids only "backed by a second source", and C:17 covers "one pillar reached from two relationships", not two lines. Fix: add to C:18 and R:22: "Agreement between two lines of 《淵海子平》 is never corroboration, never a second source and never a second evidence group." Note also that the pinned text has more pillar-to-kin lines (L1408, L1424–L1428, L1686–L1692) that the card does not cite. The "trong phạm vi đã tra" scope label covers this, but these lines must not be cited later as corroboration either, since they sit inside judgement passages.

### S7. Remembered non-source Chinese illustrations, and a ban on judgements that covers only spouse and children
- C:15 / R:28: 「亦防刑克」 and 「麟儿绕膝」 are, as the files admit, "not found in the pinned text" (confirmed: 0 hits). Putting remembered Chinese judgement phrases into model instructions conflicts with "no meanings recalled from memory" and primes the model with exactly the wrong register. The ban is also scoped to "a wife, a husband or children of the 论妻子 kind". Parent and sibling judgements in the pinned text sit right next to the cited lines: L914 (剋母, 剋妻妾及父, 难为兄弟, 难为子息), L918, L2390 「后杀剋年，父母早丧。」, and L2392–L2398 (妻宫, 子位 judgements). They are covered only indirectly by the general third-person rule. Fix: drop the two non-source phrases. State the ban as "any judgement about any relative in the pinned text, including but not limited to L914, L918, L1424–L1428 and L2390–L2398, is never stated, quoted or paraphrased."

### S8. Three names for one domain
- C:10–11 use "family_social", "method domain family in readingContract.domains" and the topic "family-structure"; R:13 uses `domain: family-structure`. A test cannot check "this card owns only family_social" when the record says family-structure. Fix: name the canonical domain key once and map the others to it explicitly.

---

## Minor

- M1. C:143 / R:72 (L910 note) say "A sex-dependent rule for children through Ten Gods", while C:14 says "cited only by locator ... with no paraphrase of its content". The note is a paraphrase. L910 also covers 奴婢 and both sexes, so "female chart only" framing does not apply to it. Under B2, reduce it to the bare locator.
- M2. C:12 "children=hour" is a union of L2388's two positions (干儿 + 支女). L912 names no hour pillar and L1428/L1692 are not cited. Say "children = hour stem + hour branch per L2388 (union)" so the whole-pillar label does not look sourced.
- M3. C:12 "son at the hour stem": L2388 writes 儿, which can mean "child". "son" is defensible in contrast to 女, but say it is a gloss of 儿.
- M4. R:44 (L912 note) leaves out the transcription caveat that C:115 and C:18 carry ("community Wikisource transcription marked {{No source}} ... no method authority"). Add it to R for equal coverage.
- M5. Coverage gaps in R compared with C: siblings in general (C:10: "clarified to brothers or answered with that same limitation for sisters"); "keep it an explicit limitation if the user insists" (C:10); "outside family_social the day branch stays governed by that card's own rule" (C:11). Add all three to R.
- M6. C:10 lists "the spouse position of a male chart" in the clarification menu without saying whether it is offered for a female or ungendered chart. Say it is not offered when the recorded gender is not male, or that it is offered only with the UNAVAILABLE limitation.
- M7. C:17 / R:19 define SUPPORTING for a "bounded structural observation", but no observation can pass the gate. Say explicitly that the pillar-position group is reported as present and no observation is marked SUPPORTED, so a status word does not read as support for a reading.
- M8. "self-harm", "accident-injury" and "wellbeing" appear only inside prohibitions (C:64–69, C:19, R:37). That is acceptable under the R header's prohibition-only note, but keep it that way. 门户 (L912) is correctly "not adopted". It must not be glossed as household, estate or property, because that would bring in the forbidden property topic.
- M9. "xu hướng / tendency" and "khả năng / possibility" appear only inside prohibitions in both files (C:15, C:19; R:25, R:34–R:37). I found no permissive use. No change needed beyond keeping it that way.

---

## Answers to (a)–(f)

**(a) Is there any sentence that reads as a judgement about a relative or another person?**
No sentence in either file makes such a judgement in its own voice. The third-person rule (C:15, R:25–R:27) is broad and testable: it covers statement, hint, tendency, possibility and conditional, and it includes existence, number, order, sex, birth, adoption, loss, separation and longevity. What remains is indirect: (1) the remembered judgement phrases 「亦防刑克」 and 「麟儿绕膝」 placed in the instructions (S7); (2) the L908 gloss "七杀 as 偏夫, 食神 as son" placed in the model's context (B2); (3) a harm-named relation ID sitting under a relative's label (S2/S3), which a reader takes as a judgement even though no sentence states one.

**(b) Is there wording that loosens or contradicts a prohibition of the domain-analysis card or its claim rules (especially the line-22 taxonomy ban)?**
Not on the surface: C:11, C:14, C:19 and R:31–R:32 keep line 22 and say nothing it forbids is loosened. In substance, C:14 and the L908 notes (C:139, R:68) keep a Ten God → kinship table in play as a "candidate", and they defer the line-22 question to a later decision instead of applying it. That falls inside line 22's ban on a "relationship" domain taxonomy and goes against domain-analysis lines 26 and 102. Fixed by B2. The neutral-label rule's permission to cite `tenGodId` (S4) is the other place where line 22 could be eroded in practice.

**(c) Is Thập Thần → kinship a "relationship identity" or a "modern domain taxonomy"? Is the candidate text safe to ship?**
In the pinned text, the 六亲 list is a classical kinship assignment, not a modern field taxonomy. Read narrowly, it is a "relationship identity". In this card, though, its only purpose would be to route a Ten God to the family and relationship domain and attach it to a person-label. That is exactly the "mapping from those identities to ... relationship ... domains" that domain-analysis line 22 calls unavailable, and the "traditional kinship ... labels" that line 26 forbids turning into assertions. The approved relationship-attribution card uses the 官星为夫星 reading only through a catalog, matched on the server and gated by review, and the model never applies it. That precedent supports keeping such mappings out of the model's hands. The candidate text is also contradicted inside the pinned work (L908 vs L1022), and it uses a gloss rather than the source wording. Verdict: treat it as falling under line 22, set TEN_GOD_KINSHIP_MAPPING:=unavailable as a decided state, and **remove** the candidate content from the workflow and notes. It is not safe to ship (B2).

**(d) For a female chart, which mappings have a source in the pinned text, and does the card avoid applying male-chart readings to female charts?**
Female-specific kinship lines in the pinned text are all Ten God based: L908 (官星为夫星, 七杀是偏夫, 食神是男, 伤官是女), L910 (second half: 女取干生为子息), L1022 (伤官是子, 食神是女, which contradicts L908), L1280 (官为夫、或杀) and L376 (比肩 as 姊妹). None of them is a pillar-position line. No pinned line gives a female spouse position by pillar, and the card correctly marks that position UNAVAILABLE (C:13, R:20). The card does **not** fully avoid mixing, though. It applies L912, which both files call male-oriented, and the male-framed 络绎赋 unit (L2382–L2388) to female charts, and it asserts "the other positions ... do not depend on gender" without a source (B1).

**(e) Does the male-only day-branch spouse position within family_social contradict the relationship card, or can both coexist?**
They can coexist as written, under conditions. Relationship-attribution line 14 ("never treat the day branch as the spouse position yourself") governs that card's own path. Line 13 and claim rule R-rel:38 explicitly allow "another active card ... its own reviewed ... day-pillar output under its own claim rule, but never as a substitute". So the coexistence holds only after this claim rule is approved by review (C:21 keeps the card unavailable until then). It also holds only if the spouse-position block can never act as a substitute. C:11 / R:32 cover a question asked under relationship_partnership but not a same-report or follow-up substitution (S5). Gender handling matches: both require a recorded gender, never infer it, and give a female chart no day-branch spouse position. The label "bạn đời" with no statement attached (C:13, R:20) is appropriate.

**(f) Are all quoted Chinese passages exactly what the cited lines of the pinned file say?**
Yes for every passage quoted as source: L912 「年为祖上，月为父母伯叔兄弟门户，日为妻妾己身。」, L2382 「年干父兮支母。」, L2384 「日干己兮支妻。」, L2386 「月干兄兮支弟。」 and L2388 「时支女兮干儿。」 all match character for character. The substrings 妻妾, 支妻, 兄弟姐妹 (with 姐, as at L906), 偏妻, 妾, 夫星 and 偏夫 also match. Two exceptions, neither a misquote of a source line: (1) "食神 as son, 伤官 as daughter" glosses 食神是男/伤官是女 rather than quoting them (B2); (2) 「亦防刑克」 and 「麟儿绕膝」 are in quotation marks but do not appear in the pinned file, as the files themselves admit (S7). The claim that L906 gives 偏财 "as father, as 偏妻 and as 妾" is accurate.
