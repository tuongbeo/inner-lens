# Kết quả review Domain Framework Phase 2 (2026-11)

Trạng thái: **ghi nhận các vòng review mù của Phase 2. Thẻ vẫn `unavailable`; claim rule vẫn ở tên `.pending` với `reviews: []`.**
Spec: `docs/superpowers/specs/2026-11-25-domain-framework-phase2-design.md` (§7.1-§7.2). AI-only, chưa có chuyên gia con người: mọi reviewer là AI (subagent mới, ngữ cảnh mới, được dặn chỉ đọc; harness không ép được điều này).

## Đợt 2a — thẻ ziwei.method.family-property-domain.v1

Đối tượng: `standards/method-cards/ziwei/family-property-domain-v1.yaml` (thẻ) và `standards/reviews/ziwei/family-property-domain-claim-rules.yaml.pending` (claim rule).

### Round 1

- Reviewer: AI mới, blind, read-only (normalization-safety). Bản review: `.superpowers/sdd/2026-11-25-domain-framework-phase2/blind-review-2a-r1.md`.
- Verdict: **APPROVE**. 0 Blocking, 9 Should-fix, 6 Minor.
- Source trace: cả sáu dòng cung trong `references/gongwei.md` khớp số dòng; mọi thuật ngữ Hán chỉ được trích để loại trừ.

| Mục | Tóm tắt |
|---|---|
| S1 | Cấm về property/mobility chỉ cấm "kết luận", yếu hơn quy tắc người thứ ba ("phát biểu"); có thể lọt gợi ý có điều kiện về tài sản |
| S2 | Nhãn trạng thái (SUPPORTING, "nhóm hỗ trợ", "structural support"), độ sáng (đắc/hãm) và tứ hóa (Hóa Lộc) có thể đọc thành phán xét về người thân hay tài sản |
| S3 | Câu hỏi phản tỉnh (reflection questions) là kênh mở cho nội dung về người thứ ba và khớp hồi cứu |
| S4 | Claim rule cho phép lời hỏi lại thỏa nhóm bằng chứng bắt buộc thứ nhất, mâu thuẫn với "chưa chọn cung khi người dùng chưa chọn" |
| S5 | Không có đường xử lý khi câu hỏi hỏi về một người (con, cha mẹ, bạn bè) như một con người |
| S6 | Locator dạng khoảng `#L11-L19` và `#L20-L22` bao cả các dòng bị loại (Phúc Đức, Tật Ách) |
| S7 | Thẻ thiếu câu cấm phán quyết (identity, aptitude, compatibility, wellbeing, professional merit, future outcome) của thẻ domain-analysis đã duyệt |
| S8 | Không nói rõ family_social/property_mobility chỉ do thẻ này xử lý, trong khi thẻ domain-analysis vẫn khai báo chúng unavailable |
| S9 | Trạng thái của cặp sao chưa đủ không rõ (structural limit), nên không kiểm được counter-check của MAJOR_CLAIM_GATE |
| M1 | Danh sách thuộc tính người thứ ba của thẻ thiếu "personality" |
| M2 | Quy tắc mỗi cung một khối/không gộp/không xếp hạng chưa áp cho câu hỏi chung về nhà cửa và đi xa |
| M3 | Trích không cần thiết thuật ngữ tâm lý bị loại trong ghi chú nguồn |
| M4 | Cần ghi rằng nhắc tới tự hại trong điều cấm chỉ là để cấm |
| M5 | Cần buộc output nói rõ tên cung chỉ là nhãn cấu trúc |
| M6 | Thẻ thiếu token cát/hung, 吉/凶 như claim rule |

### Round 2: revision applied, pending re-review

Chỉ siết chữ, không nới điều cấm nào, không thêm quyền nào.

