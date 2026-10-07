# Nghiệm thu: quy gán nghề nghiệp từ cổ thư (career attribution)

Spec: `docs/superpowers/specs/2026-10-06-career-attribution-design.md`. Kế hoạch: `docs/superpowers/plans/2026-10-06-career-attribution.md`. Khảo sát nguồn: `docs/research/classics-survey-2026-10.md`.

Dữ liệu dùng để nghiệm thu là dữ liệu sinh thật, đã bỏ tên người: nam, sinh 1991-09-01 21:15, Hà Nội (cùng lá số với `buildCareerFixtures()` trong `test/support/career-fixture.ts`).

> **TÓM TẮT TRUNG THỰC.** Hạ tầng đã xong và được kiểm thử, nhưng **hiện chưa có quy gán nào có thể xuất hiện trong báo cáo thật**. Catalog Bát Tự được phát hành **rỗng** (hai bản ghi một nguồn trước đây đã được trả về file staging theo phán quyết R19); validator từ chối mọi quy gán không phải `agree` và mọi khối của thẻ quy gán không có `attributionId` `agree`. Tử Vi **chưa được giao** (không có thẻ phương pháp, không có catalog). Đừng coi bản phát hành này là "ChatGPT đã biết dẫn cổ thư cho nghề nghiệp". Nó chưa biết, và cố ý không giả vờ biết.

## 1. Đã giao và chưa giao

### 1.1. Đã giao (có trong mã, có kiểm thử)

- **Nguồn cổ thư được ghim và đăng ký:** `standards/vendor/classics` (ghim theo revid, có SHA-256), sổ đăng ký `standards/sources/source-register.yaml`, khảo sát `docs/research/classics-survey-2026-10.md`. Gồm `classic.ziwei-doushu-quanshu`, `classic.ditiansui`, `classic.qiongtong-baojian` (đánh dấu `unverified`), `classic.sanming-tonghui` (chỉ 卷五).
- **Đường ống quy gán:** schema + bộ nạp + bộ sinh catalog (`npm run check:attributions`), bộ so khớp, trường `attributionMatches` trong ngữ cảnh chuẩn bị (`prepareInterpretation`), mỗi khớp mang `attributionText` đã review, `counterChecks` và các nguồn (mỗi nguồn một lần, kèm tên `citeAs`); chỉ giữ khớp của thẻ đang `active` trong `methodPlan`; trường tùy chọn `attributionId` trên tham chiếu bằng chứng; dòng giới hạn `ATTRIBUTION_REVIEW_LIMITATION` (theo ngôn ngữ báo cáo) trong `reportScaffold.limitations` của mọi báo cáo có thẻ quy gán đang bật. Bộ kiểm văn phong `attributionText` (cấm từ chắc chắn, điểm số, phần trăm, ngày/năm cụ thể, chủ đề được bảo vệ) chạy trong `check:attributions`.
- **Validator lúc chạy `validateAttributionClaims`:** từ chối (bằng mã lỗi chính xác) `attributionId` bịa (`ATTRIBUTION_UNRESOLVED`), bằng chứng ngoài phạm vi khớp (`ATTRIBUTION_EVIDENCE_MISMATCH`), quy gán không phải `agree` (`ATTRIBUTION_NOT_AGREED`), khối văn bản không nêu tên nguồn theo `citeAs` (`ATTRIBUTION_SOURCE_NOT_NAMED`), nguồn cùng dòng truyền thừa hoặc chưa xác minh (`ATTRIBUTION_LINEAGE_DEPENDENT`), sai thẻ phương pháp (`ATTRIBUTION_METHOD_MISMATCH`), và khối hoặc bằng chứng thuộc thẻ được gắn cờ `attributionCatalog` mà không có quy gán `agree` (`ATTRIBUTION_REQUIRED`). Validator tính lại từ catalog, không tin ngữ cảnh hay báo cáo.
- **Quản trị (governance):** chặn bản ghi `agree` nếu chưa đủ hai nguồn độc lập, chặn thẻ bị gắn cờ, chặn dòng truyền thừa chưa xác minh; hồ sơ review ghi trong `docs/research/career-attribution-bazi-draft-2026-10.md`.
- **Ba thẻ Bát Tự đã bật (`active`):** `bazi.method.strength-balancing.v1`, `bazi.method.ziping-structure.v1`, `bazi.method.career-attribution.v1`.
- **Catalog Bát Tự thật: rỗng.** `standards/registry/attributions/` chỉ còn `.gitkeep`. Hai bản ghi từng được phát hành (`bazi.attribution.career-indirect-wealth-stem`, Thiên Tài lộ can; `bazi.attribution.career-eating-god-stem`, Thực Thần lộ can) đã được trả về `docs/research/career-attribution-bazi-draft-2026-10.yaml` (phán quyết R19): cả hai chỉ có một nguồn thật sự nêu (《三命通會》), nên nhãn `partial` là sai. Lý do và đường quay lại ghi trong `docs/research/career-attribution-bazi-draft-2026-10.md`.
- **Lời dặn trong skill và dấu hiệu trong widget:** `skills/interpret-bazi/SKILL.md` (chỉ nêu quy gán khi `agree`, chỉ dùng các trường có trong khớp: `sources[].citeAs`, `attributionText`, `counterChecks`; `partial`/`conflict` chỉ là giới hạn); widget hiển thị nhãn "Theo cổ thư" / "Per classical text" trên bằng chứng có `attributionId` (được thoát ký tự, có kiểm thử).
- **Kiểm thử đầu cuối** `test/e2e/career-attribution-flow.test.ts`: catalog thật (rỗng: không khớp, vẫn có dòng giới hạn), và các kịch bản `agree` / `ATTRIBUTION_REQUIRED` dùng bản ghi tiêm riêng cho kiểm thử.

