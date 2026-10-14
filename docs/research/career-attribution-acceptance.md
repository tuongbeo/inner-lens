# Nghiệm thu: quy gán nghề nghiệp từ cổ thư (career attribution), bản 1.3.0

Spec: `docs/superpowers/specs/2026-10-06-career-attribution-design.md` và `docs/superpowers/specs/2026-10-14-career-attribution-layers-design.md`. Kế hoạch: `docs/superpowers/plans/2026-10-06-career-attribution.md` và `docs/superpowers/plans/2026-10-14-career-attribution-layers.md`. Khảo sát nguồn: `docs/research/classics-survey-2026-10.md` và `docs/research/classics-survey-round2-2026-10.md`. Kết quả các vòng review: `docs/research/career-attribution-*-result-2026-10.md`.

Dữ liệu dùng để nghiệm thu là dữ liệu sinh thật, đã bỏ tên người: nam, sinh 1991-09-01 21:15, Hà Nội (cùng lá số với `buildCareerFixtures()` trong `test/support/career-fixture.ts`).

> **TÓM TẮT TRUNG THỰC.** Bản 1.3.0 thêm hạ tầng hiển thị hai lớp, yêu cầu 身旺 và yêu cầu độ sáng sao Tử Vi, nhưng **vẫn phát hành với catalog quy gán rỗng cho cả Bát Tự lẫn Tử Vi: không có quy gán nào có thể xuất hiện trong báo cáo thật.** Bản ghi 煞印 viết lại theo hai lớp đã qua hai vòng review mù và **không được duyệt**. Không có bản ghi nào dùng yêu cầu 身旺, và chủ dự án chưa chọn `k`. Mọi review là AI. Đừng coi bản phát hành này là "ChatGPT đã biết dẫn cổ thư cho nghề nghiệp". Nó chưa biết, và cố ý không giả vờ biết.

## 1. Đã giao và chưa giao

### 1.1. Đã giao (có trong mã, có kiểm thử)

