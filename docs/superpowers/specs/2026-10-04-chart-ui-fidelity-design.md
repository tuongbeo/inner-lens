# Thiết kế: nâng cấp giao diện lá số nhúng (Tử Vi, Bát Tự, Lục Hào) cho ChatGPT

- **Ngày:** 2026-10-04
- **Trạng thái:** bản nháp chờ chủ dự án duyệt.
- **Quyết định của chủ dự án (phiên 2026-10-04):** thứ tự trụ Bát Tự là Năm→Giờ trái sang phải; chấp nhận tính khoảng 10 năm lưu niên server-side ở kết quả ban đầu; làm đủ cả "đúng chuẩn hình ảnh" và "tương tác", chia pha; chọn phương án B (tách module + build thành một HTML self-contained); làm **Pha 0 trước**.
- **Liên quan:** `docs/research/embedded-chart-ui-plan.md` (kế hoạch nền, vẫn còn hiệu lực), `docs/architecture/adr-ziwei-chatgpt-ui.md`, `docs/superpowers/specs/2026-10-04-ziwei-annual-design.md` (lớp lưu niên).

## 1. Mục tiêu và ranh giới

**Mục tiêu.** Widget nhúng của Inner Lens hiển thị lá số Tử Vi, Bát Tự và quẻ Lục Hào đủ thành phần hình ảnh mà người quen xem lá số thật nhận ra ngay, và (Pha 2) cho phép khám phá tương tác, trong khi vẫn chạy được trong iframe của ChatGPT mà không phá nguyên tắc read-only, không CDN, không tính lại ở client.

**Phạm vi.** Chỉ giao diện/hình ảnh. Không đổi thuật toán. Dữ liệu mới đưa vào view model chỉ là dữ liệu calculator **đã có** (xem mục 4); thứ chưa có được tách thành Pha 1b và không làm trong spec này.

**Không làm (non-goals).** Sửa dữ liệu đầu vào trong widget; tính lá số hoặc gieo quẻ ở client; lưu nguyệt/lưu nhật; điểm số hay xếp hạng vận; tài khoản, lưu hồ sơ, chia sẻ URL; thay thế phản hồi văn bản và SVG fallback; thần sát, Trường Sinh, Tự tọa/Tinh vận, Mệnh cung, Thai nguyên của Bát Tự (Pha 1b, cần mở rộng calculator và review phương pháp riêng).

**Tiêu chí thành công.**
1. Mỗi hệ hiển thị đủ các thành phần ở mục 5, mọi ký hiệu có text tương đương.
2. Render đúng ở 320/768/1280px, sáng/tối, trong ChatGPT thật (Pha 0 chứng minh).
3. Không có request mạng, CSP rỗng giữ nguyên, `widget-contract.test.ts` vẫn xanh.
4. Tool descriptor, URI `ui://widget/inner-lens-chart.html`, MIME và `structuredContent` hiện có tương thích ngược.

## 2. Hiện trạng đã xác minh (đọc code, chưa render thật)

- `src/presentation/chart-app.ts` (56 dòng, 13 KB) chứa CSS và JS dạng chuỗi trên rất ít dòng; không có tab, không có tương tác, không có nút export, dù kế hoạch nền đã mô tả.
- Tử Vi: View model có `brightness`, `tieuHan`, `adjectiveStars`, `yearlyMutagens` nhưng UI không hiển thị; tứ hóa chỉ là chữ không màu; không có tam phương tứ chính.
- Bát Tự: các cột chữ rời, không phải bảng có nhãn hàng; không màu ngũ hành; chỉ có Tuần Không toàn cục; không có lưu niên.
- Lục Hào: quẻ biến chỉ là hình vạch; Phục Thần là dòng chữ riêng; không có thanh đầu. Calculator đã có `monthPillar`, `dayPillar`, `voidBranchIds` (`src/calculators/liuyao/temporal-context.ts`) và dữ kiện hào biến (`LiuyaoChangedLineFact`) nhưng `liuyao-profile.ts` chưa chuyển chúng sang view model.
- `src/server/create-server.ts`: resource đã khai báo `text/html+skybridge` và `openai/widgetCSP` rỗng; `viewModel` đang nằm trong `structuredContent` (model nhìn thấy).

## 3. Ràng buộc ChatGPT Apps SDK

