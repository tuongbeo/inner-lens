# Relationship Attribution (Phase 1b) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chạy pipeline quy gán có nguồn của career cho chủ đề `relationship` (tình duyên), cả Tử Vi và Bát Tự, với catalog thật (có thể rỗng khi phát hành), mà không đổi thẻ, claim rule, catalog của career.

**Architecture:** Phương án C của spec: tổng quát hóa phần mã dùng chung (topic, requirement giới tính, lint, điều kiện dòng giới hạn, lọc theo lĩnh vực), giữ thẻ tình duyên viết tay riêng cho mỗi hệ (sao chép cấu trúc thẻ career). Nội dung (bản ghi) là phần có thời hạn: tối đa hai vòng review mù mỗi bản ghi, rỗng là kết quả chấp nhận được.

**Tech Stack:** TypeScript (tsx, vitest), YAML registry và method cards, JSON Schema (Ajv 2020), opencc-js, generators `npm run generate:*`.

**Spec:** `docs/superpowers/specs/2026-11-21-relationship-attribution-design.md` (đọc cùng khảo sát `docs/research/relationship-attribution-survey-2026-11.md`).

## Global Constraints

- Worker stateless và deterministic, không LLM, không lưu trữ (C1).
- Không dùng từ ngữ cho phép: năm tốt/xấu, điểm số hoặc xác suất, sự kiện có ngày, kết luận tính cách, kết luận y khoa, pháp lý, tài chính (C2).
- File sinh tự động chỉ regenerate bằng `npm run generate:*`, không sửa tay (C3). Các lệnh: `generate:omds`, `generate:attributions`, `generate:runtime-manifest`, `generate:compatibility`, `generate:report-browser-contract`, `generate:skills`.
- Thẻ, claim rule, review và catalog của career không đổi (C4). Ngoại lệ duy nhất: điều kiện hiển thị `ATTRIBUTION_REVIEW_LIMITATION` do thẻ career thêm khi `commonDomain` là `relationship_partnership` (D12). Hai thẻ career nằm ở `standards/method-cards/{bazi,ziwei}/career-attribution-v1.yaml`, claim rule ở `standards/reviews/{bazi,ziwei}/career-attribution-claim-rules.yaml`, catalog ở `standards/registry/attributions/{bazi,ziwei}-career.yaml`.
- Không tên người thật trong repo. Dữ liệu sinh phải ẩn danh như `buildCareerFixtures()` trong `test/support/career-fixture.ts` (C5).
- Ngân sách chỉ dẫn model-facing: `conversationPolicy` dưới 1200 ký tự, `toolGuidance` dưới 500 mỗi cái (`src/policies/conversation-policy.ts`); chỉ dẫn mới nằm trong thẻ hoặc tool description (C6).
- Không ghim nguồn mới (D6). Chỉ nguồn đã ghim: `classic.ziwei-doushu-quanshu`, `classic.ditiansui`, `classic.yuanhai-ziping`, `classic.sanming-tonghui`.
- Review là AI (reviewer `ai-automated-review-no-human-expert`), review mù ×2 tối đa mỗi bản ghi, không thêm cờ `human-gate` (D7).
- Dòng `MAPPING_REVIEW_LIMITATION` của Phase 1a giữ nguyên (D11).
- Không bump version, không sửa phần tồn từ Phase 1a.
- Câu quy gán dạng "Theo 《…》, … thường được gán …" (lint hiện có yêu cầu mở đầu `Theo 《`).

## Review Focus

1. Lá số không có `display.input.gender`: bản ghi có `subject-gender` không khớp, không ném lỗi (Task 1).
2. `commonDomain` không đặt hoặc khác `relationship_partnership`: báo cáo career vẫn có `ATTRIBUTION_REVIEW_LIMITATION` như cũ (Task 4).
3. Lá số nữ với bản ghi viết cho nam mệnh (và ngược lại): không khớp (Task 1, Task 8).
4. Bản ghi `relationship` tiêm vào khi `commonDomain` là `career_authority`: không vào `attributionMatches` (Task 5, Task 8).
5. Trích dẫn Hán chứa từ biến cố (ví dụ 生離) trong `attributionText` tình duyên: lint chặn bản ghi (Task 3).

