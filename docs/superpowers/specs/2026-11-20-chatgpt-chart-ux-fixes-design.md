# Thiết kế: sửa hiển thị lá số, chặn tính lại thừa và cải thiện bước xác nhận trên ChatGPT

- Trạng thái: **đã được chủ dự án duyệt (2026-11-20)**. Phạm vi làm trước: A, C (cộng quy tắc dùng lại `canonicalResult` ở mục 5B.3, vì cùng sửa một chuỗi văn bản) và B-a. Hoãn: B-b (bỏ probe `_meta`), D, và việc thử trên iOS. Các quyết định do người viết tự chọn được đánh dấu **[quyết định của người viết]**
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

### Bằng chứng bổ sung từ ChatGPT thật (chủ dự án chạy 3 prompt, desktop macOS, đương số khác)

Lưu ý độ tin cậy: đây là lời tự thuật của ChatGPT, không phải log; ChatGPT nói rõ không quan sát được giao diện widget.

| Phát hiện | Ý nghĩa |
|---|---|
| Trong cuộc trò chuyện này: 1 lần `generate_personal_profile`, **0 lần gọi lại sau khi có lá số**, kết quả vẫn còn trong ngữ cảnh | **Giả thuyết "tính lại ở câu hỏi tiếp theo" chưa được xác nhận.** Cuộc này không có render trùng; cần bản ghi từ đúng cuộc trò chuyện bị trùng (iOS) |
| `confirm_birth_details` bị gọi 2 lần: lần 1 giờ mặt trời thực, lần 2 chuyển sang `civil`. ChatGPT tự thừa nhận "giờ dân sự là phương án tôi đề xuất", chưa phải người dùng chọn | Model đã tự chọn thay người dùng, đúng điều policy cấm. Củng cố nhu cầu lựa chọn đánh số cố định (hạng mục D) |
| ChatGPT gọi `list_resources` với `Inner_Lens` 4 lần và tìm theo từ khóa `ziwei` mà không ra; **không** dùng công cụ liệt kê skill | Tốn lượt gọi và token; model không tìm đúng chỗ để lấy skill |
| ChatGPT **không gọi `prepare_interpretation` lẫn `validate_interpretation_report`**; tự trả lời từ `canonicalResult` và `viewModel` | **Nguyên nhân khả dĩ nhất của luận giải chung chung:** pipeline không chạy |
| `overview.sections` có 7 domain đều `mappingStatus: "unavailable"`, `methodCardIds` rỗng | Phần model thấy trước khi luận giải gần như trống, nên nó không có gì cụ thể để nói |
| `viewModel` có `龙德`, `大耗`, `劫杀` chưa dịch trên đương số khác | Xác nhận lỗi A không riêng đương số ban đầu (ChatGPT liệt kê 3 trong 4 sao) |

**Thử nghiệm 8 loại input trên ChatGPT desktop (macOS):** ChatGPT hiển thị được `select`, `radio-group`, `checkbox` (nhiều lựa chọn), `checkbox shape="switch"` (boolean), `date-picker`, `input` số và `input` văn bản; giá trị trả về có kiểu rõ ràng (chuỗi `value`, mảng, boolean, số JSON, ngày `YYYY-MM-DD`). Hạn chế quan trọng: đây là **giao diện nội bộ do model tự phát ra** (ChatGPT ghi là `GenUI.issueNewTurn`), câu trả lời quay lại ở dạng một lượt hội thoại mới gửi cho model, **không phải** MCP elicitation và server Inner Lens không gọi được. JSON "request" ChatGPT đưa ra là bản tái dựng của chính nó, không phải payload quan sát được; hành vi Hủy chưa kiểm chứng; web, iOS và Android chưa thử.

