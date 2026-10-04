# Báo cáo audit độ trung thực nguồn của claim rule

- **Ngày:** 2026-10-03
- **Phạm vi:** 15 claim rule (`standards/reviews/**`), 72 trích dẫn nguồn, 17 nguồn đăng ký, 22 method card, chuỗi attestation, độ phủ oracle temporal.
- **Người thực hiện:** audit tự động do AI thực hiện (script kiểm tra cơ học và ba agent kiểm tra ngữ nghĩa độc lập), theo yêu cầu của chủ dự án.
- **Không phải thẩm định của chuyên gia.** Xem mục 2 về giới hạn.
- **Phụ lục:** [Liuyao](claim-rule-audit-2026-10-03/appendix-liuyao.md), [Ziwei](claim-rule-audit-2026-10-03/appendix-ziwei.md), [Bazi](claim-rule-audit-2026-10-03/appendix-bazi.md).

## 1. Tóm tắt

- Mọi trích dẫn đều trỏ tới đoạn nguồn có thật: **72/72** locator hợp lệ, đúng revision, không có dải trống; mọi canonical ID mà rule viện dẫn đều được định nghĩa.
- Về nội dung, **không rule nào đạt mức "SOUND"**: 6 rule bị xếp *Significant* (4 đang active), 9 rule *Minor*. Tiêu chuẩn được đặt ở mức đối kháng, nên đây là kỳ vọng của phương pháp, không phải kết luận rằng dữ liệu hỏng.
- **Cả 15 review đều do một nhãn chung ký** (`inner-lens-independent-reviewer`), không gắn với người hay chuyên gia nào. Nghĩa là chưa từng có thẩm định độc lập về độ trung thực với nguồn.
- Waiver cho dispute "thần hữu dụng" cam kết các điều khiển không có thật trong dữ liệu ở thời điểm audit. Đã sửa (mục 7).
- Nguồn bên thứ ba có lỗi (ví dụ bảng tam phương Ziwei sai 6/12 dòng), nên "method-authority" không đồng nghĩa với "đúng".

## 2. Phương pháp và giới hạn

| Lớp | Cách làm | Độ tin cậy |
|---|---|---|
| Cơ học | Script kiểm tra mọi `sourceRef`: nguồn đã đăng ký, revision khớp register, bản vendor tồn tại, dải dòng trong phạm vi và không trống; đối chiếu review với `method-activation.yaml`; kiểm tra chuỗi attestation; kiểm tra ID | Cao, kết quả xác định |
| Ngữ nghĩa | Ba agent độc lập (Liuyao, Ziwei, Bazi) chia mỗi `allowedObservation` thành các khẳng định nguyên tử và đối chiếu **chỉ với đoạn nguồn được trích**; không dùng kiến thức ngoài để lấp chỗ trống | Trung bình: là đánh giá của mô hình |
| Tự đối chiếu lại | 6 phát hiện quan trọng nhất được đối chiếu trực tiếp với file nguồn (mục 5) | Cao cho các điểm này |

**Chưa kiểm tra:** mã TypeScript của calculator và validator; bản vendor so với upstream GitHub tại revision pin; thư viện `iztro`; bảng độ sáng sao; nội dung bảng cấu hình safety ở cấp method card (build gate có ép các miền bảo vệ, nhưng chưa đối chiếu từng card).

## 3. Kết quả cơ học

- 15 rule: 12 thuộc card đang active, 3 còn review record nhưng card đã bị rút về `unavailable` (`bazi.climate-adjustment`, `bazi.ziping-structure`, `ziwei.palace-network`) từ fix round 2 của Task 6.
- 72/72 trích dẫn hợp lệ; không có revision lệch; không có nguồn chưa đăng ký.
- Chuỗi attestation: 7 bản ghi, revision đều khớp nguồn.
- Review: một reviewer duy nhất (nhãn chung), hai đợt revision (`task-1-claim-rule-review.2026-09-03` × 10, `…-09-04` × 5).
- Oracle: Ziwei 4 card active **không có** oracle; oracle temporal Ziwei có 16 ca (4 annual, 2 long-cycle); oracle temporal Bazi có 95 ca nhưng chỉ phủ ranh giới tiết khí (79), ranh giới ngày (12), chiều đại vận (4), **chưa có ca nào cho quan hệ can chi theo năm**.

## 4. Kết quả ngữ nghĩa theo rule