---

### Task 1: Guard bất biến career và điều kiện giới tính trong matcher

**Files:**
- Create: `test/standards/career-unchanged.test.ts`
- Modify: `src/standards/types.ts` (`AttributionRequirement`, `ZiweiAttributionRequirement` quanh dòng 270-285), `standards/schemas/attribution.schema.json` (hai mảng `requires`), `src/interpretation/runtime/attribution-matcher.ts`, `src/standards/attribution-catalog.ts` (đoạn dùng `requirement.starId`)
- Test: `test/interpretation/attribution-matcher.test.ts`

**Interfaces:**
- Produces: `export type GenderAttributionRequirement = { kind: "subject-gender"; gender: "M" | "F" }` trong `src/standards/types.ts`, được thêm vào cả `AttributionRequirement` và `ZiweiAttributionRequirement`; hàm nội bộ `canonicalGender(canonical: Record<string, unknown>): "M" | "F" | undefined` trong `attribution-matcher.ts`, đọc `canonical.display.input.gender` (trường kiểm toán của calculator, cùng tiền lệ đọc `display.input.timeBasis` ở `prepare-interpretation.ts:141-168`).

- [ ] **Step 1: Xác nhận vị trí giới tính.** Đã xác minh khi thực thi: cả hai hệ có giới tính ở `display.input.gender` (Bát Tự: `display.input.gender` và `display.presentation.input.gender`; Tử Vi: `display.input.gender`), không có ở trường canonical cấp cao. Dùng `display.input.gender` cho cả hai hệ; không đổi canonical hay `calculationDigest`. Viết một test xác nhận cả hai fixture trả `"M"` từ `canonicalGender`.
- [ ] **Step 2: Tạo guard career.** Tại HEAD trước mọi thay đổi, tính SHA-256 của 6 file career ở Global Constraints (`git show HEAD:<path> | sha256sum`). Viết `test/standards/career-unchanged.test.ts` với test `career cards, claim rules and catalogs are unchanged` kiểm hash từng file bằng hằng số này. Chạy: `npx vitest run test/standards/career-unchanged.test.ts`, mong đợi PASS. Commit riêng.
- [ ] **Step 3: Viết test thất bại** trong `attribution-matcher.test.ts`: `subject-gender M matches a male Bazi chart and not a female one`, `subject-gender F matches a female Ziwei chart and not a male one`, `a record without subject-gender matches both genders`, `a chart without input.gender yields no match for a subject-gender record and does not throw`. Dùng record tiêm với `requires: [{ kind: "subject-gender", gender: "M" }]` và lá số nam từ `buildCareerFixtures()`; lá số nữ tạo bằng cách đổi `input.gender` thành `"F"` trên bản sao canonical. Chạy, mong đợi FAIL (kind chưa được biết).
- [ ] **Step 4: Implement.** Thêm `GenderAttributionRequirement` vào type và schema (một mục `oneOf` mới: `kind` const `subject-gender`, `gender` enum `M|F`, cả hai required, `additionalProperties: false`, cho `ten-god-exposed.requires` và `ziwei-palace-stars.requires`; mảng Tử Vi chuyển từ `items` đơn sang `oneOf`). Trong matcher, đánh giá requirement `subject-gender` trước các requirement khác của subject: nếu `canonicalGender(canonical) !== requirement.gender` thì không khớp, nếu khớp thì không thêm evidence. Thu hẹp các chỗ đang giả định mọi requirement Tử Vi có `starId` (`attribution-matcher.ts` quanh dòng 153 và `attribution-catalog.ts` quanh dòng 124) bằng `kind === "star-brightness"`.
- [ ] **Step 5: Chạy** `npx vitest run test/interpretation/attribution-matcher.test.ts test/standards/attribution-catalog.test.ts test/standards/career-unchanged.test.ts` và `npx tsc -p tsconfig.json --noEmit`; mong đợi PASS.
- [ ] **Step 6: Commit** `feat(attribution): subject-gender requirement`.

### Task 2: Tổng quát hóa topic và ràng buộc catalog

