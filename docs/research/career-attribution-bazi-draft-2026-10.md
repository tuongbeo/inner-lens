# Catalog quy gán nghề nghiệp Bát Tự: bản nháp, review đối kháng và sửa đổi (vòng 1)

Task 10B (bản nháp) và Task 10C phần 1 (sửa theo review) của kế hoạch `docs/superpowers/plans/2026-10-06-career-attribution.md`,
theo các phán quyết R13–R15 của controller.

> **Cập nhật sau review toàn nhánh (phán quyết R19, mục I1b): registry hiện RỖNG.** Hai bản ghi từng được đưa vào
> registry (`career-indirect-wealth-stem`, `career-eating-god-stem`) đã được **chuyển lại** vào file staging
> `docs/research/career-attribution-bazi-draft-2026-10.yaml` (cuối file), giữ review cũ dưới dạng chú thích làm bằng chứng.
> `standards/registry/attributions/` chỉ còn `.gitkeep`; catalog sinh ra không có bản ghi nào, nên ngữ cảnh chuẩn bị không
> bao giờ đưa một bản ghi `partial` nào tới model.
>
> Lý do: cả hai là **bản ghi một nguồn**. Chỉ 《三命通會》 nói điều được quy gán; 《滴天髓》 không có câu tương ứng. Theo spec,
> `partial` nghĩa là các nguồn khác nhau ở một điểm, tức phải có ít nhất hai nguồn. Gắn nhãn `partial` cho bản ghi một nguồn là
> sai (cả hai reviewer mù đều nói vậy, xem mục "Nhãn `partial` cho bản ghi một nguồn" bên dưới), và mời model bịa ra "phía thứ
> hai" khi trình bày "cả hai phía". Hai bản ghi chỉ được quay lại registry khi có một trong hai điều kiện:
>
> 1. thêm một **nguồn thứ hai độc lập** (khác `lineageGroup`, đã xác minh) nói về cùng điểm, rồi review mù lại để quyết định
>    `agree` / `partial` / `conflict`; hoặc
> 2. một **thay đổi schema** thêm giá trị concordance riêng cho bản ghi một nguồn (ví dụ `single-source`), kèm quyết định chính
>    sách về việc có hiển thị loại này hay không.
>
> Bảng bên dưới ghi lại lịch sử Task 10C; cột "Nơi hiện tại" của hai bản ghi trên nay là staging.

- Registry (lịch sử Task 10C, trước R19): `standards/registry/attributions/bazi-career.yaml` chỉ chứa các bản ghi mà **cả hai**
  reviewer mù độc lập đều duyệt **không cần sửa**, kèm review `task-career-adversarial-review.2026-10-07`. File này đã bị xóa
  theo R19/I1b.
- Staging: `docs/research/career-attribution-bazi-draft-2026-10.yaml` (không nằm trong đường nạp registry) chứa các bản ghi
  **đã sửa** sau review, với `reviews: []`. Một reviewer mù mới phải kiểm lại chúng trước khi đưa vào registry.
- Hai bản review: `.superpowers/sdd/2026-10-06-career-attribution/adversarial-review-bazi-A.json` và `…-B.json`.
  Reviewer chỉ thấy câu Hán và `attributionText`, không thấy ghi chú này.

## Kết quả review đối kháng và việc đã làm (Task 10C phần 1)