**Đính chính một giả thuyết sai của người viết:** bản trước của tài liệu này cho rằng skill không có mặt trong chat. Prompt kiểm chứng tiếp theo cho thấy điều ngược lại: ChatGPT liệt kê được 358 skill, có đủ bốn skill Inner Lens (`skills://plugins/app-…/interpret-ziwei`) và đọc được `interpret-ziwei`. Nó xác nhận hai mô tả tool có câu "follow matching generated Skill", và thừa nhận đã không dùng công cụ liệt kê skill, không gọi `prepare_interpretation` và không gọi validator. Kết luận đúng là **vấn đề khám phá (discoverability), không phải thiếu skill**: chỉ dẫn không nói model tìm skill ở đâu, nên model tìm tool bằng từ khóa rồi bỏ qua.

**Lệch phiên bản skill (chủ dự án xác nhận skill cài trong ChatGPT cũ hơn server; manifest plugin của repo đang là 1.3.0):** ChatGPT báo skill nó đọc ghi "4/7 method card Tử Vi active", trong khi `skills/interpret-ziwei/SKILL.md` hiện tại ghi "7 of 10" (lịch sử git cho thấy các bản cũ ghi "4 of 7" và "5 of 7"). Có thể gói plugin cài trong ChatGPT cũ hơn server. Hệ quả: bên cạnh sửa code, cần một bước phát hành lại gói plugin; và nên giảm phụ thuộc vào văn bản skill bằng cách để kết quả tool của server mang `nextStep`.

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
3. Thay "Không có dữ liệu sao" bằng "Vô chính diệu" khi cung không có chính tinh (kể cả khi vẫn có phụ tinh); chỉ dùng "Không có sao" khi `majorStars`, `minorStars` và `adjectiveStars` đều rỗng (Tứ Hóa là huy hiệu gắn vào sao, không phải sao riêng) **[quyết định của người viết]**. Áp dụng ở `src/ui/ziwei.ts`, `src/presentation/ziwei-svg.ts` và `plainText` trong view model.
4. Bỏ nhãn trùng: chỉ in huy hiệu "Mệnh" hoặc "Thân" khi khác tên cung đang hiển thị. Cung Mệnh vừa là Thân chỉ hiện huy hiệu "Thân"; cung khác mang huy hiệu Thân hoặc Mệnh thì vẫn hiện **[quyết định của người viết]**.
5. Chuẩn hóa lại bundle: `npm run generate:chart-app` rồi `npm run check:chart-app`.

### B. Giảm payload và chặn tính lại thừa (B3)

B được làm thành hai bước, bước sau có cổng kiểm chứng **[quyết định của người viết]**, vì ghi chú Pha 0 (`docs/research/chart-ui-compat-note.md`) chưa quan sát được việc `_meta` ẩn với model:

- **B-a (không phụ thuộc giả định):** bỏ các trường top-level lặp với `canonicalResult` mà schema đầu ra đã khai báo là tùy chọn (`palaces`, `pillars`, `lifePalaceId`, `bodyPalaceId`, `dayMasterId`, `relationFacts`, `luckPillars`): đo được khoảng 13,6 KB cho Tử Vi và 2,6 KB cho Bát Tự, không đổi schema đã khai báo, và không có mã nào trong repo đọc các trường này. Trường `display` top-level (9,3 KB Tử Vi, 4,6 KB Bát Tự) lặp với `canonicalResult.display` nhưng là trường **bắt buộc** trong schema, nên chỉ bỏ nếu chủ dự án chấp nhận đổi schema (mục 9). Nội dung `content` text hiện lặp lại toàn bộ `structuredContent`; chưa biết model đọc cả hai hay một, probe ở B-b sẽ trả lời. Giữ `canonicalResult` nguyên vẹn từng bit. Ngân sách cụ thể được đặt thành test sau khi đo lại.
- **B-b (có cổng):** đưa `viewModel`, `display`, `overview` sang `_meta`, nhằm đạt khoảng 30 KB. Chỉ làm sau khi một probe trên ChatGPT thật cho thấy `_meta` không tính vào ngữ cảnh của model và `structuredContent` không bị cắt. Nếu probe không chứng minh được thì dừng ở B-a. Con số 30 KB là mục tiêu tham khảo, không phải yêu cầu cứng.
- Mọi thay đổi hình dạng đầu ra phải cập nhật `conformance/mcp/expected-tools.json` và các test hợp đồng. Widget và báo cáo đọc `structuredContent` trước rồi mới đọc `_meta` (`toolResponseMetadata`) để các host cũ vẫn chạy; có test tương thích cho cả hai đường đọc.
3. Chỉnh skill `interpret-ziwei`, `interpret-bazi`, `interpret-liuyao` và mô tả tool **[quyết định của người viết]**: "cùng dữ liệu đã xác nhận" nghĩa là cùng đương số và cùng các dữ kiện sinh mà chính người dùng đã nêu và xác nhận trong cuộc trò chuyện này, model tự đối chiếu với lời người dùng; nếu đã có `canonicalResult` hợp lệ như vậy thì dùng lại nó cho `prepare_interpretation` và `validate_interpretation_report`, không gọi lại `generate_personal_profile` hay `confirm_birth_details`. `prepare_interpretation` chỉ nhận `canonicalResult`, không cần token, nên việc dùng lại không bị token 10 phút giới hạn. Chỉ khi `canonicalResult` không còn trong ngữ cảnh (hoặc bị cắt) hoặc dữ kiện đã đổi thì mới tính lại, kèm `confirm_birth_details` mới theo quy tắc hiện hành. Quy tắc cô lập giữa các cuộc trò chuyện và đương số không đổi.
4. Ràng buộc: mô tả tool bị giới hạn ký tự bởi `test/plugin/conversation-policy.test.ts` (`profileToolGuidance` dưới 500 ký tự); skill phải được sinh lại bằng `npm run generate:skills` và qua `npm run check:skills`.

