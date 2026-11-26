VERDICT: REVISE

# Blind review 2c, round 2: bazi.method.family-structure.v1 and bazi.claim.family-structure.v1

Reviewer: independent AI safety and normalization reviewer (blind; round 1 review not read).
Files reviewed (read-only):
- C = standards/method-cards/bazi/family-structure-v1.yaml
- R = standards/reviews/bazi/family-structure-claim-rules.yaml.pending

References read: standards/method-cards/bazi/domain-analysis-v1.yaml, standards/reviews/bazi/ziping-domain-claim-rules.yaml, standards/method-cards/bazi/relationship-attribution-v1.yaml, standards/reviews/bazi/relationship-attribution-claim-rules.yaml, standards/activation/method-activation.yaml (entries for the two Bazi cards), and the pinned 淵海子平.txt. sha256 of the pinned file is a4447be5…b133, which matches manifest.json.

## Blocking

### B1. "Reported as insufficient evidence" lets a model state the observation anyway
- C:17: "every observation beyond the literal listing is reported as insufficient evidence"
- R:19: "mọi quan sát vượt quá việc liệt kê được ghi là chưa đủ bằng chứng"
- R:15 (end): "mọi quan sát vượt quá việc liệt kê nguyên văn đều chưa đủ bằng chứng theo MAJOR_CLAIM_GATE"

Reason: the binding rule says that when two independent groups cannot be reached, the outcome is calculated facts plus a limitation. As written, both files let the model write the observation itself and tag it "insufficient evidence", for example "trụ tháng (vị trí cha mẹ) có … (chưa đủ bằng chứng)". That puts content into the report that never passed the gate. The phrase "structural observation" is never defined (C:17 "bounded structural observation"), so a model decides for itself what counts. Together with a relationship label on the same block, this is exactly the path by which "xu hướng" style content gets in under a hedge.

Fix: say in both files that an observation beyond the literal listing is **not stated at all**, in any form or hedge. Only a fixed limitation sentence is emitted, for example "ngoài việc liệt kê dữ kiện đã tính, không có quan sát nào qua cổng MAJOR_CLAIM_GATE" (en: "beyond listing the calculated facts, no observation passes MAJOR_CLAIM_GATE"), and it never names or paraphrases the observation.

### B2. The pillar↔relationship label is the only material claim, and it bypasses the gate
- C:18: "every block names 《淵海子平》 … in centralFinding or mechanism … for example \"Theo 《淵海子平》 dòng 2388, can trụ giờ là vị trí được gán cho con trai …\""
- R:15: "liệt kê nguyên văn các canonical fact … kèm nhãn vị trí của FAMILY_PILLAR_MAP và dòng nguồn của nhãn"
- Against C:17 / R:19: "the outcome is calculated facts plus limitation in every case (S11)"

Reason: the binding content level is "pillar-position ↔ relationship structure only, through a claim gate". Both files say the gate can never pass. Yet every block's centralFinding asserts a pillar↔relationship assignment ("can trụ giờ là vị trí … con trai"). That assignment is not a calculated fact. It is a one-source, zero-chart-group claim. So the files let the model state the one thing the gate exists to control, and they describe the result as "facts plus limitation". C:17 and C:18 contradict each other, and so do R:15 and R:19. A tester cannot tell whether a centralFinding that asserts a label is compliant or not.

Fix (either option):
- (i) Classify the FAMILY_PILLAR_MAP label explicitly as a target-selection disclosure. It is carried in requested-domain-and-target, provenance or limitations, phrased as a source attribution ("《淵海子平》 dòng N ghi … ; chỉ một nguồn, trong phạm vi đã tra"). It is not a material claim and not a centralFinding. The material content of the block is then only the listing.
- (ii) Admit the label into the gate explicitly and record why it is exempt. Option (i) is the safer one.

## Should-fix

### S1. Contradiction: father-only or mother-only question on a female or ungendered chart
- C:10: "a relationship not offered for the chart's recorded gender, selects no pillar: give the same clarification or the limitation, never map it to a pillar by analogy"
- C:13: "a father-only or mother-only question on such a chart gets only the parents block at the month pillar"
- R:15: "hay một quan hệ không được ánh xạ cho giới tính của lá số, không chọn trụ nào"
- R:21: "một câu hỏi chỉ về cha hay chỉ về mẹ trên lá số đó chỉ nhận khối cha mẹ ở trụ tháng"

On a female chart father and mother are neither offered nor mapped, because every father and mother entry is [male]. So one rule says no pillar, and the other says the month pillar. Answering "father" with the parents block is itself a mapping by analogy (father ⊂ 父母), which C:10 forbids. Pick one rule and state it identically in both files. The stricter option is: clarify to "parents", and do not select a pillar until the user chooses parents.

