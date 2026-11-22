# Kết quả review quy gán tình duyên (Phase 1b, 2026-11)

Trạng thái: **ghi nhận kết quả các vòng review mù. Không bản ghi nào vào registry; cả hai catalog tình duyên vẫn `records: []`.**
Spec: `docs/superpowers/specs/2026-11-21-relationship-attribution-design.md`. Plan: `docs/superpowers/plans/2026-11-21-relationship-attribution.md`.
Mọi review là AI (subagent mới, ngữ cảnh mới, được dặn không dùng công cụ ghi; harness không ép được điều này). Không có chuyên gia con người.

## 1. Review claim rule và thẻ

| Đối tượng | Vòng | Verdict | Nội dung chính |
|---|---|---|---|
| Thẻ + claim rule Tử Vi | 1 | REVISE | 5 mục bắt buộc: thiếu cấm lời khuyên; phán quyết có điều kiện về êm ấm/trắc trở; điều kiện cổ thư mâu thuẫn với điều cấm; dòng "đã có verdict" sai; thiếu locator cho nữ mệnh. Cộng 4 mục nhỏ |
| | 2 | REVISE | Không Blocking, 5 mục siết câu chữ: điều cấm phải thắng cả `attributionText` của bản ghi; danh sách cấm phải mở; điều cấm phải gồm diễn đạt có điều kiện; thuộc tính của bạn đời và lời khuyên chọn bạn đời; không tiết lộ nội dung bị giấu |
| | 3 | REVISE | 1 Blocking: đánh giá chính cung/sao Phu Thê là tốt/xấu lọt qua lối "diễn đạt về cung". Cộng 2 Should-fix |
| | 4 (cuối) | **APPROVE** | 2 Should-fix, 5 Minor (xem mục 3) |
| Thẻ + claim rule Bát Tự | 1 | **APPROVE** | Bắt đầu từ bản Tử Vi đã duyệt. 3 Should-fix, 5 Minor (xem mục 3) |
| Waiver tranh chấp `useful-god` của thẻ Bát Tự | 1 | **APPROVE** | 3 Minor |

Ruling về số vòng: plan chỉ cho hai vòng claim rule. Vòng 3 được mở thêm bằng ruling của controller (vòng 2 không có Blocking); vòng 4 là quyết định của chủ dự án (chọn "thêm đúng một vòng nữa, là vòng cuối"). Thẻ Bát Tự giữ trần hai vòng và được duyệt ở vòng 1.

Một chỉnh sửa chữ sau khi duyệt, có ruling: sau khi thẻ Tử Vi được duyệt, một test an toàn quét từ ngữ rủi ro cao (`test/ziwei/method-pack.test.ts`) bắt cụm "self-harm"/"accident" trong câu nói về các miền được bảo vệ. Cụm đó được thay bằng nguyên văn câu của thẻ career. Đây chính là chỉnh sửa mà reviewer vòng 4 đề xuất (điểm Minor), không đổi nghĩa điều cấm nào, và không được review lại. Test an toàn không bị thu hẹp.

## 2. Review bản ghi (mức bản ghi)

Ứng viên duy nhất: `bazi.attribution.relationship-direct-wealth-stem` (nam mệnh, Chính Tài là sao chỉ bạn đời; `agree` giữa 《滴天髓》 「大率依財看妻」 và 《淵海子平》 「正财为妻」). Bản nháp ở `docs/research/relationship-attribution-bazi-draft-2026-11.yaml`.

| Vòng | Verdict | Nội dung chính |
|---|---|---|
| 1 | REVISE | 1 Blocking: `counterChecks[0]` trích chọn lọc làm sai nghĩa 《淵海子平》 (câu 906 cũng gán 偏財 là 偏妻/妾). 2 Should-fix: câu mở đầu gán cho 《滴天髓》 một nhận định riêng về Chính Tài; `counterChecks[2]` gợi ý nội dung bị giấu. Đã sửa cả ba |
| 2 (cuối) | **APPROVE** | 2 Should-fix, 5 Minor (xem mục 3) |

**Bản ghi không được đưa vào registry trong PR này** (ruling của controller). Lý do: review cuối của cả hai thẻ để lại các điểm bắt buộc xử lý trước khi bản ghi đầu tiên vào catalog (xem mục 3), và chúng đổi chữ của thẻ đã duyệt nên phải review lại thẻ trước. Kết quả: hạ tầng xong, catalog rỗng, một bản nháp đã qua review mức bản ghi chờ bước đó.