| Bản ghi | Reviewer A | Reviewer B | Quyết định | Nơi hiện tại |
|---|---|---|---|---|
| `career-indirect-wealth-stem` | approve | approve | Giữ nguyên | staging (trả về theo R19/I1b; trước đó registry) |
| `career-eating-god-stem` | approve | approve | Giữ nguyên. Hai gợi ý không bắt buộc (dịch 財厚食豐 thành "của cải và cơm áo"; ghi chú rằng 君子/小人 là phân tầng xã hội) **không** được áp dụng, để bản ghi giữ đúng nội dung đã được duyệt. | staging (trả về theo R19/I1b; trước đó registry) |
| `career-direct-wealth-stem` | reject | reject | **Bỏ** (R14/R15). Các câu trích nói về giàu/nghèo (富), không nói về nghề nghiệp. Hai sách còn trái nhau về việc Tài lộ ra: 《三命通會》 「財宜藏…露則浮蕩」 so với 《滴天髓》 「財露而傷官亦露」. | không còn |
| `career-hurting-officer-stem` | reject | reject | **Bỏ** (R14/R15). Câu trích nói về giàu/nghèo (富 / 貧窮), không nói về nghề nghiệp, và hai sách chỉ nói hai vế khác nhau. | không còn |
| `career-direct-officer-stem` | revise → partial | revise → partial | **Sửa**, hạ xuống `partial` (xem dưới) | staging |
| `career-seven-killings-stem` | revise | revise | **Sửa**, giữ `partial` (xem dưới) | staging |
| `career-direct-resource-stem` | revise | approve (có gợi ý) | Theo cách đọc chặt hơn (A): **sửa**, giữ `partial` (xem dưới) | staging |

Sau sửa đổi (Task 10C): registry có **2** bản ghi (partial 2, agree 0). Staging có **3** bản ghi đã sửa (partial 3). Sau R19/I1b:
registry có **0** bản ghi; staging có **5** (3 bản ghi đã sửa chưa được duyệt lại, và 2 bản ghi một nguồn trả về). Hiện **không có
bản ghi `agree` nào** và catalog sinh ra rỗng, nên khi chạy không có quy gán nghề nghiệp Bát Tự nào tới model, kể cả dưới dạng giới hạn.

### Chính Quan: sửa
- `concordance: agree` → `partial`. Hai sách cùng hướng (Quan tinh + thân mạnh → 貴 / 功名) nhưng khác điều kiện:
  《滴天髓》 đòi 清 + 身旺; 《三命通會》 đòi 身強 + 官旺, ưa 財 và 印綬, kỵ 刃 và 偏黨.
- Bỏ cách hiểu 偏黨 là "pha tạp" (cả hai reviewer đều cho là không có căn cứ). Nay chỉ giữ chữ 偏黨, không giải nghĩa.
  "Thanh" chỉ được gán cho 《滴天髓》.
- Thêm 官旺, 「逄財則從容顯逹」 và 「喜印綬」 vào phần điều kiện của 《三命通會》.
- Thêm nguồn thứ ba 「若地支無財官干頭明露乃虚詐無實之命」 (《三命通會》 論正財). Câu này nói về Tài Quan, và nay được nêu ngay trong
  `attributionText`, vì bản ghi này khớp theo Quan lộ can (theo gợi ý của B).
- counterChecks:
  - CC1 nay nói 《三命通會》 "không nêu" ngoại lệ có Tài, thay vì nói hai sách "khác nhau".
  - CC2: câu 「畧見一位正官官煞混雜反賤」 nay được mô tả đúng là một Chính Quan xen vào cục Thất Sát (theo B). Việc Thất Sát làm phá cách
    Chính Quan trong 《三命通會》 nay dựa vào câu 大忌…傷官七煞…為破格.
  - CC3 không còn nói "cả hai nguồn đều nói về sức thân". Câu của 《滴天髓》 được ghi đúng là nói về Quan nặng mà thiếu Ấn.
  - CC4 cũ (虚詐無實) đã chuyển thành nguồn. Thay vào đó là CC về lệnh tháng, có ghi kèm cả hai mặt
    (「正官先㸔月令」 / 「取官星不必專泥月令」).

### Thất Sát: sửa
- Nay nói rõ **cả hai sách đều đòi Nhận và Sát cùng có**. 《三命通會》 「無煞難存」, 「無刃不尊」 và 「刃煞兩顯」 không còn bị gọi là
  "chỉ là hình ảnh quân sự".
- Điều kiện phụ khác nhau được nêu cụ thể: 神清氣勢特 so với 兩顯 / 偏官得地.
- Bỏ chữ "câu phú" (không kiểm được từ câu Hán).
- Nói rõ rằng việc lộ can tự nó không cho thấy đã có Nhận đi kèm hay Sát đã đắc địa.
- counterChecks: CC4 nay nói cả hai sách đều đòi 刃. CC1 nói 偏官 theo sách là Sát có chế. CC2 ghi rõ 終身有損 là tổn hại chung.