| Hệ | Rule | Trạng thái | Xếp hạng | Loại rủi ro | Vấn đề chính |
|---|---|---|---|---|---|
| Bazi | `strength-balancing-evidence` | active | **Significant** | Mixed | Nhánh "cực nhược dùng Ấn không dùng Tỷ Kiếp" không có nguồn; thiếu điều cấm trộn trường phái; đếm Thập thần tàng can như "đắc thế" vượt nguồn |
| Liuyao | `use-spirit-selection` | active | **Significant** | Mixed | Coi tuần không là phản chứng phổ quát, trong khi nguồn nói hào vượng lâm không là "giả không"; thiếu tiền đề "dụng thần có gốc" |
| Liuyao | `moving-line-effects` | active | **Significant** | Mixed | Điều kiện "nhật phá" không có trong dòng được trích; "ám động" định nghĩa khác nguồn |
| Ziwei | `domain-analysis` | active | **Significant** | Mixed | Ánh xạ độ sáng "lợi/bình" vào `UNAVAILABLE` không có nguồn; "sao đơn = phản chứng" vượt nguồn |
| Liuyao | `question-contract-scope` | active | Minor | Mixed (thấp) | Ghi chú về phạm vi nguồn không khớp chính xác |
| Liuyao | `month-day-strength` | active | Minor | Calculable | Khẳng định về tuần không không có trong dòng được trích |
| Liuyao | `combinations` | active | Minor | Mixed | Điều kiện tam hợp khi hai hào động chưa rõ; rule yêu cầu nhiều hơn nguồn |
| Liuyao | `tomb-storage` | active | Minor | Mixed | Suy diễn về nhật xung và kiểm tra hành thổ áp sai đối tượng |
| Liuyao | `timing` | active | Minor | Mixed/Interpretive | Mỗi trigger đều có nguồn, nhưng là rule có rủi ro triển khai cao nhất (ứng kỳ) |
| Ziwei | `global-star-system` | active | Minor | Calculable | Ghi chú nói "bốn nhóm bằng chứng" trong nguồn, thực tế là chính sách dự án |
| Ziwei | `life-body-axis` | active | Minor | Calculable | Quy tắc "cùng cung = một sự kiện" và `stemId` không có trong dòng được trích |
| Ziwei | `four-transformations` | active | Minor | Calculable | Tốt nhất về điều cấm diễn giải; không công bố rằng nguồn xếp sao hóa cao hơn |
| Ziwei | `palace-network` | **inactive** | **Significant** | Calculable | Bảng tam phương nguồn sai 6/12 dòng, rule chép nguyên; bỏ qua giáp cung |
| Bazi | `climate-adjustment-lookup` | **inactive** | **Significant** | Mixed | Bảng chi→mùa không nằm trong dòng được trích |
| Bazi | `ziping-structure-candidates` | **inactive** | Minor | Mixed | Ghi chú "chưa giải quyết" không có trong dòng nguồn |

## 5. Phát hiện xuyên suốt

**A. Quản trị và độ tin cậy của review**
1. Chỉ có một nhãn reviewer chung cho cả 15 review; commit đưa các file review vào repository (`8163407`) mang tác giả "Claude". Review chỉ xác nhận chuẩn hóa và an toàn, không xác nhận độ trung thực với nguồn; bảng tam phương sai của nguồn (mục C) đã lọt qua.
2. Waiver dispute thần hữu dụng (`method-activation.yaml`, card `bazi.method.strength-balancing.v1`) viện dẫn hai điều khiển: (a) mọi claim rule cấm trộn trường phái; (b) card có mục output công bố dispute. Ở thời điểm audit **cả hai đều không đúng** với rule/card active (đã tự xác minh).
3. Attestation: 7 bản ghi `attestorRole: repository-owner` cho repo thuộc tài khoản GitHub khác chủ dự án. **Chủ dự án thông báo ngày 2026-10-03 rằng đã có văn bản cho phép của chủ các repo.** Bằng chứng nằm ngoài repository và chưa được audit này kiểm chứng. Lưu ý: giá trị `repository-owner` trong schema mô tả quyền sở hữu, trong khi sự việc ở đây là được chủ sở hữu cho phép; hai điều này không đồng nhất, nên cân nhắc đổi schema để phân biệt.

**B. Chính sách dự án bị trình bày như nội dung của nguồn.** `MAJOR_CLAIM_GATE`, "null = chưa có", cách nhóm bằng chứng độc lập, quy tắc dùng lại bằng chứng không nằm trong dòng nguồn nào nhưng ghi chú trình bày như "chuyển thể từ nguồn". Các rule cũng thu hẹp nguồn một cách có chủ đích (bỏ ánh xạ y tế/pháp lý, không tự động triệt tiêu "hợp gặp xung") mà không ghi nhận là khác biệt.

