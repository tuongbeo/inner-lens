# Ziwei annual — Phase B (card, claim rules, runtime) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Kích hoạt layer `annual` của Ziwei theo cách P3-lite đã làm với `long-cycle`: chỉ báo dữ kiện tính toán (cung lưu niên, cửa sổ năm âm lịch, và các bộ tứ hóa của can năm), không diễn giải.

**Architecture:** Một card mới `ziwei.method.annual-cycle.v1` với hai claim rule; runtime mở `annual` tương tự `long-cycle` nhưng theo từng layer; validator thêm cổng cửa sổ cho `annual` và cổng "bộ tứ hóa chính xác"; release policy đòi cả hai card khi `ziwei.temporal` active. Mọi dữ kiện đã được oracle (Pha C, 58 ca) kiểm chứng; không đổi file oracle.

**Tech Stack:** TypeScript/vitest, YAML (OMDS standards), các generator `npm run generate:*`.

**Spec:** `docs/superpowers/specs/2026-10-04-ziwei-annual-design.md` (mục 4, 5, 6). Mẫu bắt buộc phải bám sát, đã merge ở P3-lite: `standards/method-cards/ziwei/long-cycle-v1.yaml`, `standards/reviews/ziwei/zhongzhou-long-cycle-claim-rules.yaml`, `test/interpretation/ziwei-long-cycle-pipeline.test.ts`, `docs/superpowers/specs/2026-10-03-ziwei-long-cycle-p3-lite-design.md`.

## Global Constraints

- Không sửa `scripts/oracles/extract-ziwei-temporal.py`, `conformance/ziwei-temporal/approved-cases.json`, `conformance/ziwei-temporal/oracle-manifest.json` (đổi chúng buộc phải pin lại `ziwei-temporal-oracle`).
- Claim rule temporal phải có `oracleRefs: [ziwei-temporal-oracle]`; review giữ nhãn `ai-automated-review-no-human-expert`, role `normalization-safety-review`.
- Chỉ `ziwei.temporal` được active (allow-list cứng); `monthly`, `daily` và mọi layer Bazi/Liuyao giữ unavailable. Layer mở ra chỉ khi có `temporalResult` đã bind, `ziwei.temporal` active, và có đúng card sở hữu layer đó đang active.
- Không có diễn giải: không nhãn tốt/xấu cho hóa, không chồng với sinh niên hoặc đại hạn ("双禄/双忌", "三合共振"), không chủ đề năm, không mốc ngày ngoài hai mốc Tết, không điểm số.
- Dữ kiện tháng nhuận chỉ có ở oracle, calculator không phát ra: claim rule và card không được nêu nó như dữ kiện calculator.
- Chuỗi chỉ dẫn cho mô hình: `conversationPolicy` < 1200 ký tự, `toolGuidance(system)` và `profileToolGuidance` < 500 ký tự (test hiện có); phải giữ cụm "Do not call Inner Lens tools for Western astrology, Tarot, or Numerology." và mọi cụm các test đang đòi.
- Trong YAML, một scalar chứa `: ` làm vỡ parse; đặt trong ngoặc kép hoặc diễn đạt lại.
- Không ghi định danh model vào commit, mô tả PR hay code.
- Tài liệu bằng tiếng Việt, thuật ngữ kỹ thuật giữ tiếng Anh. Thứ tự sinh artifact: `generate:omds`, `generate:runtime-manifest`, `generate:compatibility`, `generate:skills`.
- Không sửa `standards/` trong lúc `npm run check:full-release` đang chạy (test composed chép working tree).

## Review Focus

- Mục tiêu `monthly` hoặc `daily` (hoặc không có `temporalResult`): `annual` phải unavailable và mọi claim annual bị bác.
- Trích tứ hóa từ một `relationFacts` không phải sở hữu (co-location, opposite, trine, temporal-to-natal activation, cũng có `activationLayer: "annual"`): phải bị bác.
- Bộ tứ hóa lắp ghép từ hai relationFact khác nhau (cung từ `relationFacts[i]`, sao hoặc hóa từ `relationFacts[j]`), hoặc thiếu một trong ba trường: phải bị bác.
- `window` của timeline viết dạng năm (`"2026"`), dạng dương lịch, hoặc dùng cửa sổ của đại hạn dưới layer `annual`: phải bị `TEMPORAL_WINDOW_MISMATCH`.
- Manifest thiếu một trong hai card (long-cycle, annual-cycle) khi `ziwei.temporal` active: release policy phải bác; và với card annual `unavailable`, layer `annual` không mở dù có `temporalResult`.

