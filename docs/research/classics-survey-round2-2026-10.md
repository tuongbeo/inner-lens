# Khảo sát nguồn cổ thư độc lập thứ hai cho Bát Tự career (vòng 2, 2026-10)

Trạng thái: **khảo sát và đề xuất, chờ duyệt.** Chưa pin nguồn, chưa viết record, chưa sửa registry hay `src/`.
Ngày thực hiện: 2026-10-07. Nối tiếp `docs/research/classics-survey-2026-10.md` (vòng 1) và
`docs/research/career-attribution-bazi-draft-2026-10.{md,yaml}` (staging). Gate nguồn: spec
`docs/superpowers/specs/2026-10-06-career-attribution-design.md` §4–§5 và `assertAttributionCatalog`
(`src/standards/attribution-catalog.ts`).

## 0. Kết luận trước

1. **Chỉ có một nguồn thứ hai dùng được, và nó chỉ mở được tối đa hai `agree`.** Dự báo thật: **0 đến 2 record `agree`** (Chính Quan và
   Thất Sát, cả hai ghép 《滴天髓》 × 《淵海子平》, cả hai chưa chắc qua blind review; Thất Sát rơi về `partial` nếu bị từ chối),
   **4 subject không nâng được** (Chính Tài, Thiên Tài, Thực Thần, Chính Ấn). Không phải zero, nhưng mức tăng nhỏ.
2. Lý do cấu trúc, đo được trên văn bản: 《三命通會》 (1550) là sách tổng hợp đã hấp thụ cả hai dòng trước nó (dòng Tống 《五行精紀》,
   dòng Tử Bình 《淵海子平》/《繼善篇》/《喜忌篇》/《三命指迷賦》). Mọi nguồn Tử Bình còn lại trên Wikisource đều chung kho văn
   với nó. Chỉ 《滴天髓》 thực sự độc lập (chồng lặp 0,0% với mọi ứng viên). Vì vậy một nguồn mới chỉ ghép được với `ditiansui`,
   mà 《滴天髓》 chỉ nói trực tiếp về Quan và Sát (và 富, đã bị loại khỏi career theo R14/R15). Đó là lý do chỉ hai subject có cặp.
3. **《子平真詮》 vẫn không có** trên Wikisource (kiểm lại hôm nay: 404, tiền tố rỗng).
4. Khuyến nghị: **A1** (pin đúng một nguồn, 《淵海子平》), kỳ vọng thấp và nói rõ như vậy. Danh sách quyết định cần bạn chốt ở §10.

## 1. Hiểu bài toán (để bạn sửa nếu sai)

- Mục tiêu: tìm nguồn Bát Tự thứ hai, có `lineageGroup` khác với nguồn đã ghim và **không phải bản chép lại/chú giải** của nguồn đó, để các
  attribution career đạt `agree` mà không đổi gate (≥2 `lineageGroup` khác nhau, không `unverified`).
- Phạm vi: chỉ career, chỉ Bát Tự, chỉ văn bản Hán có trang Wikisource với revision cố định. Tử Vi: không có nguồn thứ hai cho 《紫微斗數全書》
  trong các tiêu đề thử (xem §3), nên không có phần Tử Vi riêng. License ngoài phạm vi.
- Điều chỉnh so với yêu cầu: danh sách subject bạn nêu (Chính Quan, Thất Sát, Chính Tài, Thiên Tài, Thực Thần) khác với 5 record đang ở
  staging, vốn là Chính Quan, Thất Sát, **Chính Ấn**, Thiên Tài, Thực Thần (Chính Tài đã bị loại ở R14/R15). Tôi khảo sát **cả 6**.

## 2. Cách lấy và cách kiểm (có thể tái lập)

- Tất cả từ `zh.wikisource.org`. **Không dùng `api.php`.** Tiêu đề lấy bằng `index.php?title=Special:PrefixIndex&prefix=…&namespace=0` (HTML).
  Nội dung lấy bằng `index.php?title=<T>&action=raw`; revision cố định lấy bằng `wgCurRevisionId` trong trang xem, rồi tải lại
  `index.php?title=<T>&action=raw&oldid=<revid>` và ghi SHA-256 của chính bản raw đó.
- Tốc độ: một yêu cầu mỗi ≥20 giây, tuần tự. Gặp một lần HTTP 429 (thăm dò `李虛中命書`), thử lại sau khi chờ. User-Agent chung
  (`classics-survey/1.0 (research; no personal data)`), không có tên hay dữ liệu cá nhân trong request, header hay file.
- Chuẩn hóa: `opencc-js` `cn→tw` cho cả văn bản và quote, đúng như `assertAttributionCatalog` (so khớp substring **kể cả dấu câu**; dị thể
  như 煞/殺, 逹, 贍/瞻 không được opencc gộp). Mọi "FOUND" dưới đây là kết quả của phép `normalize(text).includes(normalize(quote))` này.
- Đo độc lập hai lớp: (a) chồng lặp toàn cục theo cụm 10 chữ (cách của vòng 1); (b) **theo từng đoạn**: chuỗi con chung dài nhất giữa quote
  và văn bản ghim, và các chuỗi chung ≥8 chữ giữa từng mục của 《三命通會》 卷五 và ứng viên. Lớp (b) cần thiết vì chồng lặp toàn cục
  thấp che mất việc sao chép đúng ở các mục career (xem §4.2).