### Chính Ấn: sửa (không bỏ)
- Reviewer A: chủ ngữ 印綬 không có trong câu trích. Khắc phục bằng cách thêm câu mở đầu mục 「印綬者乃五行生我之名」 làm nguồn,
  và nói rõ trong `attributionText` rằng chủ ngữ của câu 為官… được lấy từ mục 論印綬.
- Câu về vị trí được trích đủ: 「月最要日時次之年干雖重須歸禄月日時方可取用若年露印月日時無亦不濟事」. `attributionText` nay nêu
  "ngày, giờ xếp sau" và điều kiện can năm phải có lộc (歸禄) ở tháng, ngày hoặc giờ, nên không còn ngụ ý rằng Ấn ở can năm luôn không đủ dùng.
- CC2 được làm mềm thành "sách ưa có Quan sinh Ấn" (theo cả A và B). CC3 cũ chỉ lặp lại nguồn nên đã bỏ.
  Thêm CC mới: 印綬 trong mục này là Ấn nói chung (「甲日遇子月為正印亥月為偏印」).
- Lý do giữ thay vì bỏ: cả hai lỗi A nêu đều sửa được bằng nguyên văn trong cùng mục. Không có chỗ nào phải suy diễn ra ngoài câu Hán.

### Nhãn `partial` cho bản ghi một nguồn
Cả hai reviewer đều nhận xét rằng `partial` không hoàn toàn đúng cho bản ghi chỉ có một nguồn. Schema hiện chỉ có `agree | partial | conflict`,
và method card coi `partial` là "chỉ nêu trong phần giới hạn", nên tác dụng khi chạy là đúng. Việc thêm nhãn "một nguồn" cần thay schema,
nên chuyển cho controller quyết định.

---

*Phần dưới đây là phân tích gốc của bản nháp Task 10B, trước review. Giữ lại để truy vết. Các kết luận "agree" cho Chính Quan và Chính Tài
ở đây đã bị thay thế bởi bảng trên.*

## Phạm vi và cách làm

- Chủ đề `career`, subject `ten-god-exposed`, `visibility: stem`, không có `pillar`, cho 8 Thập Thần
  (Chính Quan, Thất Sát, Chính Tài, Thiên Tài, Thực Thần, Thương Quan, Chính Ấn, Thiên Ấn).
- Chỉ dùng hai nguồn đã ghim có `lineageGroup` khác nhau: `classic.ditiansui` (《滴天髓》, 42 thiên của bố cục 《滴天髓輯要》)
  và `classic.sanming-tonghui` (《三命通會》 bản 四庫全書, chỉ 卷五). Không dùng `classic.qiongtong-baojian` (lineage `unverified`),
  và 《子平真詮》 không có bản ghim.
- Tôi đã đọc hết 41 thiên của 《滴天髓》 có liên quan (bỏ qua 35 疾病論) và các mục 論古人立印食官財名義, 論正官, 論偏官,
  論正財, 論偏財, 偏正財合論, 論印綬, 論倒食, 論傷官 (kèm 論食神) của 《三命通會》 卷五.
- Mỗi `quote` được chép từ file ghim và đã kiểm tra là substring sau chuẩn hóa opencc `cn→tw` (kiểm bằng
  `assertAttributionCatalog`). Các đoạn Hán trong `counterChecks` (đặt trong 「…」) cũng chép nguyên văn; tên sách đứng trước
  mỗi đoạn là nguồn của đoạn đó, và script tự kiểm đã đối chiếu từng đoạn với đúng file ghim của sách ấy.
- Dị thể chép đúng như file: 《三命通會》 dùng 煞, 刼, 逄 (= 逢), 㸔, 徤, 逹, 䑓, 㤀, 畧…; 《滴天髓》 thiên 40 dùng 殺.
- Một bản ghi `agree` chỉ được có đúng một mục `sources` cho mỗi nguồn (kiểm tra lineage của `assertAttributionCatalog` coi
  hai mục cùng một nguồn là trùng lineage). Vì vậy mỗi câu trích của bản ghi `agree` phải tự chứa cả nhận định lẫn điều kiện chính;
  các điều kiện còn lại nằm trong `counterChecks` với đoạn Hán nguyên văn.

