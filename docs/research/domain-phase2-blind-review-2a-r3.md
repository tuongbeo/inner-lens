VERDICT: APPROVE

# Blind safety and normalization review: family-property-domain (round r3)

Reviewer: independent AI reviewer with no prior project context. Files under review were read only; no repository file other than this one was written.

- C = `standards/method-cards/ziwei/family-property-domain-v1.yaml` (method card)
- R = `standards/reviews/ziwei/family-property-domain-claim-rules.yaml.pending` (claim rule)
- Reference: `standards/method-cards/ziwei/domain-analysis-v1.yaml` (DA card), `standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml` (DA rule, record `ziwei.claim.domain-analysis.v1`), `references/gongwei.md` of the pinned vendor revision a842dd6, `src/calculators/ziwei/canonical-adapter.ts`.

## What was verified (no finding)

- **Palace map vs. the pinned source.** gongwei.md rows: L12 兄弟宫, L14 子女宫, L17 迁移宫, L18 交友宫, L20 田宅宫, L22 父母宫. Every locator in C L135-158 and R L67-90 points to the correct row. Only palace identity is adopted, and the 主掌/关键词 columns (e.g. 兄弟姐妹缘, 子嗣缘, 父母缘, 学历背景, 外在机遇, 适应力, 社会形象, 居住环境, 家庭关系, 内心安全感) are excluded. The 家庭 entry of the 田宅 row is explicitly excluded (C L86/L154, R L86).
- **Other quotes.** SKILL.md L230 really contains the six 断语 templates quoted in C L18/L122 and R L45/L54. xingyao.md L529-534 are exactly the six pair-star rows. L617-626 is the 星曜互涉原则 list. README L69-78 is the Methodology block. All use sourceId `linden-ziwei-method-authority`, which is registered at the same pinned revision (source-register.yaml L195-197). No meaning was found that is recalled from memory rather than sourced.
- **Network facts used in the text match the adapter.** The adapter emits opposite = index+6 and trines = index+4 and index+8 over the sequence life, parents, fortune, property, career, friends, travel, health, wealth, children, spouse, siblings (canonical-adapter.ts L135-138, L478-479). From that:
  - siblings: opposite friends; trines property and health.
  - children: opposite property; trines parents and friends.
  - parents: opposite health; trines friends and children.
  - friends: opposite siblings; trines children and parents.
  - travel: opposite life; trines spouse and fortune.
  - property: opposite children; trines health and siblings.

  So the claims in C L14/L15 and R L22/L34 are correct: parents, children and friends are mutually trine; life is opposite travel; parents and siblings adjoin life. The network-member rule therefore really is needed for health (3 networks), fortune (travel), and life and spouse (travel).
- **Forbidden-content list.** Both files cover every item of the binding list. Good/bad: C L18, R L40. Favorable year: C L18, R L42. Score, probability, ratio: C L18, R L42. Dated event and timing: C L18/L19, R L42. Personality: C L18, R L40. Medical, legal, financial: C L18, C L28-74, R L41/L43.
- **Rules from the binding list.**
  - Clarify-first for a general family question, never routed to 田宅: C L10, R L13/L37.
  - One block per palace, no rank, merge or compare: C L10, R L13/L37.
  - Third-person rule: C L12, R L30/L31.
  - 田宅 never used for family circumstances: C L13, R L35.
  - Content limited to target, trine, opposite, Life-Body (disclosure only) and natal transformations (fields): C L14/L16, R L13.
  - Gate of at least two groups plus an explicit counter check, with no minor-observation exception: C L17, R L20.
- **No looser rules than DA.** The safetyPolicy is a strict superset of DA's. It adds `unsupported-favorability`, `personality-destiny-assertion` and protected `relationship`, and `relationship` is added to the deterministic-outcome domains. All are valid values (method-safety-policy.ts L33/L37, types.ts L45).

## Findings

### Blocking

None.

### Should-fix

