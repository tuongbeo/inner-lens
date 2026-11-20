# Thiết kế: sửa hiển thị lá số, chặn tính lại thừa và cải thiện bước xác nhận trên ChatGPT

- Trạng thái: **bản nháp chờ duyệt** (chưa có code nào được viết)
- Ngày: 2026-11-20
- Quy mô: một dự án nhỏ gồm 4 hạng mục độc lập, làm theo thứ tự A → B → D; C chỉ điều tra

## 1. Bối cảnh và lý do

Chủ dự án dùng Inner Lens trên ChatGPT (ảnh chụp iOS) và gặp ba vấn đề:

1. Widget lá số Tử Vi hiển thị sai.
2. Sau khi lập lá số, một câu hỏi tiếp theo thỉnh thoảng làm Inner Lens tạo lại đúng lá số cũ, gây render hai lần và tốn token.
3. ChatGPT đôi khi chỉ luận giải chung chung.

Chủ dự án cũng muốn biết có nên dùng popup lựa chọn của ChatGPT cho bước xác nhận ngày/giờ sinh, âm/dương lịch.

## 2. Bằng chứng đã có (đo trên code thật, Chromium 390px, 2026-11-20)

| Phát hiện | Số liệu | Cách đo |
|---|---|---|
| 4 sao hiện chữ Hán: `龙德`, `大耗`, `劫杀`, `截空` | 96/96 lá số Tử Vi | quét 4 ngày sinh × 2 giới × 12 giờ |
| Nhãn "Không có dữ liệu sao" sai nghĩa | 46/1152 cung | cùng bộ quét; 184/1152 cung không có chính tinh |
| Cung Mệnh hiện nhãn "Mệnh" hai lần | thấy trong ảnh của chủ dự án và ảnh dựng lại | trực quan |
| Bát Tự và Lục Hào không rò chữ Hán | 48 lá số Bát Tự; 1 quẻ Lục Hào | quét view model + đọc DOM |
| Payload mỗi lần gọi tính | Tử Vi 78 KB, Bát Tự 28 KB, Lục Hào 26 KB | đo `content` |
| Trong payload Tử Vi: `canonicalResult` 24 KB, `viewModel` 22 KB, `display` 10 KB, `overview` 6 KB; toàn bộ lặp trong `content` và `structuredContent` | | đo từng khóa |
| Chỉ `generate_personal_profile`, `cast_liuyao`, `calculate_liuyao_chart` gắn chart widget | | `tools/list` |
| Skill `interpret-*` bước 2 luôn gọi `generate_personal_profile`; `confirmationToken` hết hạn sau 10 phút | | đọc `skills/` và `confirmation-token.ts` |

**Chưa kiểm chứng:** nguyên nhân render hai lần chỉ là giả thuyết (ChatGPT chạy lại skill từ đầu ở câu hỏi tiếp theo và gọi lại `generate_personal_profile`). Không thể tái hiện trong môi trường này vì cần ChatGPT thật.

## 3. Mục tiêu, không phải mục tiêu, và điều coi là thất bại

**Mục tiêu**
- Không còn chữ Hán hoặc nhãn gây hiểu nhầm trong giao diện Tử Vi, bản SVG và bản plain text.
- Giảm số lần tính lại thừa và giảm lượng token mỗi lần tính.
- Bước xác nhận ngày/giờ sinh luôn đưa ra lựa chọn rõ ràng, trả lời được trên mọi thiết bị.

**Không phải mục tiêu**
- Không đổi dữ liệu tính toán (calculator, `canonicalResult`, evidence, claim rule).
- Không nới lỏng chính sách an toàn hoặc cơ chế xác thực báo cáo.
- Không làm popup form trong bản này (xem mục 5).
- Không thêm lưu trạng thái ở server; Worker giữ nguyên stateless.

**Điều coi là thất bại dù kỹ thuật chạy được**
- Sửa hiển thị bằng cách che dữ liệu thay vì dịch đúng.
- Giảm payload làm `prepare_interpretation` hoặc `validate_interpretation_report` mất dữ liệu cần để chạy.
- Thêm bước xác nhận khiến luồng lập lá số dài hơn.

## 4. Các hướng đã cân nhắc

### Hạng mục B (render hai lần và tốn token)