**C. Nguồn có lỗi hoặc tự mâu thuẫn.** Bảng tam phương Ziwei (`gongwei.md` L34, 35, 38, 39, 42, 43) sai 6/12 dòng so với quy tắc "mỗi vị trí cách bốn cung" của chính bảng; cột đối cung đúng cả 6 cặp. Nguồn Liuyao có chỗ tự mâu thuẫn (agent báo: `04` L69 so với `07` L56 và `08` L111; chưa tự xác minh).

**D. Khoảng trống an toàn ở cấp claim rule.** Rule Ziwei không nêu tự hại, tai nạn, dự đoán theo ngày, sức mạnh bằng số, trong khi policy bắt buộc tự hại và tai nạn cho Ziwei ở cấp method card (build gate ép). Rule Bazi thiếu `unsupported-favorability` và `unsupported-calendar-date` trong danh mục bắt buộc (agent báo). Chưa đối chiếu từng method card.

**E. Độ phủ oracle.** Xem mục 3.

### Các điểm đã tự đối chiếu với dữ liệu gốc

| Điểm | Kết quả |
|---|---|
| Waiver cam kết điều cấm trộn trường phái trong mọi claim rule | Xác nhận: rule `strength-balancing` không có điều cấm đó |
| Card thiếu mục output công bố dispute | Xác nhận: `outputSections` không có mục này |
| Nhánh cực nhược dùng Ấn không dùng Tỷ Kiếp | Xác nhận một phần: `classical-texts.md` L71 chỉ nêu "衰极宜扶不宜帮" kèm lời giải "không thể được trợ thêm (cách Tòng nhược)"; không ánh xạ 扶 hay 帮 sang Ấn hay Tỷ Kiếp. **Vế cực vượng ("旺极宜泄不宜克", glossed "食伤泄秀") được nguồn ủng hộ** |
| Bảng tam phương Ziwei sai 6/12 dòng | Xác nhận bằng tính lại theo thứ tự cung (L9-20) |
| Hào vượng lâm không là "giả không"; nguyên thần/kỵ thần vượng động lâm không vẫn hữu hiệu | Xác nhận: `04` L71, L73; `09` L26, L43 |
| Nguồn Liuyao liệt kê "断吉凶" và "健康" là yêu cầu hợp lệ | Xác nhận: `SKILL.md` L14-19. Rule thu hẹp có chủ đích theo chính sách dự án, nhưng ghi chú gây hiểu nhầm là nguồn đã loại các chủ đề này |
| **Lỗi của agent:** palace-network "active" trong gói bằng chứng | Sai. Gói không có trường `activation`; `method-activation.yaml` ghi `unavailable`. Agent đọc nhầm. Kết luận khác của agent này không phụ thuộc vào điểm đó |

## 6. Ý nghĩa thực tế

Các rule active chủ yếu **liệt kê và gắn bằng chứng**, kèm điều cấm khá thận trọng. Vấn đề phổ biến là sai lệch giữa ghi chú và nguồn, và thiếu minh bạch về chính sách, không phải rule cho phép kết luận nguy hiểm. Ngoại lệ là bốn rule active xếp *Significant*, nơi đầu ra có thể sai hoặc nói quá nguồn. Đây là nhận định của audit, chưa qua chuyên gia.

Với kế hoạch kích hoạt lớp dự báo theo thời gian: Bazi chỉ nên dùng phần tính trụ và tuổi khởi vận (`dayun-rules.md` L3-62), loại phần may rủi và hỷ kỵ (L88-100). Liuyao `timing` đã active và là rule có rủi ro triển khai cao nhất. Oracle temporal Ziwei mỏng; oracle Bazi chưa có ca quan hệ năm.

## 7. Khắc phục đã thực hiện (Nhóm 1 và Nhóm 2)

### Nhóm 1

Phạm vi: các sửa đổi trong dữ liệu `standards/` và artifact sinh tự động; không đổi logic runtime.