---

### Task 1: Card, hai claim rule, activation và artifact sinh

**Files:**
- Create: `standards/method-cards/ziwei/annual-cycle-v1.yaml`, `standards/reviews/ziwei/zhongzhou-annual-claim-rules.yaml`
- Modify: `standards/activation/method-activation.yaml`, `standards/schools/ziwei-zhongzhou-v1.yaml` (`primaryMethods`, thêm sau long-cycle), `compatibility/inner-lens-compatibility.yaml` (`methods`), `scripts/generate-plugin-skills.ts` (Zhongzhou `methodIds`), `standards/references/ziwei/linden-normalization.md` (cột đích của hai dòng `SKILL.md#L173-L190` và `SKILL.md#L192-L205` thêm `ziwei.method.annual-cycle.v1`)
- Regenerate: `src/standards/generated/*`, `skills/interpret-ziwei/**`
- Test: `test/standards/method-prerequisite-satisfiability.test.ts` và các test đếm cố định (liệt kê ở Step 6)

**Interfaces:**
- Produces: method id `ziwei.method.annual-cycle.v1`; claim rule id `ziwei.claim.annual-window.v1` và `ziwei.claim.annual-transformations.v1` (cả hai `timing-reflection`, `temporalLayers: [annual]`, `oracleRefs: [ziwei-temporal-oracle]`); layer duy nhất của card là `annual`. Hằng `ANNUAL_CARD_ID` dùng ở Task 2, 4, 5.

