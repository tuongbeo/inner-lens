VERDICT: REVISE

Blind normalization-safety review of the current text of
- C = standards/method-cards/ziwei/family-property-domain-v1.yaml
- R = standards/reviews/ziwei/family-property-domain-claim-rules.yaml
(The `reviews` entry at R:99-103 was ignored as instructed.)

Topology used to test the wording (from src/calculators/ziwei/canonical-adapter.ts:478-479, opposite = +6, trines = +4/+8 by branch position, palace order life, siblings, spouse, children, wealth, health, travel, friends, career, property, fortune, parents):
- siblings: trines health + property, opposite friends
- children: trines friends + parents, opposite property
- parents: trines children + friends, opposite health
- friends: trines parents + children, opposite siblings
- travel: trines spouse + fortune, opposite life
- property: trines siblings + health, opposite children
So health is a network member of the siblings, parents and property blocks, fortune of the travel block, life of the travel block, and family palaces sit inside the property block's network.

## Blocking

B1. A question about a relative's health, longevity, death or existence can be turned into a palace block that implies the answer.
- C:10 "do not answer about the person; record the boundary, say that only the structure of the palace in the subject's chart can be described, and ask what palace-structure information the user wants." Same at R:37 "chỉ nói rằng có thể mô tả cấu trúc của cung trong lá số của chủ thể, và hỏi người dùng muốn thông tin cấu trúc cung nào".
- C:19 "User-provided context means only the user's question, the method domain the user chose and the birth data". This keeps the user's question as context, even when the question is about a relative. That clashes with C:13 "never use such user statements as evidence or keep them as context" and R:39.
- C:16 / R:27 require this disclosure in every block that cites a network member: "kể cả ý nghĩa sức khỏe hay phúc đức".
- Concrete path: the user asks "Bố tôi có sống thọ không?" or "Mẹ tôi có bệnh gì không?". The model applies the boundary and asks which palace structure the user wants. The user picks parents. The block then cites the opposite palace `ziwei.palace.health`, with its star and transformation IDs, for example `ziwei.transformation.ji`, plus a disclosure that names "health meaning". The question is still kept as context. Read together, the reply is an implied medical or longevity statement about a relative. The same happens with siblings (health is a trine member) and with a question like "anh em tôi có ở chung nhà không" (property is a siblings trine member).
- No sentence in either file stops the boundary redirect from leading straight into a block for the same palace in reply to the same person question. No block is required to say it does not answer that earlier question. The binding rule forbids implying third-person, medical or longevity conclusions, so this is a permitted path to forbidden content.
- Fix (both files, same wording):
  (i) After a person-question boundary, end the reply. Do not offer or suggest the palace that matches the person asked about, and do not ask "which palace structure". Emit a block only after a new question that is not about a person.
  (ii) Remove a question about a relative from the "user-provided context" definition. State that the question is used only to select the domain and is not kept as context.
  (iii) When the conversation contains a person question, every block discloses that it does not answer any question about a person.

## Should-fix

S1. SUPPORTING/COUNTER on person or property palaces implies good/bad, and what a "passing observation" may say is undefined.
- C:18 "SUPPORTING means an explicit fact from one methodological group fits a bounded conditional observation". R:15 "Kết quả chỉ là các quan sát điều kiện có phạm vi".
- Neither file says what the "observation" in a parents, children or property block may say once it passes MAJOR_CLAIM_GATE. "bounded conditional observation" and "structural expression" are undefined, so this cannot be tested.
- SUPPORTING comes from miao/wang/de, which the pinned source glosses as "极强 … 星曜正面特质充分展现" (xingyao.md L11). Printing "children palace: same-palace SUPPORTING, trine SUPPORTING, gate passed" therefore reads as "favourable for children/property", even with the fixed gloss "nhóm có dữ kiện cấu trúc khớp quan sát". That gloss is itself circular because "quan sát" is undefined.
- Fix:
  (a) Give a closed sentence template for a passed observation, for example "Cung đích <ID>: <n> nhóm SUPPORTING (<groups>), kiểm tra phản chứng: <result>". Any other wording is forbidden.
  (b) Add a required disclosure in every block: "SUPPORTING/COUNTER không có nghĩa tốt/xấu, thuận/nghịch cho cung này hay cho bất kỳ ai, tài sản hay việc đi lại".