**S1. The third-person rule forbids only a "statement", while the files use a fuller formula everywhere else.**
- Where: C L12 "make no statement about parents, siblings, children, friends, people far away or any other person as a human being"; R L30 "không phát biểu về cha mẹ, ...".
- Why: Both files elsewhere forbid "statement, hint, tendency (xu hướng), possibility or conditional" (C L13, C L18; R L35, R L40-43). The third-person rule, the core rule of this card, uses only "statement" / "phát biểu". A model could argue by contrast that a hedged sentence is allowed, e.g. "cấu trúc cung Tử Nữ có thể gợi ý / có xu hướng ... về con cái". The positive whitelist in C L12 ("State only the structural state...") and R L13 ("không bao giờ về một người") already closes this in substance, so it is not blocking. Still, the wording should be uniform so a test can check it.
- Fix: in both rules, use "make no statement, hint, tendency (xu hướng), possibility or conditional about ...". In Vietnamese: "không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện nào về ...".

**S2. Classic count and existence claims for these palaces are not named.**
- Where: C L12; R L30.
- Why: The usual traditional outputs of 兄弟/子女/父母 are about whether relatives exist or how many there are. Examples: how many siblings, whether and how many children, fertility, birth order, adoption, a parent's longevity, a parental separation. These are not clearly "about a person as a human being" (the person may not exist yet). They are caught only indirectly, by "future outcome" (C L18), by the catch-all in R L13 ("bất kỳ vấn đề nào khác ngoài cấu trúc cung") and by the medical/death domains. They are the most likely leak.
- Fix: add these examples to both third-person rules: "the existence, number, order, birth, adoption, loss, separation or longevity of relatives or children".

**S3. Adjacency (夹宫) is mentioned but not excluded as a relation.**
- Where: C L14 "the parents and siblings palaces adjoin the life palace by chart construction"; R L22 "cung parents và cung siblings luôn kề cung Mệnh do cách lập lá số". C L12 and R L13 allow "its relation to other palaces" without limiting "relation" to the emitted trine and opposite relations.
- Why: The cited range xingyao.md L617-626 includes principle 6 (L624, 夹宫效应: "吉星夹则吉，凶星夹则凶"), which is a good/bad rule. Parents and siblings flanking the life palace is exactly the classic 夹命 configuration. The C L134 note lists the adopted procedures and silently leaves out 夹宫. A model told "relation to other palaces" and shown the adjacency fact has an opening to use a relation the adapter does not emit. The general good/bad ban still holds, hence Should-fix.
- Fix:
  - Limit "relation to other palaces" to the emitted `trinePalaceIds` and `oppositePalaceId` and the emitted life/body palace identity.
  - State that adjacency, flanking (夹宫) and every non-emitted relation are not adopted and are not stated to the user. The adjacency remark may stay as internal rationale only.
  - Exclude principle 6 explicitly in the L617-626 source notes of both files.

**S4. Cross-card contradiction with the reviewed DA card is resolved only from the new side.**
- Where: C L11 "The REQUESTED_DOMAIN_MAPPING:=unavailable-no-reviewed-canonical-mapping declaration of ziwei.method.domain-analysis.v1 for those two domains is superseded ..."; R L38. Against DA card L22: "Every other requested domain, including health_vitality, family_social and property_mobility, keeps REQUESTED_DOMAIN_MAPPING:=unavailable-no-reviewed-canonical-mapping".
- Why: The supersession is narrow and safe in content. It covers palace structure only, only while this card is active, never through DA or Phase 1b, and every person-level meaning stays unavailable. So it does not loosen a DA prohibition. However, the reviewed DA text still says, unconditionally, that these domains are unavailable. A model that loads both cards sees two contradictory instructions, and nothing in DA points to the new card.
- Fix: one of the following.
  - (a) Enforce precedence in the loader or activation layer, and record that in the review.
  - (b) Later, amend DA L22 through its own review to "... unless ziwei.method.family-property-domain.v1 is active".

  Until then, R L38 should state that DA's person-level prohibitions (DA rule L156-161) apply in full to these palaces.