| Hướng | Ưu | Nhược |
|---|---|---|
| B1. Tách chart widget khỏi tool tính, chỉ gắn vào một tool hiển thị riêng | Hết render trùng về mặt cấu trúc | ChatGPT phải gọi thêm tool và có thể quên; đổi hợp đồng tool đã nộp |
| B2. Giữ widget, giảm payload (đưa dữ liệu chỉ để vẽ sang `_meta`, bỏ dữ liệu lặp) | Giảm token chắc chắn; ít đổi hành vi | Không tự chặn được việc ChatGPT gọi lại |
| B3. B2 cộng chỉnh skill và mô tả tool để không tính lại khi đã có `canonicalResult` trong cuộc trò chuyện | Xử lý cả chi phí lẫn nguyên nhân giả định | Hiệu quả phụ thuộc cách ChatGPT tuân theo chỉ dẫn; cần kiểm chứng trên ChatGPT thật |

**Chọn B3.** Lý do: B2 giảm chi phí chắc chắn bất kể giả thuyết đúng hay sai; phần chỉnh skill nhắm vào nguyên nhân giả định với chi phí thấp. B1 bị loại vì đổi hợp đồng tool và thêm rủi ro bị bỏ sót bước hiển thị.

### Hạng mục D (xác nhận ngày/giờ sinh)