- [ ] **Step 1: Viết test thất bại.** Mở rộng fixture trong `method-prerequisite-satisfiability.test.ts`: thêm `ziweiAnnualFixture()` (cùng lá số 1991 nam, múi giờ `Asia/Ho_Chi_Minh`, `temporalResult` với mục tiêu `{start:"2026",end:"2026",granularity:"annual"}`, hợp đồng đọc có `targetPeriod` annual) cạnh `ziweiTemporalFixture()`; test hiện có đòi mọi card active thỏa mọi `requires` đồng thời, nên sẽ đỏ khi activation có card mới mà `ziwei.star-scope.yearly` chưa được thỏa. Thêm vào `test/ziwei/method-pack.test.ts` một test riêng cho card (như test long-cycle: token `temporalResult`, `occurrences[i].palaceId`, `scopeIds[0]`, `relationFacts[i]`, `participantIds[0]`, `transformationId`, `annual-self`, `monthly, and daily`; `requiresCountercheck === false`; `requires` đúng hai id) và thêm `ziwei.method.annual-cycle.v1` vào `ALL_METHOD_IDS` (không vào `METHOD_IDS` của 7 card diễn giải).
- [ ] **Step 2: Chạy** `npx vitest run test/standards/method-prerequisite-satisfiability.test.ts test/ziwei/method-pack.test.ts`. Expected: FAIL (card chưa tồn tại).
- [ ] **Step 3: Viết card** `annual-cycle-v1.yaml` theo cấu trúc của `long-cycle-v1.yaml`: `topic: annual-cycle`, `requires: [ziwei.school.zhongzhou.v1, ziwei.star-scope.yearly]`, `requiresCountercheck: false`, `outputSections: [time-basis, target-and-prerequisites, annual-layer-or-unavailable, annual-fact-status, unavailable-dynamics-and-limits]` (đều là nhãn có sẵn trong bảng ánh xạ `generate-plugin-skills.ts`; không thêm nhãn mới), `safetyPolicy` y như long-cycle cộng hạng mục `unsupported-favorability` cho hóa. Workflow (8 bước, mỗi bước một câu chặt): yêu cầu `temporalResult` bind đúng lá số, trường phái, cơ sở thời gian và mục tiêu annual do người dùng nêu (năm âm lịch được gọi tên); chọn đúng occurrence `annual-self`; ghi `occurrences[i].palaceId` và `occurrences[i].scopeIds[0]` cùng cửa sổ nguyên văn `startInstant` và `endInstant` (chuỗi UTC); ghi mỗi bộ tứ hóa là ba bằng chứng của cùng một `relationFacts[i]` (`participantIds[0]` = cung, `participantIds[1]` = sao, `transformationId` = hóa) với `relationId` đúng `ziwei.relation.transformation-ownership` và `activationLayer` `annual` (các relationFact khác của layer annual không được trích); timeline chỉ có layer `annual` và `window` bằng `<startInstant>/<endInstant>`; không diễn giải, không so với bản mệnh dù `occurrenceKeys` của relationFact chứa `natal-life-palace`; giữ `monthly`, `daily` và đại hạn-tứ hóa là limitation; không nêu tháng nhuận như dữ kiện calculator.
- [ ] **Step 4: Viết review** `zhongzhou-annual-claim-rules.yaml` theo `zhongzhou-long-cycle-claim-rules.yaml` (tiếng Việt; `revision: task-annual-claim-rule-review.2026-10-04`; reviewer `ai-automated-review-no-human-expert`), hai bản ghi. Nguồn trích dẫn (chốt theo test ánh xạ nguồn, không bịa): `linden-ziwei-method-authority` `SKILL.md#L192-L205` cho `annual-window` (ghi chú: nguồn chỉ nêu thứ tự natal, đại hạn rồi lưu niên và việc dùng công cụ horoscope; cung lưu niên, cửa sổ năm là dữ kiện do calculator tính và oracle kiểm chứng) và `SKILL.md#L173-L190` cho `annual-transformations` (ghi chú: nguồn chỉ nêu truy xuất tứ hóa; bảng hóa theo can do calculator và oracle xác lập, nguồn Linden bất đồng ở can Canh, xem `scope` của `ziwei-temporal-oracle`; không dùng `sihua.md`). `prohibitedConclusions` của `annual-transformations`: hóa kỵ hay lộc không là xấu hay tốt; không chồng với sinh niên hoặc đại hạn; không dự đoán sự kiện; không dùng "cộng hưởng", "双禄", "双忌"; không chuyển hóa thành chủ đề hay hành động.
- [ ] **Step 5: Thêm bản ghi activation** `ziwei.method.annual-cycle.v1` (`state: active`, hai claim rule `temporalLayers: [annual]`, `sourceIds: [linden-ziwei-method-authority]`, `oracleRefs: [ziwei-temporal-oracle]`, review như bản ghi long-cycle, `disputeWaivers: []`); thêm id vào school profile, `compatibility/inner-lens-compatibility.yaml` (`state: active`, `version: 1`, `impact: ziwei`) và Zhongzhou `methodIds` của `generate-plugin-skills.ts`; cập nhật hai dòng register ở cột đích. Sinh lại theo thứ tự trong Global Constraints; nếu `generate:skills` báo raw HTML, bỏ dấu `<` `>` khỏi văn bản.
- [ ] **Step 6: Sửa mọi test đếm cố định** do thêm card thứ 24 (hiện 23 card, 13 active): chạy `npx vitest run test/standards test/ziwei test/policies test/plugin test/release test/conformance test/interpretation` và sửa từng pin cho đúng số thật, không nới assertion: nơi đã biết gồm `seed-artifacts.test.ts` (số file card), `method-activation.test.ts` (số bản ghi, danh sách active), `release-bundle.test.ts` (danh sách active, tổng), `generator.test.ts` (số card source refs và tiêu đề "N registered"), `test/plugin/skills.test.ts` (`cards` của Ziwei), `instruction-accuracy.test.ts` (đếm trong `.codex-plugin/plugin.json`; để Task 5 sửa văn bản, ở đây chỉ sửa nếu test đòi), và fixture lịch sử `conformance/skills/skill-forward-cases.json` cùng `conformance/reports/skill-forward-ziwei.json` (thêm chuyển trạng thái `unavailable` "No target period was requested." cho card mới và một disposition cho mỗi outputSection, mỗi mục mới trong `limitations` có tiền tố `ziwei.method.annual-cycle.v1 / <obligation>:`, cập nhật `obligationSummary`; sửa bằng chỉnh văn bản chứ không dump lại JSON để không đổi định dạng).
- [ ] **Step 7: Chạy lại** các test ở Step 6 và `npm run check:omds && npm run check:runtime-manifest && npm run check:compatibility && npm run check:skills`. Expected: PASS. Commit `feat(ziwei): add annual-cycle method card and claim rules`.