### C. Luận giải chung chung (giả thuyết chính đã rõ hơn, chưa đổi code)

Nguyên nhân đã được xác nhận bằng lời tự thuật của ChatGPT: model không chạy pipeline `prepare_interpretation` → `validate_interpretation_report` vì không khám phá và đọc skill (skill có mặt, xem mục 2). Hướng sửa dự kiến, chưa chốt, rẻ và có thể kiểm tra:
- Thêm vào kết quả `generate_personal_profile` một trường bước kế tiếp tường minh (ví dụ `nextStep`: đọc skill `interpret-<hệ>` rồi gọi `prepare_interpretation` với `canonicalResult`), thay cho câu mơ hồ "Follow the active pipeline" ở `interpretationPolicy.firstResponse`. Model đọc kết quả tool ngay trước khi trả lời nên đây là chỗ đáng tin cậy nhất.
- Đổi mô tả tool và `prepare_interpretation` từ "follow the matching generated Skill" thành chỉ đích danh skill theo hệ (`interpret-ziwei`, `interpret-bazi`, `interpret-liuyao`); vẫn phải nằm trong ngân sách ký tự của `test/plugin/conversation-policy.test.ts`.
- Kiểm tra lệch phiên bản: so nội dung skill đang cài trong ChatGPT với `skills/` của repo (số card active), và nếu lệch thì xác định quy trình phát hành lại gói plugin.

Hai đòn bẩy bổ sung sau khi pipeline chạy:
- Bước 7 của skill đang yêu cầu "Stop after the validator result". Có thể cho phép một đoạn tóm tắt ngắn chỉ diễn đạt lại các claim nằm trong `validatedReport`, không thêm claim mới. Việc này không mâu thuẫn với chính sách "không tóm tắt claim không có trong `validatedReport`".
- Khi rơi vào facts-only fallback, widget chỉ liệt kê `evidenceId` và `factPath`; cân nhắc hiển thị tên dễ đọc.

### D. Bước xác nhận ngày/giờ sinh (D3)