Tử Vi: không soạn bản nháp. Mọi dòng `三妻妾` và các đoạn Phu Thê khác đều bị cấm theo thẻ đã duyệt, thuộc nữ mệnh, nói về cung khác, hoặc không biểu diễn được bằng matcher. Chi tiết ở `docs/research/relationship-attribution-ziwei-classification-2026-11.md`.

## 3. Việc còn lại trước khi bản ghi đầu tiên vào catalog

Các điểm này đổi chữ của thẻ/claim rule đã duyệt, nên cần review lại cặp thẻ + claim rule tương ứng (lịch sử giữ nguyên; các điểm còn lại sau mục 5 và 6 được áp dụng và review lại ở mục 7):

- **Cả hai thẻ:** một phẩm chất hay kết cục mà nguồn gán cho bạn đời/hôn nhân có thể bị diễn đạt lại như thuộc tính của cung/sao/Thập Thần: cần một câu cấm rõ. Cấm nói về người thứ ba khác (con cái, cha mẹ), không chỉ bạn đời.
- **Thẻ Tử Vi:** khai báo thực hành `unsupported-favorability` trong `requiredCategories`/`prohibitedPractices`; quy tắc ưu tiên viết cho thân báo cáo, chưa nói rõ cho phần giới hạn; câu "on behalf of this card" thu hẹp quy tắc không lấp khoảng trống; `第三宮 妻妾` là chú giải biên tập, không phải trích dẫn nguyên văn; câu đếm brightness (hãm địa) có thể đọc như phán quyết.
- **Thẻ Bát Tự:** chữ "unless" của quy tắc giới tính mâu thuẫn với "lá số không có giới tính không nhận bản ghi"; thẻ tham chiếu tài liệu nghiên cứu mà model không thấy; locator 《淵海子平》 không gồm các dòng 妻宮; bản ghi nữ mệnh không thể `agree` trên thực tế; thẻ cần phản ánh yêu cầu "đã đo độc lập" của claim rule; ghi chú 《三命通會》 cần cảnh báo sách tổng hợp.
- **Bản ghi nháp:** `counterChecks[1]` còn mơ hồ ("những vai trò khác" mời hỏi tiếp); lớp ngắn dài và có thuật ngữ nội bộ ("khái niệm dự án chưa mã hóa"); nên nêu rõ lời ghi chú 喜神 gắn với 「妻子在於是」; nêu cảnh báo "hai sách có thể theo cùng quy ước Tử Bình" ngay ở lớp ngắn.
- **Waiver Bát Tự:** câu "that ceiling is disclosed by the card" sao chép từ career nhưng ở đây dòng công bố là `when-matched`; `compensatingControls` là chuỗi tự do chưa được loader đối chiếu (áp dụng cả cho career).

## 4. Các điểm đã ghi cho chủ dự án

- Sau khi cấm mọi phát biểu về chất lượng quan hệ, các câu cổ thư từng xếp "dùng được" ở khảo sát (諧老, 內助, 欠和) cũng bị cấm: catalog Tử Vi rất có thể vẫn rỗng. Khớp với quyết định Q1.
- Cặp `agree` duy nhất của Bát Tự có thể không độc lập về quy ước (cả hai sách đều theo 子平); độ đo chuỗi chung chỉ phát hiện chép chữ. Bản nháp nói rõ điều này trong lớp chi tiết.

## 5. Re-review thẻ Bát Tự (2026-11-21)

Các điểm mà review đầu của thẻ Bát Tự để lại (mục 3, gạch đầu dòng "Thẻ Bát Tự" và "Cả hai thẻ", tức ba Should-fix và các Minor của thẻ Bát Tự) **nay đã được áp dụng** vào `standards/method-cards/bazi/relationship-attribution-v1.yaml` và `standards/reviews/bazi/relationship-attribution-claim-rules.yaml`. Vì chúng đổi chữ đã duyệt, cặp thẻ + claim rule được review mù lại (revision `task-bazi-relationship-claim-rule-rereview.2026-11-21`, AI, ngữ cảnh mới).

