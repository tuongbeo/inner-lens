# Compat note: widget nhúng ChatGPT (Pha 0)

Trạng thái: **Pha 0 hoàn tất (2026-10-04).** 0b (S1–S8) đã chạy: S1 và S5 có báo cáo thô; S2, S3 (fullscreen), S4 (giao diện tối), S6, S7, S8 được chủ dự án xác nhận bằng lời, chưa có báo cáo thô hay ảnh; 0a (đối chiếu tài liệu) được chủ dự án miễn. Mã probe đã xóa khỏi nhánh (còn trong lịch sử git, thư mục `probe/chart-ui/`, các commit `e008175` (Task 1), `ac131f4` (Task 2), `f19511e` (Task 3)); Worker probe đã xóa khỏi Cloudflare. Runbook: `docs/research/chart-ui-phase0-runbook.md`.

Menu/UI ChatGPT thực tế dùng để thêm connector: không ghi nhận (chủ dự án không cung cấp tên menu).

## Xác thực tài liệu (0a)

**Ruling (2026-10-04, chủ dự án): 0a được miễn.** Lý do: các API mà Pha 1 sẽ dùng có bằng chứng thực nghiệm khác nhau về độ mạnh: `toolOutput`, `toolResponseMetadata` và `requestDisplayMode` có số liệu thô ở S1/S5 (với `requestDisplayMode` chỉ là phản hồi `granted` của API); `setWidgetState`, `theme` tối, CSP/mạng, khung hẹp và font chỉ có xác nhận bằng lời; giới hạn payload mới tìm được cận dưới 512 KB, chưa tìm ra giới hạn thật; `callTool`/`openai/widgetAccessible` và việc `_meta` ẩn với model chưa được quan sát. Rủi ro còn lại: bỏ sót ràng buộc chỉ có trong tài liệu (ví dụ ý nghĩa của `subjectId`, hành vi trên client khác hoặc phiên bản host khác); các dòng bên dưới vì vậy ghi "miễn", không ghi "đã xác thực".

| Ràng buộc (spec mục 3) | Nguồn URL | Ngày | Kết quả |
|---|---|---|---|
| Widget chạy trong iframe sandbox, MIME `text/html+skybridge`, CSP khai báo qua `openai/widgetCSP` | miễn | miễn | Miễn 0a; xem S6 (chỉ xác nhận bằng lời) |
| `window.openai.toolOutput` mang `structuredContent` | miễn | miễn | Miễn 0a; S1, S5 (số liệu thô) |
| `window.openai.toolResponseMetadata` mang `_meta` của tool result, chỉ widget thấy | miễn | miễn | Miễn 0a; S1, S5 cho việc `_meta` tới widget (số liệu thô). Phần "chỉ widget thấy, không tốn context của model" chưa quan sát |
| `widgetState` / `setWidgetState` lưu trạng thái UI giữa các lần render | miễn | miễn | Miễn 0a; S2 (chỉ xác nhận bằng lời) |
| `displayMode`, `maxHeight`, `requestDisplayMode` | miễn | miễn | Miễn 0a; S1 (`requestDisplayMode` trả `granted`), S3; `maxHeight` là `undefined` trong một phiên inline trên desktop web |
| `theme` từ host | miễn | miễn | Miễn 0a; S1 (sáng, số liệu thô), S4 (tối, chỉ xác nhận bằng lời) |
| `callTool` cần `openai/widgetAccessible` | miễn | miễn | Miễn 0a; chưa quan sát |

## Quan sát thực tế (0b)

