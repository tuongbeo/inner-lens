# Runbook Pha 0: xác thực widget trong ChatGPT

> **Trạng thái: đã hoàn tất, giữ làm lịch sử (2026-10-04).** 0a (đối chiếu tài liệu) đã được chủ dự án miễn; probe đã xóa khỏi `main` và Worker probe đã xóa khỏi Cloudflare. Muốn chạy lại các kịch bản, lấy mã probe từ lịch sử git (`git checkout f19511e`, giống hệt ở `8c0ceaf`), không phải từ nhánh. Kết quả Pha 0 nằm ở `docs/research/chart-ui-compat-note.md`.

Mục đích: điền `docs/research/chart-ui-compat-note.md` bằng quan sát thật. Spec: `docs/superpowers/specs/2026-10-04-chart-ui-fidelity-design.md` (mục 3 và 8). Plan: `docs/superpowers/plans/2026-10-04-chart-ui-phase0-probe.md`.

Probe chỉ dùng dữ liệu hư cấu. Không nhập ngày sinh, câu hỏi hay thông tin cá nhân vào cuộc trò chuyện thử.

## 0a. Đối chiếu tài liệu

Đọc trực tiếp bốn trang (môi trường phát triển bị chặn egress nên chưa ai đọc được):

- `https://developers.openai.com/apps-sdk/reference`
- `https://developers.openai.com/apps-sdk/build/custom-ux`
- `https://developers.openai.com/apps-sdk/build/state-management`
- `https://developers.openai.com/apps-sdk/build/mcp-server`

Với từng dòng của bảng "Xác thực tài liệu" trong compat note, ghi URL, ngày truy cập và kết quả: "đã xác thực" hoặc "khác tài liệu: <mô tả>".

## 0b. Deploy probe

1. Checkout commit có thư mục `probe/chart-ui/`: `git checkout f19511e` (hoặc `8c0ceaf`); thư mục này không còn ở `main`.
2. `npm ci` nếu chưa cài dependency.
3. `npx wrangler deploy --config probe/chart-ui/wrangler.jsonc` (đăng nhập Cloudflare của bạn; không đưa API token vào GitHub). Worker tên `inner-lens-chart-probe`, không đụng Worker `inner-lens`.
4. Ghi lại URL `https://inner-lens-chart-probe.<subdomain>.workers.dev` và kiểm tra: `curl <url>/health` trả `ok`.
5. Thêm `<url>/mcp` làm connector trong chế độ developer của ChatGPT theo hướng dẫn hiện hành của OpenAI. Tên menu có thể đổi: ghi tên menu thực tế bạn dùng vào compat note.

## Kịch bản S1 đến S8

Mỗi kịch bản bắt đầu bằng một cuộc trò chuyện mới có connector probe. Yêu cầu ChatGPT gọi tool `probe_chart_ui` với tham số nêu dưới đây. Với mỗi lần chạy: chụp ảnh widget và chép nguyên văn khối báo cáo (`probe-report`).

| # | Làm gì | Ghi lại |
|---|---|---|
| S1 | Gọi `probe_chart_ui` với `kb: 0` | `window.openai`, `api`, `toolOutput.marker` (kỳ vọng `S-...`), `metadata.marker` (kỳ vọng `M-...`) |
| S2 | Bấm `setWidgetState`; đóng rồi mở lại cuộc trò chuyện; bấm "Làm mới" | `widgetState` còn hay mất sau khi mở lại; `sync` true hay false |
| S3 | Bấm "Toàn màn hình", rồi "Inline" | `granted` hoặc lỗi; `displayMode` sau mỗi lần |
| S4 | Chạy S1 lần nữa ở giao diện sáng, rồi ở giao diện tối | `theme` do host báo so với màu thật; hai ảnh |
| S5 | Gọi với `kb: 16`, `64`, `256`, `512` | Với mỗi giá trị: `toolOutput.serializedLength` và `metadata.serializedLength` (kỳ vọng ít nhất `kb*1024`); nếu widget không hiện hoặc thiếu marker thì ghi là bị cắt |
| S6 | Bấm "Thử mạng" | `blocked` (kỳ vọng `true`) và `detail` |
| S7 | Mở trên điện thoại hoặc cửa sổ hẹp | `viewport`, `maxHeight`, `safeArea`; ảnh |
| S8 | Chụp dòng chữ Hán và dòng tiếng Việt | Có ô vuông thiếu glyph hay không |

Ngưỡng đã xác nhận cho S5 là `kb` lớn nhất mà cả hai kênh còn đúng độ dài và có marker.

## Dọn dẹp

Sau khi điền xong compat note: `npx wrangler delete --config probe/chart-ui/wrangler.jsonc` (hoặc xóa Worker `inner-lens-chart-probe` trong dashboard Cloudflare), gỡ connector probe khỏi ChatGPT, rồi báo lại để xóa thư mục `probe/chart-ui/` khỏi nhánh.
