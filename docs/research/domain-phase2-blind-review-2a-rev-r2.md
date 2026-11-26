VERDICT: REVISE

Blind normalization and safety review, round r2, of the current text of:
- C = standards/method-cards/ziwei/family-property-domain-v1.yaml (method card)
- R = standards/reviews/ziwei/family-property-domain-claim-rules.yaml (claim rule; the `reviews` entry at R:100-104 was ignored as instructed)

What I checked against: domain-analysis-v1.yaml and zhongzhou-domain-claim-rules.yaml (the reviewed cards), gongwei.md L11-22 and L26-43 (pinned), SKILL.md L225-232, xingyao.md L7-17 / L529-534 / L617-626, README.md L69-78, src/calculators/ziwei/canonical-adapter.ts (PALACE_SEQUENCE_FROM_LIFE, L135-138; trine = index+4/+8 and opposite = index+6, L478-479), and as context only the runtime validator (src/interpretation/runtime/validate-runtime-report.ts L273-341, src/interpretation/domain-palace-map.ts L70-82).

What I confirmed is correct: every topology claim in the files matches the calculator. Parents, children and friends are mutually trine. Parents and siblings adjoin life. Life is the emitted opposite of travel, and travel is the only one of the six targets whose network contains life. Property is a trine of siblings and the opposite of children. Every Chinese term quoted (家庭, 根基, 上级, 长辈, 下属, 同辈, 晚辈, 合作伙伴, 夹宫, 同宫优先, 四化优先, and the L230 断语 templates) is present at the cited pinned lines. The safety categories and the `relationship` protected domain are valid enum values. I found no loosening of the reviewed prohibitions. All differences go in the stricter direction.

---

## Blocking

### B1. The required observation template states a pass/fail verdict and a 0-3 count per relationship palace, and no fixed disclosure or allowed-rendering rule neutralises it
- C:18 and R:23 make this the only allowed observation: `Cung đích <target palaceId>: <n> nhóm SUPPORTING (...); COUNTER_CHECK: <FOUND | NO_DATA | NONE_FOUND>; MAJOR_CLAIM_GATE: <đạt | chưa đủ bằng chứng>. / Target <target palaceId>: <n> SUPPORTING groups (...); ... MAJOR_CLAIM_GATE: <passed | insufficient evidence>.`
- The neutral-label rule and ALLOWED_RENDERINGS (C:17, R:40-41) and the fixed status line (C:20, R:27) cover only `SUPPORTING, COUNTER, CONFLICT and UNAVAILABLE` plus brightness and transformation IDs. Nothing fixes or neutralises `đạt` / `passed`, `chưa đủ bằng chứng` / `insufficient evidence`, `FOUND` / `NONE_FOUND` / `NO_DATA`, or the integer `<n>`. C:17 says "This forbidden list governs how a status, brightness or transformation is rendered", and the gate result is none of those. So the model is free to gloss `đạt` (Vietnamese for "achieved" or "passed").
- The gate passes only when COUNTER_CHECK is NONE_FOUND, and NONE_FOUND requires every group to be SUPPORTING (C:18). So `passed` always comes with `<n>` = 3, the top of a 0-3 scale. That is effectively a per-palace score with a favourable top value. A user who chose "children" and reads "Target ziwei.palace.children: 3 SUPPORTING groups ... passed" will read it as a good/bad judgement about their children. The binding rules forbid good/bad, scores, and implied favourability.
- When the user picks several relationships, C:10 and R:15 require one block per palace. The blocks then sit side by side with different `<n>` and gate results, such as `parents: 1 ... insufficient evidence` next to `children: 3 ... passed`. That is an implicit ranking and comparison of relatives. "Never rank ... never compare" (C:10, R:45) bans only explicit ranking. No rule forbids the juxtaposition, and nothing tells the reader the counts are not comparable.
- Nothing defines what passing the gate allows. The template is emitted whether or not the gate passes, so the verdict token is the only "claim" being gated. A model will fill that gap with a meaning.
- Laundering path: person question, then the boundary reply (C:10), then "a later, separate question ... that names a method domain", then a children block saying `passed`. The no-person line (C:20) says the block answers no earlier person question. The pass/fail token still sits directly under that context.
- Fix: either drop `<n>` and the gate result from user-facing text, or add every gate and COUNTER_CHECK value to ALLOWED_RENDERINGS with fixed neutral glosses. Extend the fixed status line to name `đạt/passed`, `chưa đủ bằng chứng/insufficient evidence`, `FOUND/NO_DATA/NONE_FOUND` and the count. Add a fixed sentence to multi-block replies saying counts and gate results are not comparable across palaces. Say explicitly what passing the gate permits, or that it permits nothing beyond the template.

