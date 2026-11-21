# Khảo sát nguồn cho quy gán tình duyên (Phase 1b, 2026-11)

Trạng thái: **khảo sát, chưa ghim nguồn mới, chưa viết bản ghi, chưa sửa registry hay `src/`.**
Ngày thực hiện: 2026-11-21. Phạm vi: nguồn đã ghim trong `standards/vendor/classics/` (quyết định Q2 của chủ dự án: không ghim nguồn mới trong 1b).
Spec liên quan: `docs/superpowers/specs/2026-11-20-domain-framework-phase1-design.md` mục 6.10 và `docs/superpowers/specs/2026-11-21-relationship-attribution-design.md`.

## 0. Kết luận trước

1. **Sửa một nhận định của spec Phase 1 mục 6.10.** Spec ghi 《紫微斗數全書》 chỉ có hai đoạn về Phu Thê. Đó là kết quả của việc chỉ tìm chữ `夫妻`. Trong 卷二, cung Phu Thê có tên **`三妻妾`** (mục `===三妻妾===`, dòng 1345–1371, 25 dòng, mỗi dòng một sao hoặc tổ hợp sao). Nguồn Tử Vi có nhiều nội dung hơn spec nghĩ, nhưng phần lớn nằm trong vùng bị cấm (xem mục 2.2).
2. **Tử Vi:** một lineage (`ziwei-doushu-quanshu`), tối đa `single-source`. Phần dùng được ít và hẹp.
3. **Bát Tự:** hai lineage độc lập về nguyên tắc (`ditiansui`, `ziping-corpus`). Có một cặp ứng viên `agree`, nhưng đó mới là giả thuyết: chưa đo độc lập, chưa xác minh `妻宮` nghĩa là gì trong 《淵海子平》.
4. **Yield thực tế dự báo thấp.** Nguồn gốc là nội dung cổ thư về hôn nhân phần lớn nói về biến cố và đặc điểm người thứ ba. Kết quả có thể là catalog rỗng, như career 1.3.0.
5. **Khoảng trống mã:** matcher không có điều kiện giới tính, trong khi cả hai hệ cần nó (nam xem 妻/財, nữ xem 夫/官殺).

## 1. Cách khảo sát (có thể tái lập)

- Chỉ đọc file đã ghim, không gọi mạng. Số `revid` dưới đây là của file ghim.
- Tìm chuỗi: `夫妻`, `妻`, `妻宮`/`妻宫`, `夫宮`, `夫星`, `妻星`, `婚`, `配偶`. Quan trọng: tên cung có thể không chứa `夫妻` (xem `三妻妾`).
- Văn bản 卷二, 卷三 là chữ giản thể, 卷一 là chữ phồn thể. So khớp trích dẫn dùng chuẩn hóa giản→phồn như `assertAttributionCatalog`.
- Chưa làm: đo chồng lặp (LCS) giữa các đoạn Bát Tự ứng viên; chưa đọc hết 《淵海子平》 và 《三命通會》卷五 theo ngữ cảnh.

## 2. Tử Vi: 《紫微斗數全書》 (`ziwei-doushu-quanshu`)

### 2.1. Vị trí các đoạn liên quan

| Nơi | Revid, dòng | Nội dung |
|---|---|---|
| 卷二 `三妻妾` | 1963110, 1345–1371 | Mục Phu Thê chính thức: từng sao/tổ hợp sao ở cung này, cộng với "加羊陀火鈴空劫" |
| 卷二 | 1963110, 60 và 1229 | 天馬 ở 夫妻宮: 男為官女封贈 |
| 卷二 | 1963110, 244, 1084 | 破軍 "司夫妻"; 祿存 ở nữ mệnh: "夫妻分離永不諧" |
| 卷一 | 7913704, 266 | 太陽: 夫妻亦為強宮, 男可因妻得貴 |
| 卷一 | 7913704, 298, 311, 316, 352 | 天府, 貪狼, 巨門, 破軍 "在夫妻…" |
| 卷一 | 7913704, 390 | Bài ca 左輔/右弼 (chữ giản thể): 若在夫妻位, 主人定二婚 |
| 卷三 | 2268626, 79, 323, 382, 388, 391, 602 | Đoạn nữ mệnh: 看夫君, 旺夫益子, 同於夫宮, 妻宮 |

### 2.2. Vì sao phần lớn không dùng được

Dòng `三妻妾` chủ yếu nói về:

- **Biến cố hôn nhân:** 克妻, 克二三妻, 三度作新郎, 二婚, 生離, 死別. Đụng danh sách "không bao giờ nói: gặp người, cưới, chia tay" (spec Phase 1 mục 6.7) và yêu cầu không có kết luận sinh tử.
- **Ngoại hình và tuổi của người thứ ba:** 美容, 貌美, 妻宜年長, 夫宜長妻宜少.
- **Thời điểm kết hôn:** 遲娶, 早娶, 晚娶.
- **Tài chính:** 因妻得財, 因妻去產.

### 2.3. Phần có thể là ứng viên

Các cụm nói về chất lượng quan hệ, không phải biến cố: `諧老`, `內助`, `欠和`, `和氣`, `不和顺`. Ví dụ: 「天府同谐老」, 「天同…夫宜长妻宜少，加四杀欠和生离」 (câu sau chứa 生離 nên không dùng được nguyên câu).

**Chưa chắc qua được lint hay review.** "Cùng nhau đến già" (諧老) vẫn có thể bị đọc là kết luận về kết cục hôn nhân.

