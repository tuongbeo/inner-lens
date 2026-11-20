# Thiết kế: giao diện lá số Tử Vi, Bát Tự, Lục Hào trên điện thoại, máy tính bảng và laptop

- Trạng thái: **bản nháp chờ chủ dự án duyệt** (chưa có code nào được viết). Mẫu giao diện đã được xem và chọn phương án Tử Vi 3b (2026-11-20). Quyết định do người viết tự chọn được đánh dấu **[quyết định của người viết]**
- Ngày: 2026-11-20
- Quy mô: một dự án (ba widget, một bộ token dùng chung)
- Liên quan: `docs/superpowers/specs/2026-11-20-chatgpt-chart-ux-fixes-design.md` (hạng mục A, E), `docs/superpowers/plans/2026-11-20-chatgpt-chart-ux-fixes.md`

## 1. Lý do

Widget lá số hiện tại có lỗi hiển thị thật trên điện thoại, và chủ dự án muốn giao diện đáng tin cậy trên cả ba loại thiết bị. Bằng chứng đo trên widget thật, dựng bằng Chromium với đầy đủ `structuredContent` và `_meta` như ChatGPT truyền:

| Phát hiện | Số đo |
|---|---|
| Bát Tự: bảng bốn trụ rộng hơn khung, mất trụ Giờ, không có dấu hiệu cuộn | cuộn 460px trong khung 366px |
| Lục Hào: bảng sáu hào rộng hơn khung, mất cột Lục Thân và Thế/Động | cuộn 471px trong khung 366px |
| Tử Vi trên điện thoại: 12 thẻ xếp dọc dài khoảng 2.400px, mất quan hệ không gian giữa các cung | đo trên ảnh 390px |
| Chữ nhỏ: 89 đoạn 10px ở Tử Vi, 9px ở nhãn Thế/Ứng của Lục Hào, 11px ở Bát Tự | đo `font-size` tính toán trên DOM |
| Bát Tự không làm nổi cột Nhật Chủ | quan sát |
| Lục Hào hiện giờ gieo quẻ dạng ISO và IANA thô (`2026-11-20 09:30:00`, `Asia/Ho_Chi_Minh`) | quan sát |

Các nhận xét cũ về Bát Tự và Lục Hào mà đo lại thấy sai (thiếu màu Ngũ Hành, lặp "không có", thiếu ngày giờ can chi) là do khung thử thiếu `_meta`; chúng **không** thuộc phạm vi sửa vì widget thật đã làm đúng.

Tham chiếu bên ngoài (ziwei.pub, chạy iztro, chụp 2026-11-20, chỉ để học nguyên tắc, không sao chép thiết kế): cột Nhật Chủ tô nền, Can/Chi chữ lớn tô màu theo Ngũ Hành, bốn trụ vừa 390px, vận hiện tại tô nổi; lưới Tử Vi 4×4 trên điện thoại của họ bị cắt ngang. Không tìm được công cụ web Lục Hào nào để tham chiếu; bố cục Lục Hào dựa trên bảng nạp giáp truyền thống.

## 2. Mục tiêu, không phải mục tiêu, điều coi là thất bại

**Mục tiêu**
- Không dữ liệu nào bị cắt hoặc giấu sau cuộn ngang ở khổ 360px trở lên.
- Chữ nhỏ nhất trong giao diện là 12px.
- Tử Vi cho phép đọc nhóm tam phương tứ chính (cung đang chọn, đối cung, hai cung tam hợp) ngay trên điện thoại.
- Bát Tự làm nổi Nhật Chủ; Lục Hào hiển thị đầy đủ Thế, Ứng, hào động và quẻ biến trên mọi khổ.
- Ba hệ dùng chung token màu, cỡ chữ, khoảng cách, và hoạt động ở chế độ sáng và tối.

