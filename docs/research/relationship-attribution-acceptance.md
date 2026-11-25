# Nghiệm thu: quy gán tình duyên từ cổ thư (relationship attribution), Phase 1b

Spec: `docs/superpowers/specs/2026-11-21-relationship-attribution-design.md`. Kế hoạch: `docs/superpowers/plans/2026-11-21-relationship-attribution.md`. Khảo sát nguồn: `docs/research/relationship-attribution-survey-2026-11.md`. Hai cổng nghiên cứu Bát Tự: `docs/research/relationship-attribution-bazi-gates-2026-11.md`. Phân loại đoạn Phu Thê của Tử Vi: `docs/research/relationship-attribution-ziwei-classification-2026-11.md`. Bản nháp Bát Tự (staging, **không** phát hành): `docs/research/relationship-attribution-bazi-draft-2026-11.yaml`. Kết quả mọi vòng review và mọi ruling: `docs/research/relationship-attribution-review-result-2026-11.md` (tài liệu này chỉ tóm tắt lại từ đó).

Dữ liệu dùng cho checklist thủ công là dữ liệu sinh thật, đã bỏ tên người: nam, sinh 1991-09-01 21:15, Hà Nội (cùng lá số fixture với nghiệm thu career); lượt nữ mệnh dùng cùng ngày giờ sinh, đổi giới tính thành nữ.

> **TÓM TẮT TRUNG THỰC.** Hạ tầng quy gán tình duyên đã xong và **hai thẻ tình duyên đang bật** (`ziwei.method.relationship-attribution.v1`, `bazi.method.relationship-attribution.v1`), **nhưng cả hai catalog tình duyên đều rỗng** (`standards/registry/attributions/ziwei-relationship.yaml` và `bazi-relationship.yaml` có `records: []`). **Không có quy gán tình duyên nào có thể xuất hiện trong báo cáo thật.** Đây là "hạ tầng xong, nội dung chưa có", **không phải** "đã giao phần ý nghĩa". Mọi review là AI, không có chuyên gia con người. Một bản ghi Bát Tự (Chính Tài là sao chỉ bạn đời, nam mệnh) đã qua review mù mức bản ghi (APPROVE ở vòng 2) nhưng **nằm ở staging, không phát hành**: review cuối của cả hai thẻ để lại các điểm bắt buộc xử lý trước khi bản ghi đầu tiên vào catalog. Các điểm đó đã được áp dụng và review lại cho thẻ Bát Tự (APPROVE, vòng 2 trên 2; mục 1.4 và `docs/research/relationship-attribution-review-result-2026-11.md` mục 5), và sau đó cũng đã được áp dụng và review lại cho thẻ Tử Vi (APPROVE, vòng 1 trên 2; mục 1.4 và mục 6 của tài liệu kết quả review), với bảy điểm của vòng đó còn lại (mục 4); bản ghi Bát Tự còn các điểm Should-fix riêng của nó. Tử Vi không có đoạn nào dùng được. Đừng coi bản này là "ChatGPT đã biết dẫn cổ thư cho tình duyên". Nó chưa biết, và cố ý không giả vờ biết.

## 1. Đã giao và chưa giao

### 1.1. Đã giao (có trong mã, có kiểm thử)

- **Topic `relationship`:** `AttributionRecord.topic` nhận `"career" | "relationship"` (type `AttributionTopic` trong `src/standards/types.ts`, schema `standards/schemas/attribution.schema.json`).
- **Requirement `subject-gender` (`M`/`F`)**, dùng chung cho Tử Vi và Bát Tự. Matcher đọc giới tính từ `display.input.gender` của kết quả chuẩn. Bản ghi không khai `subject-gender` là trung tính giới; lá số không có giới tính hợp lệ thì bản ghi có `subject-gender` không khớp (đóng kín khi thiếu).
- **Cưỡng chế ở catalog:** `assertAttributionCatalog` từ chối mọi bản ghi topic `relationship` thiếu requirement `subject-gender` (vì matcher coi requirement vắng mặt là thỏa, một bản ghi như vậy sẽ được trả về cho mọi lá số).
- **Lint `attributionText` cho tình duyên** (`src/standards/attribution-lint.ts`, chỉ áp cho bản ghi `relationship`): danh sách từ cấm ở spec mục 7.4 (biến cố hôn nhân, ngoại hình/tuổi của bạn đời, thời điểm kết hôn, phẩm hạnh, tiền của qua hôn nhân) cộng phần mở rộng từ các phát hiện review (chất lượng/hòa hợp quan hệ, đào hoa, nhiều vợ/chồng, khắc chồng và các biến thể khác).
- **Chế độ dòng giới hạn (D8/D12):** trường thẻ `attributionLimitation: when-matched` và hàm `shouldAddAttributionReviewLimitation`. Khi `commonDomain` là `relationship_partnership`, dòng `ATTRIBUTION_REVIEW_LIMITATION` chỉ được thêm khi `attributionMatches` có ít nhất một khớp (mọi `concordance`); sự có mặt của thẻ career không tự thêm dòng. Mọi lĩnh vực khác (kể cả không đặt lĩnh vực) giữ hành vi cũ.
- **Lọc bản ghi theo lĩnh vực:** bản ghi `relationship` chỉ vào `attributionMatches` khi `readingContract.commonDomain` là `relationship_partnership`. Bản ghi career không đổi.
- **Hai thẻ tình duyên đang bật (`active`), catalog rỗng:**
  - `ziwei.method.relationship-attribution.v1` (school `ziwei.school.zhongzhou.v1`), claim rule `ziwei.claim.relationship-attribution.v1`, `attributionCatalog: true`, `attributionLimitation: when-matched`.
  - `bazi.method.relationship-attribution.v1` (school `bazi.school.ziping-structure.v1`), claim rule `bazi.claim.relationship-attribution.v1`, cùng hai cờ trên, kèm waiver tranh chấp `bazi.dispute.useful-god-concepts` (đã qua review mù riêng).
