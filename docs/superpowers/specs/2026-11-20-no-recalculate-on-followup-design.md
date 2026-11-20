# Thiết kế: chặn ChatGPT tính lại lá số (và render widget lần hai) ở câu hỏi tiếp theo

- Trạng thái: **bản nháp chờ chủ dự án duyệt** (chưa có code nào được viết). Phương án 1 đã được chọn trong cuộc trao đổi; phương án 2 là dự phòng, chưa làm.
- Ngày: 2026-11-20
- Quy mô: thay đổi nhỏ (chuỗi hướng dẫn và test)
- Liên quan: `docs/superpowers/specs/2026-11-20-chatgpt-chart-ux-fixes-design.md` (hạng mục B3), `docs/superpowers/plans/2026-11-20-chart-ux-followups.md`

## 1. Bối cảnh và lý do

Trên ChatGPT, sau khi lập lá số Tử Vi, một câu hỏi tiếp theo (ví dụ về tình duyên 2027) khiến ChatGPT gọi lại `generate_personal_profile`. Hậu quả chủ dự án quan sát được: **hai widget lá số xuất hiện trong chat**. Chi phí phụ: tốn thêm một lần tính (payload Tử Vi khoảng 78 KB) và token.

Bằng chứng (lời tự thuật của ChatGPT, không phải log; một cuộc trò chuyện):

- Chuỗi gọi: `confirm_birth_details`, `generate_personal_profile`, `generate_personal_profile` (lần hai ở câu hỏi tình duyên), `calculate_ziwei_temporal_profile`, `prepare_interpretation`; không có `validate_interpretation_report`.
- ChatGPT trích đúng câu reuse ở skill `interpret-ziwei` bước 1 ("Skip steps 1 and 2 when the exact `canonicalResult`… is already in this conversation") nhưng vẫn gọi lại. Nó nói không còn một `canonicalResult` "nguyên vẹn" để truyền, và "không chắc" có bị cắt ngữ cảnh hay không.
- Quy tắc reuse đã được merge (commit `16dffc2`, `6c81a21`): có trong skill và trong `nextStep()` của `interpretationPolicy`. Chỉ dẫn hiện có không đủ.

Chỗ hổng đã xác định: mô tả `generate_personal_profile` (nơi model quyết định gọi tool) **không** có quy tắc reuse. `profileToolGuidance` ở sát giới hạn 500 ký tự (kiểm bởi `test/plugin/conversation-policy.test.ts`), nên quy tắc chỉ nằm trong skill. Thứ tự ChatGPT đọc skill so với lúc gọi lại là **chưa rõ**.

**Chưa kiểm chứng:** nguyên nhân thật (cắt ngữ cảnh, ngại chép object lớn, hay đọc skill muộn). Môi trường này không có ChatGPT thật nên không tái hiện được.

## 2. Mục tiêu, không phải mục tiêu, điều coi là thất bại

**Mục tiêu**
- Khi lá số của cùng subject và cùng thông tin đã xác nhận còn trong cuộc trò chuyện, ChatGPT dùng lại `canonicalResult` đó, không gọi lại `generate_personal_profile` hay `confirm_birth_details`, nên không có widget thứ hai.

**Không phải mục tiêu**
- Không đổi calculator, `canonicalResult`, evidence, claim rule, hợp đồng tool hay schema.
- Không thêm trạng thái ở server (Worker giữ stateless).
- Không xử lý việc thiếu `validate_interpretation_report` (vấn đề riêng, đã có trong spec 2026-11-20-chatgpt-chart-ux-fixes).

**Điều coi là thất bại dù kỹ thuật chạy được**
- Chặn tính lại cả khi thông tin sinh thay đổi, hoặc khi `canonicalResult` thực sự không còn. Khi đó vẫn phải tính lại (đúng quy tắc cách ly subject/context).
- Cho phép dùng dữ liệu từ bộ nhớ hoặc cuộc trò chuyện khác thay cho kết quả tool.

## 3. Các hướng đã cân nhắc

| Hướng | Ưu | Nhược / rủi ro |
|---|---|---|
| **1. Đưa quy tắc reuse vào mô tả `generate_personal_profile`, tại điểm quyết định** | Rẻ; không đổi hợp đồng tool | Vẫn dựa vào việc model tuân thủ và đã thất bại một lần với skill; không kiểm chứng được ở đây |
| 2. Gỡ chart widget khỏi `generate_personal_profile`, chỉ gắn vào một tool hiển thị riêng | Hết widget trùng dù model gọi lại bao nhiêu lần | Đổi hợp đồng tool; model có thể quên gọi tool hiển thị; tính lại thừa vẫn còn (không còn thấy) |
| 3. Widget tự nhận ra lá số đã hiện và thu gọn | Không phụ thuộc model | Chưa biết iframe widget ChatGPT có chia sẻ storage không; cần spike |

**Đã chọn: hướng 1, dự phòng hướng 2.** Hướng 3 chỉ xem xét sau một spike.

## 4. Thiết kế đã chốt (hướng 1)

1. Thêm một câu reuse ngắn vào mô tả `generate_personal_profile` (qua `profileToolGuidance` hoặc phần mô tả riêng của tool trong `src/server/create-server.ts`). Nội dung cần có: dùng lại `canonicalResult` hiện có trong cuộc trò chuyện cho cùng subject và thông tin đã xác nhận; chỉ gọi lại khi thiếu, bị cắt hoặc thông tin thay đổi. **[quyết định của người viết]** Câu này dùng cùng thuật ngữ với `nextStep()` để không mâu thuẫn.
2. Vì giới hạn 500 ký tự: đo độ dài hiện tại, cắt chữ ít giá trị nhất để vừa. **[để người triển khai quyết định]** Nếu không vừa, tách câu reuse khỏi `profileToolGuidance` và đặt vào phần mô tả riêng của tool, kèm cập nhật test ngân sách tương ứng.
3. Giữ nguyên câu reuse trong skill (bước 1) và trong `nextStep()`.
4. Test: cập nhật `test/plugin/conversation-policy.test.ts` (tool `generate_personal_profile` có câu reuse; độ dài vẫn trong ngân sách; không mâu thuẫn với `nextStep`). Test tự động chỉ chứng minh câu chữ có mặt và đủ ngân sách.

## 5. Test plan và điều kiện chuyển sang hướng 2

- Tự động: các test ở mục 4; chạy toàn bộ test suite của repo.
- Thủ công trên ChatGPT thật (sau khi phát hành lại gói plugin, vì skill cài trong ChatGPT có thể cũ hơn server): lập lá số Tử Vi, hỏi tiếp về tình duyên và một năm cụ thể, đếm số lần gọi `generate_personal_profile` và số widget lá số trong chat.
- **Điều kiện chuyển sang hướng 2:** vẫn còn hai widget sau khi thử lại. Khi đó mở design riêng cho hướng 2 (đổi hợp đồng tool, cần duyệt riêng).

## 6. Để người triển khai quyết định

- Cách đo và cắt ngân sách 500 ký tự (mục 4.2).
- Câu chữ cụ thể, miễn giữ đúng điều kiện tính lại ở mục 2.