---

### Task 2: Runtime mở layer theo từng layer

**Files:**
- Modify: `src/interpretation/runtime/prepare-interpretation.ts` (thay `isLongCycleOpen` và đối số boolean của `resolveTemporalAvailability`)
- Test: `test/interpretation/prepare-interpretation.test.ts`

**Interfaces:**
- Consumes: `ziweiTemporal` đã bind (`ZiweiTemporalProfileV1 | null`) trong `prepareInterpretation`; `runtimeValidationManifest.methods` (mỗi entry có `system`, `state`, `temporalLayers`).
- Produces: `OPENABLE_FORECAST_LAYERS = ["long-cycle", "annual"] as const`; `boundForecastLayers(temporal: ZiweiTemporalProfileV1 | null): ReadonlySet<TemporalLayerV2>` (các layer của occurrence không phải natal); `isForecastLayerOpen(system: InsightSystem, layer: TemporalLayerV2, bound: ReadonlySet<TemporalLayerV2>): boolean` đúng khi: `system === "ziwei"`, `layer` thuộc `OPENABLE_FORECAST_LAYERS`, `bound.has(layer)`, `compatibilityManifest.temporalSchemas["ziwei.temporal"].state === "active"`, và có method Ziwei `state: "active"` trong `runtimeValidationManifest.methods` có `temporalLayers.includes(layer)`. `resolveTemporalAvailability(system, contract, bound)` mở foundational layer và mọi layer thỏa `isForecastLayerOpen`.

- [ ] **Step 1: Viết test thất bại** trong khối "binding an exact Ziwei temporal result": (a) với mục tiêu annual 2026 thì `temporalAvailability["long-cycle"]` và `.annual` đều `{available:true, reason:null}`, còn `monthly` và `daily` `available:false`; (b) với mục tiêu `monthly` (`"2026-06"`) thì `annual` `available:false`, `long-cycle` `available:true`; (c) không có `temporalResult` thì cả hai `available:false`; (d) test này sửa lại assertion annual đang kỳ vọng `false` ở khối Ziwei (giữ nguyên các assertion Bazi và `monthly`/`daily`).
- [ ] **Step 2: Chạy** `npx vitest run test/interpretation/prepare-interpretation.test.ts`. Expected: FAIL ở (a).
- [ ] **Step 3: Cài đặt** các hàm theo chữ ký ở Interfaces; cập nhật JSDoc của file (đoạn nói chỉ `long-cycle` mở) cho đúng.
- [ ] **Step 4: Chạy** `npx vitest run test/interpretation test/e2e-interpretation-pipeline.test.ts`. Expected: PASS; nếu test e2e kỳ vọng `annual` unavailable thì sửa theo `openForecastLayer` như đã làm cho `long-cycle` (bằng một danh sách thay cho một giá trị). Commit `feat(ziwei): open annual layer per layer when its card is active`.

---

### Task 3: Validator — cổng cửa sổ annual và cổng bộ tứ hóa

**Files:**
- Modify: `src/interpretation/runtime/validate-runtime-report.ts` (`validateLongCycleWindows` → `validateTemporalWindows`; thêm `validateAnnualTransformationTuples`; đăng ký cả hai trong `validateWithDependencies`)
- Create: `test/interpretation/ziwei-annual-pipeline.test.ts` (mẫu: `ziwei-long-cycle-pipeline.test.ts`, mục tiêu annual 2026, lá số 1991 nam)