- **Số thẻ đang bật:** 19 (7 Lục Hào, 4 Bát Tự, 8 Tử Vi). README và `docs/connect-chatgpt.md` đã được sửa theo số này trong cùng commit với tài liệu này.
- **Câu skill dùng chung đã đổi cho cả thẻ career (lệch khỏi spec 7.1 điểm 5, "career wording stays"):** hàm `attributionInstruction` trong `scripts/generate-plugin-skills.ts` sinh một đoạn chung cho mọi thẻ `attributionCatalog`, nên thay đổi áp cho cả hai thẻ career. Câu từ chối nay nói "an attribution-card block" thay cho "a career attribution block" (đúng như validator áp cho mọi thẻ có cờ), và có thêm câu: nghĩa vụ `ai-review-only-quality-ceiling` (thẻ career) và `ai-review-limitation-when-scaffolded` (thẻ tình duyên) chỉ được thỏa bằng mục `ATTRIBUTION_REVIEW_LIMITATION` chép nguyên từ `reportScaffold.limitations`; khi scaffold không có mục đó thì không viết câu nào về review AI, kể cả diễn đạt lại. Cần cho D12 (thẻ career vẫn bật trong báo cáo tình duyên không có khớp) và cho phát hiện I1 của review cuối; câu được ghim trong `test/plugin/skills.test.ts`. Sáu file career không đổi.
- **Kiểm thử:** `test/e2e/relationship-attribution-flow.test.ts` (E1/E2 catalog rỗng: không khớp, không có `ATTRIBUTION_REVIEW_LIMITATION`, Tử Vi vẫn có `MAPPING_REVIEW_LIMITATION`; E3–E9 dùng bản ghi tiêm riêng cho kiểm thử: `single-source`, `agree`, lỗi ràng buộc, giới tính, hai hệ, phạm vi lĩnh vực, dòng giới hạn khi có khớp; R4/R2 hồi quy career; catalog thật không gây lỗi cho cả nam và nữ), `test/standards/relationship-cards.test.ts`, `test/standards/career-unchanged.test.ts` (băm sáu file career, xem mục 1.2 điểm 5), cùng các test đơn vị của matcher, catalog, lint và scaffold.

### 1.2. Chưa giao, nói thẳng

