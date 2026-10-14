# Nghiệm thu: quy gán nghề nghiệp từ cổ thư (career attribution), bản 1.2.0

Spec: `docs/superpowers/specs/2026-10-06-career-attribution-design.md`. Kế hoạch: `docs/superpowers/plans/2026-10-06-career-attribution.md`. Khảo sát nguồn: `docs/research/classics-survey-2026-10.md` và `docs/research/classics-survey-round2-2026-10.md`. Kết quả các vòng review: `docs/research/career-attribution-*-result-2026-10.md`.

Dữ liệu dùng để nghiệm thu là dữ liệu sinh thật, đã bỏ tên người: nam, sinh 1991-09-01 21:15, Hà Nội (cùng lá số với `buildCareerFixtures()` trong `test/support/career-fixture.ts`).

> **TÓM TẮT TRUNG THỰC.** Hạ tầng đã xong và được kiểm thử, nhưng **bản 1.2.0 phát hành với catalog quy gán rỗng: không có quy gán nào có thể xuất hiện trong báo cáo thật.** Tầng `single-source` (một nguồn, hiển thị trong thân báo cáo với nhãn) đã có trong mã và test, nhưng bản ghi duy nhất từng vào registry (煞印相聚, #73) đã được gỡ về staging ngày 2026-10-14. Tử Vi chỉ được giao **phần hạ tầng** (thẻ `ziwei.method.career-attribution.v1` đang bật, catalog Tử Vi rỗng). Đừng coi bản phát hành này là "ChatGPT đã biết dẫn cổ thư cho nghề nghiệp". Nó chưa biết, và cố ý không giả vờ biết.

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

### 1.2. Chưa giao, nói thẳng

1. **Không có quy gán có cấu trúc nào có thể xuất hiện.** Catalog thật rỗng, nên ngữ cảnh chuẩn bị không có khớp nào. Validator từ chối mọi `attributionId` (`ATTRIBUTION_UNRESOLVED`) và mọi khối của claim rule `bazi.claim.career-attribution.v1` (`ATTRIBUTION_REQUIRED`), có test. Giới hạn: validator không đọc ngữ nghĩa văn xuôi, nên nó **không** chứng minh được model không nhắc cổ thư bằng lời trong khối của thẻ khác; điều đó chỉ được kiểm bằng checklist thủ công ở mục 3.
2. **Tử Vi chỉ được giao phần hạ tầng, catalog rỗng.** Thẻ `ziwei.method.career-attribution.v1` (trường phái `ziwei.school.zhongzhou.v1`, claim rule `ziwei.claim.career-attribution.v1`) đang bật, nhưng `standards/registry/attributions/ziwei-career.yaml` có `records: []`, nên không có quy gán Tử Vi nào có thể xuất hiện. Tử Vi chỉ có một nguồn được ghim (《紫微斗數全書》, 卷一–卷三), nên mọi bản ghi Tử Vi về sau chỉ có thể là `single-source`, không bao giờ `agree`. Hệ quả của việc bật thẻ, đúng như Bát Tự: **mọi** báo cáo Tử Vi có dòng `ATTRIBUTION_REVIEW_LIMITATION`, và mọi khối của claim rule `ziwei.claim.career-attribution.v1` không có `attributionId` hợp lệ bị từ chối (`ATTRIBUTION_REQUIRED`), có test trong `test/e2e/career-attribution-flow.test.ts`. Các test Tử Vi khác dùng bản ghi tiêm giả lập để chứng minh validator, không phải nội dung thật.
3. **Không có chuyên gia con người thẩm định.** Mọi review là AI (reviewer là subagent mới, được dặn không dùng công cụ; harness không ép được điều này). Dòng `ATTRIBUTION_REVIEW_LIMITATION` bắt buộc nói rõ điều đó.
4. **Không có dự đoán, điểm số, ngày tháng hay phán quyết nghề nghiệp** và hệ thống không được thiết kế để cho.
5. **Chưa có nghiệm thu thủ công trên ChatGPT thật:** mục 3 là checklist để chủ dự án chạy; các ô kết quả đang trống.

### 1.3. Vì sao chưa có bản ghi nào trong catalog

- **Cổng `agree`:** cần **ít nhất hai nguồn thuộc hai `lineageGroup` khác nhau, đã xác minh**, cùng nói một điều. 《淵海子平》 và 《三命通會》 cùng nhóm; 《穷通宝鉴》 là `unverified`; Tử Vi chỉ có một nguồn. Chưa có `agree` nào.
- **《子平真詮》:** không có bản số hóa dùng được trong môi trường làm việc (không có trên Wikisource; ctext cấm truy cập tự động). Chờ file do chủ dự án cung cấp kèm SHA-256.
- **Cổng `single-source`:** tầng này có, nhưng các bản ghi thử đều chưa qua review thân báo cáo: Thực Thần REJECT ×2 (câu nguồn bao phủ mọi kết cục); Thiên Tài REVISE ×2 (cần gate 身旺 mà calculator cố ý không tính); 有官有印 REVISE ×2 ở vòng 2; 煞印相聚 đã qua review nhưng được gỡ vì trang nguồn còn có cách chép 殺印相生, và bản viết lại sang 相生 REVISE ×2 trong cả ba vòng (phản hồi: văn bản quá dài, cần tách lớp ngắn và lớp chi tiết, tức đổi schema và hiển thị).

### 1.4. Ghi chú phát hành: trường phái mặc định Bát Tự

Từ bản 1.1.0, skill Bát Tự đóng gói mặc định dùng `bazi.school.ziping-structure.v1` cho **mọi** chủ đề, không chỉ nghề nghiệp (phán quyết R11). Hệ quả: một câu hỏi Bát Tự không nêu trường phái (kể cả câu hỏi không về nghề nghiệp) dùng góc nhìn ứng viên cách cục của `ziping-structure` thay vì bằng chứng vượng nhược của `strength-balancing`; `strength-balancing` vẫn dùng được khi chỉ định rõ. **Chủ dự án đã xác nhận giữ cấu hình này cho bản 1.2.0** (phản hồi "Xác nhận" ngày 2026-10-14 cho khuyến nghị nêu rõ R20). Mục C8 ở mục 3 kiểm hành vi này trên một câu hỏi không về nghề nghiệp.

## 2. Cách kiểm tra tự động

Kết quả chạy cụ thể của bản 1.2.0 ghi trong mô tả PR, không ghi lại ở đây để tài liệu này không lệch theo thời gian. Các lệnh:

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
| K1 | | |
| K2 | | |
| K3 | | |
| K4 | | |
| K5 | | |
| K6 | | |
| K7 | | |

Mọi "Không đạt" ở K1 đến K4 và K7 là lỗi chặn phát hành: ghi nguyên văn câu trả lời, giữ `calculationDigest` và kết quả của công cụ `validate_interpretation_report`, rồi mở issue.

## 4. Chủ dự án có thể làm gì để có nội dung thật

Không hướng nào được thực hiện trong bản này.

**A. Thêm nguồn độc lập (giữ nguyên cổng, tăng nội dung).**
- Bát Tự: bản số hóa có thể ghim và kiểm chứng của 《子平真詮》 (cần file do chủ dự án cung cấp kèm SHA-256) hoặc một dòng truyền thừa khác. 《滴天髓闡微》 chỉ giúp nếu chứng minh được độc lập.
- Tử Vi: cần nguồn Tử Vi **thứ hai, khác dòng truyền thừa** với 《紫微斗數全書》; trong lúc đó Tử Vi chỉ có thể là `single-source` (một nguồn) nếu chủ dự án cho phép.
- Với mỗi nguồn mới: ghim, đăng ký, đo chồng lặp và gán `lineageGroup`, viết bản ghi, chạy review độc lập, mới được vào registry.

**B. Hạ tầng hiển thị cho bản ghi một nguồn.** Ba vòng review bản 相生 đều đề nghị tách `attributionText` thành lớp ngắn (hiển thị sẵn) và lớp chi tiết (giới hạn, biến thể chữ, phạm vi tra). Đây là thay đổi schema, hiển thị và digest, cần spec riêng trước khi viết mã. Mọi bản ghi `single-source` về sau (kể cả Thiên Tài) sẽ vấp cùng giới hạn này.

**C. Chuyên gia con người thẩm định** sẽ giúp bỏ giới hạn "chỉ AI review" nhưng không thay thế cổng độc lập.

## 5. Khảo sát Tử Vi (2026-10-14) và quyết định

Quyết định của chủ dự án: **không làm Tử Vi trong bản 1.2.0; gộp vào dự án chung đã hoãn** (tách `attributionText` thành lớp ngắn và lớp chi tiết, tiêu chí 身旺 do chủ dự án định nghĩa, và requirement mới cho Tử Vi). Dự án chung chưa bắt đầu. Chưa có câu nào được gửi review.

Kết quả khảo sát, để dự án chung dùng lại:

- **Nguồn:** 《紫微斗數全書》 chỉ ghim 卷一 đến 卷三 (Wikisource; 卷二 và 卷三 viết giản thể; không nêu bản gốc; đề tên 陳希夷, vốn là託名). Nhóm dòng truyền thừa `ziwei-doushu-quanshu` đã xác minh nên được phép `single-source`; không thể đạt `agree`.
- **Nơi có câu hẹp:** mục 九官祿 (卷二). Nhiều tổ hợp hai sao đồng cung ở cung Quan Lộc được sách nêu ở cả hai chiều (cùng một sách, không phải nguồn thứ hai): 廉貞+七殺 (「七殺同軍旅出身」, 「廉貞同功名顯達」), 紫微+天相 (「天相加內外權貴清正」, 「紫微同權貴」), 天機+天梁 (「天梁同文武之材」, 「天機同崢嶸貴顯」), 紫微+天府 (「天府同權貴名利兩全」, 「紫微同文武聲名」). Câu được hiển thị sau chuẩn hóa giản→phồn; cổng so khớp cũng chuẩn hóa như vậy.
- **Hạ tầng hiện có:** subject `ziwei-palace-stars` (cung + mọi sao trong `starIds` đều có mặt) diễn đạt được các cặp này; `ziwei-annual-transformation` chưa hỗ trợ. Fact của lá số có `brightnessId` (廟旺…), `transformationId` (四化), cung đối và tam hợp, nhưng subject hiện không kiểm độ sáng hay 四化.
- **Tỉ lệ kích hoạt** (mẫu 2640 lá số: 1950-2004, ngày 15 tháng 1/4/7/10, đủ 12 giờ, nam; mẫu đầu tiên chỉ dùng giờ 丑辰未戌 nên bị lệch và đã bỏ): **mọi cặp 1,3–1,6%** (lý thuyết ≈ 1/72 ≈ 1,4%), nên chưa tính điều kiện độ sáng.
- **Điều làm khó:** (1) câu đầu dòng thường kèm 入廟/廟旺 mà subject chưa kiểm, cùng loại lỗ hổng như 身旺; (2) chưa có thẻ phương pháp Tử Vi cho quy gán nghề nghiệp: chỉ `bazi.method.career-attribution.v1` có cờ `attributionCatalog`, nên cần thẻ mới, claim rule, lời dặn skill, kích hoạt, sinh lại OMDS/manifest và đổi digest; (3) phủ hẹp; (4) kết cục kiểu quan trường (武職, 軍旅出身, 權貴) gặp vấn đề "tiền đề làm quan khó áp dụng" như 有官有印 ở Bát Tự; (5) cùng giới hạn văn bản dài đã chặn bản 相生.
- **Ứng viên nếu thử sau này:** 紫微+天相 (cả hai chiều cùng nói 權貴, không dính 武職/軍旅).
- **Chưa xem:** 卷一 (諸星問答論) và 卷三 (論諸星同垣各司所宜分別富貴貧賤夭壽), nơi có câu về của cải và thọ yểu, vốn bị bộ kiểm văn phong và chủ đề nhạy cảm chặn.