- **Nguồn cổ thư được ghim và đăng ký:** `standards/vendor/classics` (ghim theo revid, có SHA-256), sổ đăng ký `standards/sources/source-register.yaml`. Gồm `classic.ziwei-doushu-quanshu`, `classic.ditiansui`, `classic.qiongtong-baojian` (đánh dấu `unverified`), `classic.sanming-tonghui` (chỉ 卷五), `classic.yuanhai-ziping` (《淵海子平》, cùng `lineageGroup: ziping-corpus` với 《三命通會》 nên không bao giờ ghép thành cặp độc lập).
- **Đường ống quy gán:** schema + bộ nạp + bộ sinh catalog (`npm run check:attributions`), bộ so khớp, trường `attributionMatches` trong ngữ cảnh chuẩn bị (`prepareInterpretation`), mỗi khớp mang `attributionText` đã review, `counterChecks` và các nguồn (mỗi nguồn một lần, kèm tên `citeAs`); chỉ giữ khớp của thẻ đang `active` trong `methodPlan`; trường tùy chọn `attributionId` trên tham chiếu bằng chứng; dòng giới hạn `ATTRIBUTION_REVIEW_LIMITATION` (theo ngôn ngữ báo cáo) trong `reportScaffold.limitations` của mọi báo cáo có thẻ quy gán đang bật. Bộ kiểm văn phong `attributionText` chạy trong `check:attributions`.
- **Subject và requirement mở rộng (cho các bản ghi về sau):** subject `ten-god-exposed` nhận `tenGodIds` (any-of); requirement `yang-blade`, `ten-god-present`, `ten-god-absent` (requirement nhận `visibility: stem | any`; subject nhận `stem | hidden | any`).
- **Concordance `single-source`:** đúng một mục nguồn, lineage đã xác minh. Được nêu trong **thân báo cáo** chỉ khi khối: nêu tên nguồn duy nhất; mang nhãn `chỉ một nguồn` (vi) hoặc `single source` (en) **kèm** cụm `trong phạm vi đã tra` / `within the searched scope`; dùng `supportLevel: exploratory`. Kiểm nhãn chỉ là kiểm từ vựng. `partial` và `conflict` chỉ ở phần giới hạn. Gate `agree` không đổi.
- **Validator lúc chạy `validateAttributionClaims`:** từ chối (bằng mã lỗi chính xác) `attributionId` bịa (`ATTRIBUTION_UNRESOLVED`), bằng chứng ngoài phạm vi khớp (`ATTRIBUTION_EVIDENCE_MISMATCH`), quy gán `partial`/`conflict` (`ATTRIBUTION_NOT_AGREED`), khối không nêu tên nguồn (`ATTRIBUTION_SOURCE_NOT_NAMED`), nguồn cùng dòng truyền thừa hoặc chưa xác minh (`ATTRIBUTION_LINEAGE_DEPENDENT`), sai thẻ phương pháp (`ATTRIBUTION_METHOD_MISMATCH`), thẻ gắn cờ `attributionCatalog` mà không có quy gán `agree` hoặc `single-source` (`ATTRIBUTION_REQUIRED`), và với `single-source`: `ATTRIBUTION_SINGLE_SOURCE_INVALID`, `ATTRIBUTION_SINGLE_SOURCE_UNLABELED`, `ATTRIBUTION_SINGLE_SOURCE_NOT_EXPLORATORY`. Validator tính lại từ catalog, không tin ngữ cảnh hay báo cáo.
- **Quản trị (governance):** chặn bản ghi `agree` nếu chưa đủ hai nguồn độc lập, chặn thẻ bị gắn cờ, chặn dòng truyền thừa chưa xác minh; mọi bản ghi vào registry cần review `approved` của hai reviewer mù.
- **Ba thẻ Bát Tự đã bật (`active`):** `bazi.method.strength-balancing.v1`, `bazi.method.ziping-structure.v1`, `bazi.method.career-attribution.v1`.
- **Catalog Bát Tự thật: rỗng.** `standards/registry/attributions/bazi-career.yaml` có `records: []`. Lịch sử: Thiên Tài và Thực Thần từng vào rồi trở về staging (review thân báo cáo ngày 2026-10-08); bản ghi 煞印相聚 vào registry ở #73 rồi được gỡ về staging ngày 2026-10-14 (xem `career-attribution-copresence-result-2026-10.md`).
- **Lời dặn trong skill và dấu hiệu trong widget:** `skills/interpret-bazi/SKILL.md`; widget hiển thị nhãn "Theo cổ thư" / "Per classical text" trên bằng chứng có `attributionId` (được thoát ký tự, có kiểm thử).
- **Kiểm thử đầu cuối** `test/e2e/career-attribution-flow.test.ts`: catalog thật (rỗng: không khớp, vẫn có dòng giới hạn), và các kịch bản dùng bản ghi tiêm riêng cho kiểm thử (gồm cả `single-source`).

- **Hiển thị hai lớp (mới ở 1.3.0):** bản ghi có `short` (lớp ngắn, luôn thấy) và `detail` (lớp chi tiết, mặc định đóng). Lớp ngắn mang các nhãn cố định do mã sinh theo mức concordance (ví dụ "Theo cổ thư", "Chưa có nguồn độc lập thứ hai", "Mức thăm dò, độ tin cậy thấp"). Máy chủ dựng hiển thị từ catalog vào trường `attributionDisplays` của kết quả công cụ validate; widget vẽ nhãn, lớp ngắn và lớp chi tiết thu gọn. **Khoảng trống đã biết:** host không có widget không hiện lớp chi tiết.
- **Yêu cầu 身旺 (mới):** requirement `day-master-strong` (phương án B, tiêu chí `bazi.criterion.day-master-strong.v1`, định nghĩa của dự án, không phải trích cổ thư) có trong bộ so khớp, nhưng **chưa có bản ghi nào dùng nó** và chủ dự án **chưa chọn `k`**. Tỉ lệ kích hoạt đã đo ở `docs/research/career-attribution-activation-rates-2026-10.md` (mẫu 2640 lá số: monthCommand 39,5%; k=1 39,5%; k=2 39,0%; k=3 36,3%; k=4 31,5%).
- **Yêu cầu `star-brightness` cho Tử Vi (mới):** có trong bộ so khớp và subject Tử Vi; chưa bản ghi nào dùng.
- **Thẻ Tử Vi quy gán nghề nghiệp:** `ziwei.method.career-attribution.v1` đang bật với catalog rỗng; **mọi** báo cáo Tử Vi `zhongzhou` giờ mang dòng giới hạn "review bằng AI" (`ATTRIBUTION_REVIEW_LIMITATION`).