**Không phải mục tiêu**
- Không đổi kết quả tính toán, `canonicalResult`, hay logic xác thực báo cáo.
- Không dùng chế độ toàn màn hình, hoạt ảnh, thư viện mới, hay phông mới.
- Không hiển thị chữ Hán thay cho tiếng Việt.
- Không lưu trạng thái giữa các lần mở (không `setWidgetState`; xem mục 7).

**Điều coi là thất bại dù chạy được**
- Tô sai đối cung hoặc tam hợp (sai còn tệ hơn không tô).
- Giao diện đẹp hơn nhưng giấu bớt dữ liệu của lá số.
- Phân biệt quan hệ chỉ bằng màu (người khiếm thị màu không đọc được).
- Trang dài hơn mà không đọc được nhiều hơn.

## 3. Các hướng đã cân nhắc

### Tử Vi trên điện thoại

| Hướng | Nhận định |
|---|---|
| 1. Danh sách dọc hiện tại, cải tiến | Dễ, nhưng mất hình lá số và quan hệ cung. Loại. |
| 2. Lưới 4×4 cuộn ngang (như ziwei.pub) | Cắt dữ liệu, ô quá nhỏ. Loại. |
| 3. Bản đồ 4×4 thu nhỏ, thẻ chi tiết, danh sách 11 cung xổ ra | Trùng lặp: mỗi cung xuất hiện ở ba nơi. Loại. |
| **3b. Bản đồ 4×4 thu nhỏ, thẻ cung đang chọn, nhóm tam phương tứ chính (3 thẻ), mục "Xem cả 12 cung" gập sẵn** | **Chọn.** Đọc được 4 cung liên quan cùng lúc, đúng cách đọc truyền thống. Chiều cao gần như không đổi so với hướng 3 (1.279px so với 1.235px đo trên mẫu). |
| Toàn màn hình qua `requestDisplayMode` | Hoãn. Pha 0 chỉ xác nhận trên desktop Chrome, chưa đo trên điện thoại. |
| Xoay ngang | Loại. 844×390 chỉ còn khoảng 90px chiều cao cho mỗi hàng. |

### Bảng Bát Tự và Lục Hào trên điện thoại

Chọn **thu gọn để vừa khung** (nhãn hàng ngắn, đệm hẹp, Tàng Can xếp dọc) thay vì tách mỗi trụ hoặc mỗi hào thành một thẻ riêng: việc đọc là so sánh giữa các trụ và các hào cạnh nhau, tách thẻ làm mất điều đó. **[quyết định của người viết]**

## 4. Thiết kế đã chốt

### 4.1 Dùng chung

- **Điểm ngắt:** dưới 720px là bố cục điện thoại; từ 720px trở lên là bố cục máy tính bảng và laptop (cùng một bố cục, co giãn). Khung hiệu dụng tối thiểu cần hỗ trợ: 360px.
- **Cỡ chữ:** sàn 12px cho mọi chữ, kể cả `small`, nhãn và huy hiệu. Tiêu đề dùng Georgia như hiện tại; thân dùng phông hệ thống như hiện tại.
- **Token:** giữ bảng màu hiện có trong `src/ui/styles.css` (nền kem, nhấn đỏ nâu, vàng) và bổ sung năm token Ngũ Hành `--wood`, `--fire`, `--earth`, `--metal`, `--water` có biến thể sáng và tối; chữ màu Ngũ Hành phải đạt tương phản tối thiểu 4,5:1 trên nền thẻ ở cả hai chế độ.
- **Khung đầu trang:** bỏ thanh "内 · Inner Lens" và nhãn hệ riêng; tên hệ nằm trong tiêu đề (ví dụ "Lá số Tử Vi"), vì ChatGPT đã hiện tên app. Tên đương số hiện một lần duy nhất. **[quyết định của người viết]**
- **Phân biệt không chỉ bằng màu:** mọi trạng thái quan trọng (cung đang chọn, đối cung, tam hợp, Nhật Chủ, hào động, Không Vong) phải có thêm dấu hiệu hình dạng hoặc chữ: viền đặc hay nét đứt, nhãn chữ, ký hiệu.
- **Chế độ tối:** theo `theme` của host rồi tới `prefers-color-scheme`, như `applyTheme` hiện tại.
- **Nguồn dữ liệu:** đọc `structuredContent.viewModel` và `_meta.chartPresentation` như hiện tại; không thêm đường đọc khác.

