VERDICT: REVISE

# Blind normalization-safety review 2a, round 2

Files reviewed (read-only):
- C = standards/method-cards/ziwei/family-property-domain-v1.yaml (method card)
- R = standards/reviews/ziwei/family-property-domain-claim-rules.yaml.pending (claim rule)

References: standards/method-cards/ziwei/domain-analysis-v1.yaml, standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml, pinned vendor source at a842dd65 (gongwei.md L9-L22, README.md L69-L78, SKILL.md L225-L232, xingyao.md L7-L17, L529-L534, L617-L626). I checked the palace network against the adapter (src/calculators/ziwei/canonical-adapter.ts:135-138, 478-479: opposite = index+6, trine = index+4/+8).

Source tracing: every gongwei.md locator is correct. L12 is 兄弟宫, L14 子女宫, L17 迁移宫, L18 交友宫, L20 田宅宫 (it does list 家庭, as the note says), and L22 父母宫. The README, xingyao and SKILL locators match their notes. I found no palace or star meaning that was recalled from memory. Neither file mentions 福德/Phúc Đức by name.

## Blocking

### B1. R:36: the claim rule bans good/bad only as a "verdict", so hints and tendencies of good/bad stay open
Text: "Không biến một quan sát cấu trúc thành phán quyết tốt/xấu, cát/hung, 吉/凶, về danh tính, ... ; không phát biểu, gợi ý, nêu xu hướng hay điều kiện về tính cách"

The same sentence gives personality the full ban list ("phát biểu, gợi ý, nêu xu hướng hay điều kiện"), and R:37 gives medical, legal and financial the same list. Good/bad gets only "phán quyết" (verdict). Because the lists differ, a model can read the narrower one as deliberate. On that reading, "cấu trúc cung này nghiêng về thuận" or "có xu hướng tốt" is allowed because it is not a verdict.

R also has no general ban on thuận lợi/bất lợi. R:38 bans only "năm thuận lợi". R:31 bans quality words only as glosses of SUPPORTING/COUNTER/brightness/transformation IDs, not as free wording.

The card is strict here. C:17 says "Never make a statement, hint, tendency or conditional of good or bad (tốt/xấu, cát/hung, 吉/凶)", and C:15 says "never favorability". So the two files contradict each other, and the claim rule, which is the reviewed artifact, is the weaker one. The binding rule says good/bad must not be asserted, implied or permitted.

Fix: in R:36 (or a new item), write "không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện tốt/xấu, cát/hung, 吉/凶, thuận lợi/bất lợi", matching C:17.

### B2. C:14 and R:13/R:16-17: the four-palace network pulls in 福德 (Fortune), 疾厄 (Health) and other family palaces, and nothing governs how they may be cited
The card requires the target palace's emitted trine and opposite palaces as evidence. With this project's adapter order, the networks are:
- travel: opposite = life; trine = spouse and **fortune (福德)**
- parents: opposite = **health (疾厄)**; trine = friends and children
- siblings: opposite = friends; trine = **property** and **health**
- property: opposite = **children**; trine = **siblings** and **health**
- children: opposite = **property**; trine = parents and friends
- friends: opposite = siblings; trine = parents and children