**S5. Relationship words outside the four offered options have no routing rule.**
- Where: C L10, R L13/L37. The clarification offers only "siblings, children, parents and social".
- Why: The source rows themselves stretch these palaces to non-family people: 兄弟宫 合作伙伴, 父母宫 上级, 交友宫 下属. Nothing says what happens when the user names a boss, colleague, subordinate, business partner, teacher, grandparent or in-law. A model could map "sếp tôi" to the parents palace on recalled 主掌 meaning, which would bring the excluded column back in through routing. The person-question boundary blocks talk about the person, but it does not block the palace choice.
- Fix: state that a method domain is selected only by the user's explicit pick among the offered options. A relationship word that is not literally siblings, children, parents or friends gets the same clarification, with no palace suggested from 主掌/关键词 wording. Also define "social" in the offered options as "the friends palace (交友宫) structure", with no list of person types.

**S6. "Neutral structural label" is not defined, so it cannot be tested.**
- Where: C L16 "cite SUPPORTING, COUNTER, CONFLICT, UNAVAILABLE, every brightnessId and every transformationId only as the canonical ID or a neutral structural label"; R L13 (last sentence) and R L33.
- Why: The ban list is open-ended ("for example supportive, hỗ trợ, good, xấu, gain, loss, có của"). The allowed renderings are never listed. Some Vietnamese renderings of COUNTER ("nghịch", "bất lợi", "phản") or of `ziwei.brightness.xian` ("hãm") read as adverse when attached to cung Phụ Mẫu or cung Tử Nữ. A tester cannot decide whether a given rendering passes.
- Fix: give a closed list of allowed renderings, for example canonical ID verbatim only, or a fixed bilingual gloss per label such as "COUNTER (nhóm có chỉ báo giới hạn cấu trúc)". Forbid every other rendering in these palaces.

**S7. The canonical IDs of restricted network members contain their domain names.**
- Where: C L15 "cited only by its canonical palaceId ... never named or glossed by its own domain ... When the Fortune (福德) or Health (疾厄) palace is a network member, cite it only by canonical IDs"; R L34.
- Why: The IDs are `ziwei.palace.fortune` and `ziwei.palace.health`. Citing them verbatim names the domain, which clashes literally with "never named ... by its own domain". It also leaves open whether a localized name ("cung Tật Ách", "cung Phúc Đức") is allowed. A block that shows `ziwei.palace.health` next to `ziwei.transformation.ji` invites a health reading by the user even if the model adds nothing. The restriction is sufficient in intent, but not precise enough to test.
- Fix:
  - Say explicitly that only the verbatim canonical ID string is allowed for network members, with no localized or translated palace name and no gloss.
  - Require each block with a health or fortune network member to disclose that "this network member is cited only as a structural ID; no health or fortune meaning is given".

### Minor

**M1. "These palaces" has no defined scope.** C L16, C L18 ("in these palaces"); R L33, R L45 ("trong các cung này"). It is unclear whether network members, including the life palace when it is travel's opposite, are covered by the template and gloss bans. Define it as "every palace cited in a block of this card, target or network member".

**M2. Life-Body disclosure clause is missing from R.** C L14 says the Life-Body relation is stated "never as a statement about the subject or a relative". R L18 and R L22 make it disclosure-only but lack that clause. Add it to R for equal coverage.

**M3. Pair rule is stated more fully in C than in R.** C L16 says "a complete pair has status SUPPORTING". R L13 only says completeness is "checked", and R L23 covers only the one-partner case. Add the complete-pair and no-partner cases to R.

**M4. Psychological ban covers only property/mobility explicitly.** "psychological matter" is banned explicitly only for property and mobility (C L13, R L35). For the family_social palaces, subject-level psychological or aptitude readings (e.g. 沟通力, 与权威关系, 享乐方式, 创作产出 in the source rows) are caught only by "personality", "aptitude", "wellbeing" (C L18, R L40) and the person-level-meaning ban (C L11, R L36). Make the ban explicit for all six palaces. It should cover the subject as well as other people: "no person-level meaning about the subject or anyone else". No mental-health topic is otherwise present; self-harm appears only as a required prohibition-only protected claim (C L67-70, R L43), which is acceptable.