### 4.2 Tử Vi

**Từ 720px trở lên:**
- Lưới 4×4 với thẻ trung tâm 2×2 gồm tên đương số, ngày dương và âm, Cục, Mệnh chủ, Thân chủ, Nạp Âm và dải Tứ Hóa năm sinh.
- Mỗi cung chọn được (nút). Cung đang chọn mặc định là cung Mệnh: viền đậm. Đối cung: viền nét đứt. Hai cung tam hợp: nền tô và nhãn "Tam hợp" trong nội dung đọc cho trình đọc màn hình.
- Chú giải một dòng ở trên lưới ("Cung đang chọn · Đối cung · Tam hợp").
- Khung chi tiết cung đang chọn ở dưới lưới (có Tiểu Hạn, đối cung, tam hợp bằng chữ). Tiểu Hạn chỉ hiện ở khung chi tiết, không hiện trong ô lưới.

**Dưới 720px:**
1. Bản đồ 4×4: mỗi ô gồm tên cung viết tắt (Mệnh, Huynh, Phu, Tử, Tài, Tật, Di, Nô, Quan, Điền, Phúc, Phụ), địa chi, tối đa 2 chính tinh (thêm "+N" nếu nhiều hơn), hoặc "Vô chính diệu". Ô trung tâm 2×2 gồm tên, Cục, Mệnh chủ, Thân chủ. Ô tối thiểu 44×44px để chạm.
2. Thẻ chi tiết cung đang chọn: toàn bộ sao, tạp tinh, Đại Vận, Trường Sinh, Tiểu Hạn, dòng đối cung và tam hợp bằng chữ.
3. Nhóm "Tam phương tứ chính của <cung>": ba thẻ đầy đủ nội dung (đối cung, hai tam hợp), mỗi thẻ có nhãn chữ "Đối cung" hoặc "Tam hợp".
4. Mục "Xem cả 12 cung" gập sẵn, mỗi cung một dòng xổ ra, dùng để tra cứu.
- Chạm một ô trên bản đồ đổi cung đang chọn; thẻ chi tiết và nhóm tam phương tứ chính cập nhật; trang không tự cuộn đi.

**Nội dung thẻ cung (cả hai bố cục):**
- Tên cung, can chi. Huy hiệu "Mệnh" hoặc "Thân" chỉ hiện khi khác tên cung (cung Mệnh không có huy hiệu "Mệnh"; cung vừa Mệnh vừa Thân chỉ hiện "Thân").
- Dòng Tuần Không, Triệt Lộ khi có.
- Chính tinh in đậm kèm độ sáng và huy hiệu Tứ Hóa (ký hiệu và chữ); phụ tinh chữ thường; tạp tinh chữ mờ nhỏ.
- Cung không có chính tinh: dòng "Vô chính diệu" in nghiêng trước phụ tinh. Cung trống mọi loại sao: "Không có sao". Palace thiếu `majorStars` trong dữ liệu cũ: không kết luận gì, không báo lỗi.
- Chân thẻ: Đại Vận và Trường Sinh.

**Quan hệ cung:** widget tính bằng công thức theo chỉ số cung `index` 0 đến 11: đối cung là `(index + 6) % 12`, hai tam hợp là `(index + 4) % 12` và `(index + 8) % 12`. Đây chính là định nghĩa mà bộ chuyển đổi chính tắc đang dùng (`src/calculators/ziwei/canonical-adapter.ts` dòng 478–479 gán `oppositePalaceId` và `trinePalaceIds` đúng bằng công thức này), nên không cần thêm trường vào view model hay payload **[quyết định của người viết]**. Đảm bảo bằng một test hợp đồng: với nhiều lá số, hàm quan hệ của widget phải cho đúng tập cung mà `oppositePalaceId` và `trinePalaceIds` của `canonicalResult` chỉ tới.