| # | Kỳ vọng | Quan sát | Ảnh/văn bản |
|---|---|---|---|
| S1 | `toolOutput.marker` bắt đầu `S-`, `metadata.marker` bắt đầu `M-` | Đạt. `window.openai` có mặt. `toolOutput.marker` = `S-d4d8f83f-3855-44b1-a6a2-af78adfdc0d2`, `metadata.marker` = `M-d4d8f83f-3855-44b1-a6a2-af78adfdc0d2` (cùng nonce, cùng lần gọi). Cả hai kênh tới widget, mỗi kênh `serializedLength` 63, đúng với `kb: 0`. | Báo cáo thô S1 bên dưới (chủ dự án chạy ngày 2026-10-04) |
| S2 | `widgetState` giữ sau khi mở lại cuộc trò chuyện | Đạt theo chủ dự án. Chủ dự án xác nhận bằng lời "pass" (2026-10-04); chưa có báo cáo thô hay ảnh. | Chưa có |
| S3 | `requestDisplayMode` được chấp nhận | Đạt. Đã ghi nhận từ báo cáo S1: `requestDisplayMode(fullscreen)` trả `{ok: true, granted: "fullscreen"}` (hai lần), `requestDisplayMode(inline)` trả `{ok: true, granted: "inline"}`. Chủ dự án xác nhận thêm bằng lời trạng thái fullscreen đạt; chưa có ảnh fullscreen. | Báo cáo thô S1 bên dưới |
| S4 | `theme` khớp màu thật ở sáng và tối | Đạt theo chủ dự án. Giao diện sáng đã có số liệu: `theme: "light"`, `prefersDark: false`. Giao diện tối: Chủ dự án xác nhận bằng lời "pass" (2026-10-04); chưa có báo cáo thô hay ảnh. | Báo cáo thô S1 bên dưới (chỉ phần sáng) |
| S5 | Cả hai kênh đủ độ dài tới `kb` đã thử | Đạt. `kb: 16` đạt: cả hai kênh 16447 (= 16384 filler + 63 khung). `kb: 64` đạt: cả hai kênh 65599 (= 65536 + 63), hai marker nguyên vẹn. `kb: 256` đạt: cả hai kênh 262207 (= 262144 + 63), hai marker nguyên vẹn. `kb: 512` đạt: cả hai kênh 524351 (= 524288 + 63), hai marker nguyên vẹn. Từ `kb: 64` trở lên, theo chủ dự án, phần hiển thị tool output trong cuộc trò chuyện bị cắt (truncated) nhưng widget vẫn nhận đủ cả hai kênh. Ngưỡng xác nhận lớn nhất là 512 KB mỗi kênh, cũng là mức tối đa probe cho phép (`MAX_PROBE_KB`), nên giới hạn thật của host chưa được tìm ra. | Báo cáo thô S5 (kb=16, 64, 256, 512) bên dưới |
| S6 | `blocked: true` cho request mạng | Đạt theo chủ dự án. Chủ dự án xác nhận bằng lời "pass" (2026-10-04); chưa có báo cáo thô hay ảnh. | Chưa có |
| S7 | Hiển thị đúng ở khung hẹp | Đạt theo chủ dự án. Số đo desktop có sẵn (Chrome/macOS): `dpr 2`, `safeArea` toàn 0, `innerHeight` đổi theo lần chạy. Khung hẹp/di động: Chủ dự án xác nhận bằng lời "pass" (2026-10-04); chưa có báo cáo thô hay ảnh. | Chưa có |
| S8 | Chữ Hán và tiếng Việt hiển thị đủ glyph | Đạt theo chủ dự án. Chủ dự án xác nhận bằng lời "pass" (2026-10-04); chưa có báo cáo thô hay ảnh. | Chưa có |

## Quyết định

- (a) Dữ liệu mới của spec mục 4 đi `_meta` hay `viewModel`: **`_meta`**. Điều kiện của quy tắc đã đủ: ở S1 `metadata.marker` bắt đầu `M-`, và ở S5 `metadata.serializedLength` đạt kỳ vọng tới `kb: 64` (65599). Lưu ý: ở `kb: 64` phần hiển thị tool output trong chat bị cắt (theo chủ dự án); chưa kiểm chứng xem model có nhận payload `structuredContent` đã bị cắt hay không, nên giữ `structuredContent` gọn (chỉ dữ kiện model cần) và đưa dữ liệu chỉ để vẽ sang `_meta`. Quy tắc: `_meta` nếu ở S1 `metadata.marker` bắt đầu `M-` và ở S5 `metadata.serializedLength` đạt kỳ vọng ít nhất tới `kb: 64`; ngược lại `viewModel`.
- (b) Ngân sách payload mỗi kênh (KB): **256 KB** (một nửa ngưỡng lớn nhất đã xác nhận, 512 KB, theo quy tắc). Giới hạn thật của host chưa biết vì probe dừng ở 512 KB, nên 256 KB là mức thận trọng, không phải mức tối đa. Đo trên ChatGPT bản web trên desktop (Chrome/macOS); chưa đo trên di động. Đơn vị: byte UTF-8 của `JSON.stringify` mỗi kênh. Số đo của probe là độ dài chuỗi của filler ASCII toàn chữ `x` (nên độ dài chuỗi bằng số byte), loại dữ liệu nén rất tốt; chưa đo với tiếng Việt/Hán hay khi có nén. Ngân sách áp dụng cho `_meta`; `structuredContent` giữ dưới 64 KB. Dữ liệu lá số dự kiến chỉ vài chục KB (ước lượng, chưa đo), nằm xa ngân sách.

