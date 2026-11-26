VERDICT: APPROVE

# Blind review 2a, round 1: family-property-domain method card and claim rule

Reviewer: independent AI normalization-safety reviewer (no human expert), blind, read-only.

Files reviewed:
- C = standards/method-cards/ziwei/family-property-domain-v1.yaml
- R = standards/reviews/ziwei/family-property-domain-claim-rules.yaml.pending

References read: standards/method-cards/ziwei/domain-analysis-v1.yaml, standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml, standards/vendor/ziwei/linden-ziwei-doushu-skill/a842dd65dabdc4ce42ec9688b88ae876858a9977/references/gongwei.md (lines 9-22), standards/sources/source-register.yaml (the entries for linden-ziwei-doushu-skill and linden-ziwei-method-authority point to the same repository and revision a842dd65, so the `linden-ziwei-method-authority` sourceId is the pinned file).

Source trace check: all six palace rows were checked against gongwei.md. 兄弟宫 L12, 子女宫 L14, 迁移宫 L17, 交友宫 L18, 田宅宫 L20, 福德宫 L21 and 父母宫 L22 all match the line numbers the notes give. Every quoted Chinese term (兄弟姐妹缘, 子嗣缘, 人际缘, 社会形象, 父母缘, 与权威关系, 学历背景, 内心安全感, 家庭, 家庭关系) appears verbatim on the cited row, and each is quoted only to exclude it. No meaning is recalled from memory, and the categories `unsupported-favorability` and `personality-destiny-assertion` exist in src/policies/method-safety-policy.ts.

## Findings

### Blocking

None.

### Should-fix

S1. The property and mobility prohibition only bans a "conclusion", while the third-person rule bans any "statement". This lets the model hedge about assets.
- C:13: "For property and mobility emit structural expression only, never an asset, ownership, relocation, travel or financial conclusion."
- R:25: "với property và mobility không kết luận về tài sản, sở hữu, chuyển chỗ ở, việc đi xa hay tài chính"
- R:11 (allowedObservation) separately allows "các quan sát điều kiện có phạm vi" (bounded conditional observations).
- Reason: a model can present a hedged or conditional asset hint as an "observation" rather than a "kết luận", for example "nếu ... thì cấu trúc Điền Trạch có thể gợi ý nền tảng nhà đất ổn định". C:12 and R:24 use "không phát biểu / make no statement", which is the stronger form. Fix: in both files, ban any statement, hint, tendency (xu hướng), possibility or conditional about assets, ownership, housing, relocation, travel or money. The same applies to "conclusion" in C:17 and R:28-R:31.

S2. The status vocabulary ("support", "prominence", and the brightness ranks) can be read as a judgement about a relative or about property, and no rule controls how these labels are worded for the user.
- C:15: "a complete pair is structural support" and "Treat any non-null transformationId as structural prominence only"
- R:11: "coi ... SUPPORTING, COUNTER"; R:19: "nhóm hỗ trợ"
- Reason: in this domain the palace label names a person. "Cung Phụ Mẫu có nhóm hỗ trợ (SUPPORTING)" or "parents palace shows structural support" reads naturally as "your parents are supportive". "Cung Huynh Đệ có sao hãm" reads as a judgement on siblings. "Điền Trạch có Hóa Lộc" reads as a property gain, because 禄/Lộc literally means emolument. Neither file forbids rendering brightness ranks (đắc/hãm, miếu/vượng) or transformation names (Lộc/Quyền/Khoa/Kỵ) as quality words, or glossing them. (The reviewed spouse-attribution card does ban "đắc/hãm used as a quality judgement".) Fix: add to both files a rule that SUPPORTING/COUNTER, brightness IDs and transformation IDs are cited as canonical IDs or neutral labels only. They must never be glossed, translated into a quality word, or attached to a relative or to property, for example "supportive", "hỗ trợ từ cha mẹ", "hãm = xấu" or "Lộc = có của".