| Vòng | Verdict | Nội dung chính |
|---|---|---|
| 1 | REVISE | 2 Blocking: điều cấm đánh giá tốt/xấu, cát/hung, thuận/nghịch bỏ sót trụ ngày (chỉ nêu sao phối ngẫu và vị trí trụ của nó); thẻ mô tả sai thiên 六親論 của 《滴天髓》 đã ghim là chỉ viết cho lá số nam, trong khi thiên này có một bài 女命 kèm lời chú (khoảng dòng 18–25 của `滴天髓_38.txt`). 2 Should-fix: phần công bố bản ghi partial/conflict chưa rõ là chịu quy tắc bỏ-và-thay; giới hạn về tranh chấp gắn một nhận định vào từ chỉ bạn đời. 2 Minor. Đã sửa cả sáu |
| 2 (cuối) | **APPROVE** | 1 Should-fix, 2 Minor (xem bên dưới) |

Những gì đã đổi (chỉ câu chữ, không nới điều cấm nào):

- **E1, quy tắc giới tính chính xác:** lá số nữ chỉ nhận bản ghi khi có bản ghi `subject-gender: F` và bộ đối chiếu trả về nó; lá số không có giới tính ghi nhận không bao giờ nhận bản ghi từ thẻ này; model không tự suy, đổi hay áp giới tính.
- **E2, cấm diễn đạt lại thành thuộc tính sao/trụ:** một phẩm chất, đặc điểm hay kết cục mà nguồn gán cho bạn đời/hôn nhân không được nói lại như thuộc tính của Thập Thần phối ngẫu, trụ ngày hay vị trí trụ của sao đó, kể cả khi `attributionText`/`attributionDetail` của bản ghi diễn đạt như vậy (quy tắc ưu tiên áp dụng).
- **E3, người thứ ba:** cấm nói về bạn đời và mọi người thứ ba khác (con cái 子女, cha mẹ, thân thuộc 六親), kể cả hình khắc, số phận, cái chết, thu nhập hay địa vị của họ.
- **E4, các điểm nhỏ:** bỏ con trỏ tới tài liệu nghiên cứu mà model không thấy (chủ thể trụ ngày chỉ phụ thuộc vào việc có bản ghi đã review mang chủ thể đó); thêm cảnh báo sách tổng hợp cho 《三命通會》; thẻ phản ánh yêu cầu cặp nguồn `agree` "đã đo độc lập" của claim rule; thêm ghi chú locator về các dòng 妻宮 của 《淵海子平》 nằm ngoài mục đã ghim.
- **Sửa ở vòng 1:** điều cấm đánh giá nêu đủ ba đối tượng (sao phối ngẫu, trụ ngày, vị trí trụ của sao); mô tả 六親論 đúng (đọc sao phối ngẫu nam qua 財, có bài 女命 đọc chủ yếu qua 官星 với sao thay thế; lời chú như 夫貴而吉 là nội dung bị cấm); bản ghi nữ mệnh chỉ đạt `agree` khi nguồn ditiansui là bài 女命 đó (hoặc một đoạn nữ mệnh khác đã ghim), cặp nguồn đã đo độc lập và điều thuật lại không chứa nội dung bị cấm; partial/conflict chịu quy tắc bỏ-và-thay; câu tranh chấp nói "cách đọc sao phối ngẫu" thay vì "bạn đời"; xử lý khi một khớp `agree` được phục vụ nhưng không hợp lệ.

Các điểm vòng 2 để lại (chưa xử lý, đổi chữ thẻ nên cần review lại trước khi áp dụng):

- **(i) Should-fix:** thêm 六亲总篇 vào locator 《淵海子平》 hoặc mở rộng ghi chú: 「取官星为夫星；七杀是偏夫」 (dòng 908, 六亲总篇) và 「女命用官为夫、或杀」 (dòng 1280, 滚浪桃花) nằm ngoài các mục đã ghim; bản ghi phải tự dẫn đúng dòng của nó.
- **(ii) Minor:** nói nhất quán "bài 女命 và lời chú của nó" (cách đọc qua 官星 nằm ở lời chú dòng 20; câu thơ ở dòng 18 chỉ nói về 安詳/婦道).
- **(iii) Minor:** ghi chú locator 妻宮 chỉ phủ các dòng có chữ 妻宮; các cách đọc bạn đời qua chi ngày còn ở 《淵海子平》 dòng 992, 1006 và 912, cần cho một bản ghi trụ ngày sau này.