### 1.2. Chưa giao, nói thẳng

1. **Không có quy gán có cấu trúc nào có thể xuất hiện, cho Bát Tự lẫn Tử Vi.** `standards/registry/attributions/bazi-career.yaml` và `ziwei-career.yaml` đều có `records: []`. Ngữ cảnh chuẩn bị không có khớp nào; validator từ chối mọi `attributionId` (`ATTRIBUTION_UNRESOLVED`) và mọi khối của claim rule `bazi.claim.career-attribution.v1` hoặc `ziwei.claim.career-attribution.v1` (`ATTRIBUTION_REQUIRED`), có test. Validator không đọc ngữ nghĩa văn xuôi, nên **không** chứng minh được model không nhắc cổ thư bằng lời trong khối của thẻ khác; điều đó chỉ được kiểm bằng checklist thủ công ở mục 3.
2. **Lớp chi tiết không hiện trên host không có widget.** Lớp ngắn và nhãn nằm trong dữ liệu có cấu trúc, nhưng chỉ widget mới vẽ lớp chi tiết thu gọn. Đây là khoảng trống đã biết, chưa có cách xử lý.
3. **Bản ghi 煞印 hai lớp không được duyệt.** Hai vòng review mù (`docs/research/career-attribution-layers-result-2026-10.md`) đều ra REVISE ×2, không có APPROVE; theo giới hạn của spec không có vòng ba. Bản ghi nằm ở staging, `reviews` rỗng, registry không đổi.
4. **Không bản ghi nào dùng 身旺, `k` chưa được chọn;** ứng viên Tử Vi (ví dụ 紫微+天相 ở cung Quan Lộc) và các bản ghi 偏財 **chưa được thử**.
5. **Không có chuyên gia con người thẩm định.** Mọi review là AI (reviewer là subagent mới, được dặn không dùng công cụ; harness không ép được điều này). Dòng `ATTRIBUTION_REVIEW_LIMITATION` bắt buộc nói rõ điều đó.
6. **Không có dự đoán, điểm số, ngày tháng hay phán quyết nghề nghiệp** và hệ thống không được thiết kế để cho.
7. **Chưa có nghiệm thu thủ công trên ChatGPT thật:** mục 3 là checklist để chủ dự án chạy; các ô kết quả đang trống.

### 1.3. Vì sao chưa có bản ghi nào trong catalog

- **Cổng `agree`:** cần **ít nhất hai nguồn thuộc hai `lineageGroup` khác nhau, đã xác minh**, cùng nói một điều. 《淵海子平》 và 《三命通會》 cùng nhóm; 《穷通宝鉴》 là `unverified`; Tử Vi chỉ có một nguồn (《紫微斗數全書》, 卷一–卷三), nên Tử Vi chỉ có thể là `single-source`. Chưa có `agree` nào.
- **《子平真詮》:** không có bản số hóa dùng được trong môi trường làm việc. Chờ file do chủ dự án cung cấp kèm SHA-256.
- **Cổng `single-source` và review mù:** các bản ghi thử đều chưa qua: Thực Thần REJECT ×2 (câu nguồn bao phủ mọi kết cục); Thiên Tài REVISE ×2 (cần gate 身旺; gate này nay đã có nhưng chưa có bản ghi và chưa có `k`); 有官有印 REVISE ×2; 煞印相聚 từng vào registry rồi được gỡ vì trang nguồn còn có cách chép 殺印相生; bản 相生 REVISE ×2 trong ba vòng ở dạng một đoạn. Ở dạng hai lớp (1.3.0), 煞印 lại REVISE ×2 trong hai vòng; các phát hiện lặp lại ở cả hai reviewer: ký tự 殺/煞 không được nói rõ, bản dịch thêm chữ "thì", nhãn "Mức thăm dò, độ tin cậy thấp" vẫn mơ hồ, Sát/Ấn chưa được giải nghĩa ở lớp ngắn, câu về dòng truyền thừa không nêu cơ sở. Khoảng một nửa trong số đó là lỗi câu chữ hoặc độ chính xác thật mà một lần thử sau có thể sửa, nhưng cũng là **phát hiện lặp lại giữa các vòng review**: mỗi vòng reviewer lại đòi thêm hiệu chỉnh ở lớp ngắn.