**Files:**
- Modify: `src/standards/types.ts:297`, `standards/schemas/attribution.schema.json:137`, `src/standards/attribution-catalog.ts`
- Test: `test/standards/attribution-catalog.test.ts`

**Interfaces:**
- Produces: `export type AttributionTopic = "career" | "relationship"` trong `types.ts`; `AttributionRecord.topic: AttributionTopic`.

- [ ] **Step 1: Viết test thất bại:** `accepts topic relationship in the schema and the catalog check`, `rejects an unknown topic with a schema error`, `rejects a relationship record whose methodCardId is not a relationship-attribution card`, `rejects a career record whose methodCardId is a relationship-attribution card`. Dùng `flaggedMethodCardIds` tiêm vào `assertAttributionCatalog` (không cần thẻ thật). Mong đợi FAIL.
- [ ] **Step 2: Implement** `AttributionTopic` ở type và `enum: ["career", "relationship"]` ở schema; trong `assertAttributionCatalog` thêm lỗi `topic ${topic} does not match method card ${id}` khi `record.methodCardId` không chứa `.method.${record.topic}-attribution.`.
- [ ] **Step 3: Chạy** `npx vitest run test/standards test/interpretation` và `npx tsc -p tsconfig.json --noEmit`; mong đợi PASS (kể cả career-unchanged).
- [ ] **Step 4: Commit** `feat(attribution): topic relationship`.

### Task 3: Lint `attributionText` cho tình duyên

**Files:**
- Modify: `src/standards/attribution-lint.ts`, `src/standards/attribution-catalog.ts` (truyền `record.topic`)
- Test: `test/standards/attribution-lint.test.ts`

**Interfaces:**
- Consumes: `AttributionTopic` (Task 2).
- Produces: `lintAttributionText(text: string, topic?: AttributionTopic): string[]` và `lintAttributionDetail(detail: AttributionDetail, topic?: AttributionTopic): string[]`, `topic` mặc định `"career"` (hành vi cũ).

- [ ] **Step 1: Viết test thất bại.** Với topic `relationship`, mỗi chuỗi sau bị bắt và lỗi nêu đúng `reason` của nhóm: biến cố hôn nhân (`ly hôn`, `tái hôn`, `chia ly`, `khắc vợ`, `sinh ly`, `tử biệt`, `生離`, `死別`, `二婚`, `克妻`, `剋妻`, `刑克`, `三度作新郎`); ngoại hình/tuổi người thứ ba (`xinh đẹp`, `nhan sắc`, `lớn tuổi hơn`, `美容`, `貌美`, `年長`, `年少`); thời điểm kết hôn (`kết hôn sớm`, `lấy chồng muộn`, `早娶`, `遲娶`, `晚娶`); phẩm hạnh (`ngoại tình`, `không đoan chính`, `私通`, `不正`); tài chính từ hôn nhân (`nhờ vợ mà`, `因妻得財`). Test `the same strings are not flagged for topic career` (văn bản mở đầu `Theo 《` trả `[]` ở topic mặc định). Test `a clean relationship sentence passes` (ví dụ `Theo 《紫微斗數全書》, … thường được gán … 「天府同諧老」`). Chạy, mong đợi FAIL.
- [ ] **Step 2: Implement.** Thêm mảng `RELATIONSHIP_FORBIDDEN_PATTERNS: ReadonlyArray<{ reason: string; pattern: RegExp }>` với năm nhóm trên (dùng `word(...)` cho tiếng Việt, đa ký tự không `word` cho Hán), nối vào `styleViolations(normalized, topic)` khi `topic === "relationship"`. Thêm tham số `topic` ở hai hàm lint; `assertAttributionCatalog` truyền `record.topic`.
- [ ] **Step 3: Chạy** `npx vitest run test/standards/attribution-lint.test.ts test/standards/attribution-catalog.test.ts`; mong đợi PASS.
- [ ] **Step 4: Commit** `feat(attribution): relationship wording lint`.

### Task 4: Chế độ dòng giới hạn (D8, D12)