| # | Thay đổi | File chính |
|---|---|---|
| 1 | **Bazi `strength-balancing`:** bỏ nhánh cực nhược (không có nguồn); giữ nhánh cực vượng (có nguồn); thêm điều cấm trộn trường phái; cập nhật ghi chú nguồn; thêm mục output `unresolved-dispute` (đã ánh xạ vào `limitations`) công bố dispute thần hữu dụng; sửa mô tả liên quan ở dispute và tài liệu chuẩn hóa | `standards/reviews/bazi/strength-balancing-claim-rules.yaml`, `standards/method-cards/bazi/strength-balancing-v1.yaml`, `standards/disputes/bazi-useful-god-concepts.yaml`, `standards/references/bazi/jinchenma94-normalization.md` |
| 2 | **Waiver:** sửa tên điều khiển cho khớp mục output thực tế và ghi chú sửa đổi trong `rationale`; hai điều khiển còn thiếu nay đã có | `standards/activation/method-activation.yaml` |
| 3 | **Nhãn reviewer:** `inner-lens-independent-reviewer` → `ai-automated-review-no-human-expert` ở 28 bản ghi (15 review, 13 mục trong activation). Role `normalization-safety-review` vẫn giữ vì gate yêu cầu; `revision` giữ nguyên để không phá liên kết lịch sử | `standards/reviews/**`, `standards/activation/method-activation.yaml`, `test/standards/runtime-validation-manifest.test.ts` |
| 4 | **Liuyao `use-spirit-selection`:** tuần không chỉ là phản chứng khi hào không có dấu hiệu nguyệt/nhật phù trợ và không động; thêm trích dẫn `04-动静暗破.md#L69-L76` | `standards/reviews/liuyao/jingfang-zengshan-claim-rules.yaml`, `standards/method-cards/liuyao/use-spirit-selection-v1.yaml` |
| 5 | Sinh lại `omds-catalog`, `runtime-validation-manifest` và các `method-pack` của skill | `src/standards/generated/**`, `skills/interpret-*/references/method-pack.md` |

**Điều chỉnh so với đề xuất ban đầu:** đề xuất ban đầu là bỏ cả hai nhánh cực đoan. Khi đối chiếu lại với nguồn, chỉ vế cực nhược thiếu ánh xạ; vế cực vượng được lời giải của nguồn ủng hộ, nên được giữ. Cả hai nhánh đều đang bị chặn bởi điều kiện "do rule khác xác lập" chưa tồn tại, nên chưa sinh ứng cử viên nào trong thực tế.

**Điều chưa giải quyết ở mục 2 của đề xuất Nhóm 1 (thay nhãn reviewer):** nhãn reviewer mới chỉ làm cho nguồn gốc *trung thực*, chưa tạo ra thẩm định độc lập. Role `normalization-safety-review` vẫn là role duy nhất schema chấp nhận. Muốn phân biệt "kiểm chứng tự động" với "chuyên gia duyệt", cần thêm role vào schema, type và gate (chưa làm).

### Nhóm 2 (đã thực hiện)

| # | Thay đổi | File chính |
|---|---|---|
| 6 | **Liuyao `moving-line-effects`:** ám động yêu cầu nguyệt kiến phù trợ (nhật phù trợ đơn lẻ không đủ, vẫn được ghi nhận); tuần không là trạng thái chứ không phải điều kiện loại trừ; không ghi ứng cử viên nhật phá vì dữ kiện đã phát sinh không có dấu hiệu hưu tù suy nhược (nguồn định nghĩa nhật phá qua trạng thái này); so sánh ngũ hành cung quái không bị hạ trọng số; phản ngâm không khớp không chứng minh không có phản ngâm. Card `combinations` giữ định nghĩa cục bộ chặt hơn có chủ đích (hào tuần không hoặc nguyệt phá không bị đếm quá mức) | `standards/reviews/liuyao/jingfang-zengshan-claim-rules.yaml`, `standards/method-cards/liuyao/moving-line-effects-v1.yaml`, `standards/method-cards/liuyao/combinations-v1.yaml`, `test/liuyao/method-pack.test.ts` |
| 7 | **Ziwei `domain-analysis`:** nhóm "lợi/bình" vào `UNAVAILABLE` và `MAJOR_CLAIM_GATE` được ghi rõ là quyết định/chính sách của dự án; một sao đơn là "cặp chưa đầy đủ" (giới hạn cấu trúc), không phải phản chứng; hãm/bất là bằng chứng cần đối chiếu; công bố thứ tự ưu tiên của nguồn và sự khác biệt giữa các trường phái mà không biến thành trọng số | `standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml`, `standards/method-cards/ziwei/domain-analysis-v1.yaml` |
| 8 | **Bazi `climate-adjustment-lookup` (inactive):** bỏ bảng chi-mùa vì các dòng được trích không có cột mùa; ba ca đóng khớp trực tiếp theo can ngày và chi tháng | `standards/reviews/bazi/climate-adjustment-claim-rules.yaml`, `standards/method-cards/bazi/climate-adjustment-v1.yaml` |
| 9 | **Bazi `strength-balancing`:** nêu rõ giới hạn "không kiểm kê đắc lệnh" (nguồn xếp là quan trọng nhất) | rule và card tương ứng |
| 10 | **Điều cấm an toàn ở cấp rule:** Ziwei thêm tự hại, tai nạn, ngày cụ thể, điểm số/phần trăm (5 rule); Bazi thêm ngày cụ thể và điểm số (3 rule). Cấp method card đã có từ trước | `standards/reviews/**` |
| 11 | **Ghi nhận khác biệt với nguồn** ở tài liệu chuẩn hóa của từng hệ, gồm cả lỗi bảng tam phương | `standards/references/*/…normalization.md`, `johnson-methodology.md` |