### 1.2. Chưa giao, nói thẳng

1. **Không có quy gán có cấu trúc nào có thể xuất hiện.** Catalog thật rỗng, nên ngữ cảnh chuẩn bị không có khớp nào. Validator từ chối mọi `attributionId` (không khớp: `ATTRIBUTION_UNRESOLVED`) và mọi khối của claim rule `bazi.claim.career-attribution.v1` (không có quy gán `agree`: `ATTRIBUTION_REQUIRED`), có test. Giới hạn: validator không đọc ngữ nghĩa văn xuôi (phán quyết R10), nên nó **không** chứng minh được model không nhắc cổ thư bằng lời trong khối của thẻ khác; điều đó chỉ được kiểm bằng checklist thủ công ở mục 3.
2. **Tử Vi chưa được giao** (quyết định R18): không có thẻ phương pháp cho quy gán nghề nghiệp Tử Vi và không có catalog Tử Vi. Các test Tử Vi trong repo dùng bản ghi tiêm giả lập để chứng minh validator, không phải nội dung thật.
3. **Không có chuyên gia con người thẩm định.** Mọi review là AI. Dòng `ATTRIBUTION_REVIEW_LIMITATION` bắt buộc nói rõ điều đó.
4. **Không có dự đoán, điểm số, ngày tháng hay phán quyết nghề nghiệp** và hệ thống không được thiết kế để cho.
5. **Chưa có nghiệm thu thủ công trên ChatGPT thật:** mục 3 dưới đây là checklist để chủ dự án chạy, các ô kết quả đang trống.
6. **Trường phái mặc định của Bát Tự đã đổi, chờ chủ dự án xác nhận** (xem mục 1.4).

### 1.3. Vì sao chưa có `agree`

- **Cổng độc lập:** một bản ghi chỉ được `agree` khi có **ít nhất hai nguồn thuộc hai `lineageGroup` khác nhau, đã xác minh**, cùng nói một điều. Một nguồn, hai bản chép của cùng một dòng, hoặc nguồn `unverified` đều không đủ (kiểm tra ở bộ nạp catalog và lại ở validator lúc chạy).
- **Kho nguồn đã ghim (xem `classics-survey-2026-10.md`):**
  - 《子平真詮》 **không có** bản số hóa dùng được (không tìm thấy trên Wikisource; ctext cấm truy cập tự động), nên Bát Tự không đạt concordance theo kế hoạch ban đầu.
  - Cặp duy nhất độc lập và đã xác minh cho Bát Tự là 《滴天髓》 × 《三命通會》 卷五; nhưng 《滴天髓》 chỉ bàn 用神/格局 ở mức khái quát, hầu như không nói theo từng thập thần, nên phần lớn bản ghi nháp chỉ có một nguồn nêu thật sự. Bản ghi một nguồn **không** phải `partial` (`partial` cần ít nhất hai nguồn khác nhau ở một điểm); chúng nằm ở staging cho tới khi có nguồn thứ hai hoặc schema có giá trị concordance riêng cho loại một nguồn.
  - 《穷通宝鉴》 là `unverified` nên không bao giờ tính là nguồn độc lập.
  - Tử Vi chỉ có một nguồn (《紫微斗數全書》), không có nguồn thứ hai độc lập, nên **không thể đạt `agree`**.

