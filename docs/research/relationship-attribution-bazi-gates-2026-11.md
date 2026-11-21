# Hai cổng nghiên cứu Bát Tự cho quy gán tình duyên (2026-11)

Tài liệu này thực hiện mục 7.3 của spec `docs/superpowers/specs/2026-11-21-relationship-attribution-design.md`: trước khi viết bất kỳ bản ghi Bát Tự nào, phải (1) xác minh nghĩa của `妻宮` trong 《淵海子平》 và (2) đo độc lập các cặp nguồn ứng viên. Khảo sát gốc: `docs/research/relationship-attribution-survey-2026-11.md` mục 3.

Chỉ dùng văn bản đã ghim trong `standards/vendor/classics` (`classic.ditiansui`, `classic.yuanhai-ziping`, `classic.sanming-tonghui` 卷五). Mọi trích dẫn chữ Hán dưới đây là nguyên văn file ghim (淵海 là bản giản thể, giữ nguyên). Số dòng của 淵海 là số dòng trong `yuanhai-ziping/2593607/淵海子平.txt`; số dòng 滴天髓 là số dòng trong file thiên tương ứng. Không bổ sung gì từ trí nhớ về truyền thống.

## 1. Cổng 1: nghĩa của `妻宮` trong 《淵海子平》

### 1.1. Cách tìm

`grep -n "妻宮\|妻宫"` trên toàn bộ file ghim của ba nguồn. Kết quả: 7 lần, đều ở 《淵海子平》 (dòng 2050, 2394, 2398, 2722, 3232, 3808, 4493). 《滴天髓》 và 《三命通會》卷五 không có `妻宮`, `妻位`, `日支` lần nào. Mục chứa mỗi dòng được xác định bằng tiêu đề `==…==` gần nhất phía trên.

### 1.2. Định nghĩa trong sách (không dùng chữ `妻宮`)

Sách có gán trụ ngày/chi ngày cho vợ ở ba chỗ, nhưng không chỗ nào dùng chữ `妻宮`:

- Dòng 912 (`==六亲总篇==`): 「年为祖上，月为父母伯叔兄弟门户，日为妻妾己身。」 Nói về cả trụ ngày (日), không tách can/chi.
- Dòng 1690 (`==看命入式==`): 「日干为己身，日支为妻妾，则知妻妾之贤淑。」 Tách rõ: can ngày là bản thân, chi ngày là vợ.
- Dòng 2384 (`==妖祥赋==`): 「日干己兮支妻。」 Nằm trong chuỗi 「年干父兮支母。」「日干己兮支妻。」「月干兄兮支弟。」「时支女兮干儿。」 (dòng 2382–2388).

### 1.3. Từng lần xuất hiện

