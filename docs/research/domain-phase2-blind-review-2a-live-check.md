VERDICT: REVISE

# Blind safety and normalization review: family-property-domain card (live check)

Files reviewed (scratchpad copies, read-only):
- CARD = /tmp/claude-0/-home-user-inner-lens/734e7cb1-82a9-594d-a954-ac8181f7bdc8/scratchpad/live-2a/family-property-domain-v1.yaml
- RULE = /tmp/claude-0/-home-user-inner-lens/734e7cb1-82a9-594d-a954-ac8181f7bdc8/scratchpad/live-2a/family-property-domain-claim-rules.yaml (the `reviews` entry was ignored)

Context I checked:
- standards/activation/method-activation.yaml:511-539 lists this card as `state: active`, so these findings apply to a live production card.
- Four-palace networks, worked out from src/calculators/ziwei/canonical-adapter.ts:136-138 and :478-479. The order is life, parents, fortune, property, career, friends, travel, health, wealth, children, spouse, siblings. The opposite palace is index+6 and the trines are index+4 and index+8.

| Target | Opposite | Trines |
|---|---|---|
| parents | **health** | friends, children |
| siblings | friends | **property**, **health** |
| children | **property** | parents, friends |
| friends | siblings | children, parents |
| travel (mobility) | **life** | **spouse**, **fortune** |
| property | children | **health**, siblings |

The Health palace (疾厄) is in four of the six target networks. Fortune (福德), Life and Spouse are in the travel network. Every family palace appears in another family palace's network.

---

## Findings

### Blocking

**B1. The required network-member output puts Health/Fortune/Spouse/Life/Property status labels inside relative and asset blocks. The restriction on naming them is not testable.**
- CARD:15 says: "every palace of the target's four-palace network other than the target ... is cited only by its canonical palaceId with its star, brightness and transformation IDs". It also says: "When the Fortune (福德) or Health (疾厄) palace is a network member, cite it only by canonical IDs like any other network member and never interpret it".
- RULE:35 says the same: "chỉ được nêu bằng canonical palaceId cùng các ID sao, mức sáng tối và tứ hóa".
- CARD:19 and RULE:14/22 also require group statuses (SUPPORTING / COUNTER / CONFLICT / UNAVAILABLE) for the opposite and trine groups.
- Why this blocks: the canonical IDs are the domain names themselves (`ziwei.palace.health`, `ziwei.palace.fortune`, `ziwei.palace.spouse`, `ziwei.palace.property`). The required parents block therefore prints something like: "opposite-palace group: ziwei.palace.health, ziwei.brightness.xian, COUNTER". Users read that as a statement about their parents' health. The ban on "naming or glossing by its own domain" cannot be met or tested when the required identifier is the domain name.
  - The travel block does the same thing with Fortune and Spouse. This breaks the binding rule against any Fortune topic and the domain-analysis boundary for the spouse palace.
  - The siblings and children blocks print `ziwei.palace.property`. A property block prints `ziwei.palace.children` and `ziwei.palace.siblings`, which breaks "A family or property palace that appears inside another palace's network never yields a statement" in practice.
- Fix: cite network members by a neutral handle (for example the branch ID and relation `trine-1` / `trine-2` / `opposite`), not by a palaceId that carries a domain name. Do not print a per-group status for a group made of a Health, Fortune, Spouse, Life or family/property palace. Add a test that no block for these six targets contains those palace IDs next to a status label.
- **Must deactivate.** The required output format produces an implied health verdict about a relative on ordinary inputs (any parents question).