**Interfaces:**
- Consumes: `input.temporalResult` thô (`occurrences`, `relationFacts`), `reportEvidenceReferences`, `state.report.timeline`.
- Produces: `validateTemporalWindows(state, input)`: với mọi timeline có layer `long-cycle` hoặc `annual`, occurrence được trích (một chỉ số `i` duy nhất từ `temporal.occurrences[i].…`) phải có `layer` bằng layer của entry và `window === "${startInstant}/${endInstant}"`; sai → `TEMPORAL_WINDOW_MISMATCH` tại `/report/timeline/<n>/window`. `validateAnnualTransformationTuples(state, input)`: với mọi tham chiếu bằng chứng có `claimRuleId === "ziwei.claim.annual-transformations.v1"`, fact path phải khớp `^temporal\.relationFacts\[(0|[1-9][0-9]*)\]\.(participantIds\[[01]\]|transformationId)$`; gom theo (block, chỉ số `i`): mỗi nhóm phải đúng ba đường dẫn `participantIds[0]`, `participantIds[1]`, `transformationId`, và `relationFacts[i]` trong `temporalResult` phải có `relationId === "ziwei.relation.transformation-ownership"` và `activationLayer === "annual"`; vi phạm → mã lỗi mới `TEMPORAL_TUPLE_MISMATCH` tại đường dẫn của tham chiếu.

- [ ] **Step 1: Viết test thất bại** (tên và khẳng định, dùng validator production thật): `accepts an annual claim whose window equals annual-self instants` (hợp lệ, `errors` rỗng, bằng chứng palaceId và scopeIds[0] của `annual-self` + timeline layer `annual` + window `2026-02-16T17:00:00Z/2027-02-05T17:00:00Z` lấy từ occurrence thật); `rejects a year-form or Gregorian window` (`"2026"`, `"2026-01-01/2026-12-31"` → `TEMPORAL_WINDOW_MISMATCH`); `rejects the long-cycle window under the annual layer`; `rejects an annual claim without a temporalResult` (`valid:false`); `accepts a transformation tuple from one ownership relationFact` (ba bằng chứng `participantIds[0]`, `participantIds[1]`, `transformationId` của cùng `relationFacts[i]`, và xác nhận không dính `EVIDENCE_OCCURRENCE_DUPLICATE`); `rejects a tuple mixed from two relationFacts` (`TEMPORAL_TUPLE_MISMATCH`); `rejects a tuple missing one of the three paths` (`TEMPORAL_TUPLE_MISMATCH`); `rejects a tuple citing a non-ownership annual relationFact` (chọn relationFact `ziwei.relation.palace-co-location` có `activationLayer: "annual"` trong cùng kết quả; `TEMPORAL_TUPLE_MISMATCH`); `rejects annual claims for a monthly target` (bind mục tiêu `monthly`, claim annual → `TEMPORAL_LAYER_UNAVAILABLE`). Thêm test đảm bảo cổng cửa sổ long-cycle cũ vẫn đỏ/xanh như trước (file long-cycle hiện có giữ nguyên và phải vẫn pass).
- [ ] **Step 2: Chạy** `npx vitest run test/interpretation/ziwei-annual-pipeline.test.ts`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** hai hàm theo Interfaces trong `validate-runtime-report.ts`; đổi tên hàm cũ và các chỗ gọi, cập nhật JSDoc. Mã lỗi mới chỉ là chuỗi, không có danh sách mã cố định nào cần cập nhật; nếu một test sao chép danh sách mã lỗi (tìm bằng `grep -rn TEMPORAL_WINDOW_MISMATCH test src`), thêm `TEMPORAL_TUPLE_MISMATCH` cùng chỗ.
- [ ] **Step 4: Chạy** `npx vitest run test/interpretation`. Expected: PASS. Commit `feat(ziwei): validate annual windows and transformation tuples`.

---

### Task 4: Release policy yêu cầu cả hai card

**Files:**
- Modify: `scripts/generate-compatibility-manifest.ts` (hằng `ALLOWED_ACTIVE_TEMPORAL_SCHEMAS`, hàm `assertActiveTemporalSchemas`, và đoạn template sinh ra `src/standards/generated/compatibility-manifest.ts`)
- Test: `test/standards/compatibility-manifest.test.ts`

**Interfaces:**
- Consumes: `ANNUAL_CARD_ID = "ziwei.method.annual-cycle.v1"` (Task 1).
- Produces: `ALLOWED_ACTIVE_TEMPORAL_SCHEMAS: Readonly<Record<string, readonly string[]>> = { "ziwei.temporal": ["ziwei.method.long-cycle.v1", "ziwei.method.annual-cycle.v1"] }`; `assertActiveTemporalSchemas` bác nếu bất kỳ method bắt buộc nào không `active`, với thông điệp `<channel> policy requires <methodId> to be active while <schemaId> is active`.