| Ràng buộc | Hệ quả |
|---|---|
| Widget chạy trong iframe sandbox, MIME `text/html+skybridge`, CSP khai báo qua `openai/widgetCSP` | Giữ `connect_domains: []`, `resource_domains: []`; không CDN, không font ngoài, không fetch |
| Dữ liệu vào widget qua `window.openai.toolOutput` (`structuredContent`) và `window.openai.toolResponseMetadata` (`_meta` của tool result, widget-only) | Dữ liệu chỉ để vẽ có thể đi qua `_meta`, không tốn context của model |
| `widgetState` / `setWidgetState` lưu trạng thái UI giữa các lần render | Dùng cho tab, cung đang chọn; không lưu dữ liệu sinh |
| `displayMode`, `requestDisplayMode` (và `maxHeight`, xem lưu ý) | Inline là thẻ gọn; nút "Mở rộng" cho lưới 12 cung. **Pha 0: `maxHeight` là `undefined`** (host có `maxWidth`), và `innerHeight` đổi theo lần chạy (21962, 638, 480 px), nên không bố cục theo `maxHeight`, `innerHeight` hay `100vh` |
| `theme` từ host | Ưu tiên `window.openai.theme`, fallback `prefers-color-scheme` |
| `callTool` cần `openai/widgetAccessible` | **Không dùng** (mục 7) |

**Kết quả Pha 0 (2026-10-04).** Chủ dự án miễn 0a (đối chiếu tài liệu); chi tiết tại `docs/research/chart-ui-compat-note.md`. **Có số liệu thô** (ChatGPT bản web, desktop, Chrome/macOS): `toolOutput` và `toolResponseMetadata` (`_meta`) đều tới widget với payload tới 512 KB mỗi kênh (đo bằng độ dài `JSON.stringify` của chuỗi ASCII); `requestDisplayMode` fullscreen/inline trả `granted` (chỉ là phản hồi của API). **Chỉ có xác nhận bằng lời của chủ dự án, chưa có báo cáo thô hay ảnh:** S2 (`widgetState`), S3 (fullscreen thực tế), S4 (giao diện tối), S6 (mạng/CSP bị chặn), S7, S8. **Chưa quan sát (0a miễn):** `callTool` và `openai/widgetAccessible`; nửa "chỉ widget thấy, không tốn context của model" của `_meta` (probe không kiểm tra model có thấy `_meta` hay không). Khác giả định: `maxHeight` là `undefined` trong một phiên inline trên desktop web. Chưa đọc giá trị của `view`, `hostInfo`, `surfaceBackgroundColor`, `subjectId` (xem compat note).