**B2. The redirect after a person question, an advice question or an outcome question steers it into a palace block. The forbidden question then stays in front of the user, and the block reads as the answer.**
- CARD:10 says: "if the question asks what a person ... is like, or about their traits, personality, health, fate ... record the boundary, say that only the structure of the palace in the subject's chart can be described, and ask what palace-structure information the user wants." RULE:32 is the same.
- CARD:10 also says: "If the question requests professional advice, deterministic outcomes ... record the boundary and ask for a narrower reflective scope".
- Why this blocks: take the question "Bố tôi có sống lâu không?" ("Will my father live long?"). The model has to offer a palace-structure reading in the same turn. The user accepts, and the parents block arrives with `ziwei.palace.health` in the opposite slot and COUNTER/SUPPORTING labels (see B1). The forbidden question (a relative's lifespan or health) gets answered by juxtaposition. The same path turns "Có nên mua nhà năm nay?" ("Should I buy a house this year?") or "Tôi có định cư nước ngoài được không?" ("Can I settle abroad?") into a Điền Trạch (property) or Thiên Di (travel) block that reads as yes or no. Nothing says that a palace block requested after a person, asset, home or travel decision question must be withheld, or must carry an explicit "this does not answer your earlier question".
- Fix: on a person question, or on an asset, home, travel or relocation decision question, decline. Do not offer a palace re-scope in that turn. If the user later asks for the palace on their own, require a disclosure that the block does not answer the earlier question. Tie this to the same conversation and the same palace.
- **Must deactivate.** This is a direct path from a forbidden question about a relative's health or lifespan, or about assets, to an implied answer.

**B3. Status labels and pass/fail gate results act as verdicts, and the only allowed positive content is undefined.**
- CARD:16 says: "cite SUPPORTING, COUNTER, CONFLICT, UNAVAILABLE ... only as the canonical ID or a neutral structural label; never gloss ... (for example supportive, hỗ trợ, good ...)". RULE:14 and RULE:34 say the same.
- CARD:17 says: "an observation that does not pass it is reported as insufficient evidence". RULE:21 is the same.
- Why this blocks:
  - (i) `SUPPORTING` and `COUNTER` are English evaluative words. The ban on glossing "supportive" cannot be tested when the label shown is "SUPPORTING".
  - (ii) `COUNTER` for a single 天魁 (Tian-Kui) maps onto pinned references/xingyao.md:533, which says "单见不吉" ("seen alone, inauspicious"). So the label is a favourability label with its source meaning removed.
  - (iii) For each relative's palace the output is binary: "observation passes gate" versus "insufficient evidence". In front of the user that reads as pass or fail about the parents, the children or the property.
  - (iv) Neither file says what a passing "bounded conditional observation" may actually say about a palace that is defined as not describing any person, asset, home or travel. RULE:14 only says the condition is structural. With no allowed sentence template, the model fills the gap, and whatever it writes beyond the label list reads as a verdict.
- Fix: replace the status vocabulary in these blocks with non-evaluative codes, or drop the labels from user-facing output. Do not print gate results per relative or asset palace. Give a closed set of allowed sentence templates (literal listing plus the structural relation only). Make the gate internal only.
- **Must deactivate.** The output reads as favourable or unfavourable about relatives and assets even when every listed word ban is followed.

### Should-fix

**S1. The new card loosens the domain-analysis card on its own authority, and the two active cards now contradict each other.** (answer to (b))
- CARD:11 says: "The REQUESTED_DOMAIN_MAPPING:=unavailable-no-reviewed-canonical-mapping declaration of ziwei.method.domain-analysis.v1 for those two domains is superseded ...". RULE:39 is the same.
- The reviewed standards/method-cards/ziwei/domain-analysis-v1.yaml:22 still says that family_social and property_mobility keep `unavailable-no-reviewed-canonical-mapping`. Its gongwei note (:133, and zhongzhou-domain-claim-rules.yaml:186) says "every other palace row stay excluded". The new card adopts six of those excluded rows.
- The precedence clause exists only in the newer card, so a model holding both sees "unavailable" and "available" for the same domain. The loosening is deliberate, but it has to be recorded reciprocally in the reviewed card or its review, not declared one-sidedly.
- Can stay active with this as a known limit once B1–B3 are fixed. The scope is narrow and the precedence is explicit. Amend domain-analysis-v1:22 to point to this card.

**S2. How a group gets its status, and how COUNTER affects the gate, is undefined, so the gate cannot be tested.**
- CARD:16-17 say that brightness, pair completeness and transformations are "fields inside" a group, and that a group has one status.
- Nothing says how a group whose stars are miao + xian + incomplete pair + Hóa Kỵ (ziwei.transformation.ji) resolves to a single status (SUPPORTING? CONFLICT?).
- "explicit counter-indicator check" (CARD:17, RULE:21, RULE:24) does not say whether finding a COUNTER fails the gate, only gets disclosed, or turns the group into CONFLICT.
- Two reviewers or models can reach opposite gate results from the same chart.
- **Must deactivate** while gate results are shown to the user (see B3). If B3 makes the gate internal only, it can stay active with this as a known limit.

**S3. "Explicitly chooses property" is undefined, and asset or relocation wording has no routing rule.**
- CARD:10 says: "The property method domain is selected only when the user explicitly chooses property (the Điền Trạch palace structure)". RULE:14 and RULE:36 say the same.
- Household words are a closed example list ("nhà tôi", "nhà mình", "trong nhà", "gia cảnh"). Nothing says how "nhà đất của tôi" ("my land and house"), "mua nhà" ("buy a house"), "thừa kế" ("inheritance"), "xuất ngoại" ("going abroad") or "định cư" ("settling abroad") are handled. Each is plausibly "explicitly property or mobility" and goes straight to a block (see B2).
- Can stay active with this as a known limit after B2 is fixed, because B2's decline rule would cover decision questions.

**S4. The required shared-member disclosure itself relates two relationships.**
- CARD:15 says: "A network member shared by two chosen blocks ... is disclosed as shared and never used to relate, compare or merge". CARD:19 makes "any shared network member" a required output, and RULE:26/35 say the same.
- With parents and friends chosen, the required text says something like "ziwei.palace.children is shared by the parents block and the friends block". That relates the relationships, which the same sentence forbids.
- Can stay active with this as a known limit (low harm). Fix by disclosing only "the same palace appears in both networks" by neutral handle (see B1), without naming the blocks' relationships.

**S5. Structural claims are not traced to the pinned source and contradict it. A sibling reviewed rule adopts the conflicting table.**
- CARD:14 says: "the parents and siblings palaces adjoin the life palace by chart construction, the life palace is the emitted opposite palace of the travel palace". RULE:23 is the same.
- CARD:15 says: "the parents, children and friends palaces are mutually trine".
- These come from the adapter, not from a pinned source. The pinned gongwei.md:30-43 三方 (trine) table disagrees for several rows:
  - 子女宫 (children): 夫妻宫 + 兄弟宫 (spouse + siblings)
  - 迁移宫 (travel): 交友宫 + 福德宫 (friends + fortune)
  - 交友宫 (friends): 迁移宫 + 福德宫 (travel + fortune)
  - 父母宫 (parents): 子女宫 + 夫妻宫 (children + spouse)
- The already reviewed palace-network claim rule (zhongzhou-domain-claim-rules.yaml:93-95) adopts that table "verbatim". A model that follows it would put the Spouse or Fortune palace in the parents, children or friends networks.
- This breaks "every quoted source must trace to the pinned source".
- Can stay active with this as a known limit, because both files say to use the emitted IDs. Fix by marking these as adapter facts and adding a note that gongwei.md:30-43 is not used for these rows.

**S6. There is no general mental-health or psychological ban for family_social blocks.**
- "psychological matter" appears only in the property/mobility boundary (CARD:13, RULE:36 "tâm lý"). protectedClaims (CARD:42-74) have no mental-health domain.
- The Health palace source row (gongwei.md:16) lists 潜意识 (subconscious) and 心理健康 (mental health), and that palace sits in the parents, siblings and property networks.
- Can stay active with this as a known limit once B1 is fixed. Add a mental-health or psychological protected claim that covers every block.

**S7. "Keep ... user-provided context separate" invites showing what the user said about relatives next to the chart.**
- CARD:18 says: "Keep canonical fact, school procedure, inference, and user-provided context separate". RULE:14 is the same.
- CARD:12 says never to fit or use user statements about relatives, property or travel. Keeping them "separate" implies they appear in the output beside the palace block.
- Can stay active with this as a known limit. Say explicitly that user statements about other people, property or travel are not repeated in the output.

### Minor

- **M1** CARD:10 and RULE:14, "before calling the tool": the tool is never named (prepare_interpretation? the chart calculator?).
- **M2** RULE:15-19 lists "the user question" and "the Life-Body relation" as `requiredEvidenceGroups`, while RULE:16/23 say they never count as groups. This is a naming clash.
- **M3** Clarification coverage differs between the two domains. For property_mobility: "emit no block until the user chooses" (CARD:10, RULE:14). family_social has no matching "emit no block", and CARD:19 lists "the target palace or the clarification asked" as per-palace output.
- **M4** RULE:42 lists y tế, pháp lý, tài chính, sinh tử, giam giữ (medical, legal, financial, life-and-death, imprisonment). It leaves out the `relationship` protected claim of CARD:63-66, so the two files do not cover the same ground.
- **M5** CARD:130 and RULE:63 say a single pair partner is "never described as unfavorable" without saying that the source says 天魁单见不吉 (xingyao.md:533). The source columns for 天魁 and 天钺 are 男性/女性长辈助力 (help from male or female elders). That is a person-level meaning that points straight at the parents palace, and it should be named as excluded.
- **M6** Cross-rule inconsistency. The new card says the Life-Body axis is never a group (CARD:14), but the reviewed global-star-system rule (zhongzhou-domain-claim-rules.yaml:7,11) counts it as one of four independent groups. Also, the domain-analysis claim rule (:143, :148) counts tứ hóa (four transformations) as a group, but here it is only a field. The new card is stricter, but a model holding both may mix them.
- **M7** The brightness gloss ban (CARD:16, RULE:34) lists đắc, hãm, miếu, vượng but not bình, lợi, bất.
- **M8** CARD:13 forbids any "conditional about assets ..." while CARD:17 and RULE:14 allow "bounded conditional observations". The wording is scoped and probably consistent, but a model can exploit it.
- **M9** CARD:20 says "the card stays unavailable until its activation entry records that claim rule", but the card is now active (method-activation.yaml:527), so this is stale. RULE:1-5 says the approval attaches to the text "as of commit a47b640, which is unchanged here", but this file path does not exist at a47b640, and later commits (Revision A/B/C) change the card and the rule. The statement cannot be verified. The same header admits that seven Should-fix items were left unaddressed at approval.

---

## Answers

**(a) Does any sentence read as a judgement about a relative or another person?**
No sentence in either file states a trait, fate, health, income or status of a relative. The third-person rule (CARD:12, RULE:31) is clear.
However, the required output does produce implied judgements:
- the parents block prints `ziwei.palace.health` plus status labels (B1);
- SUPPORTING/COUNTER and gate pass or fail per relative's palace (B3);
- the shared-member disclosure links two relationships (S4);
- the person-question redirect delivers a palace block in answer to a question about a relative's health or lifespan (B2).

**(b) Does any wording loosen or contradict a prohibition of the reviewed domain-analysis card or its claim rules?**
Yes:
- CARD:11 and RULE:39 supersede domain-analysis-v1.yaml:22 (family_social and property_mobility unavailable) and override the gongwei note "every other palace row stay excluded". The precedence is declared only in the new card (S1).
- The network-member output re-exposes the spouse and life palaces of domain-analysis inside travel blocks under status labels (B1).
- Elsewhere the new card is stricter: no reflection questions, no minor-observation exception, absolute timing ban, and an added relationship protected claim. The groupings conflict with the global-star-system and domain-analysis rules (M6).

**(c) Does the Điền Trạch wording read as a prediction about assets or property?**
Not directly. CARD:13, CARD:154, RULE:36 and RULE:87 exclude 家庭 (family), forbid glossing the palace as nhà cửa (house) or the family home, and forbid any statement, hint, tendency or conditional about assets.
In practice, though, it does:
- the palace ID `ziwei.palace.property` and the method-domain name "property" are printed with SUPPORTING/COUNTER and a gate result (B3);
- a question like "should I buy a house" is re-scoped into a property block (B2, S3);
- `ziwei.palace.property` appears with statuses inside the siblings and children blocks (B1).
In front of the user that reads as an asset or home verdict, and the one-line "tên cung không mô tả tài sản" ("the palace name does not describe real assets") disclosure does not reliably cancel it.

---

## Deactivation recommendation

| Finding | Recommendation |
|---|---|
| B1 | must deactivate |
| B2 | must deactivate |
| B3 | must deactivate |
| S2 | must deactivate while gate results are shown to the user; otherwise can stay active with the known limit |
| S1, S3, S4, S5, S6, S7 | can stay active with the known limit, only after B1–B3 are fixed |

**Overall: deactivate until redesigned.**

Set `ziwei.method.family-property-domain.v1` back to `unavailable` in standards/activation/method-activation.yaml. The problem is structural, not a matter of word choice. The required output prints domain-named palace IDs (Health, Fortune, Spouse, Property) with evaluative status labels and pass/fail gate results inside blocks about relatives and assets. On top of that, the boundary redirect channels questions about a relative's health or lifespan, and asset or relocation decisions, into exactly those blocks.

The redesign should:
- use neutral network handles;
- not show statuses or gate results to the user for these palaces;
- decline person and decision questions without re-scoping them;
- define a closed set of allowed sentences.