### 2.4. Ràng buộc kỹ thuật của nội dung

- Nhiều câu có điều kiện "加羊陀火鈴空劫" (cộng với một trong các sát tinh). Subject `ziwei-palace-stars` hiện yêu cầu mọi `starIds` cùng có mặt, nên điều kiện "một trong các sao" chưa biểu diễn được. Chỉ phần không điều kiện là khớp được.
- `三妻妾` được viết theo nam mệnh (妻). Nữ mệnh nằm rải rác ở 卷一, 卷二, 卷三. Một bản ghi lấy câu nam mệnh không được áp vào lá số nữ. Cần điều kiện giới tính.
- Chỉ một lineage, nên không thể `agree`.

## 3. Bát Tự

### 3.1. 《滴天髓·六親論》 (`ditiansui`, thiên 38, revid 844389)

- 「夫妻姻緣宿世來，喜神有意傍妻財。」 Chú: "大率依財看妻", 財 tương ứng 妻 (nam mệnh).
- Chú nêu: 「若財太洩，比肩透露，及身旺無財者，必非夫婦全美。」 Đây là mệnh đề về chất lượng quan hệ, không phải biến cố.
- Chú còn nói "財旺身強而富貴者，必多妻妾", nhưng đây là chủ đề tài chính và quan hệ ngoài hôn nhân, không dùng.
- Phụ thuộc vào 喜神/用神, dự án chưa mã hóa được.

### 3.2. 《淵海子平》 (`ziping-corpus`, revid 2593607)

- Dòng 906–908: `正財為妻`, `偏財為妾`; nữ mệnh `取官星為夫星`, `七殺是偏夫`.
- Dòng 746: 「男命見劫財多剋妻，女命見傷官多剋夫。」 Có từ 剋 (hại, khắc), nhạy cảm.
- Dòng 974 trở đi: mục `論妻妾`. Nhiều câu là phán đoán về người thứ ba (妻不正, 私通, 有疾) nên bị chặn.
- Dòng 2050, 2394, 2398, 2722, 3232, 3808 trở đi: có nhiều câu về `妻宮`/`妻星`. **Chưa xác minh `妻宮` có nghĩa là 日支 hay không.** Phải xác minh trước khi lập subject về "vị trí phối ngẫu".
- Dòng 1070 trở đi: mục nữ mệnh (`論婦人總訣`).

### 3.3. 《三命通會》卷五 (`ziping-corpus`)

14 lần xuất hiện chữ 妻, chủ yếu trong mục 論財 (妻財). Cùng lineage với 《淵海子平》, nên không ghép cặp `agree` với nó.

### 3.4. Loại khỏi khảo sát

《穷通宝鉴》 (nhiều chữ 妻 nhưng `unverified`): theo registry hiện tại không thể dùng để `agree` và không nên dùng cho `single-source` khi lineage chưa xác minh.

### 3.5. Cặp ứng viên `agree` (giả thuyết, chưa chứng minh)

`ditiansui` (thiên 38: 財太洩, 比肩透露 → 必非夫婦全美) × `yuanhai-ziping` (dòng 746: 男命見劫財多剋妻). Chung một ý: 劫財/比肩 nhiều và 財 yếu thì quan hệ vợ chồng không thuận.

Rủi ro đã thấy trước khi đo:

1. Câu 淵海 dùng `剋妻`, bị chặn bởi từ vựng cấm. Phải diễn đạt lại thành mệnh đề về quan hệ và sẽ phải qua review xem có còn đúng nguồn.
2. Điều kiện hai sách không giống nhau (滴天髓 nêu 財太洩 và 比肩透露; 淵海 nêu 劫財多). Giống bài học career: `attributionText` phải nêu cả hai điều kiện.
3. Độc lập chưa đo. Theo survey career vòng 2, trùng nội dung giữa 淵海 và các sách cùng kho có thể tập trung đúng ở các mục chủ đề, nên LCS toàn cục thấp không đủ kết luận.
4. Chỉ nam mệnh. Nữ mệnh cần cặp khác (傷官 → 剋夫), chưa khảo sát.

## 4. Hệ quả cho thiết kế

- Cần điều kiện giới tính trong matcher cho cả hai hệ.
- Cần danh sách từ cấm riêng cho tình duyên trong lint `attributionText` (spec 2026-11-21 mục 7).
- Bước đo độc lập và xác minh `妻宮` phải là việc đầu tiên của nhánh Bát Tự, trước khi viết bất kỳ bản ghi nào.
- Không có lý do để mong catalog Tử Vi hoặc Bát Tự đầy; thiết kế cho phép catalog rỗng khi phát hành (quyết định Q1).

## 5. Chưa làm hoặc chưa chứng minh được

- Chưa đọc hết ngữ cảnh các đoạn Bát Tự; chỉ đọc phần đầu mục 論妻妾 và thiên 38.
- Chưa đo LCS giữa `ditiansui` và `yuanhai-ziping` ở các đoạn này.
- Chưa xác minh `妻宮` trong 《淵海子平》.
- Chưa xác minh 卷三 (清朝 trong header, giản thể) có thể trích dẫn theo cách như 卷一 và 卷二.
- Các văn bản là bản chép cộng đồng trên Wikisource; ghim revid chỉ bảo đảm tái lập, không bảo đảm đúng bản gốc.
- Không dùng `linden-ziwei-doushu-skill/references/gongwei.md`: nguồn hiện đại trộn trường phái, đã bị loại ở spec career.