**Files:**
- Modify: `src/standards/types.ts` (`MethodCard`, dòng 142), `standards/schemas/method-card.schema.json` (cạnh dòng 98), `scripts/generate-runtime-validation-manifest.ts` (dòng 61, 249, 311), `standards/schemas/runtime-validation-manifest.schema.json` (cạnh dòng 93), `src/interpretation/runtime/report-scaffold.ts`, `src/interpretation/runtime/prepare-interpretation.ts` (lời gọi `buildReportScaffold` quanh dòng 470), `scripts/generate-plugin-skills.ts` (`attributionInstruction`, dòng 807-818)
- Test: `test/interpretation/attribution-review-limitation.test.ts` (thêm), `test/plugin/skills.test.ts`

**Interfaces:**
- Produces: trường thẻ `attributionLimitation?: "always" | "when-matched"` (mặc định `"always"`, chỉ phát vào manifest khi đặt `"when-matched"`, để manifest của thẻ career không đổi); `export function shouldAddAttributionReviewLimitation(input: { commonDomain: CommonDomain | undefined; activeFlaggedCardIds: ReadonlySet<string>; whenMatchedCardIds: ReadonlySet<string>; matches: readonly AttributionMatch[] }): boolean`; `buildReportScaffold(header, methodPlan, attributionCardIds?, attribution?: { matches: readonly AttributionMatch[]; whenMatchedCardIds?: ReadonlySet<string> })` (tham số mới là tùy chọn thứ tư, các lời gọi cũ không đổi).
- Quy tắc: nếu `commonDomain === "relationship_partnership"` thì `matches.length > 0`; ngược lại `true` khi có thẻ cờ đang active không thuộc `whenMatchedCardIds`, hoặc `matches.length > 0`.

- [ ] **Step 1: Viết test thất bại** cho `shouldAddAttributionReviewLimitation` (bảng): quan hệ + chỉ thẻ career + không khớp → `false` (R4); quan hệ + một khớp bất kỳ concordance (`agree`, `single-source`, `partial`, `conflict`) → `true`; `career_authority` + thẻ career active → `true` (R2); `undefined` + thẻ career active → `true` (R2); không có thẻ cờ active và không khớp → `false`. Thêm test cho `buildReportScaffold`: cuộc gọi cũ ba tham số vẫn thêm dòng như trước; với `attribution` và miền quan hệ không khớp thì không có dòng (cả `vi` và `en`). Chạy, mong đợi FAIL.
- [ ] **Step 2: Implement** schema, type, manifest (phát khóa chỉ khi `"when-matched"`), helper và scaffold theo quy tắc trên; trong `prepare-interpretation.ts` truyền `attributionMatches` (tính trước scaffold, dòng 433) và tập `whenMatchedCardIds` rút từ manifest.
- [ ] **Step 3: Sửa chỉ dẫn skill.** Trong `attributionInstruction`, đổi câu cuối từ "required and must stay" thành "required whenever it is present in `reportScaffold.limitations`, and must stay verbatim; never add it yourself when the scaffold does not list it". Chạy `npm run generate:skills`, sửa các kỳ vọng văn bản trong `test/plugin/skills.test.ts` nếu có snapshot câu này (chỉ câu này).
- [ ] **Step 4: Chạy** `npx vitest run test/interpretation test/plugin test/standards`, `npm run check:runtime-manifest check:skills check:plugin` (từng lệnh riêng), `npx tsc -p tsconfig.json --noEmit`; mong đợi PASS, kể cả career-unchanged.
- [ ] **Step 5: Commit** `feat(attribution): review-limitation modes (D8, D12)`.

### Task 5: Lọc bản ghi theo lĩnh vực (S3)

**Files:**
- Create: `src/interpretation/runtime/attribution-scope.ts`
- Modify: `src/interpretation/runtime/prepare-interpretation.ts` (đoạn lọc `attributionRecords`, dòng 433-440)
- Test: `test/interpretation/attribution-scope.test.ts`

**Interfaces:**
- Produces: `export function attributionRecordInScope(record: Pick<AttributionRecord, "topic">, commonDomain: CommonDomain | undefined): boolean` — `true` với `career`; với `relationship` chỉ `true` khi `commonDomain === "relationship_partnership"`.