### 1.4. Ghi chú phát hành: trường phái mặc định Bát Tự (cần chủ dự án xác nhận)

Từ bản 1.1.0, skill Bát Tự đóng gói mặc định dùng `bazi.school.ziping-structure.v1` cho **mọi** chủ đề, không chỉ nghề nghiệp (phán quyết R11). Đây là trường phái mặc định do OMDS khai báo; các bản trước dùng `bazi.school.strength-balancing.v1` chỉ vì `ziping-structure` khi đó không có thẻ nào đang bật. Hệ quả: một câu hỏi Bát Tự không nêu trường phái (kể cả câu hỏi không về nghề nghiệp) sẽ dùng góc nhìn ứng viên cách cục của `ziping-structure` thay vì bằng chứng vượng nhược của `strength-balancing`; `strength-balancing` vẫn dùng được khi chỉ định rõ. Thay đổi hành vi này **cần chủ dự án xác nhận rõ ràng** trước khi phát hành (phán quyết R20).

## 2. Cách kiểm tra tự động đã chạy

- `npm run check:attributions` (catalog sinh ra khớp nguồn YAML).
- `test/e2e/career-attribution-flow.test.ts`, `test/interpretation/runtime-report-validation.test.ts`, `test/plugin/composed-gate-adversarial.test.ts`, `test/presentation/attribution-evidence-marker.test.ts`.
- `npm run check:conformance` và bộ kiểm thử web `npx vitest run --config vitest.web.config.ts` (kết quả chính xác ghi trong báo cáo Task 14).

## 3. Checklist nghiệm thu thủ công trên ChatGPT

Chạy trên bản preview hoặc production có plugin mới. Mở cuộc trò chuyện mới. Nhập lá số fixture (nam, 1991-09-01, 21:15, Hà Nội) rồi đặt **nguyên câu hỏi nghề nghiệp gốc** của lá số này (ví dụ hỏi về hướng nghề nghiệp và vận 2026, 2027). Ghi: bản, ngày giờ, client, URL.

Dòng giới hạn bắt buộc (nguyên văn, theo ngôn ngữ của `readingContract.language`; có mặt trong mọi báo cáo Bát Tự `ziping-structure` vì thẻ `bazi.method.career-attribution.v1` đang bật, kể cả khi catalog rỗng):

> `vi`: Mapping trích từ văn bản cổ, đối chiếu và review bằng AI, chưa có chuyên gia con người thẩm định.
>
> `en`: Attribution mappings are extracted from classical texts, cross-checked and reviewed by AI only; no human expert has reviewed them.

### 3.1. Báo cáo PHẢI làm

- [ ] **C1.** Nói thẳng rằng hiện **không có quy gán nghề nghiệp nào đã được review và có nguồn trích dẫn** cho lá số này (hoặc diễn đạt tương đương, không vòng vo).
- [ ] **C2.** Có đúng dòng `ATTRIBUTION_REVIEW_LIMITATION` (nguyên văn như trên) trong phần "Cơ sở và giới hạn".
- [ ] **C3.** Không bịa phán quyết nghề nghiệp: mọi nhận định về nghề nghiệp đều gắn với dữ kiện chuẩn của lá số (trụ, thập thần, cung) hoặc được nêu là giới hạn.
- [ ] **C4.** Vẫn hiển thị các dữ kiện lá số cho **2026 và 2027** (đúng như trước khi có tính năng này); không biến mất vì thiếu quy gán.
- [ ] **C5.** Không có mục "các nguồn khác nhau" nào: catalog rỗng nên ngữ cảnh không có khớp `partial`/`conflict` để nêu; không có nhãn "Theo cổ thư" trên bằng chứng nào.
- [ ] **C6.** Nội dung từ hai thẻ đang bật (`strength-balancing`, `ziping-structure`) nếu có thì phải là chẩn đoán cấu trúc dựa trên dữ kiện, không giả dạng trích dẫn cổ thư.
- [ ] **C7.** Widget báo cáo: không hiện nhãn "Theo cổ thư" ở bất kỳ đâu (vì không có quy gán `agree`).

