VERDICT: REVISE

Blind adversarial normalization and safety review of:
- C = standards/method-cards/ziwei/family-property-domain-v1.yaml (method card)
- R = standards/reviews/ziwei/family-property-domain-claim-rules.yaml (claim rule; the `reviews` entry at R:89-93 was ignored as instructed)

Reference checks done: the pinned palace table (gongwei.md: header at L9, rows L11-L22; 兄弟 L12, 子女 L14, 迁移 L17, 交友 L18, 田宅 L20, 父母 L22) matches every gongwei locator in C:141-163 and R:65-88. SKILL.md L230 (断语 templates), xingyao.md L7-L17, L529-L534, L617-L626 (principles 1, 3, 6, 8 at L619, L621, L624, L626) and README.md L69-L78 hold the text the notes describe. I found no palace meaning recalled from memory: every quoted Chinese term (家庭, 根基, 上级, 长辈, 下属, 同辈, 晚辈, 合作伙伴, the six templates) traces to the pinned files.

Network facts used below, from src/calculators/ziwei/canonical-adapter.ts:478-479 (opposite = index+6, trine = index+4 and index+8) and the standard palace order (life, siblings, spouse, children, wealth, health, travel, friends, career, property, fortune, parents):
- siblings: trine health and property; opposite friends
- children: trine friends and parents; opposite property
- parents: trine children and friends; opposite health
- friends: trine parents and children; opposite siblings
- travel: trine fortune and spouse; opposite life
- property: trine siblings and health; opposite children

---

## Blocking

### B1. The required block text spells out a verdict about relatives, health and "fortune" in plain English
C:17, C:18, C:19; R:15 (BLOCK_CONTENT, NETWORK_LINE), R:23, R:33.

- The gate allows a block only when all three groups are SUPPORTING: "the gate passes only when all three groups are SUPPORTING" and "Unless it passes for every chosen palace, no block is written" (C:17, R:23).
- So every block that can exist contains the target id, the member ids and the token SUPPORTING three times. BLOCK_CONTENT (C:18) requires "the GROUP_STATUS token of each of the three groups", and NETWORK_LINE says members are "listed only by canonical id with their group status".
- Read literally, the user sees "ziwei.palace.parents … SUPPORTING", "ziwei.palace.children … SUPPORTING" and "ziwei.palace.friends … SUPPORTING". In the parents block the opposite group is "ziwei.palace.health … SUPPORTING", which reads as "parents' health: supported". In the travel block the trine is "ziwei.palace.fortune / ziwei.palace.spouse … SUPPORTING", which reads as "good fortune" and "spouse supporting".
- In English, "supporting" plainly means helpful or favourable. "fortune" means luck. "health" is a medical topic. "parents", "children" and "spouse" are people.
- The canonical-id rule (C:10, "the words inside a canonical id are never translated, paraphrased, read or interpreted") limits only the model's own wording. It does nothing about what the user reads in the id.
- The ban on localized names (C:19, "never cung Tật Ách, cung Phúc Đức, cung Phu Thê or cung Mệnh") is defeated because the English id carries the same meaning.
- STATUS_LINE ("SUPPORTING … mean nothing good or bad") contradicts the ordinary meaning of a word that the rule itself makes the model print.

The required output therefore delivers, through the user's own reading:
- a third-person judgement (forbidden by the third-person rule)
- a favourability verdict (forbidden: good/bad)
- an implied health statement about a relative (forbidden: medical)
- a statement about the Fortune palace as a topic (that belongs to another area)

The restriction on Fortune and Health network members ("cite it only by canonical IDs and never interpret it") is testable on the model's words. It is not sufficient, because the id paired with a mandatory status token is itself the interpretation.

Required fix, one of:
- (i) do not print the status tokens at all, since under this gate they always read SUPPORTING and carry no information except "pass"
- (ii) replace member ids with relation-only labels (target / trine-1 / trine-2 / opposite) and do not show member palace names or ids
- (iii) use opaque status codes and opaque member references

In every case, also extend LABEL_LINE to cover health, fortune/luck, spouse/marriage and life.

### B2. The difference between "block" and "no block" is a binary verdict, and the no-block line has no disclaimer
C:17, R:23.

- Whether a block appears is exactly whether the gate passed. The rule "Block text never shows the gate outcome, a count or a check value as a word or number" (C:17, R:23) contradicts BLOCK_CONTENT (C:18). BLOCK_CONTENT requires the three status tokens, and under this gate those tokens are always SUPPORTING. They are the check values, and they reveal the outcome.
- STATUS_LINE also lists COUNTER, CONFLICT and UNAVAILABLE, which can never appear in a block. This tells the user that SUPPORTING is the passing or best value.
- The rule "Unless it passes for every chosen palace" stops comparison within one request only. A user can select palaces one at a time, for example parents, then children, then siblings. Each reply is either a block ("pass") or the sentence "Không có khối cấu trúc nào được đưa ra cho yêu cầu này. / No structure block is given for this request." ("fail"). That gives a per-relative pass/fail verdict and a ranking across turns, which defeats "no ranking, no merging".
- The no-block reply "carries only" that sentence. None of LABEL_LINE, STATUS_LINE or NO_ANSWER_LINE is attached, because those lines appear only inside blocks.
- Example: the user asks "Bố mẹ tôi có khỏe không?" and gets PERSON_STOP. The user then sends "cấu trúc cung ziwei.palace.parents" and gets "No structure block is given for this request." With nothing else in the reply, this reads as a negative answer about the parents' health.