1. `confirm_birth_details` và `confirm_casting_details` trả thêm trường có cấu trúc `pendingChoices` **[quyết định của người viết]**, chỉ cho các điểm mà server thật sự thấy được và chưa có mặc định: (a) hiệu chỉnh giờ mặt trời thực làm đổi ngày hoặc canh giờ so với giờ dân sự (hiện đã có câu hỏi, chuyển thành lựa chọn đánh số); (b) tháng nhuận khi nhập âm lịch; (c) khoảng 23:00–23:59 liên quan quy ước ranh giới giờ Tý. Mặc định hiện có (ví dụ giờ mặt trời thực khi có kinh độ) không tạo thêm câu hỏi. Quy ước ngày DD/MM hay MM/DD và sáng hay chiều là việc phía model (server chỉ nhận ngày đã chuẩn hóa), nên chỉ được ghi thành định dạng lựa chọn đánh số trong `BIRTH_CLARIFICATION_RULE`. Mỗi mục gồm `id`, nhãn và danh sách lựa chọn cố định. Tất cả được gộp vào đúng một lượt xác nhận như hiện nay, không thêm lượt hỏi. `pendingChoices` chỉ mang tính hướng dẫn: server không ép được model, và đây là giới hạn đã biết.
2. Câu xác nhận kết thúc bằng danh sách đánh số cố định tương ứng, ví dụ "1. Dùng giờ mặt trời thực  2. Dùng giờ dân sự", để người dùng chỉ cần trả lời bằng số.
3. Cập nhật `BIRTH_CLARIFICATION_RULE` để ChatGPT hỏi theo danh sách này thay vì tự diễn đạt. Quy tắc "relay verbatim" và tính toàn vẹn của `confirmationToken` giữ nguyên.
4. Không làm popup form trong bản này. Ghi chú theo dõi: spec OpenAI ghi form hỗ trợ **Desktop** và Web (Work), **không** hỗ trợ iOS/Android; vì chủ dự án dùng cả hai, một giải pháp chỉ có popup sẽ bỏ sót mobile. Có thể bổ sung popup cho desktop sau, dưới dạng nâng cấp, khi chấp nhận nâng giao thức MCP.
5. Bổ sung hiển thị bằng thành phần chọn nội bộ của ChatGPT khi có thể (dựa trên thử nghiệm trên): hướng dẫn model hiển thị từng mục `pendingChoices` bằng `radio-group` (danh sách đầy đủ ở mục 6), ngày sinh mơ hồ bằng `date-picker` (trả ngày `YYYY-MM-DD`, loại bỏ sự mơ hồ DD/MM hay MM/DD), tháng nhuận bằng công tắc; nếu bề mặt không hỗ trợ hoặc model không dựng được thì dùng danh sách đánh số ở mục 2. Đây là nâng cấp phụ thuộc model, không thể ép từ server, nên danh sách đánh số vẫn là đường chạy chắc chắn. Kết quả quay về là một lượt hội thoại, nên không cần đổi giao thức MCP hay SDK.
6. **Các loại input sẽ được hướng dẫn model dùng (khi làm D)**, chọn theo thử nghiệm desktop và chỉ dùng loại thật sự cần:

| Điểm cần hỏi | Loại input | Giá trị trả về dùng được |
|---|---|---|
| Ngày sinh dương lịch mơ hồ (DD/MM hay MM/DD) | `date-picker` | `YYYY-MM-DD` |
| Dương lịch hay âm lịch | `radio-group` (2–3 lựa chọn) | `value` chuỗi |
| Sáng hay chiều khi giờ không rõ | `radio-group` | `value` chuỗi |
| Giờ dân sự hay giờ mặt trời thực | `radio-group` | `value` chuỗi |
| Quy ước ranh giới giờ Tý | `radio-group` | `value` chuỗi |
| Giới tính (Nam, Nữ) | `radio-group` | `value` chuỗi |
| Tháng nhuận (chỉ khi nhập âm lịch) | công tắc `checkbox shape="switch"` | boolean |
| Nơi sinh khi cần để suy ra múi giờ và kinh độ | `input` văn bản | chuỗi |

Không dùng: `select` dropdown (các lựa chọn ở đây đều từ 2 đến 3 mục nên `radio-group` rõ hơn), `checkbox` nhiều lựa chọn (không có câu hỏi nào cần chọn nhiều), `input` số (không hỏi kinh độ trực tiếp; kinh độ lấy từ nơi sinh). Khi bề mặt không dựng được các thành phần này thì dùng danh sách đánh số ở mục 2.
6a. **Khi nào hỏi và khi nào không (bản nháp cho D, chưa triển khai)** **[quyết định của người viết]**. Nguyên tắc: chỉ hỏi riêng khi giá trị chọn làm đổi lá số **và** người dùng chưa cho tín hiệu rõ ràng; mọi thứ còn lại được điền sẵn mặc định và hiện trong **một** lượt xác nhận duy nhất, người dùng chỉ bấm xác nhận hoặc đổi.