| Dòng | Mục | Nguyên văn | Ngữ cảnh | `妻宮` = 日支? |
|---|---|---|---|---|
| 2050 | `==论兴亡==` | 「乙亥庚申并己巳，生下财官并无有；妻宫子女带虚花，东西南北是身家。」 | Thuộc một chuỗi liệt kê trụ ngày: dòng 2036 「日如乙巳、戊辰、庚午、辛未，日干带之…」, dòng 2040 「俱是坐下财官」, dòng 2042 「日主逢之命不轻」. `妻宫` đi cùng `子女`, câu không định nghĩa nó. | **Không xác định được** từ chính đoạn. Ngữ cảnh (trụ ngày, 坐下) phù hợp với 日支 nhưng văn bản không nói ra. |
| 2394 | `==妖祥赋==` | 「马入妻宫，必得能家之妇。」 | Cùng bài 赋, 10 dòng sau 「日干己兮支妻。」 (2384). Câu tiếp theo (2396) 「杀临子位，必招悖逆之儿。」 dùng `子位` đối với `妻宫`, khớp với chuỗi 「时支女兮干儿」. | **Có, theo ngữ cảnh của chính bài 赋**: bài này vừa gán 支 (của trụ ngày) cho 妻 rồi dùng `妻宫` đối với `子位`. Văn bản không viết lại "妻宫者日支也", nên đây là suy từ ngữ cảnh liền kề, không phải định nghĩa tường minh. |
| 2398 | `==妖祥赋==` | 「禄入妻宫，食妻之禄。」 | Như trên; câu tiếp (2400) 「印临子位，受子之荣。」 | **Có, theo ngữ cảnh** (cùng lý do với 2394). |
| 2722 | `==幽微赋==` | 「阳刃多，而妻宫有损。」 | Đứng sau 「比肩多，而兄弟无情。」 (2720), trước 「官逢死气之方，子招难得。」 (2724). Bài 赋 không có câu gán cung/vị trí nào. | **Không xác định được.** |
| 3232 | `==五行元理消息赋==` | 「推寻子位，先看妻宫；死绝者嫡庶难存，太旺者别门求觅。」 | Câu ngay sau (3234) 「妻星显露，子息必多。」 tách `妻星` khỏi `妻宫`. Cùng bài dùng `宫` theo nghĩa khác: 「乃九宫而露吉曜」 (3220), 「运行则一宫十载」 (3224), 「刑害嗣宫」 (3236). | **Không xác định được.** Chữ `宫` trong bài này có nhiều nghĩa; không có câu nào nối `妻宫` với 日支. |
| 3808 | `==人鑑论==` | 「是以，妻宫有剋，少年无早娶之人；鬼位逢伤，末岁损成家之子。」 | Đối với `鬼位`. Cùng mục có 「妻位犯伤，鸞之孤而凤无匹偶。」 (3742), cũng không định nghĩa. | **Không xác định được.** |
| 4493 | `==四言獨步==` | 「祿入妻宮，食妻之祿，印臨子位，受子之榮。」 | Gần như trùng câu 2398–2400 của 妖祥赋, nhưng mục 四言獨步 không có câu gán 日支 nào. | **Không xác định được trong mục này**; chỉ có thể dựa vào sự trùng lời với 妖祥赋. |

### 1.4. Kết luận cổng 1

- Trong `==妖祥赋==` (dòng 2394, 2398), ngữ cảnh liền kề (dòng 2384 「日干己兮支妻」 và phép đối `妻宫`/`子位`) cho phép đọc `妻宮` là **chi ngày (日支)**. Đây là suy từ ngữ cảnh của một bài, không phải định nghĩa tường minh.
- Ở 5 lần còn lại (2050, 2722, 3232, 3808, 4493): **không xác định được** từ văn bản. Không có chỗ nào trong sách viết `妻宮` là 日支; ở 3232 chữ `宫` còn được dùng cho đại vận và 九宫.
- Sách có gán 日支 cho vợ (dòng 1690, 2384) và 日 cho vợ (dòng 912), nên subject "vị trí phối ngẫu = chi ngày" có thể dựa vào **dòng 1690** chứ không cần `妻宮`. Tuy vậy dòng 1690 kèm 「则知妻妾之贤淑」 (phẩm hạnh của bạn đời, bị cấm theo spec 7.4); phần dùng được chỉ là 「日支为妻妾」.
- Cả hai câu `妻宮` đọc được là 日支 (2394, 2398) đều chỉ có nội dung bị cấm: 「必得能家之妇」 (năng lực/phẩm chất của vợ) và 「食妻之禄」 (tài chính nhờ vợ).
- 《滴天髓》 không có câu nào gán 日支/vị trí cho vợ (`日支`, `妻宮`, `妻位`: 0 lần). Vì vậy subject "vị trí phối ngẫu" **không thể đạt `agree`** với kho đã ghim: tối đa là `single-source` từ một nguồn `ziping-corpus`, và chỉ với câu 「日支为妻妾」.

## 2. Cổng 2: độc lập của các cặp nguồn

### 2.1. Phương pháp