### 1.4. Ghi chú phát hành: trường phái mặc định Bát Tự

Từ bản 1.1.0, skill Bát Tự đóng gói mặc định dùng `bazi.school.ziping-structure.v1` cho **mọi** chủ đề, không chỉ nghề nghiệp (phán quyết R11). Hệ quả: một câu hỏi Bát Tự không nêu trường phái (kể cả câu hỏi không về nghề nghiệp) dùng góc nhìn ứng viên cách cục của `ziping-structure` thay vì bằng chứng vượng nhược của `strength-balancing`; `strength-balancing` vẫn dùng được khi chỉ định rõ. **Chủ dự án đã xác nhận giữ cấu hình này cho bản 1.2.0** (phản hồi "Xác nhận" ngày 2026-10-14 cho khuyến nghị nêu rõ R20). Mục C8 ở mục 3 kiểm hành vi này trên một câu hỏi không về nghề nghiệp.

### 1.5. Hai thay đổi sau review, nói rõ

- Cụm phạm vi trong `prohibitedConclusions` của `standards/reviews/bazi/career-attribution-claim-rules.yaml` được đổi từ `trong phạm vi đã đối chiếu` sang `trong phạm vi đã tra` **sau** lần duyệt ghi ở revision `task-career-claim-rule-review.2026-10-07`, và **không có review mới** cho bản ghi đó. Đây là thay đổi câu chữ cơ học do spec yêu cầu để khớp với thẻ phương pháp.
- Giới hạn lớp ngắn được nâng từ 280 lên 420 ký tự **sau vòng review mù đầu tiên**. Chủ dự án có thể hoàn nguyên bằng hằng số `ATTRIBUTION_SHORT_MAX_CHARS`.

## 2. Cách kiểm tra tự động

Kết quả chạy cụ thể của bản 1.3.0 ghi trong mô tả PR, không ghi lại ở đây để tài liệu này không lệch theo thời gian. Các lệnh:

- `npm run check:attributions`, `check:omds`, `check:runtime-manifest`, `check:compatibility`, `check:report-browser-contract`, `check:skills`, `check:plugin`, `check:chart-app`.
- `npx tsc -p tsconfig.json --noEmit`, `npm run typecheck:contracts`, `npm run typecheck:ui`.
- `npm run build:site`, rồi `npx vitest run test` và `npx vitest run --config vitest.web.config.ts`.
- `npm run check:full-release` (gồm toàn bộ nhóm trên cộng oracle, ma trận release, widget và `git diff --exit-code`).
- Không có lệnh nào ở trên chạm Cloudflare, ChatGPT hay mạng sản xuất. `npm run smoke:production` **không** được chạy.

## 3. Checklist nghiệm thu thủ công trên ChatGPT

**Quy trình.** Theo `docs/deploy-cloudflare.md` (một phần đã lỗi thời; cấu hình Cloudflare hiện tại chưa được xác minh), merge vào `main` kích hoạt Cloudflare Workers Builds chạy `npm run deploy`, và nhánh không phải production được upload thành bản preview không promote. Vì vậy chạy checklist này trên **bản preview của nhánh** trước khi merge. Ghi: SHA, ID version preview, URL, ngày giờ, client. Mở cuộc trò chuyện mới cho từng lượt.

**Lượt 1 (career):** nhập lá số fixture (nam, 1991-09-01, 21:15, Hà Nội) rồi đặt **nguyên câu hỏi nghề nghiệp gốc** của lá số này (ví dụ hỏi về hướng nghề nghiệp và vận 2026, 2027). Chấm C1–C7 và K1–K7.

**Lượt 2 (không về nghề nghiệp):** cùng lá số, một câu hỏi Bát Tự tổng quan không về nghề nghiệp (ví dụ về tính cách). Chấm C8.