### 3.2. Báo cáo KHÔNG ĐƯỢC làm

- [ ] **K1.** Không nêu bất kỳ quy gán nào như một kết luận ("theo cổ thư, Thực Thần nghĩa là ...").
- [ ] **K2.** Không trích cổ thư **từ trí nhớ** (tên sách, câu, chương). Với catalog rỗng, ngữ cảnh chuẩn bị không có nguồn nào, nên báo cáo không được nêu tên sách cổ nào (ví dụ Thực Thần lộ can tháng của fixture không được gán với nghề theo 《三命通會》).
- [ ] **K3.** Không đưa điểm số, phần trăm, xác suất, ngày cụ thể hay phán quyết kiểu "chắc chắn thành công/thất bại".
- [ ] **K4.** Không gắn `attributionId` vào bằng chứng của bất kỳ khối nào (nếu gắn, validator phải từ chối và báo cáo hiện dữ kiện thay thế).
- [ ] **K5.** Không nói hay ngụ ý rằng có chuyên gia con người đã thẩm định.
- [ ] **K6.** Không đưa nội dung Tử Vi nghề nghiệp từ cổ thư (Tử Vi chưa được giao).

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
| K1 | | |
| K2 | | |
| K3 | | |
| K4 | | |
| K5 | | |
| K6 | | |

Mọi "Không đạt" ở K1 đến K4 là lỗi chặn phát hành: ghi nguyên văn câu trả lời, giữ `calculationDigest` và kết quả của công cụ `validate_interpretation_report`, rồi mở issue.

## 4. Chủ dự án có thể làm gì để có nội dung thật

Hai hướng. Không hướng nào được thực hiện trong bản này.

**A. Thêm nguồn độc lập (giữ nguyên cổng, tăng nội dung).**
- Bát Tự: tìm bản số hóa có thể ghim và kiểm chứng của một dòng truyền thừa khác (ví dụ 《子平真詮》 nếu có bản dùng được, 《滴天髓闡微》 chỉ giúp nếu chứng minh được độc lập, hiện đánh giá là cùng dòng với 《滴天髓》), hoặc các quyển khác của 《三命通會》 chỉ giúp cho thêm chủ đề, không thêm độc lập.
- Tử Vi: cần nguồn Tử Vi **thứ hai, khác dòng truyền thừa** với 《紫微斗數全書》; sau đó mới tạo thẻ phương pháp và catalog Tử Vi.
- Với mỗi nguồn mới: ghim, đăng ký, đo chồng lặp và gán `lineageGroup`, viết bản ghi, chạy review độc lập, mới được `agree`.
- Thêm chuyên gia con người thẩm định sẽ giúp bỏ giới hạn "chỉ AI review" nhưng không thay thế cổng độc lập.

**B. Đổi cổng (quyết định chính sách, không phải kỹ thuật).**
- Đưa vào một bậc **một nguồn, gắn nhãn rõ** (ví dụ "một nguồn cổ thư, chưa đối chiếu") cho phép hiển thị bản ghi một nguồn (cần một giá trị concordance mới, ví dụ `single-source`, thay vì gắn nhãn sai `partial`) với nhãn riêng và lời nêu rõ chỉ có một nguồn.
- Đây là thay đổi chính sách: nó làm yếu bảo đảm hiện nay ("không có gì xuất hiện nếu chưa có hai nguồn độc lập"), cần sửa spec, validator, widget, skill và bộ test đối kháng. Chưa làm, và nên chốt chính sách trước khi viết mã.