Thẻ Tử Vi vẫn còn các điểm riêng của nó chưa xử lý (S1/S2 v.v., mục 3, gạch đầu dòng "Thẻ Tử Vi" và "Cả hai thẻ"). *(Lịch sử tại thời điểm viết mục 5; các điểm này đã được xử lý và review lại ở mục 6.)* Số vòng review đã dùng cho re-review Bát Tự: 2 trên 2. Mọi review là AI; không có gì ở đây được coi là review của chuyên gia con người. Cả hai catalog tình duyên vẫn `records: []`.

## 6. Re-review thẻ Tử Vi (2026-11-22)

Các điểm mà review cuối của thẻ Tử Vi để lại (mục 3, gạch đầu dòng "Thẻ Tử Vi" và "Cả hai thẻ": diễn đạt lại thành thuộc tính cung/sao, người thứ ba, `unsupported-favorability`, quy tắc ưu tiên cho phần giới hạn, câu "on behalf of this card", chú giải `第三宮 妻妾`, câu countercheck về brightness) **nay đã được áp dụng** vào `standards/method-cards/ziwei/relationship-attribution-v1.yaml` và `standards/reviews/ziwei/relationship-attribution-claim-rules.yaml`, chép câu chữ đã duyệt của thẻ Bát Tự khi có thể. Vì chúng đổi chữ đã duyệt, cặp thẻ + claim rule được review mù lại (revision `task-ziwei-relationship-claim-rule-rereview.2026-11-22`, AI, ngữ cảnh mới).

| Vòng | Verdict | Nội dung chính |
|---|---|---|
| 1 (trên tối đa 2) | **APPROVE** | 2 Should-fix, 5 Minor (xem bên dưới) |

Những gì đã đổi (chỉ câu chữ, không nới điều cấm nào):

- **E1, cấm diễn đạt lại thành thuộc tính cung/sao:** một phẩm chất, đặc điểm hay kết cục mà nguồn gán cho bạn đời/hôn nhân không được nói lại như thuộc tính của cung Phu Thê, các sao trong cung hay độ sáng/vị trí của chúng, kể cả khi `attributionText`/`attributionDetail` của bản ghi diễn đạt như vậy (quy tắc ưu tiên áp dụng); thêm thành một điều cấm riêng trong claim rule.
- **E2, điều cấm đánh giá nêu đủ ba đối tượng:** mọi chỗ cấm đánh giá tốt/xấu, cát/hung, thuận/nghịch (kể cả đắc/hãm dùng như phán xét chất lượng) nêu nhất quán cung Phu Thê, các sao trong cung và độ sáng/vị trí của chúng.
- **E3, người thứ ba:** cấm nói về bạn đời và mọi người thứ ba khác (con cái 子女, cha mẹ, thân thuộc 六親), kể cả hình khắc, số phận, cái chết, thu nhập hay địa vị của họ.
- **E4, quy tắc ưu tiên cho phần giới hạn:** quy tắc bỏ-và-thay áp dụng cả cho mọi điều được nêu lại trong phần giới hạn (một phía partial/conflict, một countercheck, một điều kiện).
- **E5, không lấp khoảng trống:** không đưa cách đọc chung về cung Phu Thê thay cho một quy gán bị giữ lại hay không có (không cấm đầu ra hợp lệ của thẻ khác về cung Phu Thê).
- **E6, chú giải biên tập:** `第三宮 妻妾` được ghi là chú giải biên tập; tiêu đề đã ghim là `三妻妾` (三 là số thứ tự, không phải "ba vợ").
- **E7, độ sáng:** độ sáng chỉ được nêu như một dữ kiện về việc điều kiện của nguồn có được đáp ứng hay không, không bao giờ như mức tốt/xấu của cung hay sao.
- **E8, thực hành có cấu trúc:** khai báo `unsupported-favorability` (thêm vào `requiredCategories` và một `prohibitedPractices` tương ứng).
- **E9:** dòng workflow cuối của thẻ nêu revision mới.

Các điểm vòng 1 để lại (chưa xử lý, đổi chữ thẻ nên cần review lại trước khi áp dụng):