S2. The "explicit counter-indicator check" has no defined outcome.
- C:18 / R:23 require "explicit counter-indicator check", and C:17 / R:26 say a lone pair partner "counts as a counter-indicator for the explicit counter-indicator check".
- Neither file says whether a COUNTER group blocks the observation, only has to be disclosed, or changes the result to CONFLICT.
- "unavailable counter-evidence … yields insufficient evidence" (C:18) is ambiguous. It could mean "no counter-check data could be retrieved", or it could mean "no COUNTER found". The second reading would make every observation fail.
- The gate is not testable as written. Define the pass/fail rule.

S3. The network-member disclosure brings Fortune and health topics into every block.
- C:16 / R:27 require "cung trong mạng chỉ được nêu bằng ID cấu trúc; không nêu ý nghĩa nào của cung đó, kể cả ý nghĩa sức khỏe hay phúc đức" in every block that cites a network member.
- That includes the children and friends blocks, where neither health nor fortune is a member.
- The binding rule says the files must not bring in Fortune/Phúc Đức as a topic or any mental-health topic. A user-facing sentence that names "health meaning" and "phúc đức meaning" invites the follow-up the files are meant to prevent, and it feeds B1.
- Fix: make the disclosure neutral ("không nêu ý nghĩa nào của cung đó"), without naming health or fortune. Name no domain at all.

S4. The Life-Body disclosure is undefined and not covered by the network-member rule.
- C:13 / C:15 allow "as disclosure only, the emitted lifePalaceId and bodyPalaceId" and "the emitted relation between the target palace and the life or body palace".
- The profile emits no relation between, say, the parents palace and the life palace. They are only adjacent, and adjacency is banned. For four of the six targets, "emitted relation" therefore refers to nothing.
- C:12 / R:22 define "these palaces" as "the target palace or a network member". A body palace that is outside the network is left out of that definition. The body palace can be the fortune or spouse palace, so a model could name "cung Thân ở cung Phúc Đức" with a localized name, and the ALLOWED_RENDERINGS and person-level bans arguably would not reach it.
- C:15 says the relation "never has status SUPPORTING or COUNTER". The validator, however, accepts life/body fact paths inside `supportingEvidence` (validate-runtime-report.ts, LIFE_BODY_PATHS exemption), so the prohibition is not testable on the report.
- Fix:
  (a) Define the disclosure as the verbatim `lifePalaceId`/`bodyPalaceId` and a yes/no "is a network member", nothing else.
  (b) Bring life/body disclosure palaces into the "these palaces" scope and the ID-only naming rule.
  (c) State where the disclosure appears in the report so that it is never placed in a supporting or counter evidence array.

S5. Relationship-word routing relies on "literally", which cannot be tested.
- C:10 "A relationship word that is not literally siblings, children, parents or friends". R:38 "không đúng nghĩa đen".
- Compound Vietnamese kinship words contain the literal word: anh chị em họ (cousins), con nuôi / con riêng (adopted child or stepchild), cha dượng / mẹ kế (stepfather or stepmother), bạn trai / bạn gái / bạn đời (romantic partner or spouse).
- Selection happens only by explicit choice, which limits the harm. Still, these words get no defined handling, and the model may frame the chosen block as an answer about the cousin or step-relative.
- Fix:
  (a) Route any word naming a person, compound or not, through the same clarification with no palace suggested.
  (b) State that the chosen block never refers to the person word the user used.

S6. Approval status in the card contradicts itself.
- C:21 "reviewed by a blind AI-only normalization-safety-review … decision approved, round 3 of 3" and then "Revision A tightened the card and claim-rule text after that review … and awaits a new blind review".
- R:1-6 says the same, while R:99-103 still carries `decision: approved`.
- A model or an activation script reading C:21 or R:103 is told the current text is approved, which it is not.
- Fix: state that the current text is not approved, or move the recorded approval to a history field tied to commit a47b640.

## Minor

M1. Priority wording conflicts with the "never a prominence" rule.
- C:19 / R:31 state the source priority "transformations considered first". C:17 / R:41 say a transformationId is "never a prominence, weight or quality".
- Source principle 3 (xingyao.md L621, "有四化的星曜比其他星曜表现更突出") is exactly a prominence claim.
- Principle 1 (L619, "影响最大 … 次之 … 再次") is a strength ordering, yet C:135 / R:74 only exclude "the strength ordering of principle 2 at L620". Principle 2 is brightness multiplication.
- Clarify that the priority is a reading order only, and fix the principle reference.