**Kiểm tra lại các phát hiện của audit trước khi sửa:** phát hiện "nhật phá không áp dụng cho hào biến" của agent Liuyao **không được giữ**. Dòng `05-进退神化.md` L43-45 nêu "化破: 变爻为月破或日破", nên rule và card vẫn kiểm tra nguyệt phá và nhật phá của hào biến.

## 8. Chưa thực hiện

- **Các rule xếp Minor** (`question-contract-scope`, `month-day-strength`, `combinations` ngoài phần ám động, `tomb-storage`, `timing`, `global-star-system`, `life-body-axis`, `four-transformations`, `ziping-structure-candidates`): các lệch ghi chú và suy diễn nhỏ vẫn còn, nhưng đã được ghi nhận ở mục 4 và ở ghi chú khác biệt.
- **Phần còn lại của `moving-line-effects` và `domain-analysis`:** chưa xử lý ghi chú của nguồn về độ sáng của nhiều sao chồng nhau, "giáp cung" (agent báo `xingyao.md` L620 và `gongwei.md` L261, chưa tự xác minh) và ánh xạ độ sáng chi tiết theo từng sao.
- **Nhãn mục output** `month-season-and-element-inventory` của card `climate-adjustment` giữ nguyên tên dù nội dung nay là kiểm kê chi tháng và ngũ hành, vì đổi tên kéo theo generator và fixture; nên đổi khi card được kích hoạt.
- **Nhóm 3a (đã làm, ngày 2026-10-03):** đăng ký oracle Ziwei trong repo thành `ziwei-temporal-oracle` (`differential-oracle`, `cross-validated`, `differentialEvidence: conformance/ziwei-temporal/approved-cases.json`, pin vào commit cuối cùng chạm tới các file của oracle) và gắn vào ba card nó thực sự phủ: `four-transformations`, `global-star-system`, `life-body-axis`. **Không** gắn vào `domain-analysis` vì oracle không phủ độ sáng sao và cặp Khôi-Việt. Phần `scope` của bản đăng ký ghi rõ các giới hạn đó và việc oracle được viết với sự hỗ trợ của AI, chưa có chuyên gia duyệt. Đóng phát hiện M-5b. Test mới khóa các ràng buộc này.
- **P3-lite Ziwei `long-cycle` (đã làm, ngày 2026-10-03):** thiết kế ở `docs/superpowers/specs/2026-10-03-ziwei-long-cycle-p3-lite-design.md`. Kích hoạt card mới `ziwei.method.long-cycle.v1` với claim rule `ziwei.claim.long-cycle-window.v1` chỉ ghi cung đại hạn và cửa sổ thời gian do calculator tính, không diễn giải. Điều kiện: chủ repo đồng ý nới ràng buộc "mọi temporal schema unavailable" chỉ cho `ziwei.temporal` và duyệt thay đổi release policy (ghi từ lời trong phiên, không có văn bản ký). Nguồn chỉ hỗ trợ chiều đại hạn và cách định vị (`gongwei.md#L143-L153`, `SKILL.md#L194-L197`); công thức cửa sổ dựa vào oracle. Runtime mở đúng layer `long-cycle` khi có `temporalResult` đã bind; validator thêm `TEMPORAL_WINDOW_MISMATCH`; release policy thay `requireAllTemporalSchemasUnavailable` bằng danh sách cho phép cứng `activeTemporalSchemas`. `annual/monthly/daily` và mọi layer của Bazi/Liuyao vẫn unavailable. Review vẫn mang nhãn `ai-automated-review-no-human-expert`; cần chuyên gia thẩm định trước khi coi là đã kiểm chứng học thuật.
- **P3 annual (đã làm, ngày 2026-10-04):** thiết kế ở `docs/superpowers/specs/2026-10-04-ziwei-annual-design.md`. Phạm vi: card `ziwei.method.annual-cycle.v1` chỉ báo cung và cửa sổ năm (hai mốc Tết) do calculator tính, cùng bộ tứ hóa của năm (cung, sao, hóa) lấy từ đúng một relationFact sở hữu `ziwei.relation.transformation-ownership` ở layer `annual`; runtime mở layer `annual` cùng `long-cycle` khi có `temporalResult` đã bind; validator thêm `TEMPORAL_WINDOW_MISMATCH` cho cửa sổ annual và `TEMPORAL_TUPLE_MISMATCH` cho bộ ba tứ hóa. Nguồn Linden chỉ hỗ trợ thứ tự xử lý và truy xuất tứ hóa (`SKILL.md#L173-L190`), không có công thức lưu niên; bảng can sang hóa là dữ kiện calculator được kiểm bằng oracle. Oracle gồm 58 ca (46 ca annual). Bảng `references/sihua.md` của nguồn bất đồng với calculator và oracle ở can Canh, nên bảng đó không được dùng. `monthly`, `daily` và mọi layer Bazi/Liuyao vẫn unavailable; không có diễn giải (không nhãn tốt/xấu cho hóa, không chồng với sinh niên hoặc đại hạn, không chủ đề năm, không mốc ngày ngoài hai mốc Tết, không điểm số). Giới hạn: review nhãn `ai-automated-review-no-human-expert`, chưa có chuyên gia thẩm định; dữ kiện tháng nhuận chỉ nằm trong oracle, calculator không phát ra. Cả hai claim cửa sổ (`ziwei.claim.long-cycle-window.v1` và `ziwei.claim.annual-window.v1`) nay được ràng buộc bằng `TEMPORAL_FACT_PATH_MISMATCH`, chỉ áp dụng cho các path `temporal.*` (path natal không bị hạn chế): mọi path temporal khác `temporal.occurrences[i].palaceId` và `temporal.occurrences[i].scopeIds[0]` đều bị từ chối, ví dụ `relationFacts[...]`, `occurrences[i].starId`, `transformationId`, `scopeIds[k]` với k >= 1. Nhờ đó đóng đường đổi nhãn claim để trích `temporal.relationFacts[...]`.
- **Nhóm 3b (hoãn):** fixture quan hệ can chi theo năm cho Bazi. Chỉ cần khi kích hoạt P3-lite cho Bazi `annual`, trong khi Ziwei `long-cycle` là bước thí điểm đã đề xuất. Việc này cũng lớn hơn dự kiến: phải mở rộng bộ trích Python và script sync (khoảng 900 dòng) cùng các digest. Các bảng quan hệ (冲合刑害) là bảng cổ điển do cùng nguồn Jinchenma cung cấp, nên một oracle tự viết chỉ kiểm được lỗi chép bảng chứ không kiểm được học thuật; `相破` đang `proposed` và `三会` chưa có bảng.
- **Thẩm định độc lập:** nhãn reviewer mới chỉ làm nguồn gốc trung thực. Muốn tách "kiểm chứng tự động" khỏi "chuyên gia duyệt" cần thêm role vào schema, type và gate.
- **Ngoài phạm vi audit này:** hai tài liệu review release được ký bằng nhãn `…-reviewer-session`, tức là phiên làm việc, không phải người; nên được đánh giá riêng.

## 9. Tái lập

1. Với mỗi `sourceRef` trong `standards/reviews/**`: tra nguồn trong `standards/sources/source-register.yaml`, tìm file vendor theo repository và revision, kiểm tra dải `#L<a>-L<b>`.
2. Đối chiếu từng rule với `method-activation.yaml` (card sở hữu, trạng thái, `temporalLayers`).
3. Với ngữ nghĩa: đưa mỗi rule cùng đúng các dòng nguồn được trích cho một agent độc lập, yêu cầu phán quyết theo từng khẳng định nguyên tử (SUPPORTED, PARTIAL, OVERREACH, UNSUPPORTED, CONTRADICTED) chỉ dựa trên văn bản được trích.
4. Mọi phát hiện quan trọng cần được đối chiếu thủ công với file nguồn trước khi dùng làm căn cứ sửa đổi.