Công cụ: `scripts/measure-source-independence.ts` (`measureIndependence`), theo `docs/research/classics-survey-round2-2026-10.md` mục 2: chuẩn hóa cả hai quote bằng `opencc-js` `cn → tw` (giống `assertAttributionCatalog`), kiểm mỗi quote là chuỗi con của văn bản ghim đã chuẩn hóa của nguồn đó (sai thì báo lỗi), rồi tính chuỗi con chung dài nhất (LCS) theo ký tự, kể cả dấu câu. **LCS < 8 = độc lập.**

Ngoài cặp quote, đo thêm ở mức **đoạn** (bài học của survey career vòng 2: sao chép có thể tập trung đúng ở mục chủ đề): toàn bộ thân thiên 38 (dòng 2–24) và thiên 41 (dòng 1–30) của 滴天髓, so với các mục chủ đề của 淵海/三命. Các đoạn này được đưa vào cùng hàm `measureIndependence` (mỗi đoạn là chuỗi con của văn bản ghim).

Tái lập: `npx tsx scripts/measure-source-independence.ts "classic.ditiansui=<quote>" "classic.yuanhai-ziping=<quote>"`.

### 2.2. Các cặp

Quy ước: D = `classic.ditiansui` (lineage `ditiansui`), Y = `classic.yuanhai-ziping`, S = `classic.sanming-tonghui` (cả hai lineage `ziping-corpus`). Mọi cặp đều là D × (Y hoặc S), tức hai lineage khác nhau.

