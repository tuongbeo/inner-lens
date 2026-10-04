# Compat note: widget nhúng ChatGPT (Pha 0)

Trạng thái: chưa chạy. Điền theo `docs/research/chart-ui-phase0-runbook.md`. Mọi ô kết quả phải có URL hoặc ảnh; không để ô nào còn "chưa chạy" khi đóng gate.

Menu/UI ChatGPT thực tế dùng để thêm connector: chưa chạy

## Xác thực tài liệu (0a)

| Ràng buộc (spec mục 3) | Nguồn URL | Ngày | Kết quả |
|---|---|---|---|
| Widget chạy trong iframe sandbox, MIME `text/html+skybridge`, CSP khai báo qua `openai/widgetCSP` | chưa chạy | chưa chạy | chưa chạy |
| `window.openai.toolOutput` mang `structuredContent` | chưa chạy | chưa chạy | chưa chạy |
| `window.openai.toolResponseMetadata` mang `_meta` của tool result, chỉ widget thấy | chưa chạy | chưa chạy | chưa chạy |
| `widgetState` / `setWidgetState` lưu trạng thái UI giữa các lần render | chưa chạy | chưa chạy | chưa chạy |
| `displayMode`, `maxHeight`, `requestDisplayMode` | chưa chạy | chưa chạy | chưa chạy |
| `theme` từ host | chưa chạy | chưa chạy | chưa chạy |
| `callTool` cần `openai/widgetAccessible` | chưa chạy | chưa chạy | chưa chạy |

## Quan sát thực tế (0b)

| # | Kỳ vọng | Quan sát | Ảnh/văn bản |
|---|---|---|---|
| S1 | `toolOutput.marker` bắt đầu `S-`, `metadata.marker` bắt đầu `M-` | chưa chạy | chưa chạy |
| S2 | `widgetState` giữ sau khi mở lại cuộc trò chuyện | chưa chạy | chưa chạy |
| S3 | `requestDisplayMode` được chấp nhận | chưa chạy | chưa chạy |
| S4 | `theme` khớp màu thật ở sáng và tối | chưa chạy | chưa chạy |
| S5 | Cả hai kênh đủ độ dài tới `kb` đã thử | chưa chạy | chưa chạy |
| S6 | `blocked: true` cho request mạng | chưa chạy | chưa chạy |
| S7 | Hiển thị đúng ở khung hẹp | chưa chạy | chưa chạy |
| S8 | Chữ Hán và tiếng Việt hiển thị đủ glyph | chưa chạy | chưa chạy |

## Quyết định

- (a) Dữ liệu mới của spec mục 4 đi `_meta` hay `viewModel`: chưa chạy. Quy tắc: `_meta` nếu ở S1 `metadata.marker` bắt đầu `M-` và ở S5 `metadata.serializedLength` đạt kỳ vọng ít nhất tới `kb: 64`; ngược lại `viewModel`.
- (b) Ngân sách payload mỗi kênh (KB): chưa chạy. Quy tắc: một nửa ngưỡng lớn nhất đã xác nhận ở S5.
