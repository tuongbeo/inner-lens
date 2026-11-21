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

Các điểm này đổi chữ của thẻ/claim rule đã duyệt, nên cần review lại cặp thẻ + claim rule tương ứng:

- **Cả hai thẻ:** một phẩm chất hay kết cục mà nguồn gán cho bạn đời/hôn nhân có thể bị diễn đạt lại như thuộc tính của cung/sao/Thập Thần: cần một câu cấm rõ. Cấm nói về người thứ ba khác (con cái, cha mẹ), không chỉ bạn đời.
- **Thẻ Tử Vi:** khai báo thực hành `unsupported-favorability` trong `requiredCategories`/`prohibitedPractices`; quy tắc ưu tiên viết cho thân báo cáo, chưa nói rõ cho phần giới hạn; câu "on behalf of this card" thu hẹp quy tắc không lấp khoảng trống; `第三宮 妻妾` là chú giải biên tập, không phải trích dẫn nguyên văn; câu đếm brightness (hãm địa) có thể đọc như phán quyết.
- **Thẻ Bát Tự:** chữ "unless" của quy tắc giới tính mâu thuẫn với "lá số không có giới tính không nhận bản ghi"; thẻ tham chiếu tài liệu nghiên cứu mà model không thấy; locator 《淵海子平》 không gồm các dòng 妻宮; bản ghi nữ mệnh không thể `agree` trên thực tế; thẻ cần phản ánh yêu cầu "đã đo độc lập" của claim rule; ghi chú 《三命通會》 cần cảnh báo sách tổng hợp.
- **Bản ghi nháp:** `counterChecks[1]` còn mơ hồ ("những vai trò khác" mời hỏi tiếp); lớp ngắn dài và có thuật ngữ nội bộ ("khái niệm dự án chưa mã hóa"); nên nêu rõ lời ghi chú 喜神 gắn với 「妻子在於是」; nêu cảnh báo "hai sách có thể theo cùng quy ước Tử Bình" ngay ở lớp ngắn.
- **Waiver Bát Tự:** câu "that ceiling is disclosed by the card" sao chép từ career nhưng ở đây dòng công bố là `when-matched`; `compensatingControls` là chuỗi tự do chưa được loader đối chiếu (áp dụng cả cho career).

## 4. Các điểm đã ghi cho chủ dự án

- Sau khi cấm mọi phát biểu về chất lượng quan hệ, các câu cổ thư từng xếp "dùng được" ở khảo sát (諧老, 內助, 欠和) cũng bị cấm: catalog Tử Vi rất có thể vẫn rỗng. Khớp với quyết định Q1.
- Cặp `agree` duy nhất của Bát Tự có thể không độc lập về quy ước (cả hai sách đều theo 子平); độ đo chuỗi chung chỉ phát hiện chép chữ. Bản nháp nói rõ điều này trong lớp chi tiết.