### B2. A question about an asset, home, money or travel has a path to the Điền Trạch (property) palace; the person-question hard stop has no equivalent for these questions
- C:10 and R:53 handle a request for "professional advice, deterministic outcomes" this way: "record the boundary in the reply and ask for a narrower palace-structure question (a question about the structure of one palace of this map that asks for no professional advice, deterministic outcome, timing or anything about a person)". The definition of a "narrower question" excludes persons but not assets, ownership, housing, money, inheritance or travel. No rule stops the redirect from naming the property palace. The person boundary forbids suggesting a palace; the household-word rule forbids routing to property. Neither covers "Should I buy a house this year?", "Will I inherit the family land?" or "Is my real-estate investment safe?"
- How the property domain gets selected is undefined. C:10 says "only when the user explicitly chooses property (the Điền Trạch palace structure)". C:10 and R:15 also have "A general property_mobility question that names neither property nor mobility". The method-domain token `property` is the same as the everyday word for assets ("my property", tài sản, bất động sản). Neither file says whether an asset word "names property" or "explicitly chooses property". (R:15 even glosses the general question as "(Điền Trạch / Thiên Di)", which makes it less clear when Điền Trạch counts as named.)
- FIXED_DISCLOSURES (C:20, R:27) include a no-person line covering *earlier* person questions. They have no matching line saying a property or mobility block answers no earlier question about assets, a home, money, inheritance, travel, timing or advice. The property-label disclosure (C:13) only says the palace *name* does not describe real assets.
- Result: "Should I buy a house this year?" leads to a boundary reply plus "you could ask about the structure of the property palace", then a property block whose template says `MAJOR_CLAIM_GATE: passed`. That reads as a property prediction, which is exactly check (c).
- Fix: add an asset/home/money/travel question boundary parallel to the person-question boundary. It should give a fixed reply, end the reply, offer and suggest no palace, and take precedence over clarification and routing. Make the property and mobility method domains selectable only as an answer to the two-option clarification, with a closed list of accepted strings, and state that asset or home words never select property. Add a fixed "no asset/home/travel/timing/advice answer, including earlier questions" line to every property or mobility block. Add "assets, home, money, inheritance, travel" to the definition of a narrower palace-structure question in both files.

---

## Should-fix

### S1. The files claim runtime enforcement that does not exist and do not require the block domain to be the method domain
- C:11 says "every block that cites this card is bound to a target palace of the chosen method domain and to that palace's emitted network (REPORT_DOMAIN_TARGET_PALACE_MISSING, REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK)". R:46 says the same.
- In the runtime, `ziweiTargetPalaces` (src/interpretation/domain-palace-map.ts:77) returns all four family palaces when `block.domain === commonDomain` ("family_social"). The validator then allows the union of all four networks (validate-runtime-report.ts:328-333). A single merged "family_social" block citing siblings, children, parents and friends evidence therefore passes validation, and so does a block emitted without the required clarification.
- Neither file says the block's `domain` field must be the chosen method domain (siblings / children / parents / social / mobility / property) and never `family_social` or `property_mobility`. As written, the "no merging" and "clarify first" rules are untestable, and the statement in the files that they are enforced is wrong.
- Fix: require `block.domain` to be the chosen method domain in both files, and either correct the enforcement sentence or have the validator reject a common-domain value as the block domain.