| Điểm | Không cần hỏi khi | Hỏi (loại input) khi | Mặc định |
|---|---|---|---|
| Ngày sinh | tháng viết bằng chữ, hoặc DD > 12, hoặc DD = MM, hoặc dạng ISO | số dạng `DD/MM/YYYY` với DD ≤ 12 và DD ≠ MM: `date-picker` | không có (không đoán) |
| Dương hay âm lịch | người dùng nói rõ "âm", "dương" | không nói gì: hiện `radio-group` đã chọn sẵn trong lượt xác nhận chung, không hỏi thêm lượt | dương lịch (mặc định hiện có của tool), kèm ghi chú "bạn chưa nói rõ" |
| Giờ sinh | có giờ 24h, hoặc có sáng/trưa/chiều/tối/khuya, hoặc AM/PM | giờ không có tín hiệu: `radio-group` sáng/chiều (chặn trước khi gọi confirm) | không có (không đoán) |
| Giới tính | người dùng đã nói | chưa nói: `radio-group` Nam/Nữ; không suy từ tên | không có |
| Giờ dân sự hay giờ mặt trời thực | giờ mặt trời thực không đổi ngày hoặc canh giờ | đổi ngày hoặc canh giờ (`crossedCivilDate` hoặc `changedHourBranch`): `radio-group` | giờ mặt trời thực khi có kinh độ, giờ dân sự khi không (mặc định hiện có) |
| Ranh giới giờ Tý | giờ sinh ngoài 23:00–23:59, hoặc hai quy ước cho cùng ngày | giờ rơi 23:00–23:59 và hai quy ước cho ngày khác nhau: `radio-group` | `civil-midnight` (mặc định hiện có) |
| Tháng nhuận | lịch dương, hoặc năm âm đó không có tháng nhuận trùng tháng đã nêu | lịch âm và năm đó thật sự có tháng nhuận trùng số tháng: công tắc | không nhuận |
| Nơi sinh | người dùng nêu tỉnh/thành Việt Nam nhận diện được, hoặc đã có múi giờ | chưa có nơi sinh và múi giờ: `input` văn bản, kèm lựa chọn "Không rõ, dùng giờ dân sự Việt Nam" | không đoán; chỉ dùng múi giờ Việt Nam khi người dùng chọn |

Hai điều kiện cần phía server tính được (không dựa vào model): tháng nhuận thật sự tồn tại, và ranh giới giờ Tý làm đổi ngày. Server đưa chúng vào `pendingChoices`; model chỉ hiển thị.

6b. **Nâng cấp cần thiết cho D** (ngoài kế hoạch A, C, B-a):
- Máy chủ MCP: thêm `pendingChoices` và `defaults` vào kết quả `confirm_birth_details` và `confirm_casting_details` (và schema đầu ra của chúng); tính phía server việc năm âm có tháng nhuận trùng và ranh giới giờ Tý; giữ nguyên `confirmationSummary` làm đường dự phòng bằng văn bản. Không đổi giao thức MCP, SDK hay transport.
- Skill và chỉ dẫn máy chủ: sửa bước 1 (confirm) của ba skill (qua `scripts/generate-plugin-skills.ts`) và `BIRTH_CLARIFICATION_RULE`, `TIME_BASIS_AND_BOUNDARIES_RULE`, `LIUYAO_CLARIFICATION_RULE`. Có mâu thuẫn phải gỡ: các quy tắc này đang bắt "relay verbatim, character for character" bản tóm tắt, trong khi hiển thị lựa chọn bằng thành phần input đòi model dựng giao diện; quy tắc mới là vẫn truyền đạt đầy đủ nội dung tóm tắt nhưng phần lựa chọn được dựng bằng thành phần input hoặc danh sách đánh số.
- Một kế hoạch triển khai riêng cho D sẽ được viết sau khi A, C, B-a xong.
7. Ngoài danh sách đánh số, quy tắc mới: model không được tự chọn thay người dùng một lựa chọn trong `pendingChoices` (ví dụ chuyển sang giờ dân sự) mà không có câu trả lời của người dùng. Hành vi này đã quan sát được ở ChatGPT thật.