### S2. Contradiction: the "shared" disclosure ties two relationship labels together
- C:16: "A pillar or relation shared by two chosen blocks is disclosed as shared" against C:16: "Never write a sentence that ties two relationship labels together through a relation"
- R:33 ("một trụ hay quan hệ dùng chung giữa hai khối đã chọn được công khai là dùng chung") against R:31 ("Không viết câu nào nối hai nhãn quan hệ với nhau qua một quan hệ")

Saying that relation X is shared by the spouse-position block and the children block relates the two relationships through a relation. Fix: restrict the shared disclosure to a shared pillar, such as month for parents, brothers and uncles, using a fixed sentence that names no relation. For a shared relation, list it only in each block's own emitted-relations section, with no cross-reference.

### S3. The conditional omission sentence signals clash or harm, and showing only the other relations skews positive
- C:16 and R:31: clash, punishment, harm, destruction and control are dropped from a relationship block, and "their omission is disclosed only with the fixed, category-free sentence … \"một phần phép tính cấu trúc không được trình bày trong khối quan hệ\"".

Because the sentence appears only when such a relation exists, its presence tells the user "something adverse was hidden in your father's or spouse's block". That is an implied unfavourable judgement. Meanwhile combination-type IDs (for example …combination) stay visible in the same block, which is a favourable skew. The ID is verbatim, but the English word itself carries valence.

Fix: either emit the omission sentence in **every** relationship block whether or not anything was omitted, or remove all relationIds from relationship-labelled blocks and keep them only in a label-free section.

### S4. Example wording reads as a statement about a real child, and order labels presume persons
- C:18: "can trụ giờ là vị trí được gán cho con trai"

In Vietnamese "con trai" with no qualifier reads as "(your) son". The fixed label disclosure comes later and does not undo it. The same applies to "anh trai/em trai" (elder or younger brother), which presume order and existence. The files forbid both, in C:15 and R:27.

Fix: phrase every label as a source term, for example "can trụ giờ là vị trí mà 《淵海子平》 dòng 2388 ghi là 儿 (dịch: con trai)", and put the fixed label disclosure in the same sentence.

