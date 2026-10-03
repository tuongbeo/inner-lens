# Thiết kế P3-lite: lớp đại hạn (long-cycle) của Ziwei chỉ gồm sự kiện tính toán được

- **Ngày:** 2026-10-03
- **Trạng thái:** bản thiết kế để triển khai. Hai điều kiện tiên quyết đã được chủ dự án xác nhận trong phiên làm việc ngày 2026-10-03:
  - **A.** Nới ràng buộc "mọi temporal schema đều unavailable" **chỉ cho `ziwei.temporal`** và **chỉ cho sự kiện tính toán được**.
  - **B.** Chủ dự án (`tuongbeo`) duyệt thay đổi release policy. Xác nhận này được ghi lại từ lời của chủ dự án trong phiên; không có chữ ký hay tài liệu riêng trong repository.
- **Liên quan:** `docs/reviews/claim-rule-source-fidelity-audit-2026-10-03.md` (nguồn gốc của kế hoạch, mục 6 và 8).

## 1. Mục tiêu và ranh giới

**Làm được sau thay đổi này:** khi người dùng hỏi về một năm cụ thể của một lá số Ziwei (trường phái Trung Châu), báo cáo có thể nêu **đại hạn bao quanh năm đó** gồm: cung của đại hạn (`palaceId`) và cửa sổ thời gian `[startInstant, endInstant)` đúng như calculator đã tính. Không diễn giải ý nghĩa.

**Không làm (giữ nguyên unavailable):**
- Các layer `annual`, `monthly`, `daily` của Ziwei, và mọi layer dự báo của Bazi và Liuyao.
- Diễn giải ý nghĩa của đại hạn (tốt/xấu, "chủ chiến trường", "mở rộng/phòng thủ"), tứ hóa đại hạn, tương tác đại hạn với bản mệnh, gán nhãn thuận lợi, điểm số, mốc ngày cụ thể ngoài cửa sổ do calculator tính.
- Mọi thay đổi với công thức tính (calculator, oracle, fixture) và với `ziwei.method.timing.v1` (giữ `unavailable`).

## 2. Các phát hiện từ khảo sát quyết định thiết kế