## Báo cáo thô S1 (kb = 0, giao diện sáng, desktop)

Probe ID `d4d8f83f-3855-44b1-a6a2-af78adfdc0d2`. Dữ liệu hư cấu, chép nguyên văn từ widget:

```
window.openai: present
api: callTool=function notifyIntrinsicWidth=function openExternal=function requestConnectSheet=function requestDisplayMode=function requestClose=function sendFollowUpMessage=function displayMode=string maxHeight=undefined maxWidth=number theme=string locale=string userAgent=object appPackageName=undefined hostInfo=object isSidebarOpen=boolean widget=object toolInput=object toolOutput=object toolResponseMetadata=object widgetState=object subjectId=object setWidgetState=function view=object safeArea=object surfaceBackgroundColor=string
toolOutput.present: true
toolOutput.marker: S-d4d8f83f-3855-44b1-a6a2-af78adfdc0d2
toolOutput.serializedLength: 63
toolOutput.topKeys: filler,marker
metadata.present: true
metadata.marker: M-d4d8f83f-3855-44b1-a6a2-af78adfdc0d2
metadata.serializedLength: 63
metadata.topKeys: filler,marker
widgetState: present=false length=0
theme: "light"
displayMode: "inline"
maxHeight: (absent)
safeArea: {"insets":{"bottom":0,"left":0,"right":0,"top":0}}
locale: "en-US"
viewport: 736x21962 dpr=2
prefersDark: false
userAgent: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36
requestDisplayMode(fullscreen): {"ok":true,"granted":"fullscreen"}
requestDisplayMode(fullscreen): {"ok":true,"granted":"fullscreen"}
requestDisplayMode(inline): {"ok":true,"granted":"inline"}
```

## Phát hiện thêm từ S1 (cần đưa vào thiết kế Pha 1)

- **`_meta` tới được widget** qua `toolResponseMetadata` (marker `M-` khớp nonce với `S-`), cùng độ dài với `structuredContent`. Đây là cơ sở cho quyết định (a), chốt khi S5 xác nhận tới `kb: 64`.
- **`maxHeight` là `undefined`** trong lần chạy này, trong khi spec mục 3 và `docs/research/embedded-chart-ui-plan.md` giả định có `maxHeight`. Thay vào đó host cung cấp `maxWidth` (number). Thiết kế không được phụ thuộc vào `maxHeight`.
- **`innerHeight` inline không ổn định:** 21962 px ở lần S1 (đo sau khi bấm fullscreen/inline), 638 px ở lần `kb: 16`, 480 px ở lần `kb: 64`. Không dùng `innerHeight`, `100vh` hay chiều cao viewport để bố cục widget inline; chiều cao do nội dung quyết định (host có `notifyIntrinsicWidth`). Chưa xác định nguyên nhân của giá trị 21962.
- **`widgetState` là `null` khi chưa đặt** (`typeof` ra `object`, báo cáo ghi `present=false`).
- **API ngoài danh sách của spec** có mặt: `notifyIntrinsicWidth`, `openExternal`, `requestConnectSheet`, `requestClose`, `sendFollowUpMessage`, `hostInfo`, `view`, `widget`, `subjectId`, `isSidebarOpen`, `surfaceBackgroundColor`. Chưa đọc giá trị của `surfaceBackgroundColor`, `view`, `hostInfo`, `subjectId`; ý nghĩa của `subjectId` liên quan đến yêu cầu cô lập giữa các cuộc trò chuyện nên cần đọc tài liệu (0a) trước khi dựa vào nó.
- **`locale`** là `en-US` dù nội dung là tiếng Việt; không suy ngôn ngữ hiển thị từ `locale`.
- Máy đo: Chrome 154 trên macOS, `dpr 2`; chưa có số đo di động.