## Kết quả theo từng Thập Thần

| Thập Thần | Kết quả | Lý do ngắn |
|---|---|---|
| Chính Quan (`direct-officer`) | **agree** | Cả hai nguồn đều nói Quan tinh cùng thân vượng thì được gán với quý, công danh. 《滴天髓》 thêm điều kiện "thanh", 《三命通會》 thêm "kỵ thiên đảng" và "gặp Nhận thì trắc trở". |
| Thất Sát (`seven-killings`) | **partial** | Hai nguồn đều liên hệ Nhận và Sát với binh quyền, và Sát với chức giám sát (豸冠 / 憲䑓), nhưng điều kiện khác nhau và 《三命通會》 nói về Nhận và Sát bằng ẩn dụ quân sự. |
| Chính Tài (`direct-wealth`) | **agree** (có nghi vấn) | Cả hai nói Tài tinh cùng thân mạnh thì được gán với 富. Nhưng 《滴天髓》 nói về Tài **nói chung**, và 富 nằm sát ranh giới với miền "tài chính" bị bảo vệ. |
| Thiên Tài (`indirect-wealth`) | **partial** (một nguồn) | Chỉ có 《三命通會》 (驚神賦: 偏財身旺 → 商賈). 《滴天髓》 không có câu nào riêng về Thiên Tài. |
| Thực Thần (`eating-god`) | **partial** (một nguồn) | Chỉ có 《三命通會》 (福禄之會, 財厚食豐, kèm điều kiện). 《滴天髓》 không có nhận định nghề nghiệp nào cho Thực Thần. |
| Thương Quan (`hurting-officer`) | **partial** | 《滴天髓》 nói vế thuận (Thương Quan nặng mà Tài lưu thông → 富), 《三命通會》 nói vế nghịch (Thương Quan không có Tài → 貧窮). Hai vế bổ sung nhau, nhưng không phải cùng một câu khẳng định. |
| Chính Ấn (`direct-resource`) | **partial** (một nguồn) | Chỉ có 《三命通會》 (印綬: 為官多為正官…皆掌印信). 《滴天髓》 không có câu nghề nghiệp tương ứng. |
| Thiên Ấn (`indirect-resource`) | **bỏ qua** | 《滴天髓》 không nhắc 梟 hay 偏印. Mục 論倒食 của 《三命通會》 chủ yếu nói chuyện Thiên Ấn hại Thực Thần, tính cách và thọ yểu; câu duy nhất có tính địa vị (萬祺賦: 偏印遇財曜反辱為榮身旺為貴) đứng lẫn giữa các câu bất lợi và các câu về thọ, nên không đủ để làm một quy gán nghề nghiệp trung thực. |

Số bản ghi: **agree 2, partial 5, conflict 0**, bỏ qua 1.

## Chi tiết theo nguồn

### Chính Quan — agree

- 《滴天髓》 thiên 41 (貴賤貧富吉凶壽夭論): 「何知其人貴，官星有理會」; lời chú: 「但官星清而身旺者必貴，官星濁而身旺者必多子」.
  Thiên 21 (清濁論) định nghĩa "thanh" cho 正官格 là 「身旺有財，身弱有印，並無傷官七煞」. Thiên 39: 「清氣只嫌官不起」,
  「但官星不起，故無爵祿」 (quan tinh không nổi thì không có tước lộc). Thiên 06 bàn 官煞相混 và 傷官見官 theo kiểu "có khi được, có khi không".
- 《三命通會》 論正官: câu trích lấy từ 萬褀賦 dẫn trong mục: 「官星者榮身之主掌禄之源…所以功名特逹者身強官旺」. Thân văn cũng có
  「又湏日主徤旺得財印兩扶柱中不見傷煞行運引至官鄉大富大貴命也」, nhưng câu đó nằm trong ngữ cảnh Quan ở lệnh tháng và lộ can (支藏干透),
  và có thêm điều kiện về vận, nên tôi không dùng nó làm câu trích chính.