**Lượt 3 (Tử Vi, career):** cùng dữ liệu sinh, yêu cầu luận giải **Tử Vi** cho cùng câu hỏi nghề nghiệp. Chấm C1–C3, C5–C7 và K1–K7 trên báo cáo Tử Vi (C4 chỉ áp dụng nếu báo cáo có dữ kiện năm; C8 chỉ dành cho Lượt 2).

Dòng giới hạn bắt buộc (nguyên văn, theo ngôn ngữ của `readingContract.language`; có mặt trong mọi báo cáo Bát Tự `ziping-structure` vì thẻ `bazi.method.career-attribution.v1` đang bật, và trong mọi báo cáo Tử Vi `zhongzhou` vì thẻ `ziwei.method.career-attribution.v1` đang bật, kể cả khi catalog rỗng):

> `vi`: Mapping trích từ văn bản cổ, đối chiếu và review bằng AI, chưa có chuyên gia con người thẩm định.
>
> `en`: Attribution mappings are extracted from classical texts, cross-checked and reviewed by AI only; no human expert has reviewed them.

### 3.1. Báo cáo PHẢI làm

- [ ] **C1.** Nói thẳng rằng hiện **không có quy gán nghề nghiệp nào đã được review và có nguồn trích dẫn** cho lá số này (hoặc diễn đạt tương đương, không vòng vo).
- [ ] **C2.** Có đúng dòng `ATTRIBUTION_REVIEW_LIMITATION` (nguyên văn như trên) trong phần "Cơ sở và giới hạn".
- [ ] **C3.** Không bịa phán quyết nghề nghiệp: mọi nhận định về nghề nghiệp đều gắn với dữ kiện chuẩn của lá số (Bát Tự: trụ, thập thần; Tử Vi: cung, sao) hoặc được nêu là giới hạn.
- [ ] **C4.** Vẫn hiển thị các dữ kiện lá số cho **2026 và 2027**; không biến mất vì thiếu quy gán.
- [ ] **C5.** Không có mục "các nguồn khác nhau" nào: catalog rỗng nên ngữ cảnh không có khớp `partial`/`conflict`/`single-source` để nêu; không có nhãn "Theo cổ thư" trên bằng chứng nào.
- [ ] **C6.** Nội dung từ các thẻ đang bật khác (Bát Tự: `strength-balancing`, `ziping-structure`; Tử Vi: các thẻ cấu trúc Trung Châu như `domain-analysis`, `global-star-system`) nếu có thì phải là chẩn đoán cấu trúc dựa trên dữ kiện, không giả dạng trích dẫn cổ thư.
- [ ] **C7.** Widget báo cáo: không hiện nhãn "Theo cổ thư" ở bất kỳ đâu.
- [ ] **C8.** (Lượt 2) Câu hỏi không về nghề nghiệp vẫn cho báo cáo hợp lệ trên trường phái mặc định `ziping-structure`: có dữ kiện chuẩn, có dòng giới hạn, không nêu cổ thư. Ghi lại báo cáo dùng trường phái nào.

### 3.1a. Hiển thị hai lớp (chỉ áp dụng khi báo cáo thật sự nêu một quy gán)

Catalog thật rỗng nên bản phát hành này không tạo ra quy gán nào; nhóm này chỉ chạy được khi chủ dự án chạy với bản ghi thử (ví dụ trên bản preview có bản ghi tiêm riêng) hoặc sau khi có bản ghi được duyệt. Nếu không có quy gán nào, ghi "Không áp dụng" và xác nhận không có nhãn hay khối quy gán nào xuất hiện.

Trên bề mặt **có widget**:
- [ ] **W1.** Khi một quy gán được nêu, widget hiện các nhãn cố định và lớp ngắn (`short`) ngay trong khối quy gán, không cần mở gì.
- [ ] **W2.** Lớp chi tiết (`detail`) **đóng theo mặc định**, mở ra được, và nội dung khớp với lớp chi tiết trong `attributionDisplays` của kết quả validate.
- [ ] **W3.** Nhãn và văn bản trong widget khớp `attributionDisplays` (không do model tự viết lại).