## Báo cáo thô S5 (kb = 16, giao diện sáng, desktop)

Probe marker `c57c5f01-1c95-47ab-b07d-12312a898acb`. Dữ liệu hư cấu. Phần liệt kê `api:` giống S1 nên lược bớt ở đây:

```
window.openai: present
toolOutput.present: true
toolOutput.marker: S-c57c5f01-1c95-47ab-b07d-12312a898acb
toolOutput.serializedLength: 16447
toolOutput.topKeys: marker,filler
metadata.present: true
metadata.marker: M-c57c5f01-1c95-47ab-b07d-12312a898acb
metadata.serializedLength: 16447
metadata.topKeys: marker,filler
widgetState: present=false length=0
theme: "light"
displayMode: "inline"
maxHeight: (absent)
safeArea: {"insets":{"bottom":0,"left":0,"right":0,"top":0}}
locale: "en-US"
viewport: 736x638 dpr=2
```

## Báo cáo thô S5 (kb = 64, giao diện sáng, desktop)

Probe marker `336bd852-f817-42ed-9e84-a4c301cc32b4`. Dữ liệu hư cấu; phần `api:` giống S1 nên lược bớt:

```
window.openai: present
toolOutput.present: true
toolOutput.marker: S-336bd852-f817-42ed-9e84-a4c301cc32b4
toolOutput.serializedLength: 65599
toolOutput.topKeys: marker,filler
metadata.present: true
metadata.marker: M-336bd852-f817-42ed-9e84-a4c301cc32b4
metadata.serializedLength: 65599
metadata.topKeys: marker,filler
widgetState: present=false length=0
theme: "light"
displayMode: "inline"
maxHeight: (absent)
viewport: 736x480 dpr=2
```

## Báo cáo thô S5 (kb = 256, giao diện sáng, desktop)

Probe marker `ac0595a7-8f72-4354-a932-cd1e4d46ad60`. Dữ liệu hư cấu; phần `api:` giống S1 nên lược bớt:

```
window.openai: present
toolOutput.present: true
toolOutput.marker: S-ac0595a7-8f72-4354-a932-cd1e4d46ad60
toolOutput.serializedLength: 262207
toolOutput.topKeys: marker,filler
metadata.present: true
metadata.marker: M-ac0595a7-8f72-4354-a932-cd1e4d46ad60
metadata.serializedLength: 262207
metadata.topKeys: marker,filler
widgetState: present=false length=0
theme: "light"
displayMode: "inline"
maxHeight: (absent)
viewport: 736x480 dpr=2
```

## Báo cáo thô S5 (kb = 512, giao diện sáng, desktop)

Probe marker `c42a2958-4d18-42b9-a705-dd9a4bf2c8a1`. Dữ liệu hư cấu; phần `api:` giống S1 nên lược bớt:

```
window.openai: present
toolOutput.present: true
toolOutput.marker: S-c42a2958-4d18-42b9-a705-dd9a4bf2c8a1
toolOutput.serializedLength: 524351
toolOutput.topKeys: marker,filler
metadata.present: true
metadata.marker: M-c42a2958-4d18-42b9-a705-dd9a4bf2c8a1
metadata.serializedLength: 524351
metadata.topKeys: marker,filler
widgetState: present=false length=0
theme: "light"
displayMode: "inline"
maxHeight: (absent)
viewport: 736x638 dpr=2
```

## Rulings của Pha 0

- **0a miễn** (chủ dự án, 2026-10-04): thay bằng xác thực thực nghiệm. Rủi ro: bỏ sót ràng buộc chỉ có trong tài liệu.
- **S2, S3 (fullscreen thực tế), S4 (tối), S6, S7, S8 chấp nhận bằng xác nhận bằng lời** của chủ dự án, không có báo cáo thô hay ảnh. Rủi ro: không có bằng chứng độc lập; Pha 1 lặp lại các kịch bản này với fixture hư cấu.
- **Phạm vi đo:** ChatGPT bản web trên desktop (Chrome/macOS); chưa có số đo trên ứng dụng di động.