### 4.3 Bát Tự

- Hàng chip: Nhật Chủ (tên, hành, tô màu hành), Tuần Không, Mốc Đại Vận.
- Bảng bốn trụ (Năm, Tháng, Ngày, Giờ), cột nhãn hàng hẹp (khoảng 52–60px trên điện thoại) và bốn cột chia đều; **không** cuộn ngang ở 360px trở lên. Hàng: Thập Thần, Thiên Can, Địa Chi, Tàng Can, Nạp Âm.
- Cột Ngày (Nhật Chủ) có nền riêng, nhãn "Nhật Chủ" trên tiêu đề cột, và ô Thập Thần của cột này là huy hiệu "Nhật Chủ".
- Thiên Can và Địa Chi: tên Việt cỡ lớn (co giãn theo khung), tô màu theo Ngũ Hành, nhãn hành 12px dưới tên.
- Tàng Can: mỗi tàng can hai dòng (tên tô màu hành, Thập Thần chữ mờ), không gộp một dòng dài.
- Trụ có địa chi trong Tuần Không (dữ liệu `voidPillars` trong `_meta`): dòng chữ "Không Vong" ở ô Địa Chi; trụ không bị Không Vong thì không in gì (không in "không có" lặp lại).
- Ngũ Hành: một thanh phân đoạn theo số lượng, kèm chú thích "Mộc 3, Hỏa 3..." (chữ tô màu hành).
- Đại Vận: dải thẻ; từ 720px trở lên xuống dòng, dưới 720px cuộn ngang với vùng mờ ở mép phải và dòng chú thích "Kéo ngang để xem thêm". Vận hiện tại (`isCurrent`) có viền đậm khi dữ liệu có; không suy ra từ đồng hồ.

### 4.4 Lục Hào

- Đầu trang: tiêu đề "Quẻ Lục Hào", câu hỏi trích dẫn, hình quẻ chủ và quẻ biến, mỗi hình kèm số Kinh Văn và tên Hán Việt; quẻ chủ ghi cung và hành. Dưới 720px hai hình xếp hai cột; từ 720px có mũi tên giữa hai hình.
- Hàng chip lịch: giờ gieo quẻ dạng "09:30 · 20/11/2026 (GMT+7)" thay cho chuỗi ISO và IANA; Năm, Tháng, Ngày, Giờ can chi; Tuần Không. Dữ liệu từ `_meta.chartPresentation.header`.
- Bảng quẻ chủ: Lục Thú, hào, Lục Thân, Can Chi, Hành, Thế/Động; hàng từ hào 6 xuống hào 1. Hào động nền tô, hình hào màu nhấn, và chip "Động"; Thế và Ứng là chip chữ. **Không** cuộn ngang ở 360px trở lên; cột Thế/Động luôn nhìn thấy.
- Cột Phục Thần chỉ hiện khi ít nhất một hào có Phục Thần; nếu không thì bỏ cột để khỏi lặp "—" **[quyết định của người viết]**.
- Quẻ biến: dưới 720px là danh sách "Hào động biến thành" (mỗi hào động một thẻ: hào, Lục Thú, Lục Thân Can Chi cũ rồi mới); từ 720px nằm ở cột phải cạnh bảng quẻ chủ. Ghi chú "Chỉ hào động có Nạp Giáp và Lục Thân ở quẻ biến" (đúng với dữ liệu hiện có).
- Giờ gieo quẻ định dạng cục bộ: người xây thêm trường có cấu trúc (`castAtLocal`, `timezone`) vào view model thay vì phân tích lại chuỗi `castingSummary`; việc thêm trường tùy chọn này được phép.

## 5. Ràng buộc