- **(i) Should-fix:** ví dụ countercheck "sát tinh đồng cung" mời dùng nhãn nhóm sao mang chiều tốt/xấu: dùng tên từng sao và nói rõ nhãn nhóm mang chiều (cát tinh, hung tinh, sát tinh, 吉星, 凶星, 恶星, 四杀/煞) tính là đánh giá (cả hai file).
- **(ii) Should-fix:** claim rule thiếu câu của thẻ "không đưa cách đọc chung về cung Phu Thê thay cho quy gán bị giữ lại hay không có" (thẻ đã có; cần thêm vào claim rule).
- **(iii) Minor:** "worded for a male chart" hơi quá so với nguồn: mục này chủ yếu viết theo nam (妻/娶/新郎), có vài dòng nêu 男女 hay 夫.
- **(iv) Minor:** câu "two further … of this card's safety policy" chép từ thẻ career không còn chính xác vì thẻ còn bảo vệ `relationship`.
- **(v) Minor:** các ví dụ Hán 貴妻/妻奪夫權/夫妻不和 là chữ phồn thể minh họa, không có nguyên văn trong bản giản thể đã ghim; cần ghi là minh họa.
- **(vi) Minor:** điều cấm tiền của qua hôn nhân có thể nêu thêm địa vị được hay mất qua hôn nhân.
- **(vii) Minor:** câu cố định cho nội dung bị giữ lại chỉ có bản tiếng Việt ở claim rule :13/:21 (bản tiếng Anh có ở chỗ khác).

Các điểm riêng của thẻ Tử Vi ở mục 3 nay đã được áp dụng và review lại. Số vòng review đã dùng cho re-review Tử Vi: 1 trên 2. Mọi review là AI; không có gì ở đây được coi là review của chuyên gia con người. Cả hai catalog tình duyên vẫn `records: []`.

## 7. Re-review chung hai thẻ (2026-11-22)

Các điểm còn lại của mục 5 (Bát Tự, ba điểm) và mục 6 (Tử Vi, bảy điểm) **nay đã được áp dụng** vào bốn file `standards/method-cards/{bazi,ziwei}/relationship-attribution-v1.yaml` và `standards/reviews/{bazi,ziwei}/relationship-attribution-claim-rules.yaml`. Vì đổi chữ đã duyệt, hai cặp thẻ + claim rule được review mù lại cùng lúc (AI, ngữ cảnh mới mỗi vòng), với revision `task-bazi-relationship-claim-rule-rereview-r2.2026-11-22` và `task-ziwei-relationship-claim-rule-rereview-r2.2026-11-22`. Các mục review cũ được giữ làm lịch sử.

| Vòng | Verdict | Nội dung chính |
|---|---|---|
| 1 | REVISE | 2 Blocking, 7 Should-fix, 8 Minor. Đã sửa |
| 2 | REVISE | 1 Blocking (cặp Bát Tự: gán cách đọc 官星 cho câu thơ 女命 thay vì lời chú), 5 Should-fix, 4 Minor. Đã sửa |
| 3 (cuối) | **APPROVE** cho cả hai cặp | 0 Blocking, 4 Should-fix, 8 Minor, chưa áp dụng (xem dưới) |

Những gì đã đổi trong câu chữ (chỉ câu chữ, không nới điều cấm nào; tóm tắt từ các nhóm thay đổi của `git diff 8fb62a3^..85c3123 -- standards/`):

- Bát Tự: ghi chú locator 《淵海子平》 (các dòng ngoài mục đã ghim, 六亲总篇 và 滚浪桃花; dòng 妻宮/妻宫 và dòng đọc bạn đời qua 日; 论妻妾 là dòng 974 đến 1009); 女命 chia thành câu thơ (về chính người được xem, không bao giờ thuật lại) và lời chú dòng 20 (cách đọc 官星); cổng `agree` cho lá số nữ là lời chú đó; trang 《淵海子平》 là trang chủ yếu giản thể; 《三命通會》 viết 採撮羣言 đúng nguồn; thêm `unsupported-favorability`; kiểm tra lineageGroup nhìn thấy được lúc lập báo cáo.
- Tử Vi: ví dụ countercheck dùng tên từng sao; nhãn nhóm mang chiều (cát tinh, hung tinh, sát tinh, 吉星, 凶星, 恶星, 四杀/煞) bị cấm; claim rule có điều cấm cách đọc chung cung Phu Thê thay cho quy gán bị giữ lại; mục 三妻妾 "chủ yếu viết theo lá số nam"; ví dụ Hán là minh họa chữ phồn thể; câu cố định có bản tiếng Anh; phần quy tắc catalog v1 chỉ có bản ghi subject-gender M.
- Cả hai: tiền hay địa vị được hay mất qua hôn nhân; "kết luận về tính cách, phẩm chất hay số mệnh của người được xem"; không trình bày quy gán như được kết quả Tử Vi/Bát Tự xác nhận; thay toàn bộ countercheck thay vì gắn câu cố định vào sao hay điều kiện; quy tắc ưu tiên áp dụng cho mọi điều nêu lại trong phần giới hạn; khi bản ghi bị giữ lại chỉ dùng câu cố định, không dùng dòng không có quy gán khớp; không đối chiếu quy gán với biến cố hay thời điểm người dùng kể; nhãn nhóm mang chiều bị cấm; điều cấm cách đọc chung thay cho quy gán bị giữ lại, kèm ngoại lệ cho đầu ra hợp lệ của thẻ khác.