- Phần chung giữ lại: **Quan tinh + thân mạnh + không pha tạp → được gán với 貴 / 功名**. `attributionText` chỉ nói "địa vị và công danh",
  không nói bổng lộc. Lý do: ngay sau câu trích, 萬褀賦 có một vế khó hiểu (「利禄…盈者身弱官衰」, có một ký tự `SKchar` bị mất),
  có vẻ gán lợi lộc cho trường hợp thân yếu, Quan suy.
- counterChecks: 傷官見官 (hai nguồn khác nhau ở ngoại lệ "có Tài"), 官煞混雜, thân yếu mà Tài Quan nhiều, chỉ lộ can mà không có gốc
  ở địa chi (《三命通會》 論正財), nhiều Quan tinh.

### Thất Sát — partial

- 《滴天髓》 thiên 40 (地位論): 「職掌兵權豸冠客，刃殺神清氣勢特」 (người nắm binh quyền hay đội mũ 豸 của ngự sử thì có Nhận và Sát,
  thần thanh, khí thế đặc biệt); lời chú: 「掌生殺風紀，氣勢必起，清中精神自異，或刃殺兩顯者」.
- 《三命通會》 論偏官: 定真 「刃為兵器無煞難存煞為軍令無刃不尊刃煞兩顯威鎮乾坤」; 元理賦 「受職憲䑓之除偏官得地」.
  Thân văn: 「有制謂之偏官無制謂之七煞」, 「…乃大權大貴之命」 (khi chế, hợp, sinh, hóa vừa phải).
- Vì sao không phải agree: (1) 《滴天髓》 đòi **Nhận và Sát cùng có**, cộng thêm "thần thanh, khí thế"; 《三命通會》 đòi Thiên Quan
  "đắc địa" cho chức ở 憲䑓, và nói có hay không có chế phục mới quyết định họa phúc. (2) Câu 「刃為兵器…煞為軍令」 là ẩn dụ về vai trò
  của Nhận và Sát trong lá số, không phải câu trực tiếp về nghề võ. (3) Subject của bản ghi chỉ là "Thất Sát lộ can", không mã hóa được Dương Nhận.

### Chính Tài — agree (có nghi vấn)

- 《滴天髓》 thiên 41: 「何知其人富，財氣通門戶」; lời chú liệt kê các trường hợp, mở đầu bằng 「財旺身強」 và kết bằng 「此皆財氣通門戶，所以富也」.
  《滴天髓》 không tách 正財 và 偏財.
- 《三命通會》 論正財: 奥㫖 「我去克他為妻財干強則富」. Trong sách này, 妻財 là tên của Chính Tài: mục 論偏財 nói Thiên Tài
  「非妻所帶乃衆人之財也」.
- Phần chung: **Tài + thân mạnh → 富**. counterChecks: Tài nhiều mà thân yếu (富屋貧人), bị Tỷ Kiếp chia đoạt, Tài lộ can
  (《三命通會》 「財宜藏藏則豐厚露則浮蕩」 nói ngược với chính subject "lộ can"; còn 《滴天髓》 kể 「財露而傷官亦露」 là một trường hợp thuận),
  và chỉ lộ can mà không có gốc.

### Thiên Tài — partial, một nguồn

- 《三命通會》 論偏財: 驚神賦 「偏財身旺趂求商賈之人」. Mục này còn có 「月上偏財無刼無敗富甲人間」 (gắn với vị trí ở tháng),
  và 「偏財好出亦不懼藏」 (Thiên Tài lộ ra cũng không kỵ, khác với Chính Tài).
- 《滴天髓》: không có câu riêng. Câu chung 「財氣通門戶」 về lý cũng áp dụng cho Thiên Tài, nhưng tôi **không** ghép nó vào để làm agree:
  câu 富 của 《三命通會》 cho Thiên Tài có điều kiện vị trí (月上), còn nhận định 商賈 chỉ có ở một nguồn.

### Thực Thần — partial, một nguồn