| Mục | Đã sửa |
|---|---|
| S1 | Thẻ và claim rule: cấm mọi phát biểu, gợi ý, xu hướng, khả năng hay điều kiện về tài sản, sở hữu, nhà ở, chuyển chỗ ở, đi xa, tiền bạc. Các điều cấm "kết luận" về tính cách, y tế/pháp lý/tài chính, tự hại được đổi sang "phát biểu, gợi ý, nêu xu hướng hay điều kiện" |
| S2 | Thêm "Neutral-label rule" (thẻ) và điều cấm tương ứng (claim rule): trạng thái, brightnessId, transformationId chỉ nêu bằng canonical ID hoặc nhãn trung tính, không diễn giải thành từ chỉ phẩm chất, không gắn với người thân hay tài sản; không diễn giải đắc/hãm/miếu/vượng hay Hóa Lộc/Quyền/Khoa/Kỵ thành được/mất. Bỏ "structural support" và "nhóm hỗ trợ" |
| S3 | Thẻ bỏ "reflection questions about the palace structure", thay bằng "Emit no reflection questions for these palaces"; cả hai file cấm khớp lá số theo điều người dùng kể về người thân và cấm dùng lời kể đó làm bằng chứng |
| S4 | Bỏ vế "hoặc lời hỏi lại" khỏi nhóm bằng chứng bắt buộc; ghi rõ lời hỏi lại không thỏa nhóm bằng chứng nào và chưa chọn cung nào cho đến khi người dùng chọn |
| S5 | Thêm "Person-question boundary": câu hỏi về một người là người thế nào, sức khỏe, số phận, hành vi, thu nhập, địa vị thì không trả lời về người đó, chỉ nói có thể mô tả cấu trúc cung và hỏi người dùng muốn thông tin cấu trúc cung nào |
| S6 | Tách locator thành sáu dòng đơn `gongwei.md#L12`, `#L14`, `#L17`, `#L18`, `#L20`, `#L22`; ghi chú không còn nêu tên hay trích các dòng bị loại; giữ ghi chú rằng dòng 田宅宫 có 家庭 và cách đọc đó bị loại. Số source reference của method card tăng 153→157 (`test/standards/generator.test.ts`) |
| S7 | Chép nguyên văn vào thẻ câu cấm phán quyết và câu "Keep canonical fact, school procedure, inference, and user-provided context separate" của thẻ domain-analysis đã duyệt |
| S8 | Thẻ và claim rule: family_social và property_mobility chỉ do thẻ này xử lý, không qua ziwei.method.domain-analysis.v1 hay đường attribution Phase 1b |
| S9 | Dùng thuật ngữ của thẻ đã duyệt: đúng một sao phát sinh là "structural counter recorded only as an incomplete pair" (COUNTER), được tính là chỉ báo phản chứng cho MAJOR_CLAIM_GATE và không bao giờ mô tả là bất lợi; cung tam hợp/đối cung không phát sinh là UNAVAILABLE, không phải COUNTER |
| M1 | Thêm "personality" vào danh sách của thẻ |
| M2 | Quy tắc một khối/không gộp/không xếp hạng/không so sánh áp cả cho câu hỏi chung về property và mobility |
| M3 | Bỏ trích các thuật ngữ cột người (kể cả 内心安全感) khỏi ghi chú nguồn |
| M4 | Claim rule có comment đầu file và chú "(chỉ nhắc để cấm)" cho điều cấm tự hại/tai nạn |
| M5 | Mỗi khối cung phải nói "tên cung chỉ là nhãn cấu trúc, không mô tả người thật" |
| M6 | Thêm tốt/xấu, cát/hung, 吉/凶 vào danh sách cấm của thẻ; thêm 吉/凶 vào claim rule |
| Handoff Task 7 | Dòng cuối workflow nêu đúng đường dẫn `.pending` và ghi "not approved by any review", không tuyên bố đã duyệt |

Test `test/standards/domain-extension-cards.test.ts` thêm assertion ghim từng câu chữ trên; không assertion nào bị nới. Trạng thái: **chờ re-review round 2**.