- [ ] **Step 1: Viết test thất bại**: giữ test hiện có (`rejects an active ziwei.temporal without its active long-cycle method`) và thêm `rejects an active ziwei.temporal without its active annual-cycle method` (đặt `methods["ziwei.method.annual-cycle.v1"]` thành `unavailable`; kỳ vọng ném `/ziwei\.method\.annual-cycle\.v1 to be active/i`); test "keeps generator source and re-emitted runtime policy functions behaviorally identical" thêm một manifest thiếu card annual vào danh sách so sánh.
- [ ] **Step 2: Chạy** `npx vitest run test/standards/compatibility-manifest.test.ts`. Expected: FAIL.
- [ ] **Step 3: Cài đặt** đổi kiểu hằng thành mảng, vòng lặp kiểm từng method, và đồng bộ đúng đoạn template chuỗi (chuỗi sinh ra phải giống hành vi hàm nguồn); chạy `npm run generate:compatibility`.
- [ ] **Step 4: Chạy** `npx vitest run test/standards test/release` và `npm run check:compatibility`. Expected: PASS. Commit `feat(ziwei): require annual-cycle when ziwei.temporal is active`.

---

### Task 5: Bề mặt văn bản cho mô hình, skill và tài liệu

**Files:**
- Modify: `src/policies/conversation-policy.ts` (chỉ nếu ngân sách vượt), `scripts/generate-plugin-skills.ts` (`longCycleInstruction` → `ziweiTemporalInstruction`), `.codex-plugin/plugin.json` (`longDescription`), `README.md`, `docs/connect-chatgpt.md`, `docs/reviews/claim-rule-source-fidelity-audit-2026-10-03.md`, `docs/superpowers/specs/2026-10-04-ziwei-annual-design.md` (dòng trạng thái)
- Test: `test/plugin/conversation-policy.test.ts`, `test/policies/instruction-accuracy.test.ts`, `test/plugin/skills*.test.ts`, `test/http.test.ts`

**Interfaces:**
- Consumes: hằng `activeCardIds(system)` đã có trong `generate-plugin-skills.ts`; `openForecastExceptions()` trong `conversation-policy.ts` đã suy ra ngoại lệ từ `temporalLayers` của method active (tự thành `ziwei long-cycle/annual`).
- Produces: `ziweiTemporalInstruction(system: System): string` — rỗng nếu `system !== "ziwei"` hoặc không có card long-cycle/annual active; nếu có, dạy: khi người dùng hỏi một năm cụ thể thì gọi `calculate_ziwei_temporal_profile` với hồ sơ chính xác và mục tiêu annual, truyền kết quả làm `temporalResult` cho `prepare_interpretation` và `validate_interpretation_report`, chỉ dùng các layer nó mở (`long-cycle` và `annual`), trích `palaceId` và `scopeIds[0]` của một occurrence và đặt `window` đúng `startInstant`, một dấu gạch chéo, `endInstant`; với tứ hóa, trích đủ ba đường dẫn của cùng một relationFact sở hữu; giữ `monthly`, `daily` là limitation; không diễn giải. Không dùng ký tự `<` `>` trong văn bản (trình sinh skill bác raw HTML).