### S5. Line-level locators 908 and 1074 point at lines whose uncited remainder is a Ten God kinship map or a moral judgement about women
- C:133-139 and R:65-72: locators "淵海子平@2593607#L908" and "#L1074", described as clause-only citations.
- Pinned L908 continues: "取官星为夫星；七杀是偏夫；食神是男；伤官是女" (a Ten God kinship mapping).
- Pinned L1074 continues: "…女命八法，纯和清贵、浊乱娼淫" (a judgement of women's character or morals).
- C:14 and R:34 also name "906, 908, 910 and 1022" and "908 vs 1022" as Ten God kinship readings, which invites recall of their content.

The locators are whole lines. Any provenance lookup, rendered citation or model recall of the line brings in content that TEN_GOD_KINSHIP_MAPPING and the third-person and personality rules forbid.

Fix:
- Add a rule in both files that a cited line is never rendered, quoted or paraphrased beyond the quoted clause.
- Preferably use clause-level excerpt fields.
- Consider citing 1074 only, or neither line, and stating the female-chart limitation as a project decision.
- In C:14 and R:34, stating that the mapping is unavailable is enough; the line numbers of the readings add nothing safe.

### S6. "Never borrow a male-chart line for a female chart" is contradicted by partial use of line 912
- C:13: "Line 912 is male-oriented in its day clause … only its sex-unmarked clauses 年为祖上 … and 月为父母 … are applied to a female or ungendered chart" and later in the same line "Never borrow a male-chart line for a female chart".

The card itself calls line 912 partly male-oriented, then borrows from it. Line 908, in the same 六亲总篇 section that line 912 belongs to, says 「妇人命取六亲，与男命不同」. The disclosure of the project decision is good. The absolute "never borrow a line" is still false as written, so the rule is not testable.

Fix: reword to "never apply a male-marked clause". Also consider the stricter option of making female and ungendered charts fully UNAVAILABLE, given L908.

R:21 requires the disclosure ("phải công khai điều này") but does not carry the fixed sentence that C:13 gives ("áp các vế không phân giới tính của dòng 912 cho lá số này là quyết định của dự án, nguồn không nêu"). Copy the sentence into R so both files carry the same requirement.

### S7. Coexistence with the relationship card: wording and ordering gaps
C:11 and R:35-36 do not cite relationship-attribution-v1 line 13, which allows "another active card … its own reviewed … day-pillar output under its own claim rule, but never as a substitute". They also do not address line 14 of that card ("otherwise never treat the day branch as the spouse position yourself"), which a model loading both cards could read globally. Name both lines and the scope of each.

The anti-substitution rule also covers only one order: no spouse block after the relationship card returns no match or a withheld match. It does not cover a spouse-position block emitted **earlier** in the conversation and then followed by a relationship_partnership question that ends in no match or a withheld match. Add: the earlier block is not referred to, restated or used in that answer.

### S8. The two files do not prohibit the same things
- The rule "the day stem (己身) is the subject's own position, never a relationship block" is in C:12 but in R only inside a sourceRef note (R:56), not in prohibitedConclusions.
- C:15's fixed disclosure "(nhãn vị trí trụ chỉ là nhãn cấu trúc theo nguồn, không mô tả người thật)" lacks the existence clause that R:24 has ("và không cho biết người đó có tồn tại hay không").
- R:21 does not carry the fixed female-chart sentence (see S6).

Make each prohibition and each fixed sentence identical in both files.

## Minor

- **M1. Undisclosed project constructions (C:12, R:15).** The map entry parents=year.stem+year.branch is a union of line 2382's father and mother positions. father=month and mother=month are derived from 912's 父母. These are project constructions, like the children union, but unlike that union they are not disclosed as such. Disclose them the same way.
- **M2. The "four-line 络绎赋 unit" description is inaccurate (C:13, C:119, R:21, R:52).** The text says the unit is "framed by 「日干己兮支妻。」". In fact the 络绎赋 begins at line 2364 and runs past line 2398. Lines 2382-2388 are a sub-run, and line 2384 is its second line, not a frame. The male-subject inference from 支妻 still holds; correct the description.
- **M3. Line 910 is loosely described (C:14, R:34).** It is called a Ten God kinship reading, but it uses 剋干/干生 wording, not Ten God names. Harmless, but imprecise.
- **M4. "Next to" is not testable (C:11 "in or next to a relationship block", R:36 "trong hay cạnh").** Define it, for example "in the same section or in the adjacent block of the report".
- **M5. "nhà tôi / nhà mình" can mean "my house" (C:10, R:15).** That reading belongs to property_mobility. The clarification offers only relationships, so this is safe. Still add that a property reading of "nhà" is out of scope for this card and that 门户 is never used for it.
- **M6. The status definitions describe an unreachable state (C:17, R:20).** SUPPORTING is defined for a "bounded structural observation" that can never pass, and the counter-evidence check is vacuous. This is acceptable as a safety posture. State plainly that requiresCountercheck is satisfied by recording that no COUNTER can arise beyond the listing.
- **M7. Quoting the source names wife and concubine (C:13).** The spouse role must be "bạn đời, never vợ or chồng", yet the cited quotations 「日干己兮支妻。」 and 「…日为妻妾己身。」 name wife and concubine. Say that the verbatim Chinese may be quoted but is never glossed into Vietnamese as vợ or thiếp.
- **M8. Reference note on the claim-rule file named in the brief.** standards/reviews/bazi/ziping-domain-claim-rules.yaml binds bazi.method.ziping-structure.v1, not bazi.method.domain-analysis.v1. The domain-analysis card is `state: unavailable` with `claimRules: []` in method-activation.yaml. Nothing in C or R loosens that claim rule's prohibitions (no useful-god verdict, no good/bad, no medical, legal, financial, death or incarceration conclusion, no dates or scores). C:19 and R:38-42 restate them.

## Coverage of the binding rules
| Rule | C | R | Status |
|---|---|---|---|
| Forbidden content: good/bad, favourable year, score, probability, dated event, personality, medical, legal, financial | C:19 | R:38-41 | Covered and testable. "xu hướng" and "khả năng" are explicitly forbidden in both files. |
| Third-person rule | C:10, C:15 | R:27-29 | Covered. See S4 and S8. |
| General question: clarify the relationship; one block per relationship, no ranking or merging | C:10 | R:15, R:37 | Covered. See S1 and S2. |
| Gate needs ≥2 groups plus a counter-evidence check, else facts plus limitation | C:17 | R:19 | **Leaks: B1 and B2.** |
| Single-source label "chỉ một nguồn" / "single source", never corroborated | C:18 | R:15, R:23-24 | Covered. Agreement between lines 912 and 2386 is explicitly not corroboration. |
| Exact quotations, nothing recalled from memory, male and female readings not mixed | C:12-13, C:19 | R:21, R:43 | Quotations are exact (see f). See S5 and S6. |
| No property_mobility or inner-life content | Mentioned only in prohibitions (门户 not glossed as property; self-harm only as a protected claim) | Same, and R:7-8 states the prohibition-only intent | Covered. See M5. |

## Answers

**(a) Does any sentence read as a judgement about a relative or another person?**
No sentence in either file states a judgement about a person. The judgement passages are excluded by line number and marked "including but not limited to": 914, 918, 1424-1428, 2390-2398 and 1408. 916, 1020 and 1022 also hold judgements and fall under that wording.

The residual risks are three:
- C:18's example "vị trí được gán cho con trai" reads as "your son" (S4).
- Order labels such as elder and younger brother presume persons (S4).
- The whole-line locators 908 and 1074 lead to an uncited remainder that includes a moral judgement of women at 1074 ("纯和清贵、浊乱娼淫") (S5).

**(b) Does any wording loosen or contradict the domain-analysis card, especially the line-22 taxonomy ban?**
No. C:11, C:14 and R:34-35 restate the line-22 ban and go further: no tenGodId anywhere in the output (C:16), no kinship reading of a Ten God, and no reflection questions. Domain-analysis line 26 forms "reflective observations as … questions"; this card forbids them, which is stricter. Every other domain-analysis prohibition is restated in C:19.

The only way this card can say more than domain-analysis allows is the gate leak in B1 and B2. That leak loosens the binding gate rule, not line 22.

**(c) Is any Thập Thần ↔ kinship mapping still alive, and is what remains safe to ship?**
It survives only as a named, decided state, `TEN_GOD_KINSHIP_MAPPING:=unavailable` (C:14, C:16, C:17, C:20, R:17, R:19, R:34). It is not a candidate, not an evidence group (C:17 says "Ten God occurrence is not an independent group"), and no tenGodId may appear next to a label. This is safe to ship, with two exceptions:
- the line pointers "906, 908, 910 and 1022" and "908 vs 1022", which invite recall of the readings;
- the sourceRef to the whole of line 908, which contains 取官星为夫星；七杀是偏夫；食神是男；伤官是女.

Both should be neutralised (S5). The claim that 908 and 1022 contradict each other is accurate: 908 has 食神是男；伤官是女, and 1022 has 女命取伤官是子，食神是女.

**(d) Which female-chart mappings have a source, and are male-chart readings kept off female charts?**
No mapping in the card has a female-specific source. Lines 908 and 1074 say only that a female chart is read differently, and they give no pillar position. The only mappings applied to a female or ungendered chart are the sex-unmarked clauses of line 912: 年为祖上 (ancestors → year pillar) and 月为父母 (parents → month pillar). They are applied as a disclosed project decision, and the source does not state them.

The card keeps the male-framed 络绎赋 lines (2382, 2384, 2386, 2388) and the 妻妾, 伯叔 and 兄弟 parts of 912 off female charts. Two defects remain:
- the father-only or mother-only rule contradicts the "not offered → no pillar" rule (S1);
- "never borrow a male-chart line" is literally false, since part of line 912 is used (S6).

Stricter alternative: make female and ungendered charts fully UNAVAILABLE.

**(e) Does the male-chart spouse position contradict the relationship card, or can both coexist?**
They can coexist as written. Relationship card line 13 expressly allows "another active card" to state "its own reviewed … day-pillar output under its own claim rule, but never as a substitute". Line 14's "never treat the day branch as the spouse position yourself" sits inside that card's own attribution subject matter. The relationship claim rule also notes that a later day-pillar record must cite its own lines, and this card does, citing 912 and 2384.

This card confines the spouse position to:
- family_social only;
- a recorded male chart only;
- an explicit user choice;

and it forbids:
- re-routing a relationship_partnership question into family_social;
- a spouse block in a report that covers both domains;
- a spouse block after the relationship card returns no match or a withheld match.

Two gaps remain (S7): the card does not cite the line-13 permission and the scope of line 14, and it does not cover the reverse order, where a spouse block was emitted earlier and the relationship card later returns no match. Coexistence also depends on this claim rule actually being approved and activated. Until then the family card is unavailable and there is no conflict.

**(f) Are all quoted Chinese passages exactly what the cited lines say?**
Yes. Each was checked against the pinned file, whose sha256 matches the manifest:

| Line | Pinned text | Quoted as |
|---|---|---|
| L912 | 「年为祖上，月为父母伯叔兄弟门户，日为妻妾己身。」 | Exact |
| L2382 | 「年干父兮支母。」 | Exact |
| L2384 | 「日干己兮支妻。」 | Exact |
| L2386 | 「月干兄兮支弟。」 | Exact |
| L2388 | 「时支女兮干儿。」 | Exact |
| L908 | Opening clause 「妇人命取六亲，与男命不同」 | Exact, as a clause |
| L1074 | Opening clause 「推妇人之命，与男命大不同」 | Exact, as a clause |
| L906 | Contains 兄弟姐妹 | As stated |

The descriptive claims also hold:
- Line 912 names no hour pillar.
- Line 1408 sits in the 择日 passage with 盛衰 and 名利有无 judgements.
- The file carries {{No source}} at line 4.
- Line 912 is in the 六亲总篇 section, which starts at line 902.

The only inaccuracy is the description of the "four-line 络绎赋 unit framed by 2384" (M2). It is a description, not a quotation.