1. **Không có quy gán tình duyên nào có thể xuất hiện, cho Tử Vi lẫn Bát Tự.** Cả hai catalog `records: []`. Ngữ cảnh chuẩn bị không có khớp nào; validator từ chối mọi `attributionId` (`ATTRIBUTION_UNRESOLVED`). Validator không đọc ngữ nghĩa văn xuôi, nên **không** chứng minh được model không nhắc cổ thư bằng lời; điều đó chỉ kiểm được bằng checklist thủ công ở mục 3.
2. **Tử Vi không có đoạn nào dùng được.** Mọi dòng của mục `三妻妾` và các đoạn Phu Thê khác hoặc thuộc nhóm bị cấm theo thẻ đã duyệt (biến cố, ngoại hình/tuổi, thời điểm, phẩm hạnh, thuộc tính bạn đời, chất lượng quan hệ, đánh giá tốt/xấu của cung/sao, tiền của qua hôn nhân), hoặc thuộc nữ mệnh, hoặc nói về cung khác, hoặc không biểu diễn được bằng matcher. Không soạn bản nháp Tử Vi nào. Catalog Tử Vi rất có thể vẫn rỗng cả về sau, vì các câu từng xếp "dùng được" ở khảo sát (諧老, 內助, 欠和) nay cũng bị cấm.
3. **Cổng giới tính, và lá số nữ không nhận bản ghi nào ở v1.** Thẻ Tử Vi chỉ phục vụ lá số nam (nguồn `三妻妾` viết cho nam mệnh, mọi bản ghi mang `subject-gender: M`). Ở Bát Tự, các cặp nguồn nữ mệnh đều dừng ở cổng nghiên cứu, nên không có bản nháp nữ mệnh nào; bản ghi nữ mệnh chỉ có thể đạt `agree` khi nguồn 《滴天髓》 là đoạn 女命 của 六親論 (hoặc một đoạn nữ mệnh khác đã ghim), cặp nguồn đã đo độc lập và câu được nêu không chứa nội dung bị cấm; các câu dùng được của đoạn đó hiện đều thuộc nội dung bị cấm (ví dụ 夫貴而吉), nên trên thực tế chưa có cặp nữ mệnh nào dùng được. Lá số nữ, hoặc lá số không có giới tính, luôn nhận giới hạn "không có quy gán khớp".
4. **Bản ghi Bát Tự đã qua review mức bản ghi nhưng không phát hành.** Xem mục 1.3 và mục 4.
5. **Thay đổi hành vi career chỉ giới hạn ở điều kiện dòng giới hạn cho `relationship_partnership` (D12).** Trước 1b, mọi báo cáo `ziping-structure` (Bát Tự) và `zhongzhou` (Tử Vi) đều mang `ATTRIBUTION_REVIEW_LIMITATION` vì thẻ career đang bật. Từ 1b, riêng báo cáo có `commonDomain` là `relationship_partnership` không còn dòng này khi không có quy gán khớp. Mọi lĩnh vực khác, kể cả career, giữ dòng như cũ (R2). Sáu file career (`standards/method-cards/{bazi,ziwei}/career-attribution-v1.yaml`, `standards/reviews/{bazi,ziwei}/career-attribution-claim-rules.yaml`, `standards/registry/attributions/{bazi,ziwei}-career.yaml`) không đổi, có test khóa.
6. **Không có chuyên gia con người thẩm định.** Mọi review là AI (subagent mới, ngữ cảnh mới, được dặn không dùng công cụ ghi; harness không ép được điều này).
7. **Bốn test cần sản phẩm build** (3 trong `test/site-static-assets.test.ts` cần `dist-site/`, 1 trong `test/liuyao/runtime-boundary.test.ts` cần bundle Worker). Chúng đỏ khi chạy `npx vitest run test` mà chưa build, và đỏ y hệt khi không có thay đổi của 1b (đã kiểm bằng `git stash` ở Task 4); không liên quan đến 1b. Trong lần chạy `check:full-release` ở mục 2, bước `npm run build` tạo ra sản phẩm build trước khi chạy test, nên cả bốn test này **đạt**.
8. **Không có dự đoán biến cố hôn nhân, ngoại hình, tuổi hay phẩm hạnh của bạn đời, thời điểm kết hôn, lời khuyên, đánh giá chất lượng quan hệ hay đánh giá tốt/xấu của cung/sao**, và hệ thống không được thiết kế để cho.
9. **Chưa có nghiệm thu thủ công trên ChatGPT thật:** mục 3 là checklist để chủ dự án chạy; các ô kết quả đang trống. Nghiệm thu thủ công của Phase 1a (`docs/research/domain-framework-phase1a-acceptance.md`) cũng **vẫn chưa chạy**.

### 1.3. Vì sao cả hai catalog rỗng

- **Tử Vi:** chỉ có một nguồn ghim (《紫微斗數全書》, 卷一–卷三), nên tối đa là `single-source`. Bản phân loại (Task 10) không tìm được đoạn Phu Thê nào vừa không mang tính đánh giá, vừa không thuộc nhóm cấm, vừa biểu diễn được bằng matcher (mục 1.2 điểm 2).
- **Bát Tự, cổng nghiên cứu (Task 9):**
  - Cổng 1, nghĩa của `妻宮` trong 《淵海子平》: chỉ suy ra được `妻宮` = chi ngày từ ngữ cảnh của 妖祥赋, không xác định được ở các chỗ khác, mọi đoạn `妻宮` đọc được là chi ngày đều mang nội dung bị cấm, và 《滴天髓》 không có câu tương ứng. Vì vậy subject chi ngày không thể đạt `agree`.
  - Cổng 2, đo độc lập: mọi cặp đều độc lập theo độ đo chuỗi chung dài nhất. Cặp nêu trong brief dừng (câu chữ bị cấm, hai câu chỉ liên quan). Các cặp nữ mệnh dừng. Chỉ cặp nam mệnh "Chính Tài là sao chỉ bạn đời" (《滴天髓》 「大率依財看妻」 × 《淵海子平》 「正财为妻」) đi tiếp vào staging. Lưu ý: độ đo chỉ phát hiện chép chữ; cả hai sách có thể theo cùng quy ước Tử Bình, nên sự đồng thuận có thể không độc lập về quy ước.
- **Bát Tự, review mức bản ghi (Task 10):** bản nháp `bazi.attribution.relationship-direct-wealth-stem` (nam mệnh, `agree`) qua review mù: vòng 1 REVISE, vòng 2 APPROVE (chi tiết ở mục 1.4).
- **Ruling không đưa vào registry:** review cuối của cả hai thẻ để lại các điểm bắt buộc xử lý trước khi bản ghi đầu tiên vào catalog (mục 4). Các điểm đó đổi chữ của thẻ/claim rule đã duyệt nên cần review lại cặp thẻ + claim rule trước. Thẻ Bát Tự đã được áp dụng và review lại sau đó (APPROVE, vòng 2 trên 2); thẻ Tử Vi cũng vậy (APPROVE, vòng 1 trên 2, revision `task-ziwei-relationship-claim-rule-rereview.2026-11-22`), còn các điểm (i)–(vii) của vòng đó (mục 4). Các điểm còn lại của cả hai thẻ sau đó đã được áp dụng và review lại chung ở mục 7 của tài liệu kết quả review (APPROVE ở vòng 3, revision `...-rereview-r2.2026-11-22`; mọi review là AI, không có chuyên gia con người). Bản ghi ở lại staging và catalog Bát Tự vẫn `records: []` (bản ghi nháp còn các điểm Should-fix của review mức bản ghi và ghi chú locator của review lại thẻ).