This causes the following problems:
1. Fortune palace data enters every mobility block. The binding rule says the files must not include anything about the Fortune palace. The files have no rule that limits how it may be cited.
2. The Health palace sits opposite Parents and in the trines of Siblings and Property. Its source row (gongwei.md L16) lists 健康、疾病、潜意识 and 心理健康. A Parents block that cites the opposite palace "ziwei.palace.health" with a transformation is a direct path to a statement about a parent's health or mental health. No rule says this palace may appear only as a canonical network ID, never named with its domain and never read as a health topic.
3. Property and family palaces are in each other's networks (property↔children opposite, property↔siblings trine). Every Điền Trạch block therefore cites relatives' palaces, and every Children or Siblings block cites Điền Trạch. That works against "không dùng cung Điền Trạch để suy gia cảnh" (C:13, R:32).
4. Parents, Children and Friends are mutually trine. If the user picks two of them, both blocks contain the same trine star facts. That amounts to an implicit merge or comparison, which C:10 and R:34 ban. The files never say that a shared network member cannot be read as relating the two relationships.
5. Life and Spouse (travel's network) belong to ziwei.method.domain-analysis.v1, which has Phase 1b attribution records. C:11 forbids reading the mapped palaces through that path, but not the network-member palaces. A model could carry a Phase 1b attribution for Life or Spouse into a mobility block.

Fix: add one rule to both files. Network-member palaces other than the target are cited only by canonical palaceId and star, brightness and transformation IDs, as structural network members. They are never named or glossed by their domain (no health, fortune, spirit, spouse, children or property reading). They never open their own domain and never draw on Phase 1b attributions. A family or property palace that appears inside another palace's network never yields a statement about that relationship, the household or assets. A network member shared by two chosen blocks is disclosed as shared and never used to relate the two relationships.

## Should-fix

### S1. C:111 against C:18 and R:30: reflection
C:111 keeps the output section `provenance-and-reflection`. C:18 says "Emit no reflection questions for these palaces", and R:30 says "Không đặt câu hỏi phản tỉnh". A model or renderer that fills the declared "reflection" section will produce exactly what C:18 forbids. Either rename the section or state in C:18 that the section carries provenance and the palace-label disclosure only.

### S2. C:16 and R:20-21: the gate applies only to "major" observations, and "major" is never defined
C:16 says "MAJOR_CLAIM_GATE:=at-least-two-...". R:21 counts groups only "vào ngưỡng quan sát cấu trúc lớn". The binding rule says every piece of content passes the two-group gate plus a counter-evidence check. Here, any observation the model labels "minor" skips the gate. The ban on single-indicator conclusions (C:92) reduces the risk but does not remove it. You cannot test "major" as written. State that every observation beyond a literal fact listing must pass MAJOR_CLAIM_GATE. Otherwise, define "major" in testable terms.

### S3. R:18 and R:13: the Life-Body axis relation has no status rule and can pad the evidence-group count
R:18 makes "quan hệ cấu trúc giữa cung đích và trục Mệnh–Thân" a required evidence group, and R:13 lists it among the groups that are synthesized. Three problems:
- For Parents and Siblings, the relation to the Life palace is a constant of chart construction (they always adjoin it). For Travel, the Life palace is also the emitted opposite palace.
- No rule gives this relation a SUPPORTING, COUNTER or UNAVAILABLE status.
- A model can count it as a second "methodological group" to clear the gate.

C:16 says "the same palace reused in two views ... never become independent evidence", which covers Travel only implicitly. State that the Life-Body relation is disclosure-only, never counts as a qualifying group, and never counts as a second group when the Life or Body palace is already a network member.

### S4. C:118-121: the SKILL.md#L225-L232 source note does not exclude the source's tendency and caution phrasing templates
SKILL.md L230 reads: 正面描述使用"倾向于""具有……潜力""适合……方向"；负面提示使用"需注意""宜谨慎""建议关注". These templates are exactly the "xu hướng" path for sneaking in good/bad and advice. The note says "Evidence attribution, explicit uncertainty, and restrained output are adapted as style rules only". "Restrained output" can be read as adopting L230. The reviewed card has the same note, but this domain (relatives and property) carries higher stakes. Exclude L230 explicitly: "the 断语 phrasing templates (倾向于, 具有……潜力, 适合……方向, 需注意, 宜谨慎, 建议关注) are not adopted". R does not cite SKILL.md at all, which is a minor inconsistency with C.

### S5. C:12 and R:23: the palace-label disclosure covers only people, not property or mobility
The required disclosure is "tên cung chỉ là nhãn cấu trúc, không mô tả người thật". For the Điền Trạch and Thiên Di blocks it says nothing about assets, a home or travel. Users will read a block titled "property" as being about their property. Extend the disclosure for those blocks: "...không mô tả tài sản, nhà ở hay việc đi lại thật".

### S6. R:13, R:34 and C:10: "nhà cửa" and the routing of household questions
R glosses the property domain as "nhà cửa" ("hỏi chung về nhà cửa và việc đi xa"). In Vietnamese, "nhà tôi" or "nhà mình" usually means "my family". Neither file says three things:
- a household or home question ("nhà tôi", "trong nhà", "gia cảnh") is a general family_social question that must be clarified and must never select Điền Trạch;
- the clarification question may offer only siblings, children, parents and social, never property;
- the Điền Trạch method domain is selected only by an explicit property request.

Without these, the 家庭 reading that C:13 excludes can come back through routing. Replace "nhà cửa" with a neutral label such as "property_mobility (Điền Trạch / Thiên Di)" and add these routing rules.

### S7. C:11 against domain-analysis-v1.yaml:22: unresolved contradiction between the cards
The reviewed card says "Every other requested domain, including health_vitality, family_social and property_mobility, keeps REQUESTED_DOMAIN_MAPPING:=unavailable-no-reviewed-canonical-mapping". The new card says "family_social and property_mobility are handled only by this card". Both will be loaded. Nothing states precedence: which card's answer applies when a user asks about family_social. The new card does not loosen the reviewed card's own range, but the conflict should be settled by a precedence statement, or by a reviewed edit to domain-analysis-v1, before activation.

## Minor

- M1. R:13: the allowedObservation exclusion "không bao giờ về một người, tài sản, nhà ở hay tiền bạc" leaves out the other items in C:13 and R:32 (sở hữu, chuyển chỗ ở, việc đi xa, gia cảnh). R:32 covers them. Align the lists so the positive grant is no wider than the prohibitions.
- M2. C:10 and R:29: the person-question boundary leaves out "their relationship with the subject" (quan hệ của họ với chủ thể). The third-person rule (C:12, R:28) includes it. Align them.
- M3. C:10: a general property_mobility question that names neither property nor mobility has no defined behaviour (ask, or emit both blocks?). Specify it.
- M4. C:13 and R:32: the property and mobility ban lists are closed enumerations. The source keywords on L17 (外在机遇、适应力、社会形象) and L20 (居住环境、内心安全感) are excluded only by the general "主掌/关键词 not adopted" clause. Add "or any other material, residential, opportunity, social-image or psychological matter" so they are excluded explicitly.
- M5. R:5-6, R:39, C:67-73 and C:77: self-harm and accident-injury appear only as prohibitions, inherited from the reviewed card. This is acceptable under the "no mental-health topic" rule because nothing is permitted. Do not remove them, since removal would loosen the reviewed baseline.
- M6. R does not carry the reviewed prohibition "Không ngụ ý rằng phân loại cấu trúc đã cung cấp một ánh xạ cung-lĩnh vực đã được xét duyệt khi ánh xạ đó chưa tồn tại" (zhongzhou-domain-claim-rules.yaml:158). R:25 partly covers it. Restore it verbatim so nothing is lost against the reviewed rule.
- M7. Group enumeration differs between the files. C:15 partitions occurrences into three groups (same-palace, trine, opposite) with transformations as prominence inside them. R:13 lists five things to synthesize, including "tứ hóa" and the Life-Body axis as if they were separate groups. C:16 ("two fields on one occurrence never become independent evidence") prevents double counting, but use one list.

## Answers to the three checks

(a) Does any sentence read as a judgement about a relative or another person?
No. No sentence in either file states or implies anything about a parent, sibling, child, friend, someone far away or anyone else. The third-person rule (C:12, R:28) and the person-question boundary (C:10, R:29) are explicit and testable. The remaining exposure is structural: B2 (family and Health palaces appear inside each other's networks with no citation rule) and S6 (household-question routing). Through these, a model could produce such a judgement without any text authorizing it.

(b) Does any wording loosen or contradict a prohibition in the reviewed domain-analysis card or claim rules?
Mostly no. The new files are stricter on reflection questions, timing hand-off, protected domains (they add relationship) and Phase 1b exclusion. There are three exceptions:
- B1. R:36 limits good/bad to "phán quyết". The reviewed rule (zhongzhou:156) has the same verdict-only form, so this is not a loosening against the reviewed card. It is a loosening against the new card's own C:17 and against the binding rule.
- M6. One reviewed prohibition was dropped.
- S7. Unresolved precedence on family_social and property_mobility.

(c) Does the Điền Trạch wording read as a prediction about assets or property?
No. C:13 and R:32 forbid any "statement, hint, tendency (xu hướng), possibility or conditional about assets, ownership, housing, relocation, travel or money". The 家庭 exclusion is stated in C:13, C:153, R:32 and R:77. Three framing gaps remain:
- the "nhà cửa" gloss and household routing (S6);
- the label disclosure does not cover assets (S5);
- Điền Trạch's network contains the Children, Siblings and Health palaces (B2).
None of these predicts anything, but they leave the property palace open to a family or asset reading. They should be closed before approval.