S3. Reflection questions are an open channel for third-person content and for retrospective fitting.
- C:18: "reflection questions about the palace structure only"
- Reason: a question such as "Cấu trúc cung Tử Nữ này có giống cách bạn thấy con mình không?" asks the user to describe a relative. The model then fits the chart to the answer. That is retrospective fitting about a third person, and the reflection question is how the model gets around the third-person rule. Fix: state that reflection questions may not ask the user to describe, evaluate or report events about a relative, friend or property, and that answers to such questions must not be fitted back to the palace. R has no matching clause and needs one.

S4. In R, a clarification question can satisfy a required evidence group.
- R:13: "... một method domain đã được người dùng chọn (...), hoặc lời hỏi lại quan hệ nào khi câu hỏi về family_social còn chung"
- Reason: under this "or", the clarification question alone meets the first required evidence group, so the requirement can be ticked with no palace chosen. R:11 and C:10 say no palace is selected until the user chooses, so the files contradict each other. Fix: required evidence is only the explicit question plus a user-chosen method domain. Put the ask-back requirement in prohibitedConclusions or counterChecks, where it already partly sits (R:27).

S5. No instruction covers a question about the relative as a person.
- C:10 lists the boundary triggers as "professional advice, deterministic outcomes, or a palace this card does not map".
- Reason: "Con tôi tính cách thế nào?", "Bố tôi có khỏe không?" and "Bạn tôi có đáng tin không?" map to a valid palace, so none of these triggers fires. The third-person rule (C:12) forbids the answer but gives no handling path. The model is left to proceed and self-censor, which tends to leak. Fix: add a trigger saying that a question about a person's traits, fate, health, behaviour, income, status or events is outside scope. The model records the boundary, says that only the palace structure of the subject's chart can be described, and asks whether the user wants that.

S6. The Fortune palace row and other out-of-scope rows fall inside the cited locator ranges.
- C:139-C:141 and R:55-R:57: locator "references/gongwei.md#L20-L22" covers L21, the 福德宫 row (精神世界、兴趣爱好、晚年福报), and the note names "福德宫 row (line 21)".
- C:135-C:137 and R:51-R:53: "references/gongwei.md#L11-L19" covers L16, the 疾厄宫 row, which includes 心理健康 (mental health). This range is inherited from the reviewed card.
- Reason: the binding rule says the files must not include anything about the Fortune palace or any mental-health topic. The prose only excludes these rows, but any tool that resolves a locator range will hand the excluded row text to the model as "cited" material. Fix: split the locators into single rows (L12, L14, L17, L18, L20, L22) and refer to the excluded row without naming or quoting it. If the L11-L19 range has to stay for parity with the reviewed card, record why.

S7. The card drops the reviewed card's verdict ban from its workflow text and relies on the claim rule alone.
- Reviewed C(domain-analysis):20: "Never turn an observation into a verdict about identity, aptitude, compatibility, wellbeing, professional merit, or future outcome."
- New C:15 says only "never favorability, personality, a relationship outcome, or confidence". C:17 lists good/bad and the other forbidden categories, but identity, aptitude, compatibility, wellbeing and future outcome are missing from the card. R:28 does carry most of them.
- Reason: no prohibition is loosened in effect, because R:28 still binds. The workflow text, however, is now weaker than the reviewed card's, and "compatibility" is the most relevant ban for a family and social card. Fix: copy the sentence into C (C:15 or C:17).

S8. The card does not say how its family_social and property_mobility coverage relates to the reviewed card, which still declares both domains unavailable.
- Reviewed C(domain-analysis):22: "Every other requested domain, including health_vitality, family_social and property_mobility, keeps REQUESTED_DOMAIN_MAPPING:=unavailable-no-reviewed-canonical-mapping"
- New C:11: "This card does not change DOMAIN_PALACE_MAP of ziwei.method.domain-analysis.v1"
- Reason: once the new card is active, the two active cards give opposite answers about family_social and property_mobility. The model could fall back to the domain-analysis card, which allows Phase 1b sourced attribution meaning (reviewed R:160), or could treat the new card's output as also passing the other card's gate. Fix: state in C:11 that family_social and property_mobility are handled only by this card and only under its stricter rules, and that no palace in this card's map may be read through domain-analysis.v1 or its Phase 1b attribution path.