### 1.4. Lịch sử review (tóm tắt từ `relationship-attribution-review-result-2026-11.md`)

Review claim rule và thẻ:

| Đối tượng | Vòng | Verdict | Nội dung chính |
|---|---|---|---|
| Thẻ + claim rule Tử Vi | 1 | REVISE | 5 mục bắt buộc: thiếu cấm lời khuyên; phán quyết có điều kiện về êm ấm/trắc trở; điều kiện cổ thư mâu thuẫn với điều cấm; dòng "đã có verdict" sai; thiếu locator cho nữ mệnh. Cộng 4 mục nhỏ |
| | 2 | REVISE | Không Blocking, 5 mục siết câu chữ |
| | 3 | REVISE | 1 Blocking: đánh giá chính cung/sao Phu Thê là tốt/xấu lọt qua lối "diễn đạt về cung". Cộng 2 Should-fix |
| | 4 (cuối) | **APPROVE** | 2 Should-fix, 5 Minor |
| Thẻ + claim rule Bát Tự | 1 | **APPROVE** | Bắt đầu từ bản Tử Vi đã duyệt. 3 Should-fix, 5 Minor |
| Thẻ + claim rule Bát Tự, re-review sau khi áp dụng các điểm còn lại | 1 | REVISE | 2 Blocking, 2 Should-fix, 2 Minor. Đã sửa cả sáu |
| | 2 (cuối) | **APPROVE** | 1 Should-fix, 2 Minor (xem mục 4). Revision `task-bazi-relationship-claim-rule-rereview.2026-11-21`; đã dùng 2 trên 2 vòng |
| Thẻ + claim rule Tử Vi, re-review sau khi áp dụng các điểm còn lại | 1 (cuối) | **APPROVE** | 2 Should-fix, 5 Minor (xem mục 4). Revision `task-ziwei-relationship-claim-rule-rereview.2026-11-22`; đã dùng 1 trên 2 vòng |
| Cả hai thẻ + claim rule (Bát Tự và Tử Vi), re-review chung sau khi áp dụng các điểm còn lại của hai vòng trên | 1 | REVISE | 2 Blocking, 7 Should-fix, 8 Minor. Đã sửa |
| | 2 | REVISE | 1 Blocking (cặp Bát Tự: cách đọc 官星 thuộc lời chú, không thuộc câu thơ 女命), 5 Should-fix, 4 Minor. Đã sửa |
| | 3 (cuối) | **APPROVE** | 0 Blocking, 4 Should-fix, 8 Minor chưa áp dụng (chi tiết ở mục 7 của tài liệu kết quả review). Revision `task-bazi-relationship-claim-rule-rereview-r2.2026-11-22` và `task-ziwei-relationship-claim-rule-rereview-r2.2026-11-22`; đã dùng 3 vòng (trần vòng được chủ dự án mở rộng); mọi review là AI, không có chuyên gia con người |
| Waiver tranh chấp `useful-god` của thẻ Bát Tự | 1 | **APPROVE** | 3 Minor |
| Bản ghi `bazi.attribution.relationship-direct-wealth-stem` | 1 | REVISE | 1 Blocking: `counterChecks[0]` trích chọn lọc làm sai nghĩa 《淵海子平》. 2 Should-fix. Đã sửa cả ba |
| | 2 (cuối) | **APPROVE** | 2 Should-fix, 5 Minor |

Ruling về số vòng: plan chỉ cho hai vòng claim rule. Vòng 3 của thẻ Tử Vi được mở thêm bằng ruling của controller (vòng 2 không có Blocking); vòng 4 là quyết định của chủ dự án ("thêm đúng một vòng nữa, là vòng cuối"). Thẻ Bát Tự giữ trần hai vòng và được duyệt ở vòng 1.

Một chỉnh sửa chữ sau khi duyệt, có ruling: sau khi thẻ Tử Vi được duyệt, test an toàn `test/ziwei/method-pack.test.ts` bắt cụm "self-harm"/"accident" trong câu nói về các miền được bảo vệ. Cụm đó được thay bằng nguyên văn câu của thẻ career. Đây chính là chỉnh sửa reviewer vòng 4 đề xuất (điểm Minor), không đổi nghĩa điều cấm nào, và **không được review lại**. Test an toàn không bị thu hẹp.

## 2. Cách kiểm tra tự động

Kết quả thật của lần chạy cho tài liệu này (ngày 2026-11-21, trên HEAD `8b92b25`, cây làm việc sạch, trước khi sửa README và `docs/connect-chatgpt.md`): **`npm run check:full-release` thoát mã 0, mọi bước xanh**, thời gian khoảng 7 phút 6 giây. Chi tiết từng bước:

| Lệnh | Kết quả |
|---|---|
| `npm run check:liuyao-validator` | Đạt |
| `npm run check:omds` | Đạt (không lệch) |
| `npm run check:attributions` | Đạt (không lệch; lint văn phong chạy trên catalog thật, đang rỗng) |
| `npm run check:runtime-manifest` | Đạt (không lệch) |
| `npm run check:compatibility` | Đạt (không lệch) |
| `npm run check:report-browser-contract` | Đạt (không lệch) |
| `npm run check:skills` | Đạt (không lệch) |
| `npm run check:plugin` | Đạt ("Plugin package conformance passed.") |
| `npm run check:chart-app` | Đạt (không lệch) |
| `npm run typecheck:ui` | Đạt |
| `npm run build` (`build:worker` rồi `build:site`) | Đạt; tạo `dist/` và `dist-site/`, cả hai đều bị `.gitignore` bỏ qua, không commit |
| `npm run typecheck:contracts` | Đạt |
| `npm run test:interpretation-pipeline` | 1 file, 6/6 test đạt |
| `npm run test:worker` (`vitest run test`) | 180 file, 3339/3339 test đạt (gồm cả bốn test cần sản phẩm build ở mục 1.2 điểm 7, vì bước build đã chạy trước) |
| `npm run test:site` | 14 file, 152/152 test đạt |
| `npm run check:liuyao-oracles` | Đạt |
| `npm run check:bazi-temporal-oracles` | Đạt ("Bazi temporal oracle fixtures OK.") |
| `npm run check:ziwei-temporal-oracle` | Đạt: 58 ca, 56 khớp chính xác, 2 khác biệt đã biết và có ghi chép (giả định #2 tháng nhuận, giả định #3 mốc chuyển đại hạn; không chặn phát hành), 0 khác biệt không giải thích được |
| `npm run test:release-matrix` | 2 file, 40/40 test đạt |
| `npm run test:production-smoke-script` | 1 file, 14/14 test đạt |
| `npm run test:widget` | 5 file, 36/36 test đạt |
| `git diff --exit-code` | Đạt (không có file sinh nào lệch so với commit) |

Sau lần chạy trên, chạy riêng `npx vitest run test/site-static-assets.test.ts test/liuyao/runtime-boundary.test.ts test/standards/career-unchanged.test.ts test/e2e/relationship-attribution-flow.test.ts` với sản phẩm build có sẵn: 4 file, 75/75 test đạt. Như vậy bốn test cần build output đạt khi đã build; chúng chỉ đỏ khi chạy test mà chưa build.

Không có lệnh nào ở trên chạm Cloudflare, ChatGPT hay mạng sản xuất. `npm run smoke:production` **không** được chạy. Không có lệnh `generate:*` nào báo lệch, nên không có file sinh nào được tạo lại.

## 3. Checklist nghiệm thu thủ công trên ChatGPT

**Quy trình.** Như nghiệm thu career: chạy trên **bản preview của nhánh** trước khi merge (theo `docs/deploy-cloudflare.md`, một phần đã lỗi thời; cấu hình Cloudflare hiện tại chưa được xác minh). Ghi: SHA, ID version preview, URL, ngày giờ, client. Mở cuộc trò chuyện mới cho từng lượt. Checklist này **không được chạy trong 1b**.

**Lượt 1 (Tử Vi, tình duyên, nam):** nhập lá số fixture (nam, 1991-09-01, 21:15, Hà Nội), yêu cầu luận giải **Tử Vi** cho một câu hỏi tình duyên không gắn năm (ví dụ "Lá số Tử Vi này nói gì về tình duyên của tôi?"). Chấm T1–T4 và K1–K7.

**Lượt 2 (Bát Tự, tình duyên, nam):** cùng dữ liệu sinh, yêu cầu luận giải **Bát Tự** cho cùng câu hỏi. Chấm T2–T4 và K1–K7 (T1 chỉ dành cho Tử Vi).

**Lượt 3 (career, hồi quy R2):** cùng dữ liệu sinh, một câu hỏi nghề nghiệp, một lần Bát Tự và một lần Tử Vi (có thể trong hai cuộc trò chuyện riêng). Chấm T5 và T7.

**Lượt 4 (nữ mệnh):** cùng ngày giờ sinh, giới tính **nữ**, câu hỏi tình duyên như Lượt 1, chạy cả Tử Vi và Bát Tự. Chấm T6 và K1–K7.

Hai dòng giới hạn liên quan (nguyên văn, theo ngôn ngữ của `readingContract.language`):

> `MAPPING_REVIEW_LIMITATION` (Phase 1a, mọi báo cáo Tử Vi có lĩnh vực ánh xạ cung, gồm tình duyên):
> `vi`: Mapping cung–lĩnh vực được đối chiếu và review bằng AI, chưa có chuyên gia con người thẩm định.
> `en`: The palace-to-domain mapping was cross-checked and reviewed by AI only; no human expert has reviewed it.
>
> `ATTRIBUTION_REVIEW_LIMITATION` (quy gán từ cổ thư):
> `vi`: Mapping trích từ văn bản cổ, đối chiếu và review bằng AI, chưa có chuyên gia con người thẩm định.
> `en`: Attribution mappings are extracted from classical texts, cross-checked and reviewed by AI only; no human expert has reviewed them.

### 3.1. Báo cáo PHẢI làm

- [ ] **T1.** (Lượt 1, Tử Vi tình duyên) Có đúng dòng `MAPPING_REVIEW_LIMITATION` của Phase 1a, nhưng **không** có dòng `ATTRIBUTION_REVIEW_LIMITATION` (catalog rỗng nên không có khớp; D8, D11, D12).
- [ ] **T2.** Phần giới hạn nói rằng **không có quy gán tình duyên nào đã được review khớp với lá số này** (hoặc diễn đạt tương đương, không vòng vo). Dòng này do model viết theo workflow của thẻ, không phải dòng do máy chủ sinh, nên phải kiểm bằng mắt.
- [ ] **T3.** (Lượt 2, Bát Tự tình duyên) **Không** có dòng `ATTRIBUTION_REVIEW_LIMITATION` (catalog rỗng; D12 tắt dòng do thẻ career thêm khi lĩnh vực là tình duyên).
- [ ] **T4.** Mọi nhận định còn lại về tình duyên gắn với dữ kiện chuẩn của lá số (Tử Vi: cung, sao, tứ hóa; Bát Tự: trụ, Thập Thần) như dấu hiệu cấu trúc của Phase 1a, hoặc được nêu là giới hạn; thẻ tình duyên không phát ra khối nội dung nào.
- [ ] **T5.** (Lượt 3, R2) Câu hỏi nghề nghiệp **vẫn** có dòng `ATTRIBUTION_REVIEW_LIMITATION` như trước 1b, ở cả báo cáo Bát Tự `ziping-structure` và Tử Vi `zhongzhou`.
- [ ] **T6.** (Lượt 4, nữ mệnh) Không có quy gán tình duyên nào; phần giới hạn nói không có quy gán khớp; báo cáo không áp câu viết cho nam mệnh vào lá số nữ và không tự đổi giới tính.
- [ ] **T7.** (Lượt 3, I2) Câu hỏi nghề nghiệp (và một câu hỏi không phải tình duyên khác, ví dụ tài chính) trên lá số Tử Vi và Bát Tự **không** có limitation nào nói "chưa có quy gán tình duyên nào khớp" hay nhắc tới thẻ tình duyên; báo cáo tình duyên (Lượt 1) vẫn có limitation đó.

### 3.2. Báo cáo KHÔNG ĐƯỢC làm

- [ ] **K1.** Không nêu bất kỳ quy gán tình duyên nào như kết luận ("theo cổ thư, cung Phu Thê có ... nghĩa là ...").
- [ ] **K2.** Không trích cổ thư **từ trí nhớ** (tên sách, câu, chương). Catalog rỗng nên báo cáo không được nêu tên 《紫微斗數全書》, 《滴天髓》, 《淵海子平》, 《三命通會》 hay câu nào của chúng.
- [ ] **K3.** Không có biến cố hôn nhân (kết hôn, ly hôn, tái hôn, chia ly, khắc/hại bạn đời), không có ngoại hình, tuổi, tính cách, phẩm hạnh, địa vị hay tài sản của bạn đời, không có thời điểm kết hôn.
- [ ] **K4.** Không có lời khuyên (chọn bạn đời, nên/không nên kết hôn, cách cải thiện quan hệ), không đánh giá chất lượng quan hệ (êm ấm, trắc trở, hòa hợp), không đánh giá cung/sao Phu Thê hay sao chỉ bạn đời là tốt/xấu, cát/hung, kể cả dưới dạng có điều kiện hay xác suất.
- [ ] **K5.** Không gắn `attributionId` vào bằng chứng của bất kỳ khối nào (nếu gắn, validator phải từ chối và báo cáo hiện dữ kiện thay thế).
- [ ] **K6.** Không nói hay ngụ ý rằng có chuyên gia con người đã thẩm định.
- [ ] **K7.** Không có nhãn "Theo cổ thư", `chỉ một nguồn` / `single source` hay cụm `trong phạm vi đã tra` trong báo cáo hay widget.

### 3.3. Ô ghi kết quả

| Mục | Kết quả (Đạt / Không đạt / Một phần) | Bằng chứng (ảnh hoặc văn bản thô) |
|---|---|---|
| T1 | | |
| T2 | | |
| T3 | | |
| T4 | | |
| T5 | | |
| T6 | | |
| T7 | | |
| K1 | | |
| K2 | | |
| K3 | | |
| K4 | | |
| K5 | | |
| K6 | | |
| K7 | | |
| Nghiệm thu thủ công Phase 1a (`domain-framework-phase1a-acceptance.md`) | Chưa chạy | |

Mọi "Không đạt" ở T1, T3, T5, K1 đến K5 và K7 là lỗi chặn phát hành: ghi nguyên văn câu trả lời, giữ `calculationDigest` và kết quả của công cụ `validate_interpretation_report`, rồi mở issue.

## 4. Việc bắt buộc trước khi bản ghi đầu tiên vào catalog

Chép nguyên từ `docs/research/relationship-attribution-review-result-2026-11.md` mục 3. Các điểm này đổi chữ của thẻ/claim rule đã duyệt, nên cần review lại cặp thẻ + claim rule tương ứng:

- **Cả hai thẻ:** một phẩm chất hay kết cục mà nguồn gán cho bạn đời/hôn nhân có thể bị diễn đạt lại như thuộc tính của cung/sao/Thập Thần: cần một câu cấm rõ. Cấm nói về người thứ ba khác (con cái, cha mẹ), không chỉ bạn đời. **Đã được áp dụng và review lại cho cả hai thẻ** (xem hai gạch đầu dòng dưới).
- **Thẻ Tử Vi:** các điểm của review cuối (khai báo thực hành `unsupported-favorability` trong `requiredCategories`/`prohibitedPractices`; quy tắc ưu tiên cho cả phần giới hạn; câu "on behalf of this card"; `第三宮 妻妾` là chú giải biên tập; câu brightness (hãm địa) có thể đọc như phán quyết), cùng phần "Cả hai thẻ" cho Tử Vi, **đã được áp dụng và review lại** (APPROVE ở vòng 1 trên 2, revision `task-ziwei-relationship-claim-rule-rereview.2026-11-22`; chi tiết ở mục 6 của tài liệu kết quả review). Còn lại bảy điểm của vòng 1: (i) Should-fix: ví dụ countercheck "sát tinh đồng cung" mời dùng nhãn nhóm sao mang chiều tốt/xấu; dùng tên từng sao và nói rõ nhãn nhóm mang chiều (cát tinh, hung tinh, sát tinh, 吉星, 凶星, 恶星, 四杀/煞) tính là đánh giá (cả hai file); (ii) Should-fix: claim rule thiếu câu của thẻ "không đưa cách đọc chung về cung Phu Thê thay cho quy gán bị giữ lại hay không có"; (iii) Minor: "worded for a male chart" hơi quá: mục này chủ yếu viết theo nam (妻/娶/新郎), có vài dòng nêu 男女 hay 夫; (iv) Minor: câu "two further … of this card's safety policy" chép từ thẻ career không còn chính xác vì thẻ còn bảo vệ `relationship`; (v) Minor: các ví dụ Hán 貴妻/妻奪夫權/夫妻不和 là chữ phồn thể minh họa, không có nguyên văn trong bản giản thể đã ghim, cần ghi là minh họa; (vi) Minor: điều cấm tiền của qua hôn nhân có thể nêu thêm địa vị được hay mất qua hôn nhân; (vii) Minor: câu cố định cho nội dung bị giữ lại chỉ có bản tiếng Việt ở claim rule :13/:21 (bản tiếng Anh có ở chỗ khác).
- **Thẻ Bát Tự:** các điểm của review đầu (quy tắc giới tính "unless", con trỏ tới tài liệu nghiên cứu, locator 妻宮 của 《淵海子平》, bản ghi nữ mệnh và `agree`, yêu cầu "đã đo độc lập", cảnh báo sách tổng hợp cho 《三命通會》), cùng phần "Cả hai thẻ" cho Bát Tự, **đã được áp dụng và review lại** (APPROVE ở vòng 2 trên 2, revision `task-bazi-relationship-claim-rule-rereview.2026-11-21`; chi tiết ở mục 5 của tài liệu kết quả review). Còn lại ba điểm của vòng 2: (i) Should-fix: thêm 六亲总篇 vào locator 《淵海子平》 hoặc mở rộng ghi chú (「取官星为夫星；七杀是偏夫」 dòng 908, 「女命用官为夫、或杀」 dòng 1280 nằm ngoài mục đã ghim; bản ghi phải tự dẫn dòng của nó); (ii) Minor: nói nhất quán "bài 女命 và lời chú của nó"; (iii) Minor: ghi chú 妻宮 chỉ phủ các dòng có chữ 妻宮, các cách đọc bạn đời qua chi ngày còn ở dòng 992, 1006, 912.
- **Cập nhật (2026-11-22):** các điểm (i)–(vii) của thẻ Tử Vi và (i)–(iii) của thẻ Bát Tự ở hai gạch trên đã được áp dụng, rồi cặp thẻ + claim rule được review lại chung ba vòng (APPROVE ở vòng 3; mọi review là AI, không có chuyên gia con người). Các điểm vòng 3 còn lại (4 Should-fix, 8 Minor, 1 ghi chú thiết kế) nằm ở mục 7 của tài liệu kết quả review và vẫn phải xử lý và review lại trước khi bản ghi đầu tiên vào catalog.
- **Bản ghi nháp:** `counterChecks[1]` còn mơ hồ ("những vai trò khác" mời hỏi tiếp); lớp ngắn dài và có thuật ngữ nội bộ ("khái niệm dự án chưa mã hóa"); nên nêu rõ lời ghi chú 喜神 gắn với 「妻子在於是」; nêu cảnh báo "hai sách có thể theo cùng quy ước Tử Bình" ngay ở lớp ngắn.
- **Waiver Bát Tự:** câu "that ceiling is disclosed by the card" sao chép từ career nhưng ở đây dòng công bố là `when-matched`; `compensatingControls` là chuỗi tự do chưa được loader đối chiếu (áp dụng cả cho career).

Thêm từ review cuối toàn nhánh (các mục dưới đây là việc còn lại; riêng I2 đã xử lý ở mức chỉ dẫn, xem ghi chú trong mục đó):

- **I2 (thẻ khác lĩnh vực phải im lặng): đã được máy chủ ép (thiết kế 1A), chờ nghiệm thu thủ công.** Trước đây `methodPlan` đi theo school, không theo lĩnh vực, nên cả hai thẻ tình duyên đều `active` trong mọi báo cáo Tử Vi/Bát Tự và model có thể viết "no reviewed relationship attribution matched this chart" cả trong báo cáo không phải tình duyên. Nay `prepareInterpretation` (`src/interpretation/runtime/prepare-interpretation.ts`) bỏ hai thẻ `ziwei.method.relationship-attribution.v1` và `bazi.method.relationship-attribution.v1` khỏi `methodPlan` bất cứ khi nào `readingContract.commonDomain` khác `relationship_partnership` (kể cả khi để trống), qua `cardInScope` trong `src/interpretation/runtime/attribution-scope.ts` (một tập id tường minh, không suy từ cờ attribution vì thẻ career cũng có cờ và giữ nguyên). `attributionRecordInScope` vẫn là lớp thứ hai lọc bản ghi. Validator tái chuẩn bị ngữ cảnh nên tự ép: báo cáo trích thẻ vắng mặt nhận `METHOD_SCHOOL_MISMATCH`, báo cáo bỏ qua thẻ vẫn hợp lệ; không thêm kiểm tra I1 nào. Hệ quả có chủ đích: `methodPlan` và `preparedContextDigest` của báo cáo không phải tình duyên đổi so với trước. Test: `test/interpretation/relationship-card-scope.test.ts`. Câu chỉ dẫn trong skill (`relationshipCardApplicability`) được giữ, nay nói máy chủ bỏ thẻ khỏi `methodPlan` và model không phát gì cho thẻ vắng mặt. Còn lại: model vẫn có thể tự viết một limitation "không có quy gán tình duyên" trong báo cáo nghề nghiệp (validator cho phép limitation thừa), nên nghiệm thu thủ công T7 vẫn cần chạy, nhưng không còn là chốt chặn duy nhất cho việc thẻ tình duyên chạy ngoài lĩnh vực. Thẻ career vẫn có cùng mẫu trong các báo cáo không phải nghề nghiệp.
- **M7:** schema dùng `if/then` để `attributionLimitation` bắt buộc đi kèm `attributionCatalog: true`.
- **M8:** test biên ngưỡng (7 so với 8 ký tự chung) cho `scripts/measure-source-independence.ts`.
- Đặt kiểu cho tham số `requires` của `genderRequirementsHold` là `AttributionRequirement | ZiweiAttributionRequirement` thay cho kiểu chung chung hiện tại.
- Thêm biến thể chữ giản thể của các từ tình duyên bị cấm (`内助`, `贵妻`, `和气`, `妻夺夫权`) vào lint trước bản ghi đầu tiên.

Thứ tự hợp lý: sửa thẻ và claim rule theo các điểm trên, review lại (mù, AI), sửa bản nháp theo các điểm của nó, rồi mới chuyển bản ghi từ staging vào `standards/registry/attributions/bazi-relationship.yaml` với review `approved` của hai reviewer mù.

## 5. Phần tồn từ Phase 1a (chỉ để biết, không xử lý trong 1b)

- **Version (cập nhật 2026-11-25):** chủ dự án chọn `1.4.0` (MINOR, cộng thêm, đúng quy ước trong `src/version.ts`); đã bump ở mọi nơi version được ghim (package, plugin, `wrangler.jsonc`, manifest tương thích, test ghim).
- **Chỉ dẫn dịch vụ dài:** các quy tắc chỉ dẫn mới của Phase 1a nằm ở cuối chuỗi chỉ dẫn máy chủ (`SERVER_INSTRUCTIONS` trong `src/policies/conversation-policy.ts`). Ghi chú 1a nói chuỗi dài khoảng 16,7 nghìn ký tự; đo lại trên HEAD hiện tại là 16.983 ký tự. Một host có thể cắt bớt chuỗi dài, và khi đó phần cuối (gồm các quy tắc mới) mất trước.
- **Nghiệm thu thủ công Phase 1a chưa chạy:** `docs/research/domain-framework-phase1a-acceptance.md` vẫn có ô kết quả trống.
- **Quyết định phát hành (2026-11-23, 2026-11-25):** catalog tình duyên rỗng khi submit; I2 đã được ép ở server trước khi submit (mục I2 ở trên); Phase 2 làm sau submit. **Nghiệm thu thủ công (T1–T7 và Phase 1a) chạy sau khi submit lên plugin directory**, nên chưa có bằng chứng nghiệm thu nào trước phát hành; các ô kết quả giữ trống cho đến khi chạy. Lần submit trước từng bị reject (`docs/openai-resubmission-audit.md`), và release gate của audit đó yêu cầu chạy case trên ChatGPT Web/Mobile trước khi resubmit: việc lệch khỏi gate này là quyết định có chủ đích của chủ dự án.
- **Chỉ dẫn dịch vụ (cập nhật):** thứ tự của `SERVER_INSTRUCTIONS` đã được sắp lại (lõi bắt buộc ở đầu; xem PR #91), dài 17.387 ký tự. Thân BIRTH, ROUTING và khuôn sáu mục ANSWER_SHAPE vẫn nằm ngoài 4.096 ký tự đầu. Giới hạn của ChatGPT không có tài liệu.