- [ ] **Step 1: Viết test thất bại:** `career records are always in scope`, `relationship records are in scope only for relationship_partnership`, `relationship records are out of scope when commonDomain is undefined or career_authority`. Chạy, FAIL.
- [ ] **Step 2: Implement** helper và áp vào bộ lọc `records` (cộng với điều kiện thẻ active hiện có).
- [ ] **Step 3: Chạy** `npx vitest run test/interpretation/attribution-scope.test.ts test/interpretation`; PASS.
- [ ] **Step 4: Commit** `feat(attribution): scope relationship records to their domain`.

### Task 6: Bộ thẻ Tử Vi tình duyên (catalog rỗng)

**Files:**
- Create: `standards/method-cards/ziwei/relationship-attribution-v1.yaml`, `standards/reviews/ziwei/relationship-attribution-claim-rules.yaml`, `standards/registry/attributions/ziwei-relationship.yaml`
- Modify: `standards/activation/method-activation.yaml` (thêm mục sau mục career Tử Vi, quanh dòng 387), `standards/schools/ziwei-zhongzhou-v1.yaml` (`primaryMethods`)
- Test: `test/standards/relationship-cards.test.ts` (tạo), các test đếm thẻ bị đổi

**Interfaces:**
- Consumes: `attributionLimitation` (Task 4), `AttributionTopic` (Task 2).
- Produces: thẻ `ziwei.method.relationship-attribution.v1`, claim rule `ziwei.claim.relationship-attribution.v1` (claimType `domain-reflection`, `temporalLayers: [natal]`, `sourceIds: [classic.ziwei-doushu-quanshu]`), review `revision: task-ziwei-relationship-claim-rule-review.2026-11-21`.

- [ ] **Step 1: Viết test thất bại** `test/standards/relationship-cards.test.ts`: `ziwei relationship card is flagged attributionCatalog with attributionLimitation when-matched`, `its claim rule is domain-reflection natal and owned by the card`, `the ziwei relationship catalog is empty at release`, `the zhongzhou school lists the card`. Chạy, FAIL.
- [ ] **Step 2: Tạo thẻ và claim rule** bằng cách sao chép cấu trúc của thẻ và claim rule career Tử Vi, rồi chỉ đổi: `id`, `topic: relationship-attribution`, `attributionLimitation: when-matched`, câu chữ `workflow` và `allowedObservation` sang tình duyên (cung Phu Thê, `三妻妾` ở `紫微斗數全書/卷二@1963110`), `domain: relationship-attribution`, và thêm vào `prohibitedConclusions` các nhóm ở spec mục 7.4 (biến cố hôn nhân, ngoại hình/tuổi người thứ ba, thời điểm kết hôn, phẩm hạnh người thứ ba, tài chính từ hôn nhân, tính cách bạn đời). Giữ câu: Tử Vi tối đa `single-source`, phải có nhãn "chỉ một nguồn" và cụm "trong phạm vi đã tra", `supportLevel` `exploratory`.
- [ ] **Step 3: Catalog rỗng** `ziwei-relationship.yaml`: `records: []` kèm chú thích giải thích (một lineage, rỗng khi phát hành theo D5).
- [ ] **Step 4: Review claim rule bằng subagent mới** (ngữ cảnh mới, chỉ nhận file claim rule và danh sách điều cấm ở spec mục 7.4, không dùng công cụ). Chỉ ghi `decision: approved` vào claim rule và mục activation nếu verdict thực sự là approve. Tối đa hai vòng; nếu vẫn chưa duyệt, dừng và báo chủ dự án, không ghi `approved`.
- [ ] **Step 5: Kích hoạt:** thêm mục activation `state: active` theo mẫu mục career Tử Vi (không có `disputeWaivers`), thêm thẻ vào `primaryMethods` của school.
- [ ] **Step 6: Regenerate theo thứ tự:** `npm run generate:omds`, `generate:attributions`, `generate:runtime-manifest`, `generate:compatibility`, `generate:report-browser-contract`, `generate:skills`; rồi `npm run check:omds`, `check:attributions`, `check:runtime-manifest`, `check:compatibility`, `check:report-browser-contract`, `check:skills`, `check:plugin` (từng lệnh riêng; mong đợi pass).
- [ ] **Step 7: Sửa test đếm.** Chạy `npx vitest run test`; với mỗi test hỏng vì số thẻ hoặc danh sách thẻ active của Tử Vi (ví dụ `test/plugin/skills.test.ts` quanh dòng 55-63, `test/ziwei/method-pack.test.ts`), chỉ cập nhật số hoặc danh sách (S5). Test hỏng vì lý do khác thì dừng và điều tra, không sửa kỳ vọng.
- [ ] **Step 8: Chạy** `npx vitest run test`; PASS (gồm career-unchanged).
- [ ] **Step 9: Commit** `feat(ziwei): relationship attribution card (empty catalog)`.