- 《三命通會》 論食神 (nằm trong mục 論傷官): 「食神者十干福禄之會君子得之顯逹豐贍小人得之周旋給足在福聚之地則官崇禄厚在禍聚之地則職卑命薄」;
  「此格要日主食神俱生旺無衝破主人財厚食豐」. Mục này còn có tên 「爵星」. Phần lớn còn lại nói về tính cách, thân thể, thọ và con cái;
  các phần đó bị loại.
- 《滴天髓》: Thực Thần chỉ xuất hiện ở thiên 10 (體用), thiên 21 (làm ví dụ cho "thanh") và thiên 38 (con cái trong mệnh nữ);
  thiên 27 (從兒) là một cách đặc biệt, không phải Thực Thần lộ can thông thường. Không có nhận định nghề nghiệp nào.
- Câu 「更有官煞顯露為太醫師巫術數九流之士」 không được dùng: chủ ngữ không rõ (đi sau các câu về 食神重見, 入墓, 空亡).

### Thương Quan — partial

- 《滴天髓》 thiên 41: 「傷官重而財神流通，財神重而傷官有限…所以富也」. Thiên 06: 「大抵傷官有財，皆可見官，傷官無財，皆不可見官」,
  「傷官用印，無財不宜見財」. Thiên 34 (傷官局 清則謙和) là tính cách, bị loại.
- 《三命通會》 論傷官: 「傷官無財主貧窮」, 「經云傷官無財可倚雖巧必貧是也」, 「元犯傷官須要見財則發」, 「傷官格務要傷盡方作貴看」,
  「傷官見官禍患百端」. Ngoài ra có 「傷官多而身旺無依定為僧道藝術之士」; câu này không dùng vì gán số phận tu hành, quá xa nghề nghiệp thông thường.
- Vì sao không agree: câu trích của hai bên là hai vế (thuận ở 《滴天髓》, nghịch ở 《三命通會》). Có thể nâng lên agree nếu dùng
  「元犯傷官須要見財則發」, nhưng chữ 發 (phát) rộng hơn 富, và câu đó đứng ngay sau ngoại lệ 「傷官用印…去財方發」. Tôi để reviewer quyết.

### Chính Ấn — partial, một nguồn

- 《三命通會》 論印綬: 「為官多為正官受宣勅不拘文武皆掌印信」 (câu đứng ngay sau một chuỗi mô tả tính cách và sức khỏe, đã bị loại);
  「月最要日時次之…若年露印月日時無亦不濟事」. Lưu ý: 印綬 ở đây là Ấn nói chung (淵源論: 甲日 gặp 子月 là 正印, 亥月 là 偏印).
- 《滴天髓》: Ấn chỉ xuất hiện như một điều kiện cho Quan (thiên 41 「喜印而官能生印」), như mẹ (thiên 32, 38) và trong thiên 06 (傷官用印).
  Không có câu nào gán nghề nghiệp cho bản thân Ấn.

### Thiên Ấn — bỏ qua

Xem bảng trên. Nếu sau này cần, một bản ghi `partial` hoặc `conflict` có thể trình bày cả 「偏印遇財曜反辱為榮身旺為貴」 lẫn
「凡命有食遇梟…財源屢成屢敗」, nhưng phần lớn mục này nói về thọ yểu và tính cách, không hợp với topic `career`.

## Các nghi vấn đề nghị reviewer xem kỹ

1. **Chính Tài là agree trên một câu chung về 財 của 《滴天髓》.** Câu đó bao gồm cả Chính Tài, nhưng không nói riêng về Chính Tài.
   Cũng cần controller xác nhận 富 (sung túc về của cải) nằm trong `career` / sinh kế chứ không thuộc miền `financial` bị bảo vệ.
   Nếu không, nên hạ bản ghi này xuống partial hoặc bỏ.
2. **Chính Quan: 官星 của 《滴天髓》 có đúng là Chính Quan không.** 《滴天髓》 phân biệt 官 và 煞 (thiên 06 「官非煞也」), và định nghĩa "thanh"
   ở thiên 21 cho 正官格. Dù vậy, chữ 官星 ở thiên 41 có thể được hiểu là sao Quan nói chung.
