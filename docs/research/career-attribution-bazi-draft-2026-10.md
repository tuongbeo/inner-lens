# Bản nháp catalog quy gán nghề nghiệp Bát Tự (vòng 1, chưa review)

Task 10B của kế hoạch `docs/superpowers/plans/2026-10-06-career-attribution.md` (controller ruling R13).
Bản nháp: `docs/research/career-attribution-bazi-draft-2026-10.yaml`. File này **không** nằm trong đường nạp registry:
`standards/registry/attributions/` vẫn rỗng, và `npm run check:attributions` vẫn chạy trên catalog rỗng.
Mọi bản ghi đều có `reviews: []`; adversarial review (agent độc lập) và Task 10C quyết định bản ghi nào được đưa vào registry.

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
