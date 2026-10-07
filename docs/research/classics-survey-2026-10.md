# Khảo sát và ghim nguồn cổ thư (2026-10)

Phase 0 / Task 2 của kế hoạch career attribution (spec `docs/superpowers/specs/2026-10-06-career-attribution-design.md` §5–§6).
Ngày thực hiện: 2026-10-07. Mọi nguồn lấy từ `zh.wikisource.org`, ghim nguyên văn wikitext vào
`standards/vendor/classics/<slug>/<revid>/` kèm `manifest.json`, đăng ký trong `standards/sources/source-register.yaml`
với role `classical-text`, `reviewStatus: source-checked`.

Tài liệu này ghi lại **những gì đã kiểm tra trên chính trang đã ghim**. Những gì chỉ là hiểu biết truyền thống
(không được trang Wikisource nêu) được đánh dấu "chưa kiểm chứng trên trang".

## 1. Cách ghim

- Công cụ: `pinClassicPage` (`src/standards/classical-source-pin.ts`), mỗi lần một trang, cách nhau ≥45 giây.
- Wikimedia trả HTTP 429 cho `/w/api.php` trên IP proxy dùng chung gần như liên tục (một lần chặn kéo dài >45 phút).
  Hai trang đầu (`紫微斗數全書`, `紫微斗數全書/卷一`) được ghim qua API đúng như `npm run pin:classic`.
  Các trang còn lại vẫn đi qua `pinClassicPage` (cùng bố cục thư mục, cùng SHA-256, cùng ghi nguyên tử), nhưng hàm `fetch`
  được tiêm vào lấy dữ liệu từ endpoint không thuộc API:
  1. `revid` = `wgCurRevisionId` trong HTML trang xem (`/w/index.php?title=<T>`), kiểm tra `wgPageName` đúng tiêu đề (không redirect);
  2. nội dung = `/w/index.php?title=<T>&action=raw&oldid=<revid>`, tức wikitext chính xác của đúng revision đó.
- Kiểm chứng tương đương: ghim lại hai trang đã ghim qua API bằng đường này cho ra **cùng revid và cùng SHA-256 từng byte**
  (`d9ad732f…` cho trang mục lục, `9beb8038…` cho 卷一).
- `revision` của mỗi bản ghi register = revid của trang gốc (trang mục lục) của tác phẩm. Mỗi trang ghim giữ revid riêng
  làm đoạn giữa của đường dẫn và trong `manifest.json`; `locator` liệt kê đủ `tiêu đề@revid`.
- `pinnedFiles[].path` tương đối với `standards/vendor/classics/` (đúng đầu ra của `pinClassicPage`), tức
  `verifyPinnedSource("standards/vendor/classics", record)`.

## 2. Đã ghim

| sourceId | Trang (revid) | Ghi chú nội dung |
|---|---|---|
| `classic.ziwei-doushu-quanshu` | `紫微斗數全書` (850736), `/卷一` (7913704), `/卷二` (1963110), `/卷三` (2268626), `/全覽` (850734) | 卷一 chữ phồn thể, 卷二–卷三 giản thể. `全覽` chỉ là trang nhúng (`{{../卷一}}` …, 41 byte), không chứa văn bản riêng; vẫn ghim theo yêu cầu, nhưng trích dẫn phải lấy từ 卷一–卷三. |
| `classic.ditiansui` | `滴天髓` (844410), `滴天髓/01`…`/42` (42 trang, revid 844351–844409, riêng `/02` là 11117658) | Bố cục 《滴天髓輯要》, 42 thiên từ 通天論 tới 貞元論; nguyên văn (chữ đỏ) kèm chú. |
| `classic.qiongtong-baojian` | `穷通宝鉴` (2294674) | Một trang giản thể, ~100 KB. Xem §4 về bảng 12 tháng. |
| `classic.sanming-tonghui` | `三命通會 (四庫全書本)` (657391), `三命通會 (四庫全書本)/卷05` (2082207) | Bản 四庫全書; trang gốc chứa 四庫提要. Chỉ ghim 卷五 — xem §5. |

Tổng: 51 file, ~1.1 MB. Chưa ghim `滴天髓闡微` (chú của 任鐵樵 trên cùng văn bản, cùng dòng truyền thừa với `ditiansui`, không thêm
nguồn độc lập; để dành nếu Task 10 cần lời chú của nó).

## 3. Không tìm thấy: 《子平真詮》

Đã thử trên zh.wikisource (2026-10-07):