- Mã đo nằm ngoài repo (scratch), không commit. Giới hạn: 《三命通會》 chỉ có 卷五 được ghim, nên mọi số đo với nó là so với 卷五.

## 3. Ứng viên

Mọi `revid` là revision hiện hành lúc tải (2026-10-07). URL dạng `oldid`; SHA-256 là của bản raw theo `oldid` (16 ký tự đầu).

| # | Ứng viên | Tác giả / niên đại (theo chính trang) | Trang cố định | Lineage đề xuất | Phủ 十神 career | Kết luận |
|---|---|---|---|---|---|---|
| 1 | 《子平真詮》 | Không xác định được (không có trang). Truyền thống: 沈孝瞻, Thanh (chưa kiểm chứng trên trang) | Không có. `子平真詮`, `命理約言`, `子平粹言`, `星平會海`, `欄江網`, `命理探原`, `子平管見` đều HTTP 404; tiền tố `子平真`, `命理約`, `四柱`, `八字`, `造化` rỗng | `unverified` | n/a | **Không có** |
| 2 | 《淵海子平》 | Header `author=楊淙`, `times=明`, kèm `{{No source}}`: không nêu bản gốc | [oldid 2593607](https://zh.wikisource.org/w/index.php?title=%E6%B7%B5%E6%B5%B7%E5%AD%90%E5%B9%B3&oldid=2593607), SHA `a4447be5d95eb073` | Họ Tử Bình chung với `sanming-tonghui` (xem §4) | Có mục 論正官, 論七殺, 論正財, 論偏財, 論食神, 論印綬, 論傷官, cộng các bài 賦/歌 (五行元理消息賦, 喜忌篇, 五言獨步…) chứa nhiều câu career | **Ứng viên duy nhất đáng pin** |
| 3 | 《神峰通考》 (+ trang `命理正宗`, 3,7 KB) | Dòng đầu trang: 「明 张楠 著」; `命理正宗` header `author=張神峯`, `times=明` | [oldid 1378606](https://zh.wikisource.org/w/index.php?title=%E7%A5%9E%E5%B3%B0%E9%80%9A%E8%80%83&oldid=1378606), SHA `c24b81c59991bcb7`; [命理正宗 oldid 833127](https://zh.wikisource.org/w/index.php?title=%E5%91%BD%E7%90%86%E6%AD%A3%E5%AE%97&oldid=833127), SHA `8a678de7849ee0bf` | Cùng họ (là chú giải 《喜忌篇》/《繼善篇》/《格解》) | Có, nhưng ở dạng chú giải xen mệnh tạo | Không thêm độc lập (xem §4) |
| 4 | 《五行精紀》 | Trang ghi 「宋-廖中」 | [oldid 10494296](https://zh.wikisource.org/w/index.php?title=%E4%BA%94%E8%A1%8C%E7%B2%BE%E7%B4%80&oldid=10494296), SHA `cfcbcf2f74f655a0` | Dòng Tống (祿命/納音), khác Tử Bình, nhưng 《三命通會》 chép lại nhiều đoạn | 論官神, 論食神, 論印綬 theo hệ **納音/年柱** | Không dùng: khác hệ phái và bị 《三命通會》 sao chép |
| 5 | 《三命指迷賦》 (四庫全書本) | 四庫提要: 「舊本題宋岳珂補注」, nghi là托名, "大抵專主子平" | [oldid 657361](https://zh.wikisource.org/w/index.php?title=%E4%B8%89%E5%91%BD%E6%8C%87%E8%BF%B7%E8%B3%A6_%28%E5%9B%9B%E5%BA%AB%E5%85%A8%E6%9B%B8%E6%9C%AC%29&oldid=657361), SHA `485fdfa84ef1b5d4`; [卷上 oldid 657357](https://zh.wikisource.org/w/index.php?title=%E4%B8%89%E5%91%BD%E6%8C%87%E8%BF%B7%E8%B3%A6_%28%E5%9B%9B%E5%BA%AB%E5%85%A8%E6%9B%B8%E6%9C%AC%29/%E5%8D%B7%E4%B8%8A&oldid=657357) | Họ Tử Bình/`sanming-tonghui`: 卷五 trích tên sách hai lần (「指迷賦云…」) | Mỏng (19 KB, một bài 賦) | Không dùng |
| 6 | 《玉照定真經》 (四庫全書本) | 四庫提要: 「舊本題晉郭璞撰張顒註」, 「蓋晚出依託」 | [oldid 626861](https://zh.wikisource.org/w/index.php?title=%E7%8E%89%E7%85%A7%E5%AE%9A%E7%9C%9F%E7%B6%93_%28%E5%9B%9B%E5%BA%AB%E5%85%A8%E6%9B%B8%E6%9C%AC%29&oldid=626861) | Không xác định được | Không có từ vựng 十神 (官星 0, 印綬 0, 納音 24 lần) | Loại: khác hệ |
| 7 | 《星命溯源》, 《星命總括》 (四庫全書本) | 溯源: 四庫提要 "不著編輯者名氏", nội dung 五星/果老; 總括: header 「遼 耶律純 撰」 | [溯源 oldid 631339](https://zh.wikisource.org/w/index.php?title=%E6%98%9F%E5%91%BD%E6%BA%AF%E6%BA%90_%28%E5%9B%9B%E5%BA%AB%E5%85%A8%E6%9B%B8%E6%9C%AC%29&oldid=631339), [總括 oldid 631349](https://zh.wikisource.org/w/index.php?title=%E6%98%9F%E5%91%BD%E7%B8%BD%E6%8B%AC_%28%E5%9B%9B%E5%BA%AB%E5%85%A8%E6%9B%B8%E6%9C%AC%29&oldid=631349) | n/a | 五星 (官星 là một vì sao, không phải 十神) | Loại: khác hệ |
| 8 | 《滴天髓闡微》 (任鐵樵 注) | Header `author=任鐵樵`, `times=清`, ghi chú 「另見《滴天髓》」 | Không cần revid (loại) | Cùng `ditiansui` | Chú giải của nguồn đã ghim; 2,43% cụm 10 chữ của nó là nguyên văn 《滴天髓》 | Loại: chú giải |

Đã xem nhưng chỉ để loại, không đọc sâu vì không có từ vựng 十神 (tìm chuỗi: 食神, 偏官, 正官, 印綬 đều 0): 《珞琭子賦註》
([oldid 626905](https://zh.wikisource.org/w/index.php?title=%E7%8F%9E%E7%90%AD%E5%AD%90%E8%B3%A6%E8%A8%BB_%28%E5%9B%9B%E5%BA%AB%E5%85%A8%E6%9B%B8%E6%9C%AC%29&oldid=626905), 曇瑩, Tống) và 《李虛中命書》
([oldid 1461779](https://zh.wikisource.org/w/index.php?title=%E6%9D%8E%E8%99%9B%E4%B8%AD%E5%91%BD%E6%9B%B8_%28%E5%9B%9B%E5%BA%AB%E5%85%A8%E6%9B%B8%E6%9C%AC%29&oldid=1461779)): chỉ đọc trang mục lục/提要, chưa tải các quyển.
Trang `窮通寶鑑` phân giải về cùng revision 2294674 với `穷通宝鉴` đã ghim: **không phải nguồn thứ hai**, và vẫn `unverified`. 《三命通會》 bản không
phải 四庫 cùng tác giả (萬民英), không độc lập với nguồn đã ghim.

Tử Vi: trong các tiêu đề thử không có nguồn thứ hai cho 《紫微斗數全書》; Tử Vi vẫn không thể đạt `agree`. Không đề xuất gì thêm.

## 4. Độc lập: bằng chứng

### 4.1 Chồng lặp toàn cục (cụm 10 chữ, % cụm của **hàng** nằm trong **cột**)

| | 淵海 | 神峰 | 五行精紀 | 指迷 | 三命 卷五 | 滴天髓 |
|---|---|---|---|---|---|---|
| 淵海子平 | - | 11,0 | 0,3 | 0,1 | 1,0 | 0,0 |
| 神峰通考 | 4,0 | - | 0,0 | 0,0 | 0,4 | 0,0 |
| 五行精紀 | 0,1 | 0,0 | - | 0,1 | 0,5 | 0,0 |
| 三命指迷賦 | 0,2 | 0,1 | 0,5 | - | 0,3 | 0,0 |
| 三命通會 卷五 | 1,2 | 1,3 | 2,2 | 0,1 | - | 0,0 |

Mọi số đều thấp. **Con số này không đủ để kết luận độc lập**, vì phần chồng lặp tập trung đúng ở các mục career (§4.2).
《滴天髓》 là cột duy nhất bằng 0 với mọi ứng viên.

### 4.2 Theo từng mục của 《三命通會》 卷五 (% cụm 8 chữ của mục nằm trong ứng viên)

| Mục 卷五 | 淵海子平 | 神峰通考 | 五行精紀 | 指迷賦 |
|---|---|---|---|---|
| 論正官 | 0,3 | 0,3 | **7,6** | 0,1 |
| 論偏官 | 2,1 | 3,9 | 2,6 | 0,0 |
| 論正財 | 2,9 | 2,4 | 0,0 | 0,0 |
| 論偏財 | 2,1 | 2,0 | **7,1** | 0,0 |
| 論印綬 | 3,7 | 2,5 | 0,4 | 0,1 |
| 論傷官 (kèm 論食神) | 2,1 | 1,8 | 3,6 | 0,0 |

### 4.3 Chuỗi sao chép tìm thấy (các điểm quyết định lineage)

- **食神: sao chép nguyên câu từ 《五行精紀》 sang 《三命通會》.** `食神者，十干福禄之会，君子得之显达，丰瞻、小人得之周旋给足，在福聚之地，则官崇禄厚，
  在祸聚之地，则职卑命薄` (《五行精紀》 論食神) trùng 28 chữ liên tục với 《三命通會》 論食神 (khác duy nhất 瞻/贍), đúng câu đang là quote nguồn của
  record `career-eating-god-stem`. Ghép hai nguồn này cho `agree` sẽ là agree giả.
- **食神: 《淵海子平》 và 《神峰通考》 cùng câu với 《三命通會》.** `肌體肥大優遊自足有子息有` (12 chữ) trùng giữa 淵海 và 三命; 淵海 và 神峰 trùng 17 chữ
  (`量寬洪肌體肥大優遊自足有子息有壽考`).
- **Chính Ấn: một bài 古歌/詩訣 có mặt ở cả ba.** `月逢印綬喜官星，運入官鄉福必清` có trong 淵海子平, 神峰通考 và 三命通會 卷五 (cùng chuỗi ≥14 chữ).
- **Thất Sát: câu 兵權 thuộc kho chung.** 「陽刃偏官有制，膺職掌於兵權」 nằm trong 《淵海子平》 (bài 五行元理消息賦, không ghi nguồn), trong 《三命通會》 論陽刃
  (dẫn 「千里馬云」) và được 《神峰通考》 dẫn 「《千里馬》曰」 (dị bản 「羊刃偏官有制，應職掌於兵權」). Nguồn gốc là 《千里馬》, chưa có trang.
- **Kho văn chung.** 《神峰通考》 trích 《喜忌篇》 19 lần, 《继善篇》 12 lần, 《格解》 36 lần, 《渊源》 10 lần, 《定真篇》 3 lần; 《淵海子平》 có mục
  《喜忌篇》, 《继善篇》, 《造微论》, 《万金赋》, 《渊源集说》; 《三命通會》 卷五 trích 《繼善篇》 5 lần, 「指迷賦云」 2 lần, 「徐子平識破此理」.
  Ba sách là các tuyển tập của cùng một kho 賦/歌/詩訣.
- **《神峰通考》 là chú giải**: các câu mang tên 「楠曰」/「補曰」 bình luận các câu 《喜忌篇》/《繼善篇》/《格解》 mà 《三命通會》 cũng trích. Trang không cho biết
  「補曰」 do ai viết. Theo quy tắc của bạn (không phải chú giải của nguồn đã pin) và "không xác định thì `unverified`", tôi không tính nó là độc lập.

### 4.4 Đề xuất `lineageGroup` (chưa ghi vào registry)

| Nguồn | Đề xuất | Căn cứ |
|---|---|---|
| `classic.ditiansui` | giữ `ditiansui` | 0,0% với mọi ứng viên; không trích kho 賦 chung |
| `classic.sanming-tonghui` | **gộp vào họ chung, ví dụ `ziping-corpus`** | vòng 1 đã dự báo "nếu ghim 《淵海子平》 … có thể gộp nhóm"; §4.3 xác nhận |
| 《淵海子平》 (nếu pin) | `ziping-corpus` | cùng kho 賦/詩訣, câu trùng ở 食神/印綬 |
| 《神峰通考》, 《三命指迷賦》 | `ziping-corpus` (không pin) | như trên |
| 《五行精紀》 | không pin | khác hệ (官 = 納音克, xem §5), và 《三命通會》 chép lại |

Hệ quả với gate hiện có (không sửa gate): các nguồn cùng `ziping-corpus` **không thể ghép với nhau** trong một record `agree`; chỉ ghép được với `ditiansui`.
Cách đọc lỏng hơn (cho 淵海/神峰/指迷 `lineageGroup` riêng, độc lập "theo từng đoạn") không có bằng chứng: 《三命通會》 nêu tên 《繼善篇》 và 《指迷賦》
làm nguồn, nên không chứng minh được việc không chép lại ở các đoạn khác. Tôi không đề xuất cách đó.

## 5. Kiểm từng subject

Cách tìm: với mỗi subject, tôi đọc các mục 論X của ứng viên **và** quét toàn văn (kể cả các bài 賦/歌) tìm câu có tên Thập Thần cùng từ chỉ chức vị/quý/quyền/thương mại,
vì phần lớn câu career của 《淵海子平》 nằm trong các bài 賦 chứ không phải mục 論X.

Nhãn: **khớp** / **cùng chủ đề nhưng khác nghĩa** / **mâu thuẫn** / **không có**. "Đối tác" là nguồn thuộc họ khác mà record dự định ghép.
Mọi quote dưới đây đã được kiểm FOUND bằng phép so khớp ở §2, trên đúng revision nêu. Cột "LCS 三命" là chuỗi chung dài nhất (chữ) với 《三命通會》 卷五.

### 5.1 Chính Quan (`career-direct-officer-stem`)

Đối tác `ditiansui`: 「官星清而身旺者必貴」 (滴天髓/41@844408); thiên 21@844371 định nghĩa 清 cho 正官格: 「身旺有財，身弱有印，並無傷官七煞」.

| Nguồn | Quote, locator | LCS 三命 | Nhãn |
|---|---|---|---|
| 淵海子平@2593607, `==正官论==` | 「大率官星须得印綬、身旺则发；若无伤官破印，身不弱者便为贵命。」 | 4 | **khớp** ở lõi (官星 + 身旺 → 貴); điều kiện phụ khác (印綬, không 傷官破印, so với 清) |
| 淵海子平@2593607, `==五行元理消息赋==` | 「正官正印无伤，出仕牧于庶士。」 | 4 | **khớp** (官 + 印 không bị thương → ra làm quan); là câu 賦 thuộc kho chung, nhưng không có trong 三命 卷五 |
| 神峰通考@1378606, `正官格` (楠曰) | 「或曰：有官有印，盖言人命中有官星印绶双全者，…，则官生印，印生身，其人必是廊庙栋梁之大材。」 | 6 | **khớp** về ý, nhưng là chú giải câu 《繼善篇》 mà 三命 cũng trích → không tính |
| 三命指迷賦@657361 | 「官印全則乘使者之車」 | 2 | **khớp** về ý, cùng họ → không tính |
| 五行精紀@10494296, 論官神 | 「术者多以甲见辛之类为官，盖以克我者为官，会不知其五行克纳音者为真官」 | 6 | **cùng chủ đề nhưng khác nghĩa**: định nghĩa 官 theo 納音, khác hệ Tử Bình |

### 5.2 Thất Sát (`career-seven-killings-stem`)

Đối tác `ditiansui`: 「職掌兵權豸冠客，刃殺神清氣勢特。」 (滴天髓/40@844391).

| Nguồn | Quote, locator | LCS 三命 | Nhãn |
|---|---|---|---|
| 淵海子平@2593607, `==五行元理消息赋==` | 「阳刃偏官有制，膺职掌于兵权。」 | **10** | **khớp** (Nhận + Sát/Thiên Quan → chức nắm binh quyền). LCS với `ditiansui` chỉ 2, nên cặp `ditiansui` × 淵海 không chép nhau. Nhưng câu này **có trong 《三命通會》 論陽刃** (「千里馬云陽刄偏官有制膺職掌於兵權」), và 《神峰通考》 cũng dẫn 「《千里馬》曰」: cặp 淵海 × 三命 **không** độc lập |
| 淵海子平, cùng bài 賦 | 「劫财阳刃有官杀，臺阁之臣。」, 「身旺有杀行印綬，权断之官。」 | 4 | khớp một phần (Nhận + Quan/Sát → chức cao), dư thừa so với câu trên |
| 淵海子平, `==论七杀==` | 「制伏得位，运复经行制伏之乡，此大贵之命也。」 | 4 | **cùng chủ đề nhưng khác nghĩa**: cùng hướng quý, điều kiện 制伏, không có 兵權 |
| 神峰通考 (補曰) | 「又补曰：食神制杀，化鬼为官，因宜权贵。」 | 4 | cùng chủ đề nhưng khác nghĩa; người 補曰 không xác định |
| 三命指迷賦 | 「金殺夾貴兮有兵有權」 | 2 | **cùng chủ đề nhưng khác nghĩa**: 夾貴 là một cách cục, không phải Thất Sát lộ can |

Dự báo: **ứng viên `agree` thứ hai**, cặp `ditiansui` × 淵海子平. Rủi ro đã biết (không làm tròn): (1) điều kiện khác nhau: 《滴天髓》 đòi 神清氣勢特, 淵海 đòi 有制; đúng điểm
reviewer mù C, D chặn ở vòng 1, nên `attributionText` phải nêu cả hai điều kiện thay vì gộp; (2) "刃殺 → 兵權" là một mô-típ cũ hơn cả hai sách (三命 dẫn 《千里馬》), nên sự trùng
khớp có thể là cùng một ý cũ chứ không phải hai quan sát độc lập; không có chuỗi chép lại (LCS 2), nhưng đây là điểm blind review có thể nêu; (3) subject chỉ là "Thất Sát lộ can",
không mã hóa được Dương Nhận, như vòng 1 đã ghi.

### 5.3 Chính Tài (đã loại ở R14/R15)

| Nguồn | Quote | Nhãn |
|---|---|---|
| ditiansui (đối tác) | 「何知其人富，財氣通門戶」 | **khớp** với 淵海 về 富 |
| 淵海子平, `==论正财==` | 「财多生官，要须身健。」, 「凡人命带财下生，须出富豪」 | **khớp** về 富 và 財生官 |
| 五行精紀 | 「财会刑，商贾因妻富出倫」 | cùng chủ đề nhưng khác nghĩa |

Kết quả khớp về **富**, mà R14/R15 đã loại khỏi career (富 là giàu, không phải nghề). Không phục hồi nếu bạn không đổi quyết định đó (câu hỏi Q4).
《滴天髓》 cũng không tách Chính Tài và Thiên Tài.

### 5.4 Thiên Tài (`career-indirect-wealth-stem`, quy gán 商賈)

| Nguồn | Quote | Nhãn |
|---|---|---|
| 淵海子平, `论偏财》` | 「财丰亦能官旺，何以言之？盖，财盛自生官矣，但为人有情而多诈。」 | **cùng chủ đề nhưng khác nghĩa** (財 sinh 官, không phải 商賈) |
| 五行精紀 | 「古诗去：财会刑，商贾因妻富出倫」 (nói 妻財, tức Chính Tài) | **cùng chủ đề nhưng khác nghĩa** |
| 淵海子平, `==杂论口诀==` | 「路伎商贾，须观落地之财。」 (財 nói chung) và (mục `先看月令，次看淺深`) 「財祿生馬，經商之客」 | **cùng chủ đề nhưng khác nghĩa**: chủ ngữ là 財/財祿, không phải 偏財 + thân vượng |
| 神峰, 指迷, ditiansui | tìm chuỗi `商賈` (sau chuẩn hóa): 0 lần | **không có** |

Phần 偏財 của 淵海 (「偏财好出、亦不惧藏」, 「只恐兄弟姊妹有夺之」, 「且恐身势无力」) trùng nội dung các counterCheck đã lấy từ 《三命通會》: **cùng kho**, không tính.

### 5.5 Thực Thần (`career-eating-god-stem`)

| Nguồn | Quote | LCS 三命 | Nhãn |
|---|---|---|---|
| 五行精紀, 論食神 | 「食神者，十干福禄之会，君子得之显达，丰瞻、小人得之周旋给足，…，则职卑命薄」 | **28** | **khớp** nguyên văn, **nhưng là nguồn của chính câu 《三命通會》** → không độc lập |
| 淵海子平, `==论食神==` | 「命中带此者，主人财厚食丰、腹量宽洪、肌体肥大、优游自足、有子息、有寿考。」 | **12** | **khớp** về ý (財厚食豐), cùng kho với 三命 → không tính |
| 淵海子平, `==心镜歌==` | 「欲知人命主有权，食神旺必全。」 | 3 | khớp về ý (食神旺 → 有權), không chép từ 三命; nhưng không có đối tác độc lập (《滴天髓》 không nói) |
| 神峰 | 「又补曰：食神制杀，化鬼为官，因宜权贵。」 | 4 | cùng chủ đề nhưng khác nghĩa |
| ditiansui | 無 nhận định career về 食神 (vòng 1) | | **không có** |

### 5.6 Chính Ấn (`career-direct-resource-stem`)

| Nguồn | Quote | LCS 三命 | Nhãn |
|---|---|---|---|
| 三命指迷賦 | 「得印綬者可論為官多破官者宜求避位」 | 3 | **khớp** về ý với 「為官多為正官…皆掌印信」 (三命), nhưng 三命 trích tên 指迷賦 → độc lập chưa chứng minh |
| 淵海子平, 論印綬 | 「《诗诀》印綬无亏享福田，为官承荫有田园；家膺宣敕盈财穀，…」 | 6 | khớp về ý, cùng kho → không tính |
| 淵海子平, `==五言独步==` | 「时上胞胎格，月逢印綬通；杀官行运助，职位至三公。」 | 4 | khớp về ý (印綬 + 殺官 → 職位至三公), không chép từ 三命; nhưng không có đối tác độc lập |
| 五行精紀 | 「若月日时在四贵、华盖之上，遇正印者，主大贵。」 | 3 | cùng chủ đề nhưng khác nghĩa (theo vị trí 四貴/華蓋, hệ Tống) |
| ditiansui | không có câu gán nghề cho Ấn | | **không có** |

Vòng 1 còn ghi: 《三命通會》 xét 印綬 nói chung (cả 正印 và 偏印), nên subject "Chính Ấn lộ can" vốn hẹp hơn đoạn dẫn; nguồn mới không giải quyết điểm này.

## 6. Dự báo thật

| Subject | Kết quả dự báo | Vì sao |
|---|---|---|
| Chính Quan | **`agree` (ứng viên duy nhất)**, ghép `ditiansui` × 淵海子平 | khớp ở lõi; vẫn có thể bị blind review yêu cầu sửa vì điều kiện phụ khác nhau (清 / 印綬 / 無傷官) |
| Thất Sát | **`agree` (ứng viên thứ hai)**, ghép `ditiansui` × 淵海子平; rơi về `partial` nếu bị từ chối | cùng 刃 + 殺 → 兵權; điều kiện khác (神清 / 有制) và có thể là mô-típ cũ chung |
| Chính Tài | không có record | 富 ngoài career (R14/R15) |
| Thiên Tài | vẫn **một nguồn** | 商賈 chỉ ở 《三命通會》 |
| Thực Thần | vẫn **một nguồn** | nguồn mới hoặc là nguồn của câu 三命 (五行精紀), hoặc cùng kho (淵海) |
| Chính Ấn | vẫn **một nguồn** | đối tác độc lập duy nhất (《滴天髓》) không nói; các nguồn còn lại cùng kho |

**Tổng: `agree` 0 đến 2 (tối đa 2: Chính Quan, Thất Sát), không nâng được 4.** Tôi không làm tròn lên: cả hai là "có thể", chưa phải "chắc". Nếu blind review
vẫn từ chối, kết quả là 0 `agree` (Thất Sát rơi về `partial`), và các record staging vẫn nằm nguyên ở staging. Kỳ vọng thực tế của tôi: 1, không phải 2.

Điều này có nghĩa: **hướng "tìm thêm nguồn trên Wikisource" đã hết dư địa với mục tiêu "nhiều `agree` cho career".** Những hướng còn lại:

1. **Nguồn Thanh thật sự độc lập** (《子平真詮》): chỉ lấy được nếu bạn nới ràng buộc "Wikisource + revid" (xem Q3). Tôi không biết nó có độc lập với kho Tử Bình hay không, vì chưa có văn bản để đo; ghi `unverified` cho tới khi đo.
2. **Giá trị concordance `single-source`** (chọn 2 ở đầu file staging): không nới gate `agree`, nhưng đổi tầng hiển thị khi chạy, nên cần bạn quyết (Q5).
3. **Thu hẹp mục tiêu** về các mệnh đề mà 《滴天髓》 thật sự nói (Quan, Sát, 清濁 của 格局), thay vì phủ 8 Thập Thần.

## 7. Phương án

### A1: pin một nguồn, 《淵海子平》 (khuyến nghị)

Pin 1 trang; đăng ký `ziping-corpus` (gộp lineage của `sanming-tonghui`); soạn lại Chính Quan và Thất Sát (cả hai thử `agree`, ghép `ditiansui` × 淵海); blind review ×2.

| | |
|---|---|
| Strengths | Một trang, chi phí nhỏ; đủ để thử hai record có cặp độc lập; không đụng gate; làm rõ họ lineage bằng chứng đo được |
| Weaknesses | Kỳ vọng 0 đến 2 `agree` (thực tế ~1); 淵海子平 có `{{No source}}`, bản chép Wikisource không rõ gốc; text giản thể |
| Opportunities | Có sẵn một nguồn Tử Bình thứ hai cho `partial`/`conflict` ở mục "các nguồn khác nhau ở điểm này"; nền để thêm 《子平真詮》 sau |
| Threats | Blind review từ chối lần nữa (cả hai record từng bị `revise`); mô-típ "刃殺 → 兵權" bị coi là không độc lập; trang bị sửa trên Wikisource (revid đổi) |

### A2: A1 + 《五行精紀》 + 《三命指迷賦》

| | |
|---|---|
| Strengths | Phủ rộng hơn, có thêm câu tên 官/食神/印綬 |
| Weaknesses | Theo §4–§5: 五行精紀 khác hệ (官 = 納音克) và bị 三命 sao chép; 指迷賦 bị 三命 trích; **không thêm `agree` nào**; thêm 3 nguồn phải gộp lineage; tăng khối lượng review |
| Opportunities | Có thể phục vụ `partial` về hệ phái khác |
| Threats | Dễ tạo `agree` giả (vd. 食神) nếu ai đó cho chúng `lineageGroup` riêng; chi phí review tăng trong khi lợi ích bằng 0 |

### A3: không thêm nguồn, chỉ chốt Chính Quan bằng nguồn đã ghim

Dùng lại `ditiansui` × `sanming-tonghui` cho Chính Quan, soạn lại theo phản hồi của reviewer C, D.

| | |
|---|---|
| Strengths | Không pin thêm; không đổi lineage |
| Weaknesses | Hai reviewer mù đã kết luận `revise` với cặp này; không có lý do để lần này khác nếu không có nguồn thứ ba; vẫn là `partial` |
| Opportunities | Nhanh |
| Threats | Lặp lại vòng review không có thông tin mới |

### Risk và Mitigation (A1)

| Rủi ro | Mitigation |
|---|---|
| Revid đổi giữa khảo sát và pin | Sau khi pin, so `manifest.json.revid == 2593607` và SHA-256 `a4447be5d95eb073…`; khác thì dừng và đo lại §5 trên bản mới |
| `agree` giả do chung kho hoặc mô-típ cũ | Gộp lineage (Q1); khi soạn, kiểm LCS giữa mỗi quote và văn bản của nguồn đối tác (<8 chữ); nêu rõ trong `attributionText` điều kiện khác nhau của hai sách; reviewer được hỏi riêng về "cùng mô-típ cũ" |
| Quote lệch dấu câu (淵海 có dấu, 三命 không) | Chép quote từ file ghim; `check:attributions` bắt lỗi |
| Reviewer AI đồng thuận sai | Giữ review mù ×2 như vòng 1; giữ nhãn `ai-automated-review-no-human-expert` |
| Kỳ vọng sai ("đã có nguồn thứ hai") | Báo cáo và docs nêu: số `agree` tối đa 2, thực tế kỳ vọng ~1 |

## 8. Khuyến nghị

**A1, với kỳ vọng được ghi rõ là 0 đến 2 `agree` (thực tế khoảng 1).** Lý do: là phương án duy nhất có bằng chứng đo được cho một cặp độc lập (`ditiansui` × 淵海子平) trên hai
subject (Chính Quan, Thất Sát), chi phí nhỏ (1 trang), và không đòi sửa gate. A2 không tăng `agree`. A3 lặp lại một cặp đã bị từ chối hai lần mà không thêm thông tin. Song song, cần bạn chọn
hướng cho phần còn lại (Q3, Q5), vì A1 không giải quyết được mục tiêu "career có nội dung luận giải".

## 9. Triển khai sau khi duyệt (A1): bước và test plan

| # | Bước | Kiểm |
|---|---|---|
| 1 | Chốt Q1 (tên nhóm) và Q2 (Thất Sát: thử `agree` hay `partial`) | bạn xác nhận |
| 2 | Pin: `npm run pin:classic -- 淵海子平 yuanhai-ziping standards/vendor/classics` (nếu API trả 429, dùng cùng `pinClassicPage` với fetch thay thế như vòng 1, ghi cách lấy vào README vendor) | `manifest.json`: `revid` = 2593607, `sha256` = `a4447be5d95eb073…` (hoặc dừng) |
| 3 | Đăng ký `classic.yuanhai-ziping` trong `standards/sources/source-register.yaml` (`role: classical-text`, `author`, `era`, `edition` ghi `{{No source}}`, `lineageGroup` theo Q1, `pinnedFiles` + SHA-256); nếu Q1 = gộp, đổi `lineageGroup` của `classic.sanming-tonghui` | `test/standards/source-register.test.ts` (chạy `verifyPinnedSource`) |
| 4 | Soạn Chính Quan (2 nguồn: `ditiansui`, `yuanhai-ziping`) và Thất Sát trong file staging, `reviews: []` | `assertAttributionCatalog` bằng bộ test của `test/standards/attribution-catalog.test.ts` (quote là substring, distinct lineage, lint văn phong) |
| 5 | Blind review AI ×2: agent mới, ngữ cảnh mới, chỉ nhận (câu Hán, `attributionText`), như vòng 1 | cả hai approve không sửa |
| 6 | Chuyển record đã duyệt vào `standards/registry/attributions/bazi-career.yaml` (kèm `ReviewRecord` `ai-automated-review-no-human-expert`); bản chưa duyệt ở lại staging | |
| 7 | `npm run generate:attributions`, rồi `npm run check:attributions` | catalog sinh ra khớp registry |
| 8 | Full suite: `npm test` (`test:worker` + `test:site`), `npm run check:omds`, `npm run check:runtime-manifest`, `npm run check:compatibility`, `npm run check:plugin`, `npm run typecheck:ui`, `npm run typecheck:contracts` | tất cả xanh; nếu manifest đổi thì tăng version plugin theo quy trình vòng 1 |
| 9 | Cập nhật `docs/research/career-attribution-bazi-draft-2026-10.md`, vendor `README.md` (số trang, lineage), và ghi rõ trong báo cáo vận hành số `agree` thực tế | rà soát |

Test bắt buộc thêm cho bước 4 (nếu bạn đồng ý, ở giai đoạn triển khai, không phải giai đoạn này): một test khẳng định hai nguồn cùng `ziping-corpus` không thể ghép trong một record `agree` (gate hiện có đã bắt; test để khóa hành vi).

## 10. Quyết định cần bạn chốt

1. **Q1, lineage:** gộp `classic.sanming-tonghui` vào một họ chung với 《淵海子平》 (đề xuất tên `ziping-corpus`), hay giữ hai `lineageGroup` riêng và chấp nhận rủi ro `agree` giả? Đề xuất: gộp.
2. **Q2, Thất Sát:** thử `agree` bằng câu 「陽刃偏官有制，膺職掌於兵權」 × 「刃殺神清氣勢特」 (đề xuất, claim hẹp: "Nhận đi cùng Sát được gán với chức nắm binh quyền", nêu cả hai điều kiện), hay để `partial` ngay từ đầu để tránh vòng review thứ ba?
3. **Q3, 《子平真詮》:** có cho phép nguồn ngoài Wikisource (ví dụ bản quét/văn bản do bạn cung cấp với SHA-256 cố định, hoặc ctext nếu có kênh truy cập chính thức, vì vòng 1 ghi trang ctext chặn truy cập tự động) cho **riêng** nguồn này không? Nếu không, hướng "thêm nguồn" dừng ở A1.
4. **Q4, 富 và R14/R15:** giữ quyết định loại Chính Tài và Thương Quan vì 富 không phải nghề nghiệp, hay mở lại với nhãn "sinh kế"? (Cặp `ditiansui` × 淵海子平 đã khớp về 富, nên có thể đạt `agree` nếu mở lại; chưa chạy blind review.)
5. **Q5, giá trị `single-source`:** thêm concordance `single-source` (đổi schema và tầng hiển thị) để các record một nguồn (Thiên Tài, Thực Thần, Chính Ấn) được phép hiển thị có nhãn, hay giữ chúng ở staging?
6. **Q6, chấp nhận kỳ vọng:** chấp nhận A1 với kết quả có thể là 0 `agree`, hay muốn dừng ở khảo sát này?

## Phụ lục: những gì chưa làm hoặc chưa chứng minh được

- 《三命通會》 chỉ ghim 卷五; chồng lặp với các quyển khác chưa đo, nên mọi số §4 là so với 卷五.
- Văn bản Wikisource là bản chép cộng đồng; ghim `oldid` đảm bảo tái lập, không đảm bảo đúng bản gốc (rủi ro đã chấp nhận ở spec §5). 《淵海子平》 và 《神峰通考》 không nêu bản gốc.
- Niên đại và tác giả ở §3 lấy từ chính trang (header, 四庫提要); những gì chỉ là truyền thống được đánh dấu "chưa kiểm chứng trên trang". Tôi không kiểm chứng ngoài trang.
- 《李虛中命書》 và 《珞琭子賦註》: chỉ đọc 提要 và trang mục lục (tìm chuỗi 十神 = 0), chưa tải các quyển.
- Không dùng `api.php`; không dùng ctext; không dùng bản dịch, blog hay tóm tắt AI làm nguồn.