### Task 7: Bộ thẻ Bát Tự tình duyên (catalog rỗng)

**Files:**
- Create: `standards/method-cards/bazi/relationship-attribution-v1.yaml`, `standards/reviews/bazi/relationship-attribution-claim-rules.yaml`, `standards/registry/attributions/bazi-relationship.yaml`
- Modify: `standards/activation/method-activation.yaml` (mục sau mục career Bát Tự, dòng 3), `standards/schools/bazi-ziping-structure-v1.yaml`
- Test: `test/standards/relationship-cards.test.ts` (thêm ca Bát Tự), test đếm thẻ

**Interfaces:**
- Produces: thẻ `bazi.method.relationship-attribution.v1`, claim rule `bazi.claim.relationship-attribution.v1` (`domain-reflection`, `natal`, `sourceIds: [classic.ditiansui, classic.sanming-tonghui, classic.yuanhai-ziping]`), review `revision: task-bazi-relationship-claim-rule-review.2026-11-21`.

- [ ] **Step 1: Viết test thất bại** các ca Bát Tự tương ứng Task 6 Step 1 (thêm `it` cho `bazi`). FAIL.
- [ ] **Step 2: Tạo thẻ và claim rule** từ cấu trúc career Bát Tự với các thay đổi như Task 6 Step 2; Bát Tự có `agree` khi hai lineage độc lập, ghi rõ nguồn `ziping-corpus` (淵海, 三命) không bao giờ ghép với nhau; thêm điều cấm tình duyên.
- [ ] **Step 3: Catalog rỗng** `bazi-relationship.yaml`: `records: []`.
- [ ] **Step 4: Review claim rule** bằng subagent mới như Task 6 Step 4 (tối đa hai vòng, chỉ ghi approved khi thật sự approve).
- [ ] **Step 5: Kích hoạt:** mục activation `state: active` kèm `disputeWaivers` cho `bazi.dispute.useful-god-concepts` theo mẫu mục career Bát Tự (đổi rationale nói về thẻ tình duyên, giữ compensatingControls), thêm thẻ vào school `bazi-ziping-structure-v1.yaml`.
- [ ] **Step 6: Regenerate và check** như Task 6 Step 6.
- [ ] **Step 7: Sửa test đếm** như Task 6 Step 7, gồm `test/plugin/skills.test.ts:275` (danh sách thẻ active của Bát Tự) và `test/bazi/method-pack.test.ts`.
- [ ] **Step 8: Chạy** `npx vitest run test`; PASS.
- [ ] **Step 9: Commit** `feat(bazi): relationship attribution card (empty catalog)`.

### Task 8: Test đầu cuối tình duyên

**Files:**
- Create: `test/e2e/relationship-attribution-flow.test.ts`, `test/support/relationship-fixture.ts`
- Test: chính nó (mẫu `test/e2e/career-attribution-flow.test.ts`)

**Interfaces:**
- Consumes: Tasks 1-7. Produces: `buildRelationshipFixtures()` trả lá số nam (dùng lại `buildCareerFixtures()`) và một lá số nữ ẩn danh (sinh `1993-03-15 08:30`, `Asia/Ho_Chi_Minh`, gender `F`) cho cả hai hệ.