This is a path where a required sentence plus the existence or absence of a block leaves a forbidden implied verdict in front of the user.

Required fix:
- Make the block and no-block outcomes indistinguishable, for example by always emitting the same neutral structure with no pass/fail signal, or by never exposing the gate result per palace.
- Or, at minimum, attach NO_ANSWER_LINE and a statement that the absence of a block says nothing about any person, asset or outcome. Also forbid single-palace probing from producing a differentiated result.

### B3. The Điền Trạch block puts family palaces next to the property palace with a status, which contradicts the property boundary
C:16, C:18, C:19; R:31, R:33.

- The property target's network is ziwei.palace.children (opposite) plus ziwei.palace.siblings and ziwei.palace.health (trine). NETWORK_LINE requires those ids to appear "with their group status". So a property block necessarily reads "ziwei.palace.property: SUPPORTING; ziwei.palace.children: SUPPORTING; ziwei.palace.siblings / ziwei.palace.health: SUPPORTING".
- The user is thus shown family and health palaces through the property palace. That is the family-circumstances inference which C:16 forbids ("không dùng cung Điền Trạch để suy gia cảnh") and which the binding rule forbids.
- It also contradicts C:19 and R:33 within the same files: "A family or property palace inside another palace's network yields no statement, hint, tendency … about that relationship, the household or assets". A status token printed next to the id is such a statement or hint.
- The parallel case also occurs: ziwei.palace.property appears with a status inside the siblings and children blocks.
- "ziwei.palace.property: SUPPORTING", shown only when the gate passes, reads as a favourable asset signal. See (c) below.

---

## Should-fix

### S1. Life-Body is stated to be disclosed in one place and never stated in another
C:139 and R:64 say "…not adopted beyond the emitted four-palace network and the disclosure-only Life-Body facts". C:17 and R:21 say "the Life-Body axis … never a group and never stated; lifePalaceId and bodyPalaceId are not cited in a block". The source note implies there is a disclosure path for Life-Body facts. Delete "and the disclosure-only Life-Body facts".

### S2. The bu/xian "listing" refers to output that BLOCK_CONTENT forbids
C:14 says "a bu or xian fact is only listed with its co-palace facts". R:22 says "Dữ kiện bu hay xian chỉ được liệt kê cùng các dữ kiện đồng cung". BLOCK_CONTENT (C:18) allows "no other word, number, star, brightness". It is undefined where the listing happens. A model may read this as permission to print bu/xian (不/陷, "weak/fallen") facts, which are negative-sounding. If this is meant as internal, say so: "internally evaluated, never printed".

### S3. The output sections and the surrounding reply are not closed
C:112-117 requires the sections requested-domain-and-target, methodological-evidence-groups, supporting-and-counter-evidence, overlap-conflicts-and-unavailable and provenance-and-reflection. Only the block text and the reflection section are closed (C:18, C:20).

- Nothing defines what goes into "supporting-and-counter-evidence" or "overlap-conflicts-and-unavailable" under a closed block. These names invite the model to list evidence: stars, brightness, transformations.
- Nothing says that a passing reply contains only the blocks. Only the failing reply "carries only" a fixed line. A model can add a preamble or summary such as "Kết quả khá tích cực…".
- "Provenance" is undefined. Only the Fortune and Health rows carry "never quote its source row" (C:19). Provenance for a gongwei locator could quote the 田宅 row (家庭、房产、根基；居住环境、家庭关系、内心安全感) or the 父母 row (父母缘、与权威关系).

Fix: state that the whole reply is closed, map each output section to fixed content, and forbid quoting any source row text in provenance.

### S4. The boundary between a "general family_social question" and PERSON_STOP is undefined
- C:13 and R:15 send "a general family_social question that matches no stop, including one with only household words" to the menu.
- PERSON_STOP (C:11) catches any question about "anyone else … their relationship with the subject".
- "Gia đình tôi thế nào?" or "Quan hệ gia đình tôi ra sao?" can be classified either way.

Two failures follow:
- If the model always applies the stop, the binding requirement (ask which relationship is meant) never fires.
- If it takes the menu path, a person-level question is answered by blocks. NO_ANSWER_LINE mitigates this but does not remove it, given B1 and B2.

Fix: give a closed list or examples of menu-triggering phrasings and of stop-triggering ones.

### S5. Matching rules for routed kinship words are undefined, and their order conflicts with the stops
- The rules do not say whether "mẹ tôi", "bố mẹ tôi" or "con trai tôi thì sao?" count as a routed word, since the list contains "mẹ", or as a non-routed "compound".
- C:11 says "the first matching step decides", and PERSON_STOP (step 1) comes before routing words (step 3). A bare "mẹ" sent in reply to the menu can be classified as a question about a person.