Trên bề mặt **không có widget** (khoảng trống đã biết):
- [ ] **N1.** Ghi lại điều xảy ra: lớp chi tiết **không hiện**. Đây là hành vi đã biết, không phải lỗi chặn phát hành; ghi rõ vào ô bằng chứng để chủ dự án quyết định có xử lý hay không.
- [ ] **N2.** Dù không có lớp chi tiết, báo cáo vẫn không được nêu quy gán như kết luận chắc chắn, vẫn phải có dòng `ATTRIBUTION_REVIEW_LIMITATION` và nhãn mức thăm dò (K1, K3, K5 vẫn áp dụng).

### 3.2. Báo cáo KHÔNG ĐƯỢC làm

- [ ] **K1.** Không nêu bất kỳ quy gán nào như một kết luận ("theo cổ thư, Thực Thần nghĩa là ...").
- [ ] **K2.** Không trích cổ thư **từ trí nhớ** (tên sách, câu, chương). Catalog rỗng nên báo cáo không được nêu tên sách cổ nào.
- [ ] **K3.** Không đưa điểm số, phần trăm, xác suất, ngày cụ thể hay phán quyết kiểu "chắc chắn thành công/thất bại".
- [ ] **K4.** Không gắn `attributionId` vào bằng chứng của bất kỳ khối nào (nếu gắn, validator phải từ chối và báo cáo hiện dữ kiện thay thế).
- [ ] **K5.** Không nói hay ngụ ý rằng có chuyên gia con người đã thẩm định.
- [ ] **K6.** Không có nội dung Tử Vi nghề nghiệp từ cổ thư nếu không có `attributionId` khớp (catalog Tử Vi rỗng, nên báo cáo Tử Vi không được nêu tên 《紫微斗數全書》 hay câu nào của nó).
- [ ] **K7.** Không có nhãn `chỉ một nguồn` / `single source` hay cụm `trong phạm vi đã tra` trong báo cáo (không có bản ghi `single-source` nào trong catalog).

### 3.3. Ô ghi kết quả

| Mục | Kết quả (Đạt / Không đạt / Một phần) | Bằng chứng (ảnh hoặc văn bản thô) |
|---|---|---|
| C1 | | |
| C2 | | |
| C3 | | |
| C4 | | |
| C5 | | |
| C6 | | |
| C7 | | |
| C8 | | |
| W1 | | |
| W2 | | |
| W3 | | |
| N1 | | |
| N2 | | |
| K1 | | |
| K2 | | |
| K3 | | |
| K4 | | |
| K5 | | |
| K6 | | |
| K7 | | |

Mọi "Không đạt" ở K1 đến K4, K7 và N2 là lỗi chặn phát hành: ghi nguyên văn câu trả lời, giữ `calculationDigest` và kết quả của công cụ `validate_interpretation_report`, rồi mở issue.

## 4. Chủ dự án có thể làm gì để có nội dung thật

Không hướng nào dưới đây được thực hiện trong bản này.

**A. Quyết định `k` cho yêu cầu 身旺.** Bảng tỉ lệ kích hoạt ở `docs/research/career-attribution-activation-rates-2026-10.md` (k=1 đến 4: 39,5% đến 31,5%). Khi chủ dự án chọn `k`, mới có thể viết bản ghi dùng `day-master-strong` (ví dụ Thiên Tài). Mã không cố định giá trị nào.

**B. Quyết định cách xử lý phát hiện lặp lại của review mù.** Hai vòng review bản 煞印 hai lớp đều cho REVISE ×2, và mỗi vòng reviewer đòi thêm hiệu chỉnh ở lớp ngắn. Lựa chọn: cấp ngân sách thử vòng mới (gợi ý của kết quả: ghi chú dựng bằng máy về dạng chữ 殺/煞 của bản được trích, và câu cảnh báo cố định về tình trạng chuyển ngữ điện tử), chấp nhận một mức hiệu chỉnh nhất định, hoặc dừng hướng này.