Dữ kiện từ [spec OpenAI mcp-extensions](https://github.com/openai/mcp-extensions/blob/main/docs/spec.md) (đọc 2026-11-20):
- Extended forms: **Desktop có, Web có (chỉ trình duyệt "Work", không gồm classic ChatGPT), iOS không, Android không.**
- Loại trường được mô tả: chuỗi `oneOf` có `const`/`title`/`description`, `pattern`, số, chọn tài nguyên; boolean và date không được mô tả cho form.
- Server đăng ký với OpenAI phải dùng MCP `2026-07-28` trở lên với MRTR; khi kết nối thương lượng bản cũ hơn thì dùng `openai/elicitation/create`.
- SDK `@modelcontextprotocol/sdk` 1.30.0 trong repo chỉ thương lượng tối đa `2025-11-25`.

| Hướng | Ưu | Nhược |
|---|---|---|
| D1. Popup form qua MRTR/`input_required` | Trải nghiệm tốt trên desktop/web | Không có trên iOS/Android (thiết bị của chủ dự án); phải nâng SDK hoặc tự xử lý ở transport; chưa rõ hành vi decline/cancel và `requestState` |
| D2. Widget có nút chọn | Có tài liệu cho Apps SDK | Thêm một widget, thêm lượt render, chính là điều đang cố giảm |
| D3. Văn bản với lựa chọn đánh số cố định và `pendingChoices` có cấu trúc | Chạy trên mọi thiết bị, không đổi transport | Không có popup |

**Chọn D3 cho bản này.** D1 để lại, chỉ xem xét khi iOS/Android được hỗ trợ.

## 5. Thiết kế đã chốt

### A. Sửa hiển thị Tử Vi

1. Thêm 4 bản dịch vào `starTranslations` trong `src/presentation/ziwei-view-model.ts` theo đúng tên Việt trong `src/calculators/ziwei/static-tables.ts`: `龙德` → Long Đức, `大耗` → Đại Hao, `劫杀` → Kiếp Sát, `截空` → Triệt Không.
2. Chống tái diễn: thêm test quét nhiều lá số Tử Vi và khẳng định không có ký tự Hán trong tên sao, tên cung, độ sáng hiển thị ra giao diện, SVG và plain text. Test này thay cho nhận định "verified by sampling" trong comment.
3. Thay "Không có dữ liệu sao" bằng "Vô chính diệu" khi cung không có chính tinh; chỉ dùng "Không có sao" khi cung thực sự trống mọi loại sao. Áp dụng ở `src/ui/ziwei.ts`, `src/presentation/ziwei-svg.ts` và `plainText` trong view model.
4. Bỏ nhãn trùng: không in nhãn "Mệnh" hoặc "Thân" khi trùng với tên cung đang hiển thị.
5. Chuẩn hóa lại bundle: `npm run generate:chart-app` rồi `npm run check:chart-app`.

### B. Giảm payload và chặn tính lại thừa (B3)

1. Đưa dữ liệu chỉ để vẽ (`viewModel`, `display`, `overview`) sang `_meta` của kết quả tool. Widget đọc qua `toolResponseMetadata`; ghi chú Pha 0 (`docs/research/chart-ui-compat-note.md`, quyết định (a)) đã cho phép và đặt ngân sách `structuredContent` dưới 64 KB.
2. Bỏ dữ liệu lặp trong `structuredContent` (khối `result` trải ra top-level lặp với `canonicalResult`) và rút gọn `content` text thành phần model thật sự cần để gọi `prepare_interpretation`. Đích: phần model nhìn thấy của Tử Vi không quá khoảng 30 KB (hiện 78 KB). Giữ nguyên `canonicalResult` bit-for-bit; thay đổi schema đầu ra phải cập nhật `conformance/mcp/expected-tools.json` và các test hợp đồng.
3. Chỉnh skill `interpret-ziwei`, `interpret-bazi`, `interpret-liuyao` và mô tả tool: nếu cuộc trò chuyện hiện tại đã có kết quả tính hợp lệ cho cùng đương số với cùng dữ liệu đã xác nhận thì dùng lại `canonicalResult`, không gọi lại `generate_personal_profile` và không gọi lại `confirm_birth_details`. Giữ nguyên quy tắc cô lập giữa các cuộc trò chuyện và đương số (quy tắc "không dùng bộ nhớ" không đổi).
4. Ràng buộc: mô tả tool bị giới hạn ký tự bởi `test/plugin/conversation-policy.test.ts` (`profileToolGuidance` dưới 500 ký tự); skill phải được sinh lại bằng `npm run generate:skills` và qua `npm run check:skills`.

### C. Luận giải chung chung (chỉ điều tra, chưa đổi code)

Chưa có bản ghi một lần lỗi thật nên chưa chốt thay đổi. Hai đòn bẩy ứng viên sẽ cân nhắc sau khi có bản ghi:
- Bước 7 của skill đang yêu cầu "Stop after the validator result". Có thể cho phép một đoạn tóm tắt ngắn chỉ diễn đạt lại các claim nằm trong `validatedReport`, không thêm claim mới. Việc này không mâu thuẫn với chính sách "không tóm tắt claim không có trong `validatedReport`".
- Khi rơi vào facts-only fallback, widget chỉ liệt kê `evidenceId` và `factPath`; cân nhắc hiển thị tên dễ đọc.

### D. Bước xác nhận ngày/giờ sinh (D3)

1. `confirm_birth_details` và `confirm_casting_details` trả thêm trường có cấu trúc `pendingChoices` khi có điểm cần chọn (quy ước ngày DD/MM hay MM/DD, sáng hay chiều, âm hay dương lịch, tháng nhuận, giờ dân sự hay giờ mặt trời thực, ranh giới giờ Tý), mỗi mục gồm `id`, nhãn và danh sách lựa chọn cố định.
2. Câu xác nhận kết thúc bằng danh sách đánh số cố định tương ứng, ví dụ "1. Dùng giờ mặt trời thực  2. Dùng giờ dân sự", để người dùng chỉ cần trả lời bằng số.
3. Cập nhật `BIRTH_CLARIFICATION_RULE` để ChatGPT hỏi theo danh sách này thay vì tự diễn đạt. Quy tắc "relay verbatim" và tính toàn vẹn của `confirmationToken` giữ nguyên.
4. Không làm popup form. Ghi chú theo dõi: ChatGPT mobile chưa hỗ trợ; xem lại khi tài liệu OpenAI thay đổi.

## 6. Ràng buộc

- Worker stateless, không lưu dữ liệu cá nhân.
- Không đổi kết quả tính toán hay logic xác thực báo cáo.
- Phải qua `npm run check` (gồm check skills, plugin, chart-app, conformance, test toàn bộ).
- Bốn test đang fail ở baseline (`test/site-static-assets.test.ts`, `test/liuyao/runtime-boundary.test.ts`) phụ thuộc bản build trong `dist` chưa có trong môi trường này; cần build trước khi coi là hồi quy hay không.

## 7. Kế hoạch kiểm thử

- Unit: quét không còn chữ Hán trong Tử Vi (nhiều lá số); nhãn "Vô chính diệu"; không trùng nhãn Mệnh/Thân.
- Widget: dựng Chromium khổ 390px và 1040px, đối chiếu DOM với test `e2e` chart-app hiện có.
- Hợp đồng: `conformance/mcp/expected-tools.json`, schema đầu ra, ngân sách kích thước payload (ví dụ Tử Vi phần model thấy không quá khoảng 30 KB).
- Skill: `npm run check:skills`, test độ dài trong `test/plugin/conversation-policy.test.ts`.
- Thủ công trên ChatGPT thật (không thay thế được bằng test tự động): lập lá số, hỏi một câu tiếp theo trong vòng 10 phút và sau 10 phút, đếm số lần gọi `generate_personal_profile` và số widget; thử xác nhận ngày giờ trên iOS và web.

## 8. Việc để lại cho người xây

- Chọn chính xác cấu trúc `_meta` và đường đọc dữ liệu của widget, miễn giữ ngân sách và hợp đồng ở mục 5B.
- Cách đặt tên và hình dạng của `pendingChoices`.
- Chọn danh sách quy ước ngày/giờ cần hỏi trong `pendingChoices` miễn không làm đổi `confirmationToken` hiện có.
- Cách tách phần C thành nhiệm vụ riêng sau khi có bản ghi từ ChatGPT thật.