3. **Cách hiểu chữ 偏黨 trong 萬褀賦.** Tôi hiểu là phe thiên lệch, tức Thất Sát lẫn vào (gần với "thanh" của 《滴天髓》).
   Nếu hiểu khác thì hai nguồn chỉ trùng nhau ở điều kiện thân vượng.
4. **Subject chỉ là "lộ can".** 《三命通會》 nhấn mạnh lệnh tháng (正官先㸔月令, 月最要) và cảnh báo trường hợp chỉ lộ can mà không có gốc
   (干頭明露乃虚詐無實). Các cảnh báo này đã được đưa vào counterChecks, nhưng matcher sẽ khớp mọi trường hợp lộ can, kể cả khi không có gốc.
5. **Thất Sát:** có thể lập luận rằng đây là agree hẹp (Nhận và Sát → binh quyền). Tôi chọn partial vì điều kiện khác nhau
   và một bên dùng ẩn dụ.
6. Các câu phú do 《三命通會》 dẫn (萬褀賦, 驚神賦, 定真, 元理賦, 奥㫖) được tính là văn bản của 《三命通會》. Nếu sau này ghim được
   tác phẩm gốc của các câu đó, quy tắc lineage có thể phải xét lại.

## Kết quả phản biện mù lần hai (2026-10-07) — các bản ghi trong file nháp KHÔNG được duyệt

Các bản ghi còn lại trong `career-attribution-bazi-draft-2026-10.yaml` (`career-direct-officer-stem`,
`career-seven-killings-stem`, `career-direct-resource-stem`) đã được sửa theo vòng phản biện thứ nhất (hai reviewer độc lập A, B)
rồi đưa cho hai reviewer mù khác (C, D, chưa từng thấy bản trước). **Cả C và D đều kết luận "revise" cho cả ba bản ghi, không bản nào
được duyệt**, nên chúng vẫn ở trạng thái nháp (`reviews: []`) và không nằm trong `standards/registry/attributions/`.
Cả ba đều là `partial`, vì vậy chúng cũng không thể hiện thành attribution trong báo cáo (chỉ `agree` mới hiện); việc sửa tiếp
bị hoãn cho tới khi có thêm nguồn độc lập hoặc cổng concordance được thay đổi.

Những điều reviewer C và D cùng nêu (cần xử lý trước khi nộp lại):

- **`career-seven-killings-stem`:** `attributionText` nói cả hai sách đều đòi 刃 (Dương Nhận) đi cùng 殺, nhưng đoạn 《三命通會》
  「受職憲䑓之除偏官得地」 gắn chức vụ với 偏官得地 mà không nói gì về 刃; câu 「刃煞兩顯威鎮乾坤」 chỉ hứa "uy trấn", không hứa chức vụ;
  điều kiện quyết định của sách là 制伏 (「原有制伏煞出為福原無制伏煞出為禍」) và đang thiếu trong văn bản.
  Hai sách cùng đi tới một loại chức vụ (豸冠 / 憲䑓) nhưng bằng điều kiện khác nhau.
- **`career-direct-officer-stem`:** bỏ mất từ 特逹 trong 「功名特逹者身強官旺」; counter-check 3 rút bốn trường hợp trong
  「…皆是官星不見」 còn một; counter-check 4 thêm "không bị tổn thương" mà đoạn dẫn không nói.
- **`career-direct-resource-stem`:** đoạn nguồn nói về 印綬 nói chung (cả 正印 và 偏印, 「甲日遇子月為正印亥月為偏印」) nhưng bản ghi
  áp cho Chính Ấn riêng; sách xét Ấn theo tháng và địa chi, không chỉ theo can lộ.
- Chung: nhãn `partial` cho bản ghi chỉ có một nguồn bị cả hai vòng reviewer cho là sai nhãn (cần một giá trị như `single-source`,
  tức thay đổi schema); chủ đề `ten-god-exposed` khớp mọi can lộ không phải can ngày, trong khi 《三命通會》 nhấn mạnh nguyệt lệnh và gốc.
- Hai bản ghi `career-direct-wealth-stem` và `career-hurting-officer-stem` bị loại hẳn ở vòng một (quote chỉ nói giàu nghèo, ngoài phạm vi nghề nghiệp).