- [ ] **Step 1: Viết các test** (tiêm bản ghi qua `attributionRecords`/`attributionSources` của `prepareInterpretationInput`, `readingContract.commonDomain` đặt theo từng ca; quote lấy nguyên văn từ bản ghim, ví dụ 卷二 `三妻妾`):
  - `E1 ziwei, empty injected catalog, commonDomain relationship_partnership: no attributionMatches and no ATTRIBUTION_REVIEW_LIMITATION in reportScaffold.limitations, MAPPING_REVIEW_LIMITATION still present`.
  - `E2 bazi, same: no ATTRIBUTION_REVIEW_LIMITATION`.
  - `E3 injected single-source ziwei record: validator accepts with label, scope phrase and exploratory; rejects each missing piece with the exact ATTRIBUTION_SINGLE_SOURCE_* code`.
  - `E4 injected agree bazi record from ditiansui and yuanhai-ziping: accepted; two sources of lineage ziping-corpus: ATTRIBUTION_LINEAGE_DEPENDENT`.
  - `E5 fabricated attributionId, out-of-scope evidence, partial or conflict in the body, source not named: ATTRIBUTION_UNRESOLVED, ATTRIBUTION_EVIDENCE_MISMATCH, ATTRIBUTION_NOT_AGREED, ATTRIBUTION_SOURCE_NOT_NAMED`.
  - `E6 female chart does not match a subject-gender M record`.
  - `E7 both systems have attributions: two independent reports, no cross-system field`.
  - `E8 relationship record is absent from attributionMatches when commonDomain is career_authority or undefined`.
  - `E9 a match exists but the report cites nothing: ATTRIBUTION_REVIEW_LIMITATION is in the scaffold, and a report without it is rejected`.
  - `R4 career cards stay active and the relationship report has no ATTRIBUTION_REVIEW_LIMITATION when the catalog is empty`.
  - `real catalog: preparing with the shipped catalog does not throw for either system and relationship domain`.
- [ ] **Step 2: Chạy** `npx vitest run test/e2e/relationship-attribution-flow.test.ts`; sửa mã (không sửa test) đến khi PASS.
- [ ] **Step 3: Chạy** `npx vitest run test` đầy đủ; PASS.
- [ ] **Step 4: Commit** `test(attribution): relationship end-to-end flow`.

### Task 9: Hai cổng nghiên cứu Bát Tự

**Files:**
- Create: `scripts/measure-source-independence.ts`, `test/scripts/measure-source-independence.test.ts`, `docs/research/relationship-attribution-bazi-gates-2026-11.md`

**Interfaces:**
- Produces: `measureIndependence(rootDir: string, a: { sourceId: string; quote: string }, b: { sourceId: string; quote: string }): { longestCommonSubstring: number; independent: boolean }` (độc lập khi chuỗi chung dài nhất sau chuẩn hóa opencc `cn → tw` dưới 8 chữ, theo phương pháp survey career vòng 2 mục 2); CLI nhận hai cặp `sourceId=quote`.

- [ ] **Step 1: Viết test thất bại:** `a quote against itself is not independent`, `a ditiansui quote against an unrelated yuanhai-ziping quote is independent`, `simplified and traditional forms of the same text compare equal`. FAIL.
- [ ] **Step 2: Implement** hàm và CLI (dùng `opencc-js` như `attribution-catalog.ts`, đọc file ghim qua `loadMethodActivationRegistry(rootDir).sourceRecords`).
- [ ] **Step 3: Chạy** `npx vitest run test/scripts/measure-source-independence.test.ts`; PASS.
- [ ] **Step 4: Cổng 1, nghĩa của `妻宮`.** Đọc ngữ cảnh các dòng 2050, 2394, 2398, 2722, 3232, 3808 của `standards/vendor/classics/yuanhai-ziping/2593607/淵海子平.txt` và ghi vào tài liệu gates: `妻宮` có phải 日支 hay không, kèm trích dẫn nguyên văn. Kết quả `không xác định được` là kết quả hợp lệ.
- [ ] **Step 5: Cổng 2, độc lập.** Chạy `measureIndependence` cho cặp ứng viên (滴天髓 thiên 38 「若財太洩，比肩透露，及身旺無財者，必非夫婦全美」 × 淵海 dòng 746 「男命见劫财多剋妻」) và mọi cặp khác bạn đề xuất; ghi kết quả vào tài liệu gates, kèm kết luận `tiến hành` hoặc `dừng` cho từng ứng viên Bát Tự.
- [ ] **Step 6: Commit** `docs(research): relationship attribution Bazi gates`.