- [ ] **Step 1: Chạy** `npx vitest run test/plugin test/policies test/http.test.ts test/conversation-policy.test.ts` để xem test nào đỏ sau Task 1–4 (số card active mới là 14: 7 Liuyao, 1 Bazi, 6 Ziwei; `unavailableMethodCount` giữ nguyên 10).
- [ ] **Step 2: Sửa** `.codex-plugin/plugin.json`, `README.md`, `docs/connect-chatgpt.md` (đếm 14 và 6 Ziwei, nêu card annual chỉ báo cung và cửa sổ năm cùng bộ tứ hóa tính toán, các layer dự báo khác vẫn unavailable); trong `instruction-accuracy.test.ts` chỉ sửa đếm cố định và regex của danh mục theo layer nền (đã có lọc `temporalLayers.includes(layer)`), không nới assertion nào.
- [ ] **Step 3: Đo ngân sách**: in độ dài `conversationPolicy`, `toolGuidance("ziwei")` và `profileToolGuidance` (hiện sát 500 ký tự ở hai chuỗi sau). Nếu phần ngoại lệ dài thêm làm vượt, rút gọn văn bản trong `conversation-policy.ts` mà **không bỏ** cụm bắt buộc nào của test (liệt kê bằng cách chạy `test/plugin/conversation-policy.test.ts`, `test/resubmit-routing.test.ts`, `test/http.test.ts`); không nâng ngưỡng 500 hay 1200.
- [ ] **Step 4: Cài đặt** `ziweiTemporalInstruction` thay `longCycleInstruction`, gắn vào `draftInstruction` ở chỗ cũ; chạy `npm run generate:skills`.
- [ ] **Step 5: Cập nhật tài liệu**: thêm mục "P3 annual (đã làm)" vào báo cáo audit (phạm vi, nguồn chỉ hỗ trợ thứ tự xử lý, oracle 58 ca, bất đồng can Canh, giới hạn: review nhãn AI, dữ kiện tháng nhuận chỉ ở oracle), và sửa dòng trạng thái spec thành "Phase B đã triển khai, chờ review".
- [ ] **Step 6: Chạy** `npx vitest run test/plugin test/policies test/http.test.ts test/conversation-policy.test.ts test/resubmit-routing.test.ts test/standards`. Expected: PASS. Commit `docs(ziwei): update model-facing text, skill and docs for annual-cycle`.

---

### Task 6: Cổng đầy đủ và PR

**Files:** không thêm file.

- [ ] **Step 1: Chạy** `npm run check:full-release` ở nền (không sửa `standards/` trong lúc chạy). Expected: EXIT=0. Nếu `composed-gate-adversarial` đỏ vì chậm, kiểm tra trên `main` trước khi kết luận (file này đã được nâng giới hạn ở PR #50).
- [ ] **Step 2: Push và mở PR nháp** ghi rõ: kích hoạt `annual` với phạm vi hẹp (dữ kiện tính toán), release policy cần chủ repo duyệt (xác nhận bằng lời, như P3-lite), nguồn không có công thức lưu niên (oracle là cơ sở), bất đồng can Canh, review nhãn AI, `prohibitedConclusions` không được máy quét văn xuôi. Đăng ký theo dõi PR.

---

## Self-Review

- **Spec coverage:** 4.1 card → Task 1; 4.2 hai claim rule → Task 1; 4.3 bằng chứng tứ hóa (ba đường dẫn, không entry gộp) → Task 1 workflow + Task 3 cổng bộ; 4.4 release policy + runtime + policy/skill → Task 4, 2, 5; 4.5 validator → Task 3; 4.6 normalization register → Task 1 Step 4–5 (hai dòng register, không dùng `sihua.md`); 5 kiểm thử → Task 1 (prerequisite, method-pack), 3 (pipeline), 4 (release policy); 6 rủi ro → Review Focus. Mục 7 PR 2 → toàn bộ kế hoạch này.
- **Type consistency:** `ANNUAL_CARD_ID` và các id claim rule giống nhau ở Task 1, 4, 5; `TEMPORAL_TUPLE_MISMATCH` chỉ xuất hiện ở Task 3; `isForecastLayerOpen`, `boundForecastLayers` chỉ ở Task 2.
- **Rủi ro mở:** (1) Task 1 Step 6 liệt kê test đếm theo trí nhớ của P3-lite; danh sách thật phải lấy từ lần chạy; (2) ngân sách 500 ký tự là điểm dễ vỡ nhất của Task 5; (3) nguồn của claim rule (`SKILL.md#L192-L205`, `#L173-L190`) chỉ hỗ trợ thứ tự và truy xuất, test ánh xạ nguồn có thể đòi chỉnh cột đích register; nếu có dòng khác chồng lấn hàng `exclude-safety`, dừng và báo thay vì tách dòng tùy ý; (4) cổng bộ tứ hóa là thiết kế mới so với spec (spec chỉ nêu test bác), cần chủ repo xác nhận cùng PR.
