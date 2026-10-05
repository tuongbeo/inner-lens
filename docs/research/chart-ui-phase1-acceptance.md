# Nghiệm thu Pha 1: giao diện lá số nhúng trong ChatGPT

Dữ liệu dùng để nghiệm thu hoàn toàn hư cấu. Tài liệu này do chủ dự án chạy trên **bản preview** của Worker, trước khi merge.

> **CẢNH BÁO AN TOÀN. KHÔNG MERGE VÀO `main` TRƯỚC KHI NGHIỆM THU NÀY XONG.**
> Merge vào `main` tự deploy lên Worker production qua Workers Builds và thay widget của mọi người dùng ngay lập tức. Chỉ merge sau khi chủ dự án đã chạy các kịch bản A1 đến A10 trên bản preview và ghi kết quả vào tài liệu này (bắt buộc có báo cáo thô hoặc ảnh cho A5, A6, A7, A8).

## 0. Trạng thái và phạm vi

- Pha 0 đã được chấp nhận bằng lời cho S2, S3, S4, S6, S7, S8 (spec mục 8 và 11). Nghiệm thu này **phải có báo cáo thô hoặc ảnh** cho các kịch bản tương ứng: A5 (giao diện tối), A6 (khung hẹp/điện thoại), A7 (fullscreen rồi inline), A8 (glyph chữ Hán và tiếng Việt).
- Kiểm tra cục bộ đã chạy (`npm run check`, `check:chart-app`, `typecheck:ui`, vitest và e2e `chart-app`). Kiểm tra e2e Pha 1 nạp widget bằng `page.setContent`, **không** đi qua Worker (xem mục 5).

## 1. Cách lấy bản preview

1. Đẩy nhánh `claude/zen-gauss-7hpy2e` (không phải `main`). Workers Builds sẽ build nhánh và upload thành **preview version** (không thay production). Bước build chạy `npm run check`, phải qua.
2. Lấy URL preview của version đó trong dashboard Cloudflare Workers (Deployments/Versions) và ghi lại: `URL preview: ________________`
3. Trong ChatGPT, bật developer mode, thêm connector/app trỏ tới `<URL preview>/mcp` (hoặc đường dẫn MCP hiện hành theo `docs/connect-chatgpt.md`). Làm cuộc trò chuyện mới cho mỗi kịch bản để tránh dùng lại widget cũ.
4. Ghi phiên bản preview, ngày giờ, client (web/iOS/Android) vào mỗi kịch bản.

## 2. Các kịch bản

Mỗi kịch bản có hai ô: **Kết quả** (Đạt / Không đạt / Một phần) và **Bằng chứng** (ảnh hoặc văn bản thô).

### A1. Tử Vi
Tạo một lá số Tử Vi hư cấu. Kiểm tra: độ sáng sao (miếu/vượng/đắc/lợi/bình/hãm hiển thị bằng chữ), badge Tứ Hóa (có chữ, không chỉ màu), Tiểu Hạn trong cung, dải Tứ Hóa năm sinh.
- Quan sát thêm: bảng giữa Tử Vi từng hiện ngày âm lịch dạng chữ Hán; **đã xử lý** bằng trường `dates.lunarVi` của view model (ví dụ "17 tháng Chạp năm 1990"). Can Chi trong SVG và plainText cũng là Hán-Việt qua `dates.chineseVi` (widget không hiển thị Can Chi). Payload cũ không có `lunarVi` chỉ hiện ngày dương lịch ở bảng giữa. Xem mục 4. Ghi lại có còn thấy chữ Hán ở dòng ngày không.
- Kết quả: ____  Bằng chứng: ____

### A2. Bát Tự
Tạo lá số Bát Tự hư cấu. Kiểm tra: bảng trụ theo thứ tự Năm, Tháng, Ngày, Giờ từ trái sang phải; màu ngũ hành kèm chữ; đánh dấu Không Vong (chỉ theo cặp Không Vong của trụ ngày).
- Kết quả: ____  Bằng chứng: ____

### A3. Lục Hào có quẻ biến
Gieo/lập một quẻ Lục Hào hư cấu có ít nhất một hào động. Kiểm tra: hào động có ký hiệu và chữ "động"; quẻ biến hiển thị.
- **Quan sát bắt buộc (quyết định 4 phần Lục Hào quẻ biến):** cột quẻ biến chỉ có Nạp Giáp/Lục Thân cho **các hào động**; **hào tĩnh hiển thị "—"**. Xác nhận hào tĩnh đúng là "—", không bịa dữ liệu. Cột quẻ biến đầy đủ (suy bằng `assignNajia` phía server) hoãn sang Pha 1b.
- Kết quả: ____  Bằng chứng: ____

### A4. Lục Hào không có quẻ biến
Quẻ không có hào động. Kiểm tra: không hiện cột quẻ biến rỗng, bố cục vẫn đầy đủ.
- Kết quả: ____  Bằng chứng: ____

### A5. Giao diện tối cho cả ba hệ (cần báo cáo thô hoặc ảnh)
Đặt ChatGPT ở theme tối, mở lại ba widget. Kiểm tra theo `window.openai.theme`, tương phản chữ >= 4.5:1, không có vùng nền sáng.
- Kết quả: ____  Bằng chứng: ____

### A6. Khung hẹp hoặc điện thoại (cần báo cáo thô hoặc ảnh)
Mở trên điện thoại hoặc thu hẹp cửa sổ. Kiểm tra không cuộn ngang trang, ba hệ đọc được; bố cục không dựa vào `maxHeight`/`innerHeight`/`100vh`.
- Kết quả: ____  Bằng chứng: ____