- Tiêu đề chính xác qua `action=raw`: `子平真詮`, `子平真诠`, `子平真詮評註`, `子平真诠评注`, `子平真詮評注` → đều HTTP 404 (trang không tồn tại).
- Tiền tố `子平真` (`list=allpages`) → rỗng. Tiền tố `子平` qua API bị 429 liên tục, không lấy được.
- Tìm toàn văn (`Special:Search`) `子平真詮`, `子平真诠`, `沈孝瞻` → không có kết quả nào là 《子平真詮》 (kết quả gần nhất là 《淵海子平》).
- Tìm câu mở đầu đặc trưng `"八字用神，專求月令"` → 0 kết quả; `用神 月令 沈孝瞻` → chỉ các sách 月令 không liên quan.
- ctext.org: trang trả về thông báo cấm truy cập tự động ("you do not have authorization to scrape this page"), và công cụ ghim chỉ hỗ trợ
  Wikisource, nên **không dùng ctext**.

Kết luận: **không có bản số hóa 《子平真詮》 dùng được** trong phạm vi công cụ ghim hiện có.

Ứng viên đã thấy nhưng **không ghim**: 《淵海子平》 (trang có `{{No source}}`, header ghi `author=楊淙`, `times=明`, phần lớn giản thể, không
nêu bản gốc). Đây là sách tổng hợp Tử Bình mà 《三命通會》 cũng thu thập cùng truyền thống; không thể chứng minh nó độc lập với
`sanming-tonghui`, nên không dùng làm nguồn thay thế.

### Hệ quả cho concordance Bát Tự

- Spec §6 dự định dùng 《子平真詮》; nguồn đó **không có**. Vì vậy Bát Tự **chưa đạt concordance theo kế hoạch ban đầu**.
- Cặp duy nhất trong các nguồn đã ghim có `lineageGroup` khác nhau và đã kiểm chứng: **`classic.ditiansui` × `classic.sanming-tonghui` (卷五)**.
  Chồng lặp văn bản đo được giữa hai nguồn: 0,15% (2 cụm 10 chữ là thành ngữ phổ biến, ví dụ 「有病方為貴無傷不是奇」).
- `classic.qiongtong-baojian` là `unverified` nên **không bao giờ được tính là nguồn độc lập**.
- Đề nghị cho Task 10: cho tới khi controller xác nhận cặp `ditiansui` × `sanming-tonghui` thay thế cho 《子平真詮》, Bát Tự chỉ tạo bản ghi
  `partial`/`conflict`, không tạo `agree`. Nếu được xác nhận, `agree` chỉ hợp lệ khi đúng hai nguồn này cùng nói một điều.
- Lưu ý: 《滴天髓》 bàn về 用神/格局 ở mức khái quát, ít nói trực tiếp về 官/殺/財/食/傷/印 theo từng thập thần như 《三命通會》 卷五,
  nên số chủ đề nghề nghiệp đạt `agree` có thể rất ít.

## 4. 《穷通宝鉴》: có đủ bảng 12 tháng không?

Bản Wikisource không ở dạng bảng mà là văn xuôi theo từng can ngày → mùa (三春/三夏/三秋/三冬) → tháng (`'''正月甲木'''` …).
Kiểm tra trên file đã ghim:

- Đủ 12 tháng riêng: 甲木, 丙火, 庚金, 辛金, 壬水, 癸水; 乙木 đủ tới 十一月 (十二月 gộp trong đoạn 三冬).
- Gộp/thiếu: 丁火 (三秋 gộp 七/八/九月 trong một đoạn, 三冬 chỉ có 十一月 riêng); 戊土 (正二月 gộp, 十一二月 gộp);
  **己土 chỉ có 正月/二月/三月 riêng, 三夏/三秋/三冬 chỉ có đoạn theo mùa**. Đoạn 三冬己土 còn lẫn văn bản 「夏月之金…秋月之金…冬月之金」
  (phần 論金 tổng quát bị chép lẫn, không có tiêu đề `論金`).
- Không có thông tin tác giả, bản gốc hay nguồn: `{{header}}` để trống mọi trường.

Kết luận: dùng được để trích theo tháng cho phần lớn can ngày, nhưng **không phải bảng 12 tháng đầy đủ**; trích cho 己土 mùa hạ/thu/đông
chỉ ở mức mùa.

## 5. 《三命通會》: chọn quyển nào

Có hai bản trên Wikisource: `三命通會` (卷一–卷九, "缺卷十至卷十二", không nêu bản gốc) và `三命通會 (四庫全書本)` (卷01–卷12, đủ 12 quyển,
trang gốc chép 四庫提要, chú thích yêu cầu đối chiếu bản quét 四庫全書). **Chọn bản 四庫全書** vì đủ quyển và có bản gốc xác định.

Đã đọc (qua `action=raw`, không ghim) cả 12 quyển và liệt kê các mục `{{SK anchor|…}}`:

- **卷五** (đã ghim): 論古人立印食官財名義, 論正官, 論偏官, 官煞去㽞並官鬼互變雜論, 論正財, 論偏財, 偏正財合論, 論印綬, 論倒食,
  論雜氣, 附論墓運, 論傷官 (trong đó có đoạn 論食神), 論陽刃, 論建祿. Đây là quyển duy nhất có các mục chính về 官/殺/財/食神/傷官/印.
- Không ghim, ghi lại để tham khảo: 卷三 có 論正印 nhưng nằm trong loạt thần sát (祿馬, 貴人, 羊刃…); 卷十二 có 論官煞混雜 trong các bài
  phú (人鑑論, 元妙論…); 卷六 là các cách cục (財官雙美, 破官, 飛財…). Có thể ghim thêm nếu Task 10 cần.

## 6. Quyết định `lineageGroup`

Phương pháp đo chồng lặp: chuyển giản→phồn bằng `opencc-js` (`cn`→`tw`), gộp một số dị thể (煞/殺, 剋/克, 巳/己…), bỏ ký tự ngoài CJK,
đếm cụm 10 chữ trùng nhau. Đây là bằng chứng phụ; quyết định dựa trước hết vào thông tin trên chính trang.

| sourceId | lineageGroup | Lập luận |
|---|---|---|
| `classic.ziwei-doushu-quanshu` | `ziwei-doushu-quanshu` | Trang không nêu tác giả; 羅序 trong 卷一 nói sách là "希夷公紫微斗數集", ký "嘉靖庚戌" (1550). Đây là nguồn Tử Vi duy nhất đã ghim, nên nhóm của nó chính là nó. Thuộc hệ thống khác (ziwei), không bao giờ ghép cặp với nguồn Bát Tự. Không có nguồn Tử Vi thứ hai, nên **Tử Vi không thể đạt `agree`**. |
| `classic.ditiansui` | `ditiansui` | Header `author=劉基`; ghi chú: 《滴天髓輯要》 題「劉伯溫 著，（清）相國海昌陳之遴素庵氏輯」, có liên kết sang 《滴天髓闡微》 (任鐵樵). Chồng lặp với 《三命通會》 (cả 12 quyển): 0,15%; với 《穷通宝鉴》: 0%. Không phải bản chép lại của nguồn nào đã ghim. |
| `classic.sanming-tonghui` | `sanming-tonghui` | 四庫提要 trên trang gốc: 萬民英 (育吾山人) soạn; sách "采撮羣言" (tổng hợp nhiều nguồn trước) để giải thích 子平. Theo quy tắc, nó dùng chung nhóm với tác phẩm gốc mà nó chép lại; không nguồn gốc nào của nó được ghim, nên đặt nhóm riêng. Nếu sau này ghim 《淵海子平》, 《珞琭子》 hay sách tương tự thì phải xét lại và có thể gộp nhóm. 卷五 đã ghim: chồng lặp 0% với 《穷通宝鉴》 và với 《滴天髓》. |
| `classic.qiongtong-baojian` | `unverified` | Trang không có tác giả, bản gốc hay nguồn nào. Đo được: các mục tổng quát 五行总论 (84%), 论木 (69%), 论火 (84%), 论土 (58%), 论水 (70%) trùng với 《三命通會》 **卷一** (chưa ghim); đoạn 己土 trùng 17% (phần 論金 chép lẫn). Các mục theo can/tháng gần như không trùng (≤0,9%). Vì không xác minh được bản gốc, cũng không xác minh được quan hệ (truyền thống cho rằng sách do 余春台 biên từ 《欄江網》, nhưng trang không nêu), nên đánh dấu `unverified` — không bao giờ được tính là nguồn độc lập. |

## 7. Những gì không làm / còn mở

- Không ghim 《子平真詮》 (không có), ctext (bị cấm truy cập tự động), 《淵海子平》 (không có bản gốc, có thể cùng dòng với `sanming-tonghui`),
  《滴天髓闡微》, và các quyển khác của 《三命通會》.
- Văn bản Wikisource có thể khác bản gốc; ghim revid chỉ đảm bảo tái lập (spec §5, rủi ro đã chấp nhận).
- Chữ 卷一 phồn thể, 卷二/卷三 Tử Vi và 《穷通宝鉴》 giản thể: kiểm tra trích dẫn ở Task 3 phải chuẩn hóa giản→phồn như spec yêu cầu.
- Một số dị thể trong bản 四庫 (㐫, 㓙, 尅, 煞, 葢, 嵗…) không được `opencc-js` chuẩn hóa; trích dẫn từ `sanming-tonghui` nên chép đúng dị thể
  trong file ghim.