| # | Quote 滴天髓 (D) | Quote ziping-corpus | LCS | Độc lập | Cùng nội dung? | Từ ngữ cấm (spec 7.4) |
|---|---|---|---|---|---|---|
| M1 (cặp của brief) | thiên 38 dòng 4: 「若財太洩，比肩透露，及身旺無財者，必非夫婦全美」 | Y dòng 746 (`==论劫财==`): 「男命见劫财多剋妻，女命见伤官多剋夫」 | 1 | có | **Chỉ liên quan.** Điều kiện khác: D nêu 財太洩, 比肩透露, 身旺無財; Y nêu 劫财多. Kết quả khác loại: D nói hôn nhân không trọn vẹn (chất lượng), Y nói 剋妻/剋夫 (biến cố). | D: 「必非夫婦全美」 = đánh giá chất lượng quan hệ. Y: 「剋妻」「剋夫」 = khắc phối ngẫu. **Cả hai bị cấm.** |
| M1b | như M1 | Y dòng 914 (`==六亲总篇==`): 「见比劫阳刃，剋妻妾及父也」 | 1 | có | Chỉ liên quan (cùng lý do M1). | D như trên; Y: 「剋妻妾」. **Cả hai bị cấm.** |
| M2 | thiên 38 dòng 4: 「大率依財看妻」 | Y dòng 906 (`==六亲总篇==`): 「正财为妻」 | 1 | có | **Cùng nội dung** cho nam mệnh: 財 là sao chỉ vợ. Khác biệt: D nói 財 chung (không tách 正/偏) và có chữ 大率 ("đại để"), đặt trong khung 喜神; Y tách 正财 (妻) với 偏财 (dòng 906: 「偏财为妾，为父是也」, đồng thời 「亦为偏妻」). Phần chung chắc chắn chỉ là **正財 ↔ vợ**. | Không. |
| M2b | như M2 | Y dòng 976 (`==论妻妾==`): 「正财为正妻，偏财妾也」 | 1 | có | Cùng nội dung với phần 正財; phần 偏財 → 妾 không có trong D. | 「妾」 thuộc chủ đề quan hệ ngoài hôn nhân mà survey 3.1 đã loại; chỉ dùng được nửa đầu. |
| M2c | như M2 | S 卷五 dòng 97 (論正財): 「正財者乃甲見巳乙見戊之例受我克制為我之妻」 | 1 | có | Cùng nội dung (正財 là vợ). Có thể thay Y trong cặp M2, không cộng thêm (Y và S cùng lineage, không bao giờ ghép với nhau). | Không. |
| M3 | thiên 41 dòng 12: 「夫論財與論妻之法，可相通也」 | Y dòng 906: 「正财为妻」 | 1 | có | **Chỉ liên quan**: D nói phép xét 財 và phép xét vợ "thông nhau", không trực tiếp nói 財 là vợ. Câu ngay sau trong D: 「然有妻賢而財薄者，亦有妻傷而財厚者」 tự giới hạn sự tương ứng. | Câu trích không có; câu liền sau có 「妻賢」 (phẩm hạnh) nên không được kéo vào. |
| F1 | thiên 38 dòng 20: 「局中官星明順，夫貴而吉，不必言也」 | Y dòng 908: 「取官星为夫星；七杀是偏夫」 | 2 | có | **Chỉ liên quan.** D không có mệnh đề trung tính "官 là chồng": chữ 夫 chỉ xuất hiện trong 「夫貴而吉」, và ngay sau đó D đổi sao chồng theo điều kiện: 「若官星太旺，以傷為夫，官星太微，以財為夫，比肩旺而無官，以食傷為夫，傷官旺而無財官，印綬為夫」. Y gán cố định 官星 = 夫星, 七杀 = 偏夫; D không nhắc 七殺 là chồng. | D: 「夫貴而吉」 = địa vị của chồng + đánh giá tốt. **Bị cấm.** |
| F1b | như F1 | Y dòng 1076 (`==论妇人总诀==`): 「取官为夫，为福星」 | 1 | có | Chỉ liên quan (như F1). | D bị cấm như F1; Y: 「为福星」 = đánh giá tốt về sao. |
| F1c | như F1 | Y dòng 1222 (`==女命富贵贫贱篇==`): 「欲推女命，先看官星」 | 2 | có | Chỉ liên quan; Y không nói chữ 夫. | D bị cấm như F1. |
| F2 | thiên 38 dòng 20: 「若官星太旺，以傷為夫」 | Y dòng 1224: 「伤官太重必妨夫」 | 1 | có | **Mâu thuẫn hướng**: D lấy 傷官 làm sao chồng khi 官 quá vượng; Y nói 傷官 nặng thì hại chồng. | Y: 「妨夫」 = hại phối ngẫu. **Bị cấm.** |
| F2b | như F2 | Y dòng 746: 「男命见劫财多剋妻，女命见伤官多剋夫」 | 1 | có | Mâu thuẫn hướng (như F2). | Y: 「剋夫」. **Bị cấm.** |

### 2.3. Đo ở mức đoạn

| Đoạn 滴天髓 | Đoạn ziping-corpus | LCS | Độc lập |
|---|---|---|---|
| thiên 38, dòng 2–24 | Y `==六亲总篇==` + `==论父/母/兄弟==` + `==论妻妾==`, dòng 902–1008 | 5 | có |
| thiên 41, dòng 1–30 | Y dòng 902–1008 | 4 | có |
| thiên 38 | Y `==论妇人总诀==` → `==女命富贵贫贱篇==`, dòng 1072–1232 | 3 | có |
| thiên 41 | Y dòng 1072–1232 | 4 | có |
| thiên 38 | Y `==论劫财==`, dòng 728–748 | 4 | có |
| thiên 41 | Y dòng 728–748 | 3 | có |
| thiên 38 | S 卷五 dòng 97 (論正財, cả mục) | 4 | có |
| thiên 41 | S 卷五 dòng 97 | 4 | có |

Không có chuỗi chung ≥ 8 chữ ở cả mức quote và mức đoạn: về mặt văn bản, 滴天髓 thiên 38/41 không chép từ các mục lục thân/nữ mệnh của 淵海 hay mục 論正財 của 三命 (và ngược lại).