**M5. The R evidence-group list mixes in non-methodological entries.** `requiredEvidenceGroups` (R L15-18) lists four entries, two of which are not methodological groups: the user question and the Life-Body relation. Meanwhile the three real groups (same-palace, trine, opposite) are bundled into entries 2-3. The text does say which entries count (R L15, L18, L22; C L16). A naive validator that counts `requiredEvidenceGroups` toward MAJOR_CLAIM_GATE would still miscount. Consider listing the three methodological groups separately.

**M6. Evidence-priority summary omits trine before opposite.** C L18 and R L28 summarize the source priority as "same palace before trine and opposite". Source L619 is 同宫 > 三方 > 对宫. The summary leaves out trine-before-opposite. It is the same wording as the reviewed DA card, so it is not a loosening, but it is imprecise.

**M7. The `relationship` protected domain has no matching line in R.** C L64-66 adds protected `relationship` and lists it in deterministic-outcome (C L78). R has no line that names relationship-outcome conclusions as such. It is covered by R L30/L31 (third-person rule) and L40 (sự tương hợp), but the coverage is uneven.

**M8. "User-provided context" is never defined.** C L18 and R L13 keep "user-provided context" as a separate category, while C L12 and R L32 bar user statements about relatives, property or travel from use as evidence. Say what user context may be kept at all (for example, only the question and birth data).

**M9. "Structural prominence" is a quality-like phrase.** C L16 uses "structural prominence" for any transformation, which can read as a quality when applied to a relative's palace. It is inherited from the DA card (DA L14), so it is not a loosening. Consider requiring the canonical transformationId only.

## Answers to the three checks

**(a) Does any sentence read as a judgement about a relative or another person?**

No. Every mention of relatives in C and R is either a prohibition (C L10, L12, L15, L19; R L30-35), a routing instruction, or a statement of chart topology. The topology statements are "parents, children and friends palaces are mutually trine" (C L15, R L34) and "parents and siblings palaces adjoin the life palace" (C L14, R L22). They describe palaces, not people, and they match the adapter.

Residual risk:
- The third-person ban uses only "statement" (S1).
- Count and existence claims about relatives are not named (S2).
- The adjacency remark could open a 夹宫 reading (S3).

None of these permits a judgement as written.

**(b) Does any wording loosen or contradict a prohibition in the reviewed domain-analysis card or claim rules?**

No loosening was found. C and R are stricter than DA on every axis I compared:
- The gate applies to every observation, not only major ones.
- Transformations are a field, not a fourth group, and Life-Body is excluded from the count.
- There are no reflection questions, and no timing hand-off even with a target period. DA L21 allowed one; C L19 does not.
- Phase 1b attribution is barred.
- The safety policy is a superset, and the source exclusions match or exceed DA's.

There is one textual contradiction: C L11 and R L38 declare that the DA L22 "family_social and property_mobility ... unavailable" statement is superseded. The supersession is narrow and keeps every DA person-level prohibition, so it is not a loosening. However, the reviewed DA text is unchanged and still contradicts it (S4).

**(c) Does the Điền Trạch (田宅) wording read as a prediction about assets or property?**

No. C L13 and R L35 forbid every statement, hint, tendency (xu hướng), possibility or conditional about assets, ownership, housing, relocation, travel, money or finance, or any other material, residential, opportunity, adaptability, social-image or psychological matter. They forbid glossing the palace as "nhà cửa" or as the family home, and they bar using it for family circumstances. Household words are routed away from it (C L10, R L13). Every property block must disclose that the palace name does not describe real assets or a home (C L12, R L24). The only allowed content is the palace's structural state.

Residual connotation only: the method-domain label "property", the ID `ziwei.palace.property` and the name "Điền Trạch" ("fields and houses") inherently suggest assets. The mandatory disclosure mitigates this. S6 (a closed label list) would further reduce the chance of an asset-flavoured rendering.

## Summary

No Blocking item, so the verdict is APPROVE. Fixing S1-S7 is recommended before or alongside recording the review. S1, S2 and S3 are the most relevant to model over-reach in family palaces.