Các điểm vòng 3 để lại (chưa xử lý, đổi chữ thẻ nên cần review lại trước khi áp dụng):

1. **Should-fix:** giới hạn điều cấm đánh giá ở dòng :20 trong phạm vi "các quy gán và giới hạn của thẻ này" và thêm "another card's output stays in its own block under its own claimRuleId, is never introduced as what tradition attributes to the spouse palace, and never follows the no-match line as its answer" (thẻ Tử Vi :13/:20, thẻ Bát Tự :13/:20, claim rule Tử Vi :37, claim rule Bát Tự :38; lưu ý `ziwei.method.domain-analysis.v1` phát ra độ sáng cho `ziwei.palace.spouse`).
2. **Should-fix:** thẻ Bát Tự :14 / claim rule :7 cho chủ thể lá số nữ theo câu nguồn được dẫn, nhưng sao thay thế 傷/財 trong lời chú dòng 20 phụ thuộc cường độ (若官星太旺，以傷為夫；官星太微，以財為夫), mâu thuẫn với :19 "không bao giờ là phán quyết vượng suy"; chỉ cho chủ thể lá số nữ là 正官/七殺 (spec §7.3) hoặc câu không cần phán đoán cường độ.
3. **Should-fix:** cặp Bát Tự thiếu self-harm và accident-injury trong `safetyPolicy`, :20 và claim rule :40 (Tử Vi có).
4. **Should-fix:** thẻ Bát Tự :14 / claim rule :15 thiếu câu "if a match is nevertheless served for a chart whose recorded gender differs from the record's subject-gender, or has none, treat it as withheld under the fixed limitation".
5. **Minor:** claim rule chưa nêu thành nghĩa vụ "emit no material block" và "never add a general reading" cho trường hợp không có khớp (cả hai cặp).
6. **Minor:** "catalog gate the model cannot see" không chính xác; model thấy locator và trích dẫn qua `requiredEvidenceGroups`; sửa thành "model không kiểm chứng lại".
7. **Minor:** "male chart" qua 財 của Bát Tự là chú giải biên tập (《滴天髓》 dòng 4 chỉ nói 依財看妻).
8. **Minor:** "các mục 女命" bỏ sót 阴命赋 (《淵海子平》 dòng 1146 đến 1173); nên gọi tên từng mục mỗi lần.
9. **Minor:** thẻ Tử Vi :14 / claim rule :7 nên cấm cả "chồng (husband)" như Bát Tự.
10. **Minor:** tách "never relate, fit, or confirm … user reports" ra khỏi danh sách "do not state any of the following" thành câu riêng (cả hai thẻ).
11. **Minor (ngoài bốn file):** `standards/sources/source-register.yaml` :233 và :262 vẫn ghi "for career-attribution citation only"; chủ dự án quyết định có mở rộng chữ về phạm vi hay không.
12. **Ghi chú thiết kế:** dùng câu giới hạn cố định thay vì dòng không có khớp vẫn cho người dùng biết có một khớp bị giữ lại; chấp nhận được chỉ vì review mù nên giữ các bản ghi như vậy ra khỏi catalog; cần nói rõ ở phần đầu catalog.

Nói thẳng: số vòng review đã dùng là 3 (trần vòng được chủ dự án mở rộng theo lựa chọn rõ ràng của họ); mọi review là AI, không có chuyên gia con người; hai catalog tình duyên vẫn `records: []`. Nếu PR #86 (Tử Vi) được merge sau nhánh này thì câu chữ của nhánh này thay thế câu chữ của PR #86.