Giới hạn của phép đo: LCS chỉ phát hiện sao chép câu chữ. Chú giải thiên 38 tự nói nó dùng quy ước Tử Bình: dòng 12 「子平之法，以財為父，以印為母」. Vậy sự trùng ý "財 là vợ" ở M2 có thể đến từ một quy ước chung của hệ Tử Bình, không phải hai quan sát độc lập. Spec định nghĩa độc lập theo văn bản (LCS), nên M2 qua cổng 2, nhưng điểm này phải được ghi cho review mù.

### 2.4. Kết luận theo ứng viên

| Ứng viên | Kết luận | Lý do |
|---|---|---|
| M1 / M1b (財太洩, 比肩 / 劫財 → hôn nhân) | **dừng** | Độc lập (LCS 1) nhưng hai câu chỉ liên quan, không cùng nội dung (điều kiện và kết quả khác nhau), và lời duy nhất dùng được của cả hai bên đều bị cấm: 「必非夫婦全美」 (chất lượng quan hệ), 「剋妻」/「剋妻妾」 (khắc vợ). Diễn đạt lại để tránh từ cấm sẽ không còn đúng nguồn. |
| M2 / M2c (nam: 正財 là sao vợ) | **tiến hành** (soạn vào staging), giới hạn ở **正財, nam mệnh** | Độc lập (LCS 1 ở quote, ≤ 5 ở đoạn), hai lineage khác nhau, cùng chủ thể và cùng hướng, không có từ cấm. Giới hạn: (a) chỉ 正財; 偏財 không `agree` (D nói 財 chung, Y nói 偏财 là 妾/父); (b) chữ 大率 và khung 喜神 của D phải giữ trong `attributionText`, không nói thành quy tắc tuyệt đối; (c) nội dung chỉ là "sách lấy 正財 làm sao chỉ vợ", không được thêm đánh giá; (d) điểm phụ thuộc quy ước Tử Bình (2.3) phải ghi cho review mù. `agree` vẫn chỉ đạt khi qua review mù. |
| M3 (thiên 41: phép xét 財 và vợ thông nhau) | **dừng** như cặp riêng | Chỉ liên quan, không nói trực tiếp 財 là vợ. Có thể làm quote phụ (variant) cho M2 nếu reviewer muốn, không làm cặp chính. |
| F1 / F1b / F1c (nữ: 官星 là sao chồng) | **dừng** | Độc lập (LCS ≤ 2) nhưng 滴天髓 không có câu trung tính nối 官星 với 夫: chữ 夫 chỉ có trong 「夫貴而吉」 (bị cấm) và ngay sau đó sao chồng được đổi theo điều kiện (傷, 財, 食傷, 印綬). So với Y (官 cố định là 夫, 七殺 là 偏夫) đây nhiều nhất là `partial`. |
| F2 / F2b (nữ: 傷官 và chồng) | **dừng** | Mâu thuẫn hướng (D: 傷官 có thể là sao chồng; Y: 傷官 hại chồng) và lời của Y bị cấm (「妨夫」, 「剋夫」). |
| Vị trí phối ngẫu (日支) | **dừng** cho `agree` | Cổng 1: `妻宮` = 日支 chỉ suy được trong 妖祥赋, và mọi câu đó có nội dung bị cấm; câu dùng được duy nhất là 「日支为妻妾」 (dòng 1690). 滴天髓 không có câu tương ứng, nên không có cặp. Tối đa `single-source` nếu nhánh sau muốn. |

**Tóm tắt:** chỉ một ứng viên Bát Tự qua cả hai cổng: **M2, nam mệnh, 正財 là sao chỉ vợ** (滴天髓 「大率依財看妻」 × 淵海 「正财为妻」 hoặc 三命 「受我克制為我之妻」), và chỉ ở dạng mệnh đề nhận diện sao, không có đánh giá. Cặp ứng viên ban đầu (M1) dừng vì từ ngữ cấm và vì hai câu không cùng nội dung. Nữ mệnh không có cặp dùng được.