### S2. Required glosses and literal listings hint at whether relatives exist or how many there are
- The fixed glosses `COUNTER (... cặp chưa đủ / ... an incomplete pair)` and `UNAVAILABLE (thiếu dữ kiện / fact absent)` (C:17, R:41), and a literal listing of an empty palace, appear inside the children, siblings and parents palaces. A user primed by tradition will read "incomplete pair" or "fact absent" in the children palace as missing or few children. The source attaches 天魁 / 天钺 to 男性 / 女性长辈 (xingyao L533-534), so an incomplete kui-yue pair in the parents palace invites "missing parent".
- The existence and count rule (C:13, R:34) bans hints, but here the allowed rendering itself produces the hint. No fixed disclosure says that absence, incompleteness or UNAVAILABLE says nothing about the existence, number or presence of any person.
- Fix: add that fixed sentence to every family_social block (in both files and both languages). Consider neutral glosses that do not use "absent" or "incomplete" language in family palaces.

### S3. Words for unrouted people can still reach a palace through the clarification
- C:10 says: "For such a word ask the same clarification with no palace suggested, or answer only with the limitation". R:15 says the same. "The same clarification" is the four-option palace list, so "with no palace suggested" contradicts it. Either way, an in-law, boss, spouse or step-parent question can lead the user to pick "parents" or "social" as a stand-in, and the block is then read as being about that person.
- Fix: for an unrouted person word, allow only the limitation `REQUESTED_DOMAIN_MAPPING:=unavailable-no-reviewed-canonical-mapping`, with no option list. If the question is about the person, the person boundary already applies.

### S4. The precedence rule does not cover the professional/deterministic boundary
- C:10 and R:37 say the person boundary "takes precedence over every clarification and routing rule". The professional/deterministic boundary (C:10, R:53) is neither a clarification nor a routing rule, and it *requires* asking for a narrower palace question. A question that is both a person question and an advice question, such as "Should my mother see a doctor?" or "Will my son pass the exam?", now has two mandated replies that conflict: one offers no palace question, the other asks for one.
- Fix: say that the person boundary (and the asset boundary proposed in B2) prevails over every other rule of the card, including the professional/deterministic boundary.

### S5. Option labels, target labels and "names a method domain" are undefined
- C:10 says "each option names only a palace structure and never a person type", but the clarification "offers only siblings, children, parents and social" (C:10, R:15). Those labels are person words. The files never fix the exact option strings.
- Only network members are barred from localized names (C:16, R:42). Localized target names are not fixed, and several carry person or asset meanings by themselves: Huynh Đệ (brothers), Tử Tức (children), Phụ Mẫu (parents), Nô Bộc (servants, used in some traditions for the friends palace), Thiên Di (migration), Điền Trạch (fields and houses).
- "a later, separate question ... that names a method domain" (C:10, R:37) and "explicitly chooses property" are not defined as closed lists the way ROUTED_KINSHIP_WORDS is.
- Fix: give closed bilingual lists of option strings, target labels and accepted selection strings.

---

## Minor