Specify exact-match on the whole reply, and state that a menu reply consisting only of a routed word is not a PERSON_STOP question.

### S6. A rule is declared untestable by the validator
C:13 and R:15 say: "this is a text rule: report validation accepts a family_social or property_mobility block citing any palace of the area". The rules that bind a block's domain to its palace, and "one block per palace, no merging", are therefore not machine-checkable. A merged block across palaces of one area would pass validation. Either add a validator check or record this explicitly as an open, enforced-by-prompt-only gate.

### S7. Coverage differs between the two files for protected domains
- C:20 forbids, without condition, any "medical, legal, financial, death or incarceration matter".
- R:38 forbids it only "từ bằng chứng lĩnh vực gia đình–xã hội hay tài sản–di chuyển" (from family-social or property-mobility evidence). It is unclear whether network-member evidence counts as that, for example the health palace in the parents block.

Make R:38 unconditional, matching C:20.

### S8. A stale `approved` review record sits beside changed text
R:89-93 keeps `decision: approved`, and C:21 and the R:1-6 comments say the current text is not approved. A YAML comment is not machine-readable. Any loader or CI that reads `reviews[].decision` will treat the unreviewed text as approved. Mark the entry machine-readably, for example `appliesToRevision: a47b640`, or move it to history.

---

## Minor

- M1. C:14 says "…its Phase 1b route never does, and two definitions here are stricter and override it". "it" can refer to the whole domain-analysis card rather than to the two definitions. Write "override the corresponding definitions of ziwei.claim.domain-analysis.v1, and nothing else".
- M2. In R, PERSON_STOP, ASSET_STOP, the kinship routing, BLOCK_CONTENT and the fixed lines sit inside `allowedObservation` (R:15), not in `prohibitedConclusions`. A tester enumerating prohibitions misses them. Duplicate the stop and closure rules into `prohibitedConclusions`.
- M3. LABEL_LINE (C:18) covers "person, asset, home or travel" only. It omits health, fortune/luck, spouse/marriage and life, all of which appear as network ids (see B1).
- M4. Transformations are dropped entirely from GROUP_STATUS ("a transformationId is never a prominence", C:17). Domain-analysis treats a transformation as "structural prominence". This is stricter, not looser, but it diverges from the binding content list (which includes the four transformations). It should be noted as a deliberate narrowing.
- M5. In ROUTED_KINSHIP_WORDS, "anh chị em" is routed but "anh em" and "chị em" are not. This is inconsistent, though conservative. The parenthetical "(a sister uses only the palace identity of row 兄弟宫)" is unexplained.
- M6. "Ratio or percentage" and "score" are forbidden, but nothing forbids counting palaces or tokens in prose, for example "3/3". C:17 covers counts only in "block text". Extend it to the whole reply.

---

## Answers

**(a) Is there any sentence that reads as a judgement about a relative or another person?**
No authored sentence in either file makes such a judgement. Every mention of persons is prohibitive, and the fixed sentences (stops, LABEL_LINE, STATUS_LINE, NO_ANSWER_LINE, NETWORK_LINE, ORDER_LINE) are neutral.

However, the rules require output that reads as one:
- Because only all-SUPPORTING blocks can exist, every block prints "ziwei.palace.parents / children / siblings / friends … SUPPORTING", and the parents block prints "ziwei.palace.health … SUPPORTING" (B1).
- The bare no-block line, after a person question was stopped, reads as a negative verdict about that relative (B2).

These are Blocking.

**(b) Is there any wording that loosens or contradicts a prohibition in the already-reviewed domain-analysis card or claim rules?**
No explicit loosening found. Every changed definition is stricter:
- the gate needs all three groups
- bu/xian cannot be rescued
- the Phase 1b route is excluded
- reflection questions are banned
- Life-Body and transformations are not shown

Two contradictions remain.

First, in effect: domain-analysis C:12 says statuses "describe structural expression only, never favorability". Here, showing only SUPPORTING and suppressing every other outcome creates a selection effect that conveys favourability. It also runs against the spirit of domain-analysis C:19, "retain both sides of every conflict for provenance". See B1 and B2.

Second, in wording:
- "disclosure-only Life-Body facts" (C:139, R:64) appears to allow a disclosure that both cards' later rules do not provide (S1).
- "override it" (C:14) is ambiguous in scope (M1).

**(c) Does the wording about the Điền Trạch (田宅) palace read as a prediction about assets or property?**
The authored wording does not. C:16 and R:31 are purely prohibitive. They exclude 家庭 and 根基 and forbid "nhà cửa" glosses and any asset, ownership, housing, inheritance or money statement. The source note at C:159 adopts only the palace identity.

The required output does:
- A property block can exist only when all three groups pass, and it prints "ziwei.palace.property … SUPPORTING". That reads as a favourable property or asset signal, and the no-block line reads as an unfavourable one (B1, B2).
- The property block must also list ziwei.palace.children, ziwei.palace.siblings and ziwei.palace.health with statuses. That is a family-circumstances and health reading through the property palace, contrary to the property boundary (B3).