**Mức xác thực ban đầu (trước Pha 0, giữ để truy vết).** Các điểm trên lấy từ kết quả tìm kiếm tham chiếu [Apps SDK reference](https://developers.openai.com/apps-sdk/reference), [state management](https://developers.openai.com/apps-sdk/build/state-management) và [bài mô tả window.openai](https://deepwiki.com/openai/openai-apps-sdk-examples/4.2-window.openai-api-reference). Trang gốc `developers.openai.com` bị egress chặn trong môi trường phát triển, nên **chưa được đọc trực tiếp**. Pha 0 phải xác thực từng dòng bảng này; khi thực tế khác tài liệu, thực tế thắng và spec được sửa.

## 4. Kiến trúc (phương án B)

```text
src/ui/
  shared/tokens.ts     # màu ngũ hành, ký hiệu tứ hóa, scale font
  shared/host.ts       # adapter duy nhất cho window.openai
  shared/dom.ts        # helper tạo DOM bằng text node, cấm innerHTML
  ziwei.ts  bazi.ts  liuyao.ts   # renderer thuần: (viewModel) -> DOM
  styles.css
scripts/build-chart-app.ts       # esbuild: bundle iife + inline CSS -> chuỗi HTML
src/presentation/chart-app.ts    # import chuỗi đã build; giữ CHART_APP_URI, CHART_WIDGET_RENDERER_VERSION
```

- Output là **một HTML self-contained**; tool `_meta`, URI, CSP không đổi.
- Bundle `iife`, không `eval`, không inline event handler.
- `check:chart-app`: build lại và so với file đã commit; thêm vào `check:conformance`. `esbuild` đã có trong devDependencies.
- Renderer thuần để test bằng jsdom, không cần host ChatGPT.
- `host.ts` là nơi duy nhất chạm `window.openai`; mọi API tùy chọn (`toolResponseMetadata`, `widgetState`, `requestDisplayMode`, `theme`) được kiểm tồn tại trước khi dùng, thiếu thì widget vẫn hiển thị đầy đủ từ `structuredContent`.

### Hợp đồng dữ liệu (Pha 1, chỉ dữ liệu calculator đã có)

| Hệ | Thêm vào view model | Nguồn đã có |
|---|---|---|
| Tử Vi | Không có `_meta` ở Pha 1. `palace.relations` (đối cung, hai cung tam hợp) **dời sang Pha 2**: chỉ phục vụ đường tam phương tứ chính, không hình ảnh Pha 1 nào dùng | Logic đối/tam hợp ở `canonical-adapter.ts`, `temporal-adapter.ts` |
| Bát Tự | `element` cho từng Can/Chi/tàng can; Không Vong theo trụ **suy từ cặp Không Vong của trụ ngày** (calculator chỉ trả `voidBranches` của trụ ngày): đánh dấu trụ nào có chi thuộc cặp đó, kể cả trụ ngày. Không Vong riêng từng trụ năm/tháng/giờ cần mở rộng calculator (Pha 1b) | `src/calculators/ganzhi-elements.ts` |
| Lục Hào | `changed.lines[]` (Nạp Giáp, Lục Thân), thanh đầu: nguyệt trụ, nhật trụ, tuần không | `LiuyaoChangedLineFact`, `LiuyaoTemporalContextV1` |

Quy tắc: dữ liệu cũ giữ nguyên chỗ cũ (`structuredContent.viewModel`); dữ liệu mới chỉ để vẽ đi vào `_meta` (Pha 0 đã xác nhận `_meta` tới được widget, ngân sách 256 KB mỗi kênh); `viewModel` chỉ là phương án dự phòng khi `_meta` vắng, với kích thước được kiểm soát. Widget luôn đọc `_meta` trước, fallback `structuredContent`.

**Đơn vị và phạm vi của ngân sách.** 256 KB tính theo byte UTF-8 của `JSON.stringify` của từng kênh. Ngưỡng 512 KB đã đo bằng chuỗi ASCII toàn chữ `x` (độ dài chuỗi bằng số byte), loại dữ liệu nén rất tốt; chưa đo với tiếng Việt/Hán hay khi có nén. Ngân sách này áp dụng cho `_meta`. `structuredContent` giữ gọn, dưới 64 KB, vì phần hiển thị tool output trong chat bị cắt từ `kb: 64` (theo chủ dự án) và chưa kiểm chứng model nhận gì.

## 5. Thiết kế hình ảnh

### 5.1 Tử Vi (Pha 1)
Mỗi ô cung: tên cung + Can Chi; sao chính in đậm kèm độ sáng (Miếu/Vượng/Đắc/Lợi/Bình/Hãm) bằng chữ nhỏ; sao phụ cỡ nhỏ; sao tạp diệu ở dòng cuối thu gọn; badge Mệnh/Thân; chân ô có đại hạn, tiểu hạn, Trường Sinh. Tứ hóa là **badge có chữ** (Lộc/Quyền/Khoa/Kỵ) với màu và kiểu nền/viền khác nhau, không phụ thuộc màu. Dải `yearlyMutagens` dưới lưới. Trung cung giữ chủ thể, ngày dương/âm, Cục, Mệnh chủ, Thân chủ, Nạp Âm.

### 5.2 Bát Tự (Pha 1)
Bảng 4 cột theo thứ tự **Năm → Tháng → Ngày → Giờ, trái sang phải** (đã chốt; thay cho dòng "right-to-left" trong kế hoạch nền), hàng có nhãn: Thập thần, Can, Chi, Tàng can (kèm thập thần), Nạp Âm, Không Vong. Can/Chi tô theo ngũ hành kèm chữ ngũ hành nhỏ. Cột Nhật Chủ có nhãn riêng. Ngũ hành thống kê là thanh ngang có số. Đại vận giữ dải cuộn ngang, đánh dấu hiện tại.

### 5.3 Lục Hào (Pha 1)
Thanh đầu: nguyệt trụ, nhật trụ, tuần không, Cung/ngũ hành. Hai bảng cạnh nhau (quẻ chủ | quẻ biến) với cột Lục Thú, Phục Thần, vạch hào, Nạp Giáp, Lục Thân. Phục Thần nằm đúng hàng hào chứa nó. Hào động: đổi màu **và** ký hiệu ○/× **và** chữ "Động" cho screen reader. Hẹp thì xếp dọc.

### 5.4 Responsive, theme, accessibility
- ≥720px: lưới 4×4. <720px: danh sách 12 cung theo thứ tự (thay cho `min-width` + cuộn ngang hiện nay).
- Font hệ thống; ngăn xếp CJK riêng cho chữ Hán, không phụ thuộc Georgia.
- Dark mode theo `theme` của host; tương phản AA cho mọi token, kiểm bằng script.
- Mọi ký hiệu có text tương đương; tôn trọng `prefers-reduced-motion`.

## 6. Pha 2: tương tác

- **Tab** Tổng quan / Lá số / Dữ liệu / Giải thích ("Dữ liệu" dùng `plainText` đã có). Tab và cung đang chọn lưu bằng `setWidgetState`.
- **Chọn cung** mở panel chi tiết dưới lưới (không modal).
- **Tam phương tứ chính**: SVG overlay từ `palace.relations`; client không tính hình học.
- **Lớp vận hạn**: đại hạn (đã có) rồi lưu niên. Phụ thuộc lớp annual của Ziwei (xem `2026-10-04-ziwei-annual-design.md`): kết quả annual là một năm âm lịch mỗi lần gọi `calculateZiweiTemporalProfile`, nên kết quả ban đầu chứa khoảng 10 năm lưu niên tức khoảng 10 lần tính server-side. **Đã chốt: chấp nhận.** Điều kiện: phạm vi là các năm của đại hạn hiện tại; chi phí tính và kích thước payload phải được đo (ngân sách payload đã chốt 256 KB mỗi kênh, xem mục 4 và 11; ngân sách chi phí tính đặt ở kế hoạch triển khai) và nếu vượt, giảm số năm thay vì chuyển sang `callTool`. Pha 2 chỉ bắt đầu sau khi PR lớp annual được duyệt.
- **Export SVG**: tái dùng `ziwei-svg.ts` cho Tử Vi; Bát Tự/Lục Hào chỉ có text fallback.
- **Mở rộng**: nút gọi `requestDisplayMode('fullscreen')`; nếu host từ chối thì giữ inline.

## 7. Quyết định không dùng `callTool` từ widget

`callTool` cần `openai/widgetAccessible`, gửi lại dữ liệu sinh qua tool khác và đi vòng luồng `confirmationToken` đã chốt (`docs/superpowers/plans/2026-08-29-birth-details-confirmation-handshake.md`). Kế hoạch nền cũng cấm gọi tool chỉ để đổi tab/lớp. Vì vậy mọi lớp vận hạn đi sẵn trong kết quả ban đầu.

## 8. Pha 0: xác thực nền tảng (làm trước)

**Trạng thái: hoàn tất (2026-10-04).** 0a được chủ dự án miễn; 0b (S1–S8) đã chạy; mã probe đã xóa khỏi nhánh (còn trong lịch sử git, thư mục `probe/chart-ui/`, các commit `e008175` (Task 1), `ac131f4` (Task 2), `f19511e` (Task 3)) và Worker probe đã xóa khỏi Cloudflare. Quyết định: dữ liệu mới đi `_meta`; ngân sách payload 256 KB mỗi kênh.

Pha 0 gồm hai phần vì môi trường phát triển không đọc được tài liệu OpenAI và không có client ChatGPT.

**0a. Đối chiếu tài liệu (người có truy cập).** Đọc trực tiếp `apps-sdk/reference`, `build/custom-ux`, `build/state-management`, `build/mcp-server`; điền bảng mục 3 cột "đã xác thực / khác tài liệu" kèm URL và ngày truy cập vào `docs/research/chart-ui-compat-note.md`.

**0b. Widget thăm dò (làm trên nhánh bỏ đi).** Một resource `ui://widget/inner-lens-probe.html` chỉ in ra (không chứa dữ liệu thật, chỉ fixture hư cấu): `Object.keys(window.openai)`, `toolOutput`, `toolResponseMetadata`, `widgetState` sau `setWidgetState`, `theme`, `displayMode`, `maxHeight`, `safeArea`, kết quả `requestDisplayMode('fullscreen')`, kích thước viewport, và có hay không request mạng bị chặn. Tool thăm dò trả cả `structuredContent` lẫn `_meta` khác nhau để phân biệt được nguồn.

**Việc chủ dự án đã làm:** deploy probe, gắn vào ChatGPT developer mode, chạy S1–S8 và gửi kết quả.

**Exit gate Pha 0:**
1. `compat-note` đã điền, có URL và ngày. **Đạt theo miễn trừ:** 0a được miễn nên không có URL tài liệu; phần thực nghiệm có số liệu thô cho S1 và S5, còn lại theo lời chủ dự án.
2. Xác nhận bằng quan sát thật: `_meta` có tới widget không; `widgetState` giữ qua re-render không; `requestDisplayMode` hoạt động không; `theme` đúng ở sáng/tối; kích thước tối đa payload không bị cắt. **Đạt một phần:** S1 và S5 có số liệu thô; S2, S3, S4, S6, S7, S8 theo lời chủ dự án; kích thước mới tìm được cận dưới 512 KB (chưa tìm ra giới hạn thật).
3. Quyết định ghi lại: dữ liệu mới của mục 4 đi `_meta` hay `viewModel`. **Đạt:** `_meta`.
4. Probe và nhánh thăm dò bị xóa; không merge vào sản phẩm.

Pha 1 không bắt đầu trước khi Pha 0 qua gate.

## 9. Kế hoạch kiểm thử

| Lớp | Kiểm tra |
|---|---|
| Renderer (jsdom) | Mỗi hệ đủ field; không `innerHTML`; escape nhãn độc hại; field thiếu hiện "không có", không suy diễn |
| Contract | `test/plugin/widget-contract.test.ts` giữ nguyên; thêm test fallback khi `_meta` vắng; `check:chart-app` bắt build lệch |
| Accessibility | axe trên fixture ba hệ; tương phản token sáng/tối; thao tác bàn phím |
| Responsive | Playwright 320/768/1280, zoom 200%, nhãn tiếng Việt dài |
| Bảo mật | Không request mạng; CSP rỗng; payload độc hại |
| Thực tế | Pha 0: ảnh chụp trong ChatGPT inline/fullscreen/sáng/tối (thực tế chỉ có số liệu thô cho S1 và S5, phần còn lại theo lời chủ dự án, nên Pha 1 phải bù bằng ảnh); Pha 1 và 2: lặp lại với fixture hư cấu |

## 10. Rủi ro và giảm thiểu

| Rủi ro | Giảm thiểu |
|---|---|
| API `window.openai` khác tài liệu hoặc thiếu ở client review | Pha 0; widget luôn fallback về `structuredContent` và chạy khi vắng API tùy chọn |
| Payload lớn vượt giới hạn | Đo ở Pha 0; đưa dữ liệu nặng vào `_meta`; giới hạn số năm lưu niên |
| Build step làm lệch source và output | `check:chart-app` trong CI |
| Tô màu ngũ hành/tứ hóa bị hiểu như phán đoán | Màu chỉ là nhãn phân loại, luôn kèm chữ; không dùng màu "tốt/xấu" |
| Lớp annual chưa merge làm chặn Pha 2 | Pha 2 tách tab/chọn cung/tam phương tứ chính (không phụ thuộc annual) khỏi lớp lưu niên |

## 11. Câu hỏi mở

**Còn mở**
1. Ngân sách chi phí tính server-side cho khoảng 10 năm lưu niên (payload đã có trần 256 KB mỗi kênh; chi phí tính đo ở Pha 2).
2. Bát Tự Pha 1b (thần sát, Trường Sinh, Mệnh cung, Thai nguyên): có mở rộng calculator không, và theo nguồn nào? (ngoài spec này)
3. Ý nghĩa và giá trị của `subjectId`, `view`, `hostInfo`, `surfaceBackgroundColor` do host cung cấp; `subjectId` liên quan đến yêu cầu cô lập giữa các cuộc trò chuyện. (cần đọc tài liệu hoặc đo thêm trước khi dựa vào, vì 0a đã được miễn)
4. S2, S3 (fullscreen thực tế), S4 (giao diện tối), S6, S7, S8 chưa có báo cáo thô hay ảnh độc lập. (rủi ro chấp nhận; lặp lại bằng fixture hư cấu ở Pha 1)
5. `_meta` có thật sự ẩn với model không, và model nhận gì khi `structuredContent` lớn (phần hiển thị bị cắt từ 64 KB)? (chưa kiểm chứng; nên hỏi model trích marker `M-` trong một lần chạy kế tiếp)
6. `callTool` và `openai/widgetAccessible` chưa được quan sát; quyết định không dùng (mục 7) dựa trên lý do thiết kế, không dựa trên quan sát.

**Đã chốt (2026-10-04)**
- Dữ liệu mới của mục 4 đi `_meta`; ngân sách payload 256 KB mỗi kênh (Pha 0).
- 0a (đối chiếu tài liệu) được miễn, thay bằng xác thực thực nghiệm S1–S8.
- Thứ tự trụ Bát Tự: Năm→Giờ, trái sang phải.
- Lớp lưu niên: chấp nhận tính khoảng 10 năm server-side ở kết quả ban đầu (mục 6).