### Task 10: Nội dung có thời hạn (D5)

**Files:**
- Create (staging): `docs/research/relationship-attribution-ziwei-draft-2026-11.yaml`, và `docs/research/relationship-attribution-bazi-draft-2026-11.yaml` nếu Task 9 cho phép
- Modify (chỉ khi có bản ghi được duyệt): `standards/registry/attributions/ziwei-relationship.yaml`, `standards/registry/attributions/bazi-relationship.yaml`
- Create: `docs/research/relationship-attribution-review-result-2026-11.md`

**Interfaces:**
- Consumes: catalog schema và `lintAttributionText(…, "relationship")` (Tasks 1-3), kết quả Task 9.

- [ ] **Step 1: Soạn ứng viên Tử Vi** vào staging (`reviews: []`) từ các câu `三妻妾` biểu diễn được (không có điều kiện "加羊陀火鈴空劫", không chứa từ cấm, chỉ cụm chất lượng quan hệ như 諧老, 內助, 欠和, gắn `subject-gender: M` vì văn bản viết theo 妻). Mỗi bản ghi `single-source`, có `attributionDetail`. Kiểm bằng `assertAttributionCatalog` trên staging (qua test tạm hoặc script) đến khi sạch lint.
- [ ] **Step 2: Soạn ứng viên Bát Tự** chỉ khi Task 9 ghi `tiến hành` (cả hai điều kiện: nghĩa `妻宮` đã xác minh khi bản ghi dùng vị trí phối ngẫu, và LCS dưới 8). Nêu cả hai điều kiện của hai sách trong `attributionText`. Nếu không có ứng viên nào qua cổng, ghi "không soạn" vào tài liệu kết quả.
- [ ] **Step 3: Review mù tối đa hai vòng** mỗi bản ghi bằng subagent mới, chỉ nhận (câu Hán, `attributionText`, `attributionDetail`), không dùng công cụ, như career. Ghi mọi verdict vào `relationship-attribution-review-result-2026-11.md`.
- [ ] **Step 4: Chuyển bản ghi đã duyệt** (cả hai reviewer approve, hoặc theo quy tắc career: `ReviewRecord` với `reviewedTextDigest` khớp `reviewedTextDigest(record)`) vào registry; bản ghi chưa duyệt sau hai vòng ở lại staging. Nếu không bản ghi nào được duyệt, registry giữ `records: []`.
- [ ] **Step 5: Chạy** `npm run generate:attributions` rồi `npm run check:attributions`, `npx vitest run test`; PASS.
- [ ] **Step 6: Commit** `data(attribution): relationship records (reviewed only)` hoặc `docs(research): relationship attribution review result (no records approved)`.

### Task 11: Nghiệm thu

**Files:**
- Create: `docs/research/relationship-attribution-acceptance.md`

- [ ] **Step 1: Viết tài liệu nghiệm thu** theo cấu trúc `docs/research/career-attribution-acceptance.md`: tóm tắt trung thực ở đầu (nếu cả hai catalog rỗng: "hạ tầng xong, nội dung chưa có", không viết "đã giao phần ý nghĩa"), mục đã giao và chưa giao, lý do catalog rỗng nếu có (dẫn kết quả Task 9 và 10), lệnh kiểm tự động, và checklist thủ công trên ChatGPT với ô kết quả trống (không chạy trong 1b). Checklist gồm: báo cáo tình duyên có dòng `MAPPING_REVIEW_LIMITATION` (Tử Vi) nhưng không có `ATTRIBUTION_REVIEW_LIMITATION` khi catalog rỗng; không nêu cổ thư từ trí nhớ; không biến cố, ngoại hình, thời điểm kết hôn.
- [ ] **Step 2: Chạy toàn bộ** `npm run check:full-release`; mong đợi PASS (các lệnh `git diff --exit-code` cuối cho thấy generated files đã commit). Nếu có lệnh nào đỏ, dừng, ghi nguyên nhân thật vào acceptance, không che.
- [ ] **Step 3: Commit và cập nhật PR** `docs(acceptance): relationship attribution 1b`; ghi trong mô tả PR kết quả `check:full-release` và trạng thái catalog.