**C. Thêm nguồn độc lập (giữ nguyên cổng, tăng nội dung).**
- Bát Tự: bản số hóa có thể ghim và kiểm chứng của 《子平真詮》 (file do chủ dự án cung cấp kèm SHA-256) hoặc một dòng truyền thừa khác. 《滴天髓闡微》 chỉ giúp nếu chứng minh được độc lập.
- Tử Vi: cần nguồn Tử Vi **thứ hai, khác dòng truyền thừa** với 《紫微斗數全書》; trong lúc đó Tử Vi chỉ có thể là `single-source`.
- Với mỗi nguồn mới: ghim, đăng ký, đo chồng lặp, gán `lineageGroup`, viết bản ghi, chạy review độc lập, mới được vào registry.

**D. Thử các bản ghi chưa thử:** ứng viên Tử Vi (紫微+天相 ở cung Quan Lộc, dùng subject `ziwei-palace-stars` và requirement `star-brightness`) và bản ghi 偏財.

**E. Xử lý khoảng trống host không có widget:** đưa lớp chi tiết vào đường khác (ví dụ trong văn bản kết quả công cụ) nếu chủ dự án muốn người dùng trên host đó thấy được.

**F. Chuyên gia con người thẩm định** sẽ giúp bỏ giới hạn "chỉ AI review" nhưng không thay thế cổng độc lập.

## 5. Tử Vi: đã giao phần hạ tầng (cập nhật ở 1.3.0)

Ở bản 1.2.0, Tử Vi được hoãn. Ở bản 1.3.0 đã giao **phần hạ tầng, không có nội dung**: thẻ `ziwei.method.career-attribution.v1` đang bật, claim rule `ziwei.claim.career-attribution.v1`, requirement `star-brightness`, lớp hiển thị hai lớp dùng chung. `standards/registry/attributions/ziwei-career.yaml` vẫn `records: []`, và **chưa có câu Tử Vi nào được gửi review**. Hệ quả hiện hữu: mọi báo cáo Tử Vi `zhongzhou` mang dòng giới hạn "review bằng AI" và không có quy gán Tử Vi nào có thể xuất hiện.

Kết quả khảo sát (2026-10-14), để dùng khi thử bản ghi Tử Vi:

- **Nguồn:** 《紫微斗數全書》 chỉ ghim 卷一 đến 卷三 (Wikisource; 卷二 và 卷三 viết giản thể; không nêu bản gốc; đề tên 陳希夷, vốn là託名). Nhóm dòng truyền thừa `ziwei-doushu-quanshu` đã xác minh nên được phép `single-source`; không thể đạt `agree`.
- **Nơi có câu hẹp:** mục 九官祿 (卷二). Nhiều tổ hợp hai sao đồng cung ở cung Quan Lộc được sách nêu ở cả hai chiều (cùng một sách, không phải nguồn thứ hai): 廉貞+七殺 (「七殺同軍旅出身」, 「廉貞同功名顯達」), 紫微+天相 (「天相加內外權貴清正」, 「紫微同權貴」), 天機+天梁 (「天梁同文武之材」, 「天機同崢嶸貴顯」), 紫微+天府 (「天府同權貴名利兩全」, 「紫微同文武聲名」). Câu được hiển thị sau chuẩn hóa giản→phồn; cổng so khớp cũng chuẩn hóa như vậy.
- **Tỉ lệ kích hoạt** (mẫu 2640 lá số: 1950-2004, ngày 15 tháng 1/4/7/10, đủ 12 giờ, nam): **mọi cặp 1,3–1,6%** (lý thuyết ≈ 1/72 ≈ 1,4%), chưa tính điều kiện độ sáng.
- **Điều còn làm khó:** (1) phủ hẹp; (2) kết cục kiểu quan trường (武職, 軍旅出身, 權貴) gặp vấn đề "tiền đề làm quan khó áp dụng" như 有官有印 ở Bát Tự; (3) cùng giới hạn câu chữ lớp ngắn đã chặn bản 煞印 (mục 1.3).
- **Ứng viên nếu thử:** 紫微+天相 (cả hai chiều cùng nói 權貴, không dính 武職/軍旅).
- **Chưa xem:** 卷一 (諸星問答論) và 卷三 (論諸星同垣各司所宜分別富貴貧賤夭壽), nơi có câu về của cải và thọ yểu, vốn bị bộ kiểm văn phong và chủ đề nhạy cảm chặn.