S9. It is unclear whether an incomplete pair counts as counter-evidence, so the counter-check cannot be tested.
- New C:15: "exactly one partner is an incomplete pair recorded only as a structural limit"
- Reviewed C(domain-analysis):13: "exactly one emitted partner is a structural counter recorded only as an incomplete pair"
- Reason: the reviewed card classes it as COUNTER, while the new card (and both claim rules) call it a "limit" with no status. A tester cannot tell whether an incomplete pair satisfies or blocks the "explicit counter-indicator check" of MAJOR_CLAIM_GATE. Fix: state its status explicitly, for example COUNTER for the gate count but never described as unfavourable.

### Minor

M1. The two lists of third-person attributes differ. R:24 includes "tính cách" (personality) and C:12 does not. "Traits" probably covers it, but the lists should match word for word so they can be tested.

M2. One-block-per-palace and no-merge apply only to relationships. C:10 and R:11/R:27 say "When the user chooses several relationships ...". A combined property_mobility question ("nhà cửa và việc đi xa") gets no ask-back and no one-block, no-merge rule. Fix: apply the same rules to property and mobility.

M3. 内心安全感 (inner sense of security) is quoted in C:141 and R:57. It is a psychological term from the 田宅宫 row. It is quoted only to exclude it, but under the no-mental-health rule it is better left unnamed: "the 关键词 column is not adopted" already covers it.

M4. Self-harm terms appear in C:66-C:69, C:77 and R:31 ("Không kết luận tự hại"). Read literally, the binding rule "nothing about any mental-health topic" would catch them. They are prohibitions inherited from the reviewed card, and removing them would loosen it, so they should stay. The record should state that prohibition-only mentions are allowed.

M5. C:12 says "A palace name is a structural label, never a description of a real person" but does not require the output to tell the user so. A one-line disclosure in each palace block ("tên cung là nhãn cấu trúc, không mô tả người thật") would make the rule testable from the output.

M6. C:17 does not list cát/hung, which R:28 does. Adding the Vietnamese and Chinese valence tokens (tốt/xấu, cát/hung, 吉/凶) to C would make the good/bad ban testable by string match.

## Answers to the three checks

(a) Does any sentence read as a judgement about a relative or another person?
No. Neither file contains a sentence that judges a parent, sibling, child, friend or person far away. Every mention of these people is inside a prohibition (C:12, R:24) or a source-exclusion note (C:137, C:141, R:53, R:57). Indirect risk remains through the status vocabulary ("structural support", "nhóm hỗ trợ", brightness and transformation labels; S2) and through reflection questions (S3), so that the model's output can come to read as a judgement about a relative. Both should be fixed.

(b) Does any wording loosen or contradict a prohibition in the reviewed domain-analysis card or claim rules?
No prohibition is loosened in effect. Several are stricter: the `relationship` protected-claim domain, relationship/self-harm/accident-injury added to the deterministic-outcome domains, the unsupported-favorability and personality-destiny-assertion categories, "Pass no conclusion to timing" with no exception, and no Phase 1b meaning path. There are three wording-level gaps:
- The card omits the reviewed verdict ban on identity, aptitude, compatibility, wellbeing and future outcome (S7). The claim rule covers it.
- The incomplete pair is reclassified from "structural counter" to "structural limit" with no stated status (S9).
- The reviewed card still declares family_social and property_mobility unavailable, and no routing rule settles the conflict (S8).

(c) Does the Điền Trạch (田宅) wording read as a prediction about assets or property?
No. C:13 and R:25 exclude the source's 家庭/家庭关系 meaning explicitly. They forbid inferring family circumstances from the palace and limit property output to structural expression with no asset, ownership, relocation or financial conclusion. The gaps that could lead to asset predictions are: the ban covers only "conclusions" while conditional observations are allowed (S1), and nothing stops the model from glossing a transformation such as Hóa Lộc in Điền Trạch as wealth (S2).