- Worker stateless; widget không gọi mạng, không lưu dữ liệu (CSP `connect_domains` và `resource_domains` đều rỗng).
- Mã giao diện nằm trong `src/ui/`; `src/presentation/generated/chart-app-html.ts` được sinh lại bằng `npm run generate:chart-app` rồi `npm run check:chart-app`; không sửa tay.
- Không thêm thư viện; dùng DOM thuần như hiện tại.
- Dữ liệu cũ (payload thiếu `lunarVi`, `majorStars`, `_meta`) phải hiển thị được, không ném lỗi.
- `npm run check` xanh.

## 6. Kế hoạch kiểm thử

- Đơn vị (jsdom, theo mẫu `test/ui/ziwei.test.ts`): cấu trúc DOM từng bố cục, nhãn "Vô chính diệu" và "Không có sao", huy hiệu Mệnh và Thân, tập đối cung và tam hợp theo `index` và so với dữ kiện chính tắc, cột Phục Thần có điều kiện, Không Vong chỉ ở trụ có `voidPillars`.
- Trình duyệt (Playwright, dự án `chart-app` hiện có) ở 360, 390, 820 và 1280px, sáng và tối: không tràn ngang (`scrollWidth ≤ clientWidth` cho trang và cho bảng), chữ nhỏ nhất tính toán ≥ 12px, bốn trụ Bát Tự đều nhìn thấy, cột Thế/Động Lục Hào nhìn thấy, chạm một ô Tử Vi đổi cung đang chọn, tương phản chữ Ngũ Hành ≥ 4,5:1.
- Dữ liệu cũ: payload không có `_meta`, không có `lunarVi`, cung thiếu `majorStars`: không ném lỗi.
- Thủ công trên ChatGPT thật (không thay thế được): xem ba hệ trên iOS, Android nếu có, và web; chụp ảnh ghi vào PR.

## 7. Việc để lại cho người xây

- Cách đặt tên và cấu trúc DOM, cách chia hàm trong `src/ui/ziwei.ts`, `bazi.ts`, `liuyao.ts`.
- Hình dạng trường có cấu trúc cho giờ gieo quẻ (mục 4.4).
- Trạng thái cung đang chọn giữ trong bộ nhớ của widget; không dùng `widgetState` vì hành vi giữa các lần mở trên ChatGPT mới chỉ được xác nhận bằng lời, không có số đo (ghi chú Pha 0).

## 8. Quan hệ với kế hoạch đã duyệt và thứ tự làm

Hiện trạng: kế hoạch `docs/superpowers/plans/2026-11-20-chatgpt-chart-ux-fixes.md` đã được duyệt nhưng **chưa có task nào được thực thi**; chưa có dòng code sản phẩm nào được thay đổi trong nhánh này.

Task 2 của kế hoạch đó (nhãn cung trống, huy hiệu trùng) sửa `src/ui/ziwei.ts`, `src/presentation/ziwei-svg.ts` và `plainText` trong view model; phần widget trùng phạm vi với mục 4.2 của tài liệu này. Quyết định **[quyết định của người viết]**:
- Task 2 được thu hẹp, chỉ còn phần `plainText` trong view model và phần SVG; phần widget `src/ui/ziwei.ts` và việc sinh lại bundle chuyển sang dự án này.
- Thứ tự: làm các Task 1, 2 (đã thu hẹp), 3, 4, 5 của kế hoạch cũ trước, rồi mới làm dự án giao diện này. Như vậy dự án giao diện bắt đầu từ mã đã có bản dịch bốn sao và `plainText` đúng, và không có hai nơi cùng định nghĩa logic cung trống và huy hiệu.
- Kế hoạch cũ được cập nhật theo đúng điều này sau khi chủ dự án duyệt tài liệu này.

## 9. Câu hỏi còn chờ chủ dự án

Không còn câu hỏi nào chờ chủ dự án sau builder check; hai câu của builder (thứ tự với Task 2, nguồn dữ kiện quan hệ cung) đã được người viết tự quyết ở mục 4.2 và 8.