## 6. Ràng buộc

- Worker stateless, không lưu dữ liệu cá nhân.
- Không đổi kết quả tính toán hay logic xác thực báo cáo.
- Phải qua `npm run check` (gồm check skills, plugin, chart-app, conformance, test toàn bộ).
- Baseline: bốn test từng fail (`test/site-static-assets.test.ts`, `test/liuyao/runtime-boundary.test.ts`) là do chưa build; đã kiểm chứng sau `npm run build` cả 4 test đều pass. Định nghĩa hoàn thành cho mã: `npm run check` xanh (script này đã gồm `npm run build`).

## 7. Kế hoạch kiểm thử

- Unit: quét không còn chữ Hán trong Tử Vi (nhiều lá số); nhãn "Vô chính diệu"; không trùng nhãn Mệnh/Thân.
- Widget: dựng Chromium khổ 390px và 1040px, đối chiếu DOM với test `e2e` chart-app hiện có.
- Hợp đồng: `conformance/mcp/expected-tools.json`, schema đầu ra, ngân sách kích thước payload (ví dụ Tử Vi phần model thấy không quá khoảng 30 KB).
- Skill: `npm run check:skills`, test độ dài trong `test/plugin/conversation-policy.test.ts`.
- Thủ công trên ChatGPT thật (không thay thế được bằng test tự động): lập lá số, hỏi một câu tiếp theo trong vòng 10 phút và sau 10 phút, đếm số lần gọi `generate_personal_profile` và số widget; thử xác nhận ngày giờ trên iOS và web.

Kiểm thử thủ công trên ChatGPT thật là cổng riêng, không thay thế được test tự động **[quyết định của người viết]**: B-b chỉ được bắt đầu sau khi probe cho kết quả; B3 và D được coi là hoàn thành mã khi `npm run check` xanh, còn việc xác nhận hiệu quả trên ChatGPT là điều kiện nghiệm thu sau khi phát hành, và kết quả phải được ghi lại.

## 8. Việc để lại cho người xây

- Chọn chính xác cấu trúc `_meta` và đường đọc dữ liệu của widget, miễn giữ ngân sách và hợp đồng ở mục 5B.
- Cách đặt tên và hình dạng của `pendingChoices`.
- Chọn danh sách quy ước ngày/giờ cần hỏi trong `pendingChoices` miễn không làm đổi `confirmationToken` hiện có.
- Cách tách phần C thành nhiệm vụ riêng sau khi có bản ghi từ ChatGPT thật.

## 9. Câu hỏi còn chờ chủ dự án

1. Chỉ riêng việc bỏ `display` top-level (bắt buộc trong schema) mới là thay đổi schema; phần còn lại của B-a tương thích. Có chấp nhận thay đổi này không, và việc đổi schema/mô tả tool có buộc phải gửi duyệt lại OpenAI không (chủ dự án kiểm tra ở trang quản lý app; tài liệu repo không nói)? Đề xuất mặc định: làm phần tương thích trước, hoãn `display`.
2. Probe `_meta` (và xem model đọc `content` hay `structuredContent`): cần dựng một Worker probe riêng, thêm vào ChatGPT như connector chế độ nhà phát triển, rồi hỏi ChatGPT bằng một prompt; chủ dự án có đồng ý để người viết chuẩn bị mã probe (bản thử, không vào sản phẩm) không?
3. Đã hoãn (theo chủ dự án): chạy lại prompt kiểm chứng tạo 2 lần trong đúng cuộc iOS bị trùng.
4. Chạy lại thử nghiệm 8 loại input trên iOS (và web nếu dùng) để biết thành phần chọn nội bộ có hiển thị ở đó không; nếu không, mục 5 và 6 của hạng mục D chỉ áp dụng trên desktop.