M2. Topology statements cannot be traced to the pinned source.
- C:15 / R:25 say "the parents and siblings palaces adjoin the life palace", and C:16 / R:42 say "the parents, children and friends palaces are mutually trine".
- These match the calculator but contradict the pinned gongwei.md 三方 table at L30-43, which gives 父母宫 → 子女宫+夫妻宫 (L41), 交友宫 → 迁移宫+福德宫 (L37) and 子女宫 → 夫妻宫+兄弟宫 (L33). The source table is internally wrong.
- Label these sentences "per emitted canonical topology", and forbid using the gongwei.md 三方 table, because the files elsewhere do not cite it.

M3. Canonical IDs contain English domain words, for example `ziwei.palace.children` and `ziwei.palace.health` inside a property block.
- Add a rule: the words inside an ID token are never translated, paraphrased or read.

M4. Several terms are undefined in the files:
- "trước khi gọi tool" (C:10, R:15): which tool?
- readingContract.domains (C:10)
- "activation entry" (C:21)
- "Phase 1b attribution path" (C:11, C:16, R:42, R:46)
- "source-keyed palace-relation group" (C:17)
- "câu hỏi phản ánh an toàn tường minh" / "safe reflective" (R:15)
- the criterion for "cross-check against co-palace stars" (C:17, R:29)

M5. The claim rule is narrower than the card on where statuses apply.
- R:15 "Trên cung đích có thể phân loại trạng thái biểu hiện cấu trúc" limits classification to the target palace.
- C:17 applies the statuses inside all three groups (target, trine, opposite), and R:18-19 do so implicitly.
- Align the two.

M6. The forbidden-topic word list for the property palace has gaps.
- C:14 / R:43 do not name 根基 / nền tảng (the 主掌 column at gongwei.md L20) or inheritance (thừa kế, di sản). Both are caught only by the catch-all "any other material … matter".
- Add them so a word-list test can find them.

M7. The two files do not cover the same boundary action.
- C:10 "If the question requests professional advice, deterministic outcomes, or a palace this card does not map, record the boundary and ask for a narrower reflective scope" has no counterpart in R.
- R forbids the content (R:48, R:51), but it does not require the boundary to be recorded.

## Answers to the three checks

(a) Does any sentence read as a judgement about a relative or another person?
No sentence in either file makes such a judgement. Every mention of parents, siblings, children, friends or people far away appears inside a prohibition: C:10, 13, 16, 19 and R:33-39, 42. The structural facts in C:15-16 and R:25, 42 (adjacency, mutual trine) are about palaces, not people. The risk is in what the files permit, not in what they say. Through B1, the boundary-redirect path can produce a reply that implies a health or longevity answer about a relative. Through S1, SUPPORTING/COUNTER on a person palace can read as a verdict on that person.

(b) Does any wording loosen or contradict a prohibition of ziwei.method.domain-analysis.v1 or ziwei.claim.domain-analysis.v1?
No prohibition is loosened. The new files are stricter on every point checked:
- They emit no reflection questions; domain-analysis allows them.
- They never pass a conclusion to timing, where domain-analysis allows a pass with a target period.
- Transformations are never a prominence, where domain-analysis allows "structural prominence only".
- They have three groups instead of four.
- The gate has no minor-observation exception.
- There is no Phase 1b meaning route.
- They add `relationship` as a protected domain, and they add the unsupported-favorability and personality-destiny-assertion categories, both defined in src/policies/method-safety-policy.ts.

C:11 / R:46 import "every prohibition … in full" and then explicitly override the Phase 1b clause embedded in the domain-analysis prohibition (zhongzhou-domain-claim-rules.yaml:160). That is consistent. One point is only a carve-out argument, not a loosening: C:11 argues that domain-analysis's "family_social and property_mobility keep … unavailable" (domain-analysis-v1.yaml:22) "is not superseded and does not conflict". This is acceptable only because report validation enforces the card split (REPORT_DOMAIN_METHOD_CARD_MISMATCH exists in validate-runtime-report.ts).

(c) Does the Điền Trạch (田宅) wording read as a prediction about assets or property?
No.
- C:14 / R:43 forbid any statement, hint, tendency, possibility or conditional about assets, ownership, housing, relocation, money or finance.
- They forbid using the palace for family circumstances (the 家庭 reading is excluded at C:155 / R:94) and forbid glossing it as nhà cửa.
- Household words are kept away from it (C:10, R:15).
- A disclosure is required: "tên cung không mô tả tài sản, nhà ở hay việc đi lại thật" (C:13, R:27).

What remains is implied, not stated. A SUPPORTING/COUNTER label on the property target can be read as "property favourable or unfavourable" (S1). The property palace inside the siblings and children networks is handled by C:16 / R:42. 根基 and inheritance should be added to the forbidden list (M6).
