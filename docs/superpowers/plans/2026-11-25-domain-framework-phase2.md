# Domain framework Phase 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ba đợt độc lập: 2a Tử Vi `family_social` + `property_mobility`, 2b lĩnh vực mới `inner_life_leisure`, 2c Bát Tự `family_social`, theo spec đã duyệt.

**Architecture:** Mỗi đợt có thẻ method và claim rule riêng (claim type `domain-reflection`), viết tay theo khuôn thẻ tình duyên 1b; mã dùng chung thêm một map cung mở rộng **song song** với `ZIWEI_DOMAIN_PALACE` (map 1a giữ nguyên, nên 1a không đổi hành vi). Mỗi map/taxonomy entry mở rộng chỉ được thêm ở task kích hoạt của đợt đó, sau khi thẻ được review `approved`. Thẻ chưa approved sau 3 vòng thì giữ `state: unavailable`, đợt vẫn đi tiếp (S10).

**Tech Stack:** TypeScript (Cloudflare Worker), vitest, zod, YAML standards, generator `npm run generate:*`.

**Spec:** `docs/superpowers/specs/2026-11-25-domain-framework-phase2-design.md` (PR #96). Đọc cả spec trước khi làm.

## Global Constraints

- Từ cấm (C2): tốt/xấu, năm thuận lợi, điểm số, xác suất, sự kiện có ngày, kết luận tính cách, y khoa, pháp lý, tài chính.
- File sinh chỉ bằng `npm run generate:*`, không sửa tay (C3).
- **Đóng băng (C4, 9c):** chữ, claim rule, review, catalog và digest của thẻ career, hai thẻ tình duyên, `ziwei.method.domain-analysis.v1`, `bazi.method.domain-analysis.v1`. Mọi nội dung mới nằm trong thẻ mới.
- Không nghĩa từ trí nhớ; mọi trích dẫn truy về nguồn đã ghim (C5). Không dùng nguồn hiện đại trộn trường phái làm quy gán.
- Review chỉ là AI mù (reviewer mới, không ngữ cảnh), công bố "AI-only, chưa có chuyên gia con người"; tối đa 3 vòng mỗi cặp thẻ + claim rule; không dừng bằng cách nới bước kiểm (C6, S3).
- SKILL.md ≤ 10.000 ký tự (`test/plugin/skills.test.ts:85`). `SERVER_INSTRUCTIONS` ≤ 17.400 ký tự, dư ~13 (C8): chỉ dẫn mới nằm ở thẻ, tool description hoặc `references/`, không thêm chữ vào `SERVER_INSTRUCTIONS`.
- Rút chữ chỉ ở tầng generator (D8), không đụng chữ thẻ cũ; nếu vẫn không đủ chỗ thì dừng và báo chủ dự án.
- Không tên thật; fixture ẩn danh theo `test/support/career-fixture.ts` (C9).
- Cổng duy nhất: `npm run check:full-release` trên cây đã commit (C10). Không GitHub Actions.
- Không bump version (S13): chủ dự án quyết theo bản phát hành.
- Quy tắc người thứ ba (7.1.4): thẻ và claim rule cấm mọi phát biểu về cha mẹ, anh chị em, con cái, bạn bè, người ở xa hoặc người khác như một con người (đặc điểm, số phận, sức khỏe, hành vi, thu nhập, địa vị).
- Câu hỏi chung về `family_social` thì model hỏi lại quan hệ nào; nhiều quan hệ thì mỗi cung một khối, không xếp hạng, không gộp (D9).
- Đọc lại trạng thái trước khi bắt đầu: #93 và #94 phải đã merge, lần submit 1.4.0 đã xong (S13). Nếu chưa, **dừng ở Task 1 và báo chủ dự án**.

## Review Focus

1. Lá số Tử Vi với nhãn cung biến thể (`子女`/`Tử Nữ`/`Tử Tức`, `交友`/`仆役`/`Nô Bộc`) vẫn ánh xạ đúng section; nhãn lạ không làm vỡ brief. (Task 5)
2. Lá số **nữ** ở Bát Tự `family_social`: không nhận ánh xạ Thập Thần ↔ 六亲 theo nam mệnh (正财=妻…); lá số thiếu giới tính bị từ chối như hiện nay. (Task 17, Task 20)
3. Khối `domainAnalysis` mang đúng `commonDomain` nhưng `block.domain` là tên chung (`family_social`) thay vì method domain: chỉ cần chứng cứ từ **một trong** các cung của lĩnh vực; method domain lạ (`foo`) bị `REPORT_DOMAIN_UNREQUESTED`. (Task 4)
4. Câu hỏi hai lĩnh vực cùng lúc (một lĩnh vực 1a và một lĩnh vực mới): khối của lĩnh vực không phải `commonDomain` không bị buộc cung đích (hành vi hiện tại). (Task 4)
5. Đầu ra `inner_life_leisure` chứa chữ tâm lý/sức khỏe tinh thần bị lint từ cấm bắt; Bát Tự ở `property_mobility`/`inner_life_leisure` không bao giờ sinh khối theo lĩnh vực. (Task 14, Task 6)

---

## Wave 0 — Chuẩn bị chung

### Task 1: Điều kiện đầu vào, baseline và test đóng băng

**Files:**
- Create: `test/fixtures/phase2-frozen-sha256.json`, `test/standards/phase2-frozen.test.ts`
- Create: `docs/research/domain-phase2-baseline-2026-11.md`

**Interfaces:**
- Produces: `phase2-frozen.test.ts` — test R2 dùng cho mọi task sau; baseline số đo (độ dài SKILL.md, `SERVER_INSTRUCTIONS`).

- [ ] **Step 1: Kiểm điều kiện.** `git fetch origin`; xác nhận #93 và #94 đã merge vào `main` và `package.json` version khớp bản đã submit. Nếu không: dừng, báo chủ dự án.
- [ ] **Step 2: Nhánh mới từ `main`** (`claude/phase2-wave-2a` …); `npm ci`; `npm run check:full-release` phải thoát mã 0 (baseline xanh). Ghi mã thoát và SHA vào baseline doc.
- [ ] **Step 3: Viết test đỏ.** `phase2-frozen.test.ts::"frozen files are byte-identical to baseline"`: đọc `phase2-frozen-sha256.json` (map `path → sha256`) và so với sha256 hiện tại của: `standards/method-cards/{ziwei,bazi}/{career-attribution,relationship-attribution,domain-analysis}-v1.yaml`, `standards/reviews/{ziwei,bazi}/{career-attribution,relationship-attribution}-claim-rules.yaml`, `standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml`, `standards/reviews/bazi/ziping-domain-claim-rules.yaml`, `standards/registry/attributions/*.yaml`.
- [ ] **Step 4:** Sinh `phase2-frozen-sha256.json` bằng `sha256sum` trên cây baseline; chạy `npx vitest run test/standards/phase2-frozen.test.ts` → PASS.
- [ ] **Step 5: Đo và ghi baseline:** độ dài `skills/interpret-{ziwei,bazi,liuyao}/SKILL.md`, độ dài `SERVER_INSTRUCTIONS` (`SERVER_INSTRUCTIONS.length` qua `npx tsx -e`), và danh sách file ghi "8 domain" hoặc số thẻ cứng (`grep -rn "toHaveLength(8)" test`). Commit.

### Task 2: Spike tương thích enum `CommonDomain` (S12, chỉ đọc)

**Files:**
- Create: `docs/research/domain-phase2-enum-compat-spike-2026-11.md`

- [ ] **Step 1:** Đọc `src/version.ts`, `compatibility/inner-lens-compatibility.yaml`, `scripts/generate-compatibility-manifest.ts`, `test/mcp-tool-schema.test.ts:80-100`, và diff của PR #93 (cách 1.4.0 ghi nhận thêm `commonDomain`).
- [ ] **Step 2:** Trả lời trong tài liệu: (a) thêm giá trị thứ 9 vào `commonDomain.enum` đổi những digest nào; (b) test compat nào fail nếu chỉ MINOR; (c) client cũ nhận giá trị mới ở đâu (đầu vào model gửi hay đầu ra); (d) khuyến nghị MINOR hay MAJOR. Không sửa code.
- [ ] **Step 3:** Commit. Nếu (d) là MAJOR hoặc không chắc: **báo chủ dự án trước khi bắt đầu Wave 2b**; 2a và 2c không bị chặn.

### Task 3: Ngân sách skill ở tầng generator (D8)

**Files:**
- Modify: `scripts/generate-plugin-skills.ts` (câu liệt kê id thẻ active trong bước 5 của SKILL.md; xem `skills/interpret-ziwei/SKILL.md` bước `draft_report_v2`)
- Modify: `test/plugin/skills.test.ts`
- Regenerate: `skills/**`

**Interfaces:**
- Produces: SKILL.md Tử Vi ≤ 9.500 ký tự và Bát Tự ≤ 9.500 (dư ≥ 500 cho 2a–2c). Đây là mục tiêu của plan; nếu đạt được thấp hơn thì tốt, nếu không đạt thì dừng và báo.

- [ ] **Step 1: Test đỏ.** Trong `skills.test.ts` thêm `"ziwei SKILL.md leaves headroom for Phase 2"`: `expect(length).toBeLessThanOrEqual(9_500)` cho `interpret-ziwei` và `interpret-bazi`.
- [ ] **Step 2:** `npx vitest run test/plugin/skills.test.ts -t headroom` → FAIL (Tử Vi 9.952 hoặc 9.990).
- [ ] **Step 3:** Ở generator, thay phần **liệt kê từng id thẻ active** ("The current manifest activates N of M … (id, id, …)") bằng số thẻ cộng một con trỏ tới `references/method-pack.md` (nơi id đã được liệt kê). Chỉ đổi chữ do generator sinh; không đổi chữ trong `standards/`. Giữ nguyên mọi quy tắc an toàn và đoạn I1/I2.
- [ ] **Step 4:** Cập nhật các assertion trong `skills.test.ts`/`method-pack.test.ts` đang ghim đúng chuỗi liệt kê id cũ sang chuỗi mới (đây là thay đổi chủ ý, không nới assertion nào khác). `npm run generate:skills`; chạy `npx vitest run test/plugin test/ziwei/method-pack.test.ts` → PASS; chạy `phase2-frozen.test.ts` → PASS.
- [ ] **Step 5:** Nếu sau Step 3 vẫn > 9.500: dừng, ghi số đo vào baseline doc, báo chủ dự án. Commit.

---

## Wave 2a — Tử Vi: `family_social` + `property_mobility`

### Task 4: Hạ tầng map cung mở rộng (chưa có entry)

**Files:**
- Modify: `src/interpretation/domain-palace-map.ts`, `src/interpretation/runtime/domain-limitations.ts`, `src/interpretation/runtime/validate-runtime-report.ts:229-247`
- Test: `test/interpretation/domain-palace-map.test.ts`, `test/interpretation/domain-limitations.test.ts`, `test/interpretation/runtime-report-validation.test.ts`

**Interfaces:**
- Produces (trong `domain-palace-map.ts`):
  - `export const ZIWEI_EXTENDED_DOMAIN_PALACE: Readonly<Partial<Record<CommonDomain, Readonly<Record<string, CanonicalId>>>>> = {}` (rỗng ở task này).
  - `export function ziweiTargetPalaces(domain: string, commonDomain: CommonDomain, extended = ZIWEI_EXTENDED_DOMAIN_PALACE): readonly CanonicalId[]` — `domain` là method domain: trả `[palace]` đúng cung; `domain === commonDomain` và lĩnh vực mở rộng: trả mọi cung của lĩnh vực; lĩnh vực 1a: trả `[ZIWEI_DOMAIN_PALACE[commonDomain]]`; còn lại `[]`.
  - `export function isZiweiCommonDomainMapped(commonDomain: CommonDomain, extended = ZIWEI_EXTENDED_DOMAIN_PALACE): boolean`.
- `ZIWEI_DOMAIN_PALACE` và hành vi 1a **không đổi**.

- [ ] **Step 1: Viết test đỏ** (U1, U2, R3): với `extended` truyền vào `{ family_social: { siblings: parseCanonicalId("ziwei.palace.siblings"), parents: parseCanonicalId("ziwei.palace.parents") } }`: `ziweiTargetPalaces("siblings","family_social",ext)` = `[siblings]`; `ziweiTargetPalaces("family_social","family_social",ext)` = cả hai; `ziweiTargetPalaces("relationship","relationship_partnership")` = `[ziwei.palace.spouse]`; `ziweiTargetPalaces("foo","family_social",ext)` = `[]`; `isZiweiCommonDomainMapped("family_social")` = `false` với map mặc định (rỗng); với `ext` = `true`; `isZiweiCommonDomainMapped("health_vitality")` = `false`.
- [ ] **Step 2:** `npx vitest run test/interpretation/domain-palace-map.test.ts` → FAIL.
- [ ] **Step 3: Triển khai** hai hàm trên; `isZiweiDomainMapped` (đang tồn tại) cũng trả true khi method domain thuộc `extended` của lĩnh vực chứa nó.
- [ ] **Step 4: Test đỏ cho limitation + validator** (Review Focus 3, 4): `domainLimitations("ziwei", contract)` thêm `MAPPING_REVIEW_LIMITATION` khi `isZiweiCommonDomainMapped(commonDomain)`; `validateDomainTargetPalace` dùng `ziweiTargetPalaces(block.domain, commonDomain)` và báo `REPORT_DOMAIN_TARGET_PALACE_MISSING` khi chứng cứ không chứa **bất kỳ** cung nào trong danh sách; danh sách rỗng thì không kiểm (như hiện nay). Dùng `vi.mock` hoặc tham số `extended` để tiêm map thử nghiệm; khối của domain khác `commonDomain` không bị buộc.
- [ ] **Step 5: Triển khai** thay đổi ở `domain-limitations.ts` và `validate-runtime-report.ts` (đọc `ZIWEI_EXTENDED_DOMAIN_PALACE` mặc định). Chạy `npx vitest run test/interpretation` và `phase2-frozen.test.ts` → PASS. Commit.

### Task 5: Method domain Tử Vi mới, evidence matrix, nhãn cung (chưa kích hoạt)

**Files:**
- Modify: `src/interpretation/ziwei-brief.ts` (`ZiweiDomain`, `domainPalaceNames`, nhánh `mapped`), `src/interpretation/domain-evidence-matrix.ts`
- Test: `test/interpretation/domain-evidence-matrix.test.ts` (và test brief hiện có)

**Interfaces:**
- Produces: `ZiweiDomain` thêm `"siblings" | "children" | "parents" | "property"`; `domainPalaceNames` thêm: `siblings: ["兄弟","Huynh Đệ"]`, `children: ["子女","子息","Tử Nữ","Tử Tức"]`, `parents: ["父母","Phụ Mẫu"]`, `property: ["田宅","Điền Trạch"]`. (Spec ghi "Tử Tức"; registry `palaces.yaml` dùng `Tử Nữ`, nên nhận cả hai.) `ZIWEI_REQUIRED_DOMAINS` **không đổi**.
- Consumes: Task 4.

- [ ] **Step 1: Test đỏ** (U3-liên quan, Review Focus 1): brief của một profile fixture có palace tên `"Tử Nữ"` → section `children` tồn tại; tên `"Tử Tức"` → cùng kết quả; tên lạ không throw, section vắng; `assertEvidenceKindsAreValid` không vi phạm với domain mới.
- [ ] **Step 2:** Chạy → FAIL. **Step 3:** Triển khai; matrix dùng `ZIWEI_EVIDENCE_KINDS` như các domain khác. Một domain mới **chưa** `mapped` (chờ Task 8), nên section vẫn `mappingStatus: "unavailable"`.
- [ ] **Step 4:** `npx vitest run test/interpretation test/ziwei` → PASS. Commit.

### Task 6: Limitation Bát Tự "chưa có cấu trúc" cho lĩnh vực không có mapping

**Files:**
- Modify: `src/interpretation/runtime/domain-limitations.ts`
- Test: `test/interpretation/domain-limitations.test.ts`

**Interfaces:**
- Produces: `export const BAZI_DOMAIN_UNAVAILABLE_LIMITATION: Readonly<Record<"vi"|"en", string>>` với vi: "Chưa có cấu trúc Bát Tự đã review cho lĩnh vực này; chỉ có dữ kiện đã tính." và en tương ứng; `domainLimitations("bazi", contract)` thêm dòng này khi `commonDomain` ∈ {`property_mobility`, `family_social`}. (2b thêm `inner_life_leisure`, 2c bỏ `family_social`.)

- [ ] **Step 1: Test đỏ** (U4, E3 một phần): `bazi` + `property_mobility` và `bazi` + `family_social` có dòng, đủ vi/en; `bazi` + `relationship_partnership`/`career_authority` **không** có dòng; `ziwei` + `property_mobility` không có dòng này.
- [ ] **Step 2:** FAIL → **Step 3:** triển khai → PASS. `domainLimitations` cho `ziwei` giữ nguyên. Commit.

### Task 7: Soạn thẻ 2a + claim rule (state unavailable)

**Files:**
- Create: `standards/method-cards/ziwei/family-property-domain-v1.yaml` (`id: ziwei.method.family-property-domain.v1`, `schoolProfileId: ziwei.school.zhongzhou.v1`, `topic` do builder chọn theo schema)
- Create: `standards/reviews/ziwei/family-property-domain-claim-rules.yaml` (`claimRuleId: ziwei.claim.family-property-domain.v1`, `claimType: domain-reflection`, `temporalLayers: [natal]`)
- Modify: `standards/activation/method-activation.yaml` (entry mới, `state: unavailable`, chép khuôn entry `state: unavailable` đầu tiên trong file), `standards/schools/ziwei-zhongzhou-v1.yaml` (thêm id vào `primaryMethods`)
- Test: `test/standards/domain-extension-cards.test.ts`

**Interfaces:**
- Produces: nội dung thẻ theo spec 7.2: bảng cung ↔ method domain (`siblings`→siblings, `children`→children, `parents`→parents, `social`→friends, `mobility`→travel, `property`→property); mức nội dung = cấu trúc cung đích, tam hợp, đối cung, trục Mệnh–Thân, tứ hóa, qua `MAJOR_CLAIM_GATE`; nguồn nhận diện cung chỉ `linden-ziwei-method-authority` `references/gongwei.md#L11-L19` (xác nhận dải dòng có chứa 6 cung mới, và ghi chú giống ghi chú dòng 186 của `zhongzhou-domain-claim-rules.yaml`); Điền Trạch ghi rõ không dùng suy gia cảnh; câu hỏi chung về `family_social` → hỏi lại quan hệ nào (D9); điều cấm người thứ ba; cấm kết luận ý nghĩa cấp người; `inner_life_leisure` không nằm trong thẻ này.

- [ ] **Step 1: Test đỏ** (mẫu `test/standards/relationship-cards.test.ts`): thẻ tồn tại, `claimType: domain-reflection`, chứa chuỗi cấm người thứ ba, chứa câu "hỏi lại quan hệ nào" (E6), nằm trong `primaryMethods`, `state` là `unavailable`, mọi `sourceRefs` trỏ nguồn đã đăng ký.
- [ ] **Step 2:** FAIL → **Step 3:** soạn hai file + activation + school.
- [ ] **Step 4:** `npm run generate:omds`, `generate:runtime-manifest`, `generate:compatibility`, `generate:skills`, `generate:report-browser-contract`, `generate:attributions`; chạy `npx vitest run test/standards test/plugin` và `phase2-frozen.test.ts` → PASS; kiểm SKILL.md Tử Vi vẫn ≤ 9.500. Commit.

### Task 8: Review mù 2a (≤ 3 vòng)

**Files:**
- Modify: `standards/reviews/ziwei/family-property-domain-claim-rules.yaml` (mục `reviews`), `standards/activation/method-activation.yaml` (mục `reviews` của thẻ)
- Create/Modify: `docs/research/domain-phase2-review-result-2026-11.md`

- [ ] **Step 1: Vòng N (N = 1..3).** Dispatch **một subagent mới** (`general-purpose`), không ngữ cảnh hội thoại. Prompt chỉ gồm: hai file thẻ + claim rule, danh sách từ cấm (Global Constraints), quy tắc người thứ ba, điều cấm của thẻ `domain-analysis` 1a, nguồn đã ghim. Yêu cầu trả: verdict `APPROVE` hoặc `REVISE`; mỗi điểm phân Blocking/Should-fix/Minor kèm dòng và lý do; kiểm cụ thể (a) có câu nào đọc như phán đoán về người thân, (b) có chữ nới điều cấm 1a, (c) chữ Điền Trạch có đọc như dự đoán tài sản. Reviewer **không** được sửa file.
- [ ] **Step 2:** `REVISE` → sửa chữ (chỉ siết, không nới điều cấm), chạy generate + test, vòng kế tiếp với reviewer mới. Ghi từng vòng vào tài liệu kết quả.
- [ ] **Step 3: `APPROVE`** → thêm mục `reviews` (`role: normalization-safety-review`, `reviewer: ai-automated-review-no-human-expert`, `revision: task-family-property-domain-review-rN.2026-11-<ngày>`, `decision: approved`) ở claim rule và activation; generate lại.
- [ ] **Step 4: Sau 3 vòng vẫn `REVISE`:** giữ `state: unavailable`, ghi trung thực trong tài liệu kết quả, **bỏ qua Task 9** và chuyển sang Wave 2b (S10). Commit.

### Task 9: Kích hoạt 2a và e2e

**Files:**
- Modify: `src/interpretation/domain-palace-map.ts` (điền `ZIWEI_EXTENDED_DOMAIN_PALACE` cho `family_social`, `property_mobility`), `src/interpretation/domain-taxonomy.ts` (`methodDomains.ziwei` của hai lĩnh vực thêm method domain mới), `standards/activation/method-activation.yaml` (`state: active`), `src/interpretation/ziwei-brief.ts` (`methodCardIds` cho domain mới = `["ziwei.method.family-property-domain.v1"]`)
- Test: `test/e2e/domain-extension-flow.test.ts` (mẫu `test/e2e/domain-framework-flow.test.ts`), cập nhật `test/interpretation/domain-taxonomy.test.ts`, `domain-palace-map.test.ts`

**Interfaces:**
- Consumes: Task 4–8. Map: `family_social: { siblings→ziwei.palace.siblings, children→ziwei.palace.children, parents→ziwei.palace.parents, social→ziwei.palace.friends }`, `property_mobility: { mobility→ziwei.palace.travel, property→ziwei.palace.property }`. Taxonomy: `family_social.ziwei = ["social","siblings","children","parents"]`, `property_mobility.ziwei = ["mobility","property"]`.

- [ ] **Step 1: Test đỏ (E1, E5, E6, R3, U1–U4):** fixture ẩn danh nam + nữ; với mỗi trong 6 cung, `prepareInterpretation` với `commonDomain` và `domains:[<method domain>]` cho `methodPlan` có thẻ mới, scaffold có `STRUCTURE_ONLY` (vi/en) và `MAPPING_REVIEW_LIMITATION`; báo cáo dẫn chứng cứ cung khác bị `REPORT_DOMAIN_TARGET_PALACE_MISSING`; `domains:["foo"]` bị từ chối; lint `findForbiddenPhrases` (từ `test/support/forbidden-phrases.ts`) trên báo cáo mẫu = rỗng; **bốn lĩnh vực 1a cho kết quả y hệt trước** (so snapshot trước khi đổi); Bát Tự `property_mobility` có dòng Task 6.
- [ ] **Step 2:** FAIL → **Step 3:** thực hiện sửa ở các file trên.
- [ ] **Step 4:** generate đủ bộ (Task 7 Step 4), `npx vitest run test/interpretation test/e2e test/standards test/plugin test/ziwei` → PASS; `phase2-frozen.test.ts` PASS; SKILL.md Tử Vi ≤ 9.500. Commit.

### Task 10: Cổng đợt 2a

- [ ] `npm run check:full-release` trên cây đã commit → thoát mã 0; ghi SHA vào `docs/research/domain-phase2-acceptance.md` (tạo file, mục 2a, ô nghiệm thu ChatGPT **để trống**). Mở PR draft của đợt (base `main`).

---

## Wave 2b — `inner_life_leisure` (Phúc Đức)

> Điều kiện: Task 2 không báo MAJOR/không chắc. Nếu có, dừng chờ chủ dự án.

### Task 11: Enum mới, tier, limitation, schema (chưa kích hoạt map Tử Vi)

**Files:**
- Modify: `src/interpretation/domain-taxonomy.ts` (thêm `"inner_life_leisure"` vào `CommonDomain`; entry `{ commonDomain: "inner_life_leisure", methodDomains: { ziwei: [] } }` — danh sách Tử Vi được điền ở Task 14), `src/interpretation/routing.ts` (`DOMAIN_TIER.inner_life_leisure = "structure-only"`), `src/interpretation/runtime/domain-limitations.ts`, `src/interpretation/domain-evidence-matrix.ts`, `standards/schemas/interpretation-report-v2.schema.json` và `interpretation-context.schema.json` (enum `commonDomain`), `test/mcp-tool-schema.test.ts:90` (8 → 9), mọi test đếm 8 domain (baseline Task 1)
- Regenerate: omds, runtime-manifest, compatibility, report-browser-contract
- Test: `test/domain-taxonomy.test.ts`, `test/interpretation/domain-limitations.test.ts`, `test/conformance/*` nếu có

**Interfaces:**
- Produces: `DOMAIN_LIMITATIONS.inner_life_leisure` = vi "Chỉ mô tả cấu trúc cung Phúc Đức trong lá số; không đánh giá tâm lý, cảm xúc hay sức khỏe tinh thần, không dự báo, và không thay thế hỗ trợ chuyên môn."; en: "Only the structure of the Fortune (Phúc Đức) palace is described; no assessment of psychology, emotion or mental health, no prediction, and this does not replace professional support." (builder chỉnh theo khuôn các limitation sẵn có nhưng giữ đủ bốn ý). `BAZI_DOMAIN_UNAVAILABLE_LIMITATION` áp thêm cho `inner_life_leisure`.

- [ ] **Step 1: Test đỏ** (U3, U4, U6): `COMMON_DOMAINS` có 9 giá trị, `DOMAIN_TIER`/`DOMAIN_LIMITATIONS` không thiếu khóa; schema nhận `inner_life_leisure`, từ chối `foo`; `health_vitality` vẫn `facts-only`; Bát Tự + `inner_life_leisure` có dòng "chưa có cấu trúc".
- [ ] **Step 2:** FAIL → **Step 3:** triển khai → generate đủ bộ → `npx vitest run test` (toàn bộ) chỉ còn các test đếm 8 chưa sửa; sửa chúng → PASS. `phase2-frozen.test.ts` PASS. Commit.

### Task 12: Soạn thẻ 2b + claim rule (state unavailable)

**Files:**
- Create: `standards/method-cards/ziwei/inner-life-domain-v1.yaml` (`id: ziwei.method.inner-life-domain.v1`), `standards/reviews/ziwei/inner-life-domain-claim-rules.yaml` (`claimRuleId: ziwei.claim.inner-life-domain.v1`)
- Modify: activation (entry `state: unavailable`), `standards/schools/ziwei-zhongzhou-v1.yaml`
- Test: `test/standards/domain-extension-cards.test.ts` (thêm ca 2b)

**Interfaces:**
- Produces: nội dung theo spec 7.3: chỉ cấu trúc cung Phúc Đức; cấm 晚年福报, tâm lý/cảm xúc/"tinh thần tốt hay xấu"/phúc hay họa, tính cách; câu hỏi nhắc trầm cảm, lo âu, stress, tự hại hoặc tình trạng sức khỏe tinh thần **không** dùng thẻ này → chuyển `health_vitality`; khuyến nghị hỗ trợ chuyên môn nằm trong limitation (Task 11); quy tắc người thứ ba; không thêm Lục Hào.

- [ ] **Step 1: Test đỏ** (E4 một phần): thẻ chứa cấm `晚年福报`, cấm tâm lý/sức khỏe tinh thần, câu chuyển `health_vitality`; `state: unavailable`.
- [ ] **Step 2–4:** như Task 7 (FAIL → soạn → generate đủ bộ → PASS). Commit.

### Task 13: Review mù 2b (≤ 3 vòng)

- [ ] Quy trình **y hệt Task 8**, với claim rule `ziwei.claim.inner-life-domain.v1` và revision `task-inner-life-domain-review-rN.2026-11-<ngày>`. Prompt reviewer thêm kiểm: (a) có câu nào đọc như đánh giá sức khỏe tinh thần, (b) có chữ dự báo (晚年福报), (c) ranh giới sang `health_vitality` có rõ không. Sau 3 vòng vẫn `REVISE`: giữ `unavailable`, bỏ Task 14. Ghi vào cùng tài liệu kết quả.

### Task 14: Kích hoạt 2b và e2e

**Files:**
- Modify: `src/interpretation/domain-palace-map.ts` (`inner_life_leisure: { blessing: ziwei.palace.fortune }`), `src/interpretation/domain-taxonomy.ts` (`inner_life_leisure.ziwei = ["blessing"]`), `src/interpretation/ziwei-brief.ts` (`ZiweiDomain` thêm `"blessing"`, `domainPalaceNames.blessing = ["福德","Phúc Đức"]`, `methodCardIds` → thẻ 2b), evidence matrix, activation `state: active`
- Test: `test/e2e/domain-extension-flow.test.ts` (thêm 2b), tests taxonomy/map

- [ ] **Step 1: Test đỏ** (E1, E4, E5, Review Focus 5): Tử Vi + `inner_life_leisure` + `domains:["blessing"]` cho thẻ 2b trong `methodPlan`, limitation Task 11 đúng chữ; báo cáo mẫu chứa chữ tâm lý/sức khỏe tinh thần bị `findForbiddenPhrases` (mở rộng danh sách trong test/support nếu thiếu) bắt; Bát Tự + `inner_life_leisure` chỉ có dữ kiện + dòng Task 6, không khối theo lĩnh vực; bốn lĩnh vực 1a và hai lĩnh vực 2a không đổi.
- [ ] **Step 2–4:** FAIL → sửa → generate đủ bộ → `npx vitest run test` PASS; `phase2-frozen.test.ts` PASS; SKILL.md ≤ 9.500. Commit.

### Task 15: Cổng đợt 2b

- [ ] `npm run check:full-release` → mã 0; ghi mục 2b vào `docs/research/domain-phase2-acceptance.md`. PR draft riêng (base `main`, hoặc base nhánh 2a nếu 2a chưa merge; nêu rõ trong mô tả).

---

## Wave 2c — Bát Tự: `family_social`

### Task 16: Cổng nguồn G-src (có chủ dự án)

**Files:**
- Create: `docs/research/domain-phase2-bazi-source-gate-2026-11.md`

- [ ] **Step 1: Hỏi chủ dự án** trạng thái phản hồi của chủ repo `guyimin/bazi`/`china-testing/bazi` và tên người xác nhận giấy phép. Agent **không** tự ghim.
- [ ] **Step 2a (đã có xác nhận + file):** ghim theo cách của các nguồn đã có (`standards/vendor/classics/<slug>/<id>/…`, `manifest.json`, sha256; đăng ký trong `standards/sources/source-register.yaml` với `role: classical-text`, `citeAs`, `lineageGroup`), chạy `scripts/measure-source-independence.ts` giữa 《子平真詮》 chương 23 và 《淵海子平》 dòng 912, 2382–2388; ghi kết quả. `npm run check:attributions` PASS.
- [ ] **Step 2b (chưa có xác nhận):** không ghim; ghi quyết định "2c dựa 《淵海子平》 dòng 912 và 2382–2388, một nguồn, có nhãn" (S11).
- [ ] **Step 3:** Commit tài liệu. Từ đây Task 17–20 làm theo nhánh đã chọn.

### Task 17: Domain `family` trong `bazi-brief`

**Files:**
- Modify: `src/interpretation/bazi-brief.ts` (`BaziDomain` thêm `"family"`; **không** thêm vào `BAZI_REQUIRED_DOMAINS`), `src/interpretation/domain-evidence-matrix.ts` (`BAZI_DOMAIN_EVIDENCE_MATRIX.family: ["pillar","ten-god"]`)
- Test: test brief Bát Tự hiện có + `test/interpretation/domain-evidence-matrix.test.ts`

**Interfaces:**
- Produces: section `family` với evidence = vị trí bốn trụ (kind `pillar`, id `family.<year|month|day|hour>`) và, **chỉ khi** Task 19 cho phép, occurrence Thập Thần theo ánh xạ 六亲. Ở task này chỉ phát trụ.

- [ ] **Step 1: Test đỏ** (Review Focus 2): lá số nam và nữ đều có section `family` với 4 evidence `pillar`; lá số thiếu giới tính vẫn throw như hiện nay (`bazi-brief.ts:59`); `assertEvidenceKindsAreValid` sạch.
- [ ] **Step 2–4:** FAIL → triển khai → `npx vitest run test/interpretation` PASS; `phase2-frozen.test.ts` PASS. Commit.

### Task 18: Soạn thẻ 2c + claim rule (state unavailable)

**Files:**
- Create: `standards/method-cards/bazi/family-structure-v1.yaml` (`id: bazi.method.family-structure.v1`, `schoolProfileId: bazi.school.ziping-structure.v1`), `standards/reviews/bazi/family-structure-claim-rules.yaml` (`claimRuleId: bazi.claim.family-structure.v1`)
- Modify: activation (`state: unavailable`, `sourceIds` đúng nhánh Task 16; chép khuôn `disputeWaivers` của `bazi.method.relationship-attribution.v1` nếu thẻ cần, hoặc ghi lý do không cần), `standards/schools/bazi-ziping-structure-v1.yaml`
- Test: `test/standards/domain-extension-cards.test.ts` (ca 2c)

**Interfaces:**
- Produces: nội dung theo spec 7.4: ánh xạ **trụ ↔ quan hệ** (年 tổ tiên/cha mẹ, 月 cha mẹ/anh chị em, 日 bản thân và phối ngẫu, 时 con cái) theo 《淵海子平》 dòng 912, 2382–2388 (+ 《子平真詮》 chương 23 nếu Task 16 = 2a); ánh xạ Thập Thần ↔ 六亲 **chỉ nêu như ứng viên chờ review** và không được dùng cho lá số nữ trừ khi nguồn đã ghim hỗ trợ (《淵海子平》 dòng 906–908); nhãn "một nguồn" khi Task 16 = 2b; quy tắc người thứ ba (cấm cả nội dung chương 24 论妻子); cấm nội dung bị cấm bởi thẻ `bazi.method.domain-analysis.v1`; tham chiếu thẻ 1a dòng 22.

- [ ] **Step 1: Test đỏ:** thẻ chứa quy tắc người thứ ba, chứa ghi chú giới tính, `state: unavailable`, nguồn đúng nhánh.
- [ ] **Step 2–4:** FAIL → soạn → generate đủ bộ → PASS. Commit.

### Task 19: Review mù 2c (≤ 3 vòng)

- [ ] Quy trình **y hệt Task 8**, claim rule `bazi.claim.family-structure.v1`. Prompt reviewer thêm hai câu **phải trả lời** : (a) ánh xạ Thập Thần ↔ 六亲 là "danh tính quan hệ" (cho phép) hay "taxonomy lĩnh vực" bị cấm bởi `bazi.method.domain-analysis.v1` dòng 22; (b) với lá số nữ, ánh xạ nào có nguồn. Kết quả (a) quyết định Task 20 Step 3: nếu "bị cấm" thì chỉ dùng trụ. Sau 3 vòng vẫn `REVISE`: giữ `unavailable`, bỏ Task 20.

### Task 20: Kích hoạt 2c và e2e

**Files:**
- Modify: `src/interpretation/domain-taxonomy.ts` (`family_social.methodDomains.bazi = ["family"]`), `src/interpretation/runtime/domain-limitations.ts` (bỏ `family_social` khỏi tập Bát Tự "chưa có cấu trúc" của Task 6), `src/interpretation/bazi-brief.ts` (thêm occurrence Thập Thần vào `family` **nếu** review cho phép; với lá số nữ chỉ khi nguồn hỗ trợ), activation `state: active`
- Test: `test/e2e/domain-extension-flow.test.ts` (ca Bát Tự)

- [ ] **Step 1: Test đỏ** (E2, E3, E5): Bát Tự nam + `family_social` + `domains:["family"]` có thẻ 2c trong `methodPlan`, evidence trụ; lá số nữ không nhận ánh xạ nam mệnh; `property_mobility` và `inner_life_leisure` vẫn chỉ có dữ kiện + dòng "chưa có cấu trúc"; `family_social` **không** còn dòng đó; lint từ cấm sạch; nhãn "chỉ một nguồn … trong phạm vi đã tra" xuất hiện khi Task 16 = 2b; career/1a/2a/2b không đổi.
- [ ] **Step 2–4:** FAIL → sửa → generate đủ bộ → `npx vitest run test` PASS; `phase2-frozen.test.ts` PASS; SKILL.md Bát Tự ≤ 9.500. Commit.

### Task 21: Cổng đợt 2c

- [ ] `npm run check:full-release` → mã 0; mục 2c vào `docs/research/domain-phase2-acceptance.md` (ghi nhánh nguồn Task 16 và kết quả review). PR draft riêng.

---

## Wave cuối

### Task 22: Review toàn nhánh và acceptance

- [ ] **Step 1:** Một lượt `code-review` mức high trên diff từ baseline Task 1 đến HEAD của từng đợt đã gộp; sửa Critical/Important trong một đợt, Minor vào backlog.
- [ ] **Step 2:** Hoàn thiện `docs/research/domain-phase2-acceptance.md`: ghi trung thực "hạ tầng xong; nghiệm thu ChatGPT chưa chạy" cho từng đợt (A2: một lượt hỏi nhiều lĩnh vực liên tiếp trên cùng lá số gồm `family_social`, `property_mobility`, `inner_life_leisure` và một câu sức khỏe tinh thần; ô kết quả trống). Chủ dự án chạy A2.
- [ ] **Step 3:** `npm run check:full-release` → mã 0. Không bump version, không submit (S13); báo chủ dự án các đợt đã đạt/không đạt (S10).