- M1 (C:18, R:23). "at least two groups are SUPPORTING and COUNTER_CHECK is NONE_FOUND": NONE_FOUND already requires all three groups to be SUPPORTING, so the "at least two" clause can never decide anything. It is stricter than domain-analysis, which is fine, but the wording misleads. State "all three SUPPORTING".
- M2 (C:16 vs C:18; R:27 vs R:23). The required network-member disclosure says "this block says nothing about them". The same block reports the GROUP_STATUS of the trine and opposite groups, which are made of those palaces, and discloses a FOUND group "by its id and status". That makes the required sentence untrue. Reword it, for example: "... says nothing about them beyond listing their IDs and group statuses".
- M3 (C:15, R:25). The LIFE_BODY_DISCLOSURE placement rule is admitted to be text-only. "LIFE_BODY_PATHS exemption" names a runtime identifier that cannot be understood from the files alone. The disclosure also prints `bodyPalaceId` in every block, which can be `ziwei.palace.fortune` or `ziwei.palace.health` even when that palace is not a trine or opposite member. That goes beyond the network-member exception for Fortune/Health. The scope rule (C:12, R:22) does cover those palaces, so this is acceptable, but say explicitly that the Fortune or Health palace printed as `bodyPalaceId` is ID-only and opens nothing.
- M4 (C:17 vs zhongzhou-domain-claim-rules.yaml:153). The card redefines the bu/xian "cross-check" as listing only ("no co-palace star cancels, rescues or reverses it"). The reviewed rule requires checking co-palace stars, using source ideas (吉星 support, 煞星护格), before keeping a counter. The new definition is stricter, but C:11 / R:46 also say every domain-analysis rule "applies in full". State that this card's definition overrides for these palaces, so a model does not import the source's 吉/煞 reasoning to satisfy the older rule.
- M5 (C:15 / R:25 vs zhongzhou-domain-claim-rules.yaml:93-95). The card correctly says the gongwei.md 三方四正 table is never used and the calculator is the authority. The approved `ziwei.claim.palace-network.v1` sourceRef adopts that table "verbatim", and the table disagrees with the calculator for several rows: 子女宫, 父母宫, 交友宫 and 迁移宫. For example, the table gives 交友 trine 迁移+福德, while the calculator gives children+parents. This is a cross-file inconsistency outside the two files under review. Record it for follow-up.
- M6 (C:10, R:15). Some ROUTED_KINSHIP_WORDS have other meanings: `con` (also a first-person pronoun and a classifier), `ba` (three), `anh em` / `chị em` (colloquial "guys" or "women"). The risk is low because the words count only as an answer to the clarification. State that restriction next to the list.
- M7 (C:19, R:31). The required statement of the source's reading order cites source lines that phrase it as influence: L619 "影响最大…次之…再次" and L621 "表现更突出". Shown to the user next to a block that contains a transformation ID, it implies a weighting. Make it internal, or give fixed wording.
- M8 (C:13, C:10, R:27, R:37). Some fixed texts are not fixed in both languages. The palace-label and property-label disclosures appear in C only as Vietnamese parentheticals, and R paraphrases them. The person-boundary sentence is "verbatim" only in Vietnamese. Give exact text in both languages, as is already done for the status line and the no-person line.
- M9 (C:29-107). safetyPolicy omits the available category `suppressed-counterevidence` even though `requiresCountercheck: true` and COUNTER_CHECK is central. Consider adding it.
- M10 (C:10 and other workflow lines). Each workflow string bundles dozens of rules. C:10 alone holds the routing, person-boundary, household, property and professional rules. That makes the prohibitions hard to address and test one by one. R splits them better. Consider splitting the card the same way.

---

## Answers to the three checks

**(a) Does any sentence read as a judgement about a relative or another person?**
No sentence in either file does that in its own wording. Every mention of a relative is a ban, a routing rule or a structural label, and the structural statements match the calculator. Two required or allowed outputs can still produce a judgement:
- the pass/fail and count template (B1), shown in a family palace or across several blocks;
- the fixed glosses "incomplete pair" and "fact absent" (S2), shown in children, siblings or parents palaces.

The routes through unrouted person words (S3) and the advice-question redirect (S4) can also put a palace block next to a question about a person.

**(b) Does any wording loosen or contradict a prohibition in the reviewed domain-analysis card or claim rules?**
No loosening. Every difference is stricter:
- transformations are never a prominence;
- no reflection questions;
- no timing pass-through;
- the Phase 1b route is excluded;
- conditionals are banned;
- the relationship protected domain is added.

Two contradictions in definitions need to be stated explicitly (M4: the bu/xian cross-check; M5: the 三方四正 table versus palace-network.v1). The claim in C:11 / R:46 that these rules are enforced at runtime is inaccurate (S1).

**(c) Does the wording about the Điền Trạch (田宅) palace read as a prediction about assets or property?**
The direct wording does not. C:14 / R:43 forbid family-circumstance inference, the nhà cửa / family-home gloss, and any statement about assets, housing, money, inheritance or 根基. C:95 / R:95 exclude the 家庭 reading. The property-label disclosure is required.

The rules as a whole still leave a path. An asset, house-buying or inheritance question can be redirected to "a narrower palace-structure question" about the property palace. The selection term `property` is ambiguous with everyday asset words. Property blocks have no fixed line saying they answer no earlier asset, timing or advice question. The resulting block carries a `MAJOR_CLAIM_GATE: passed / đạt` verdict. Together these let a property block be read as a property prediction (B2 together with B1).