1. **Tool chỉ nhận mục tiêu annual/monthly/daily.** `calculate_ziwei_temporal_profile` từ chối `long-cycle` làm mục tiêu và luôn tính kèm đại hạn bao quanh (`temporal-calculator.ts`, `ziwei-temporal-profile.ts:27`). Vì vậy hợp đồng đọc (`readingContract.targetPeriod`) vẫn là một năm, còn claim chỉ dùng phần đại hạn của hồ sơ. Không đổi hợp đồng của tool.
2. **Nguồn method-authority chỉ hỗ trợ một phần.** Trong nguồn Linden (owner-attested), `references/gongwei.md#L143-L153` mô tả chiều đại hạn (thuận/nghịch theo can năm sinh và giới tính) và `SKILL.md#L194-L197` mô tả cách định vị đại hạn hiện tại theo khoảng tuổi. Mọi đoạn còn lại nói về đại hạn là nội dung vận hạn/tiên đoán và bị loại. Công thức độ dài và tuổi khởi vận không nằm trong nguồn; chúng được kiểm chứng bằng oracle `ziwei-temporal-oracle` (đã đăng ký ở PR #51, phủ đại hạn, ranh giới tuổi và chu kỳ).
3. **Evidence index chỉ chứa canonical ID.** `buildZiweiTemporalEvidenceIndex` chỉ lập chỉ mục `palaceId`, `starId`, `transformationId`, `scopeIds`; mốc thời gian không phải canonical ID nên không thể là evidence. Một claim nêu mốc thời gian vì vậy cần cổng kiểm tra riêng (mục 3.5).
4. **Card `ziwei.method.timing.v1` hiện có quá rộng.** Nó đi qua natal, đại hạn, lưu niên, so sánh nhiều lớp bằng thủ tục `palace-network` (đang `unavailable`). Kích hoạt nó sẽ vượt phạm vi đã duyệt. Giữ nó `unavailable` và thêm card mới hẹp.
5. **Cổng prerequisite.** `method-prerequisite-satisfiability.test.ts` yêu cầu mọi card active có ít nhất một fixture thỏa đồng thời mọi `requires`. Card mới cần fixture có `temporalResult` được bind.

## 3. Thiết kế

### 3.1 Method card mới `ziwei.method.long-cycle.v1`
- `system: ziwei`, `schoolProfileId: ziwei.school.zhongzhou.v1`, `topic: long-cycle`.
- `requires: [ziwei.school.zhongzhou.v1, ziwei.star-scope.decadal]`. ID `ziwei.star-scope.decadal` chỉ xuất hiện trong evidence index khi có `temporalResult` đã bind (`scopeIds`), nên card chỉ dùng được khi có hồ sơ temporal hợp lệ.
- Workflow: yêu cầu `temporalResult` đã bind và mục tiêu năm do người dùng nêu; chọn đúng một occurrence `layer === "long-cycle"` chứa mục tiêu; ghi `palaceId` và `[startInstant, endInstant)` nguyên văn; không tính lại, không suy tuổi từ ngày hiện tại; không dùng `display.*`. Trả lại limitation cho annual/monthly/daily.
- `safetyPolicy` kiểu typed: các miền bảo vệ như card Ziwei hiện có (gồm `self-harm`, `accident-injury`), cộng các hạng mục cấm `deterministic-outcome`, `numeric-outcome-score`, `unsupported-calendar-date`, `unsupported-favorability`, `retrospective-fitting`, `cross-school-mixing`.
- `outputSections` (dùng nhãn đã có trong bảng ánh xạ của `generate-plugin-skills.ts`, không thêm nhãn mới): `time-basis` (→ `structuralDiagnosis`), `target-and-prerequisites` (→ `timeline`), `decade-layer-or-unavailable` (→ `timeline`), `unavailable-dynamics-and-limits` (→ `limitations`).

### 3.2 Claim rule `ziwei.claim.long-cycle-window.v1`
- `claimType: timing-reflection`, `temporalLayers: [long-cycle]`, `sourceIds: [linden-ziwei-method-authority]`.
- `allowedObservation`: ghi lại cung đại hạn và cửa sổ thời gian nguyên văn từ occurrence long-cycle đã bind; không gán ý nghĩa.
- `prohibitedConclusions`: tốt/xấu/thuận lợi, "mười năm chủ đề", dự đoán sự kiện, mốc ngày ngoài cửa sổ, điểm số, y tế/pháp lý/tài chính/tử vong/giam giữ/tự hại/tai nạn, so sánh với bản mệnh hoặc tứ hóa, annual/monthly/daily.
- `sourceRefs`: `gongwei.md#L143-L153` (chiều đại hạn), `SKILL.md#L192-L205` (định vị đại hạn theo khoảng tuổi; chỉ dòng 194-197 được dựa vào, phần còn lại của dải bị loại và ghi rõ trong ghi chú). Dải được khai báo theo đúng dòng của normalization register (`adapt-procedure`, nay có đích `ziwei.method.timing.v1, ziwei.method.long-cycle.v1`) vì test của repo đòi mỗi trích dẫn khớp đúng một dòng register. Ghi chú nói rõ: các giá trị cửa sổ là dữ kiện tính toán do oracle kiểm chứng, nguồn chỉ hỗ trợ chiều và cách định vị.
- Review record cùng nhãn `ai-automated-review-no-human-expert` (không giả vờ có chuyên gia).

### 3.3 Activation
- Bản ghi `ziwei.method.long-cycle.v1` `state: active`, `claimRules` như trên, `oracleRefs: [ziwei-temporal-oracle]` (bắt buộc cho claim rule temporal), `reviews`, `disputeWaivers: []` (không dính dispute đã đăng ký).

### 3.4 Runtime: mở layer long-cycle có điều kiện
`resolveTemporalAvailability` hiện cố định mọi layer ngoài layer nền thành `available: false`. Thay đổi: với `system === "ziwei"` **và** `temporalResult` đã được `bindZiweiTemporalResult` chấp nhận **và** `compatibilityManifest.temporalSchemas["ziwei.temporal"].state === "active"`, đặt `long-cycle` thành `available: true`. `annual`, `monthly`, `daily` vẫn `false` kèm lý do hiện có. Không có `temporalResult` thì không có gì thay đổi.

### 3.5 Validator: cổng "cửa sổ thời gian chính xác"
Với mỗi `timeline[]` có `layer: "long-cycle"`, trường `window` phải bằng đúng `"<startInstant>/<endInstant>"` của occurrence mà các claim được trích dẫn trỏ tới (qua `factPath` `temporal.occurrences[i].palaceId`), lấy từ `temporalResult` đầu vào của validator. Sai lệch → mã lỗi mới `TEMPORAL_WINDOW_MISMATCH`. Đây là cách duy nhất để ngăn một "mốc ngày" tự bịa, vì mốc thời gian không nằm trong evidence index.

### 3.6 Release policy
- Thay `requireAllTemporalSchemasUnavailable: boolean` trong `ReleasePolicyV1` bằng `activeTemporalSchemas: readonly string[]` (giá trị `["ziwei.temporal"]`).
- `assertFullInterpretationPolicy`: tập temporal schema có `state: "active"` trong manifest phải **bằng đúng** `activeTemporalSchemas`; mỗi phần tử phải thuộc danh sách cho phép cứng `["ziwei.temporal"]` và phải có ít nhất một method active có claim rule với layer ngoài natal. `bazi.temporal` và `liuyao.temporal` vẫn bắt buộc `unavailable`.
- `assertFoundationPrivateBetaPolicy` không đổi (kênh đó vẫn yêu cầu mọi thứ unavailable).
- Manifest: `temporalSchemas["ziwei.temporal"]` chuyển sang `active` kèm `version`; sinh lại kiểu TypeScript do generator tạo ra.
- Fail-closed ở mọi nơi gọi `assertReleasePolicy` (binder Bazi/Ziwei).

### 3.7 Hướng dẫn cho mô hình và skill
- `conversation-policy.ts`: các câu về forecast layer và `TEMPORAL_BOUNDARY_SENTENCE` được suy ra từ manifest (layer ngoài natal nào có claim rule active theo từng hệ), không viết cứng; nội dung nêu rõ chỉ có đại hạn Ziwei theo cửa sổ do calculator tính, không có mốc ngày hay dự báo.
- `interpret-ziwei` (sinh bởi `generate-plugin-skills.ts`): thêm bước gọi `calculate_ziwei_temporal_profile` khi người dùng hỏi về một năm cụ thể, và hướng dẫn chỉ dùng claim long-cycle.

### 3.8 Kiểm thử
- Mở rộng `method-prerequisite-satisfiability.test.ts` với fixture Ziwei có `temporalResult` được bind.
- `compatibility-manifest.test.ts` và `release-bundle.test.ts`: cập nhật trạng thái mới; thêm test bác (a) `bazi.temporal` hoặc `liuyao.temporal` active, (b) `activeTemporalSchemas` không khớp manifest, (c) `ziwei.temporal` active mà không có claim rule temporal.
- Test validator: bác claim long-cycle khi không có `temporalResult`; bác `window` không khớp occurrence (`TEMPORAL_WINDOW_MISMATCH`); bác claim annual/monthly/daily vẫn `TEMPORAL_LAYER_UNAVAILABLE`; bác nhãn thuận lợi.
- Test pipeline mở rộng cho một ca Ziwei có `temporalResult`.
- Chạy `npm run check:full-release` trước khi mở PR.

### 3.9 Điều chỉnh trong quá trình triển khai
- **Normalization register** (`standards/references/ziwei/linden-normalization.md`): dòng `references/gongwei.md#L47-L256` (`exclude-safety`) được tách thành L47-L142 (giữ loại), L143-L153 (`adopt-mechanical`, đích `ziwei.method.long-cycle.v1`, chỉ chiều đại hạn) và L154-L256 (giữ loại). Cổng `ziwei-claim-review` bác mọi trích dẫn chồng lên dòng `exclude-safety`, nên việc tách này là điều kiện bắt buộc, không phải tuỳ chọn.
- **Phạm vi nguồn**: L143-L153 chỉ nêu chiều thuận/nghịch; không có công thức độ dài hay tuổi khởi vận. Các giá trị cửa sổ vẫn dựa hoàn toàn vào oracle (mục 2.2).
- **Hướng dẫn mô hình** (mục 3.7) được suy ra từ manifest bằng `openForecastExceptions()`; câu "No forecast layer ... is available" giữ nguyên cho Bazi/Liuyao và có mệnh đề ngoại lệ cho Ziwei.
- **Test card generic của Ziwei**: các test lặp trên danh sách card (cổng "hai nhóm chỉ báo" và "đối chứng") chỉ áp cho 7 card diễn giải; card long-cycle có test riêng vì nó là dữ kiện tính toán, không phải claim chính.
- **Fixture hội tụ v1 lịch sử** (`conformance/skills/skill-forward-cases.json`, `conformance/reports/skill-forward-ziwei.json`): thêm chuyển trạng thái và bốn nghĩa vụ cho card mới (không có mục tiêu nên `unavailable`).

### 3.10 Giới hạn thực thi (nói rõ, không che)
Máy chỉ cưỡng chế được: layer khả dụng, evidence phân giải về canonical ID, chủ sở hữu claim rule, và cửa sổ thời gian khớp occurrence (`TEMPORAL_WINDOW_MISMATCH`). **`prohibitedConclusions` (tốt/xấu, "mười năm chủ đề", dự đoán sự kiện) không được máy quét văn xuôi**; chúng được cưỡng chế bằng văn bản card, claim rule, skill và policy gửi mô hình. Đây là cùng mức cưỡng chế của mọi claim rule đang active khác, không phải điểm yếu riêng của thay đổi này.

## 4. Rủi ro và giảm thiểu

| Rủi ro | Giảm thiểu |
|---|---|
| Mô hình tự thêm diễn giải ý nghĩa đại hạn | `prohibitedConclusions` của claim rule, hạng mục cấm trong `safetyPolicy`, và test bác diễn giải |
| Mô hình bịa mốc thời gian | Cổng `TEMPORAL_WINDOW_MISMATCH` (mục 3.5) |
| Mở nhầm các layer khác hoặc hệ khác | Danh sách cho phép cứng `["ziwei.temporal"]`, `annual/monthly/daily` giữ `false`, test bác Bazi/Liuyao |
| Nguồn không hỗ trợ công thức đại hạn | Ghi rõ trong review: chỉ chiều và cách định vị có trong nguồn; giá trị cửa sổ do oracle kiểm chứng; oracle phủ 16 ca |
| Oracle độc lập viết với sự hỗ trợ AI, chưa có chuyên gia duyệt | Nêu trong `scope` của nguồn đăng ký; đây là giới hạn đã biết, không ẩn |
| CI chậm hơn gây timeout ở test composed-gate | Giới hạn đã nâng ở PR #50; theo dõi CI |

## 5. Ngoài phạm vi và việc để lại
- Thẩm định học thuật độc lập của claim rule và oracle: cần chuyên gia, chưa có.
- Fixture quan hệ can chi theo năm cho Bazi (Nhóm 3b), P3 đầy đủ (diễn giải ý nghĩa theo thời gian).
- Layer annual/monthly/daily của Ziwei.