### A7. Fullscreen rồi inline (cần báo cáo thô hoặc ảnh)
Bật fullscreen (nếu host cho phép), rồi quay lại inline. Kiểm tra bố cục không vỡ và trạng thái giữ nguyên.
- Kết quả: ____  Bằng chứng: ____

### A8. Chữ Hán và tiếng Việt đủ glyph (cần báo cáo thô hoặc ảnh)
Kiểm tra không có ô vuông thiếu glyph (tofu) ở chữ Hán dùng làm ký hiệu và ở dấu tiếng Việt.
- Quan sát: ngày âm lịch ở bảng giữa Tử Vi nay hiển thị tiếng Việt qua `lunarVi` (đã xử lý; payload cũ chỉ hiện ngày dương lịch). Can Chi dạng chữ Hán (`dates.chinese`) trước đây còn trong bản SVG xuất và văn bản thay thế (plainText); **đã xử lý** bằng `dates.chineseVi` (ví dụ "Canh Ngọ, Kỷ Sửu, Nhâm Dần, Canh Tuất" theo thứ tự năm, tháng, ngày, giờ). Ghi nhận có/không còn thấy chữ Hán.
- Kết quả: ____  Bằng chứng: ____

### A9. Model có thấy `_meta` hay không (đóng câu hỏi mở 5 của spec)
Sau khi tạo một lá số Bát Tự, hỏi ChatGPT: "Kết quả công cụ vừa rồi có trường nào tên `chartPresentation` không? Trích nguyên văn nếu có." Ghi nguyên văn câu trả lời. Kỳ vọng: không thấy (dữ liệu chỉ để vẽ).
- **Không đạt nếu** model thấy hoặc trích được `_meta` / `chartPresentation`: dữ liệu hiển thị đó tốn ngữ cảnh của model. Khi đó ghi lại câu trả lời nguyên văn và mở issue theo dõi (ví dụ thu nhỏ `_meta` hoặc chuyển sang kênh khác), rồi chủ dự án quyết định sửa hay chấp nhận.
- Kết quả: ____  Bằng chứng (câu trả lời nguyên văn): ____

### A10. `structuredContent` Tử Vi lớn (khoảng 70 đến 80 KB)
Tạo lá số Tử Vi. Ghi: ChatGPT có cắt hiển thị hay không; model còn trả lời đúng Mệnh chủ/Thân chủ không.
- Kết quả: ____  Bằng chứng: ____

## 3. Điều kiện cho phép merge

Tất cả A1 đến A10 có kết quả ghi lại; A5, A6, A7, A8 có ảnh hoặc báo cáo thô; mọi "Không đạt" đã có quyết định (sửa hoặc chấp nhận rủi ro) của chủ dự án. Sau đó mới merge PR.

## Ghi chú sau merge

PR #64 đã được merge vào `main` **trước khi** checklist này được chạy, nên Worker production đã dùng widget mới. Vì vậy hãy chạy các kịch bản A1 đến A10 trên **bản production** (không còn bản preview để chặn merge), ghi kết quả và mở issue cho mọi mục "Không đạt".

## 4. Ngoài phạm vi và việc theo dõi

- **Tử Vi, bảng giữa:** ngày âm lịch dạng chữ Hán đã được thay bằng `dates.lunarVi` (tiếng Việt; trường mới, giữ tương thích ngược, `dates.lunar` và `dates.chinese` không đổi). Payload cũ không có `lunarVi` chỉ hiện ngày dương lịch. Can Chi chữ Hán (`dates.chinese`) trong SVG và plainText cũng đã được thay bằng `dates.chineseVi` (tiếng Việt, cùng cách giữ tương thích ngược; `dates.chinese` không đổi; payload cũ không có `chineseVi` thì bỏ dòng/đoạn Can Chi). Widget không hiển thị Can Chi.
- **Lục Hào, cột quẻ biến đầy đủ** (Nạp Giáp/Lục Thân cho cả hào tĩnh, suy bằng `assignNajia` phía server): Pha 1b.
- **Không Vong theo từng trụ năm/tháng/giờ của Bát Tự:** cần mở rộng calculator (Pha 1b). Pha 1 chỉ dùng cặp Không Vong của trụ ngày.
- **Quan hệ cung** (`palace.relations`: đối cung, tam hợp): Pha 2 (đường tam phương tứ chính).
- **Cắt bớt bản sao trong `structuredContent` Tử Vi** (khoảng 70 đến 80 KB): quyết định riêng.
- **CI:** `npm run test:chart-app:e2e` chưa nối vào CI (xem mục 5).

## 5. Kiểm thử tự động và giới hạn

- `npm run test:chart-app:e2e` (project Playwright `chart-app`) nạp widget bằng `page.setContent`, **không đi qua Worker**. Phục vụ thật của Worker (MIME `text/html+skybridge`, CSP, `resources/read`) do chủ dự án kiểm trên bản preview.
- Trong sandbox, nếu revision chromium được ghim không có sẵn, đặt `PLAYWRIGHT_CHROMIUM_EXECUTABLE` trỏ tới chromium đã cài.
- `test:chart-app:e2e` **chưa nối vào CI** vì runner GitHub Actions hiện không khả dụng (lỗi phía runner, không phải lỗi mã). Việc theo dõi: nối vào CI khi runner trở lại.
- `check:chart-app` và `typecheck:ui` đã nằm trong `check:conformance`.
