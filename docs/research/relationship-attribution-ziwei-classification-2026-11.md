# Phân loại các đoạn cung Phu Thê của 《紫微斗數全書》 cho quy gán tình duyên Tử Vi (2026-11)

Tài liệu này thực hiện phần A1 của Task 10 (spec `docs/superpowers/specs/2026-11-21-relationship-attribution-design.md` mục 7.2 và 7.4). Thước đo là thẻ đã duyệt `standards/method-cards/ziwei/relationship-attribution-v1.yaml` và quy tắc `standards/reviews/ziwei/relationship-attribution-claim-rules.yaml`: phạm vi được phép **chỉ** là liên tưởng truyền thống **không mang tính đánh giá** của văn bản với cung Phu Thê và các sao của nó, diễn đạt về cung, không về người bạn đời, không về kết cục của mối quan hệ, không đánh giá tốt/xấu, cát/hung của cung hay sao; v1 chỉ phục vụ lá số nam (`subject-gender: M`).

Chỉ dùng văn bản đã ghim trong `standards/vendor/classics/ziwei-doushu-quanshu`. Mọi trích dẫn là nguyên văn file ghim (卷二, 卷三 và bài ca 卷一 dòng 390–391 là chữ giản thể, giữ nguyên; khoảng trắng cuối dòng bị bỏ). Số dòng là số dòng trong file:

- 卷一: `7913704/紫微斗數全書_卷一.txt`
- 卷二: `1963110/紫微斗數全書_卷二.txt`
- 卷三: `2268626/紫微斗數全書_卷三.txt`

## 1. Các nhóm bị cấm (mã dùng trong bảng)

Theo thẻ và claim rule (mục `prohibitedConclusions`) và spec 7.4:

| Mã | Nhóm |
|---|---|
| EV | Biến cố hôn nhân: khắc/hình phối ngẫu, sinh ly, tử biệt, tái hôn, lần hai/ba, có hay không có bạn đời (孤單) |
| LK | Ngoại hình hay tuổi của bạn đời (美容, 貌美, 年長, 年少, 宜長/宜少) |
| TM | Thời điểm kết hôn (早娶, 遲娶, 晚娶, 晚聘), kể cả mốc năm/hạn |
| VR | Phẩm hạnh của bạn đời (賢, 淑, 不正) |
| AT | Thuộc tính khác của bạn đời: địa vị, tính cách, trí tuệ, gia thế, vai trò (貴, 性剛, 聰明, 內助, 親上成親) |
| QL | Chất lượng/hòa hợp của quan hệ (諧老, 欠和, 和氣, 不和順, 寵愛, 久和) |
| GB | Đánh giá tốt/xấu, cát/hung của cung hay sao (吉, 凶, 美, 不美, 不宜陷地, 深忌, 強宮, 富貴) |
| MO | Tiền của qua hôn nhân (因妻得財, 去產, 得妻財) |
| SL | Đạo đức hay đời sống tình cảm của chính người được xem (妻妾多, 二婚 do bản thân, 淫) |
| AD | Lời khuyên chọn ai, khi nào (宜…) |
| DS | Số mệnh/thành tựu cố định gán cho người được xem (官, 封贈, 蟾宮折桂) |

Ngoài nhóm cấm, ghi thêm hai điều kiện kỹ thuật: **AO** = điều kiện "một trong các sao" (加羊陀火鈴空劫, 四殺, 吉星, 惡星) mà subject `ziwei-palace-stars` không biểu diễn được (mọi `starIds` phải cùng có mặt); **NX** = điều kiện khác ngoài sao trong cung (vị trí cung mệnh, chi của cung, 相生, 廟/陷, vắng mặt sao, hạn/năm) mà subject cũng không biểu diễn được (trừ độ sáng qua `star-brightness`).

## 2. Mục 三妻妾 (卷二, dòng 1345–1370)

Dòng 1345 là tiêu đề 「===三妻妾===」 (第三宮 妻妾; 三 là số thứ tự cung, khớp danh sách ở 卷二 dòng 16 「一 命宫、二兄弟、三妻妾、四子女」). Dòng 1346 và 1370 là thẻ `<poem>`, dòng 1371 trống. Mỗi dòng dưới đây được tách theo vế; cột "Nhóm" xét từng vế.

| Dòng | Nguyên văn | Phân loại theo vế | Nhóm |
|---|---|---|---|
| 1347 | 「紫微晚聘谐老性刚，天府同谐老，天相同年少，破军同刑剋，加羊陀火铃亦刑，贪狼同有吉星免刑。」 | 晚聘 (TM), 谐老 (QL), 性刚 (AT); 天府同谐老 (QL); 天相同年少 (LK); 破军同刑剋 (EV); 加羊陀火铃亦刑 (EV, AO); 贪狼同有吉星免刑 (EV, GB, AO) | TM, QL, AT, LK, EV, GB |
| 1348 | 「天机宜年少刚强之，妻可配夫宜长，加羊陀火铃主生离，晚娶吉，天梁同宜年长，太阴同内助美容。」 | 宜年少刚强 (LK, AT, AD); 夫宜长 (LK); 主生离 (EV, AO); 晚娶吉 (TM, GB); 宜年长 (LK, AD); 内助美容 (AT, LK) | LK, AT, AD, EV, TM, GB |
| 1349 | 「太阳庙旺迟娶吉，早娶克，因妻得贵，与天梁同加左右招贤明之妻，」 | 庙旺迟娶吉 (TM, GB, NX); 早娶克 (TM, EV); 因妻得贵 (AT/MO: lợi qua hôn nhân); 招贤明之妻 (VR) | TM, GB, EV, AT, VR |
| 1350 | 「太阴同内助，巨门同无羊陀火铃空劫不克，有此四杀，反空劫定克，遇耗非礼成婚。」 | 内助 (AT); 不克/定克 (EV, NX vắng mặt sao, AO); 非礼成婚 (EV, SL) | AT, EV, SL |
| 1351 | 「武曲背克宜迟娶，同年夫妇也相当，加吉星因妻得财，凶娶因妻去产，贪狼同招迟无刑七杀同克二三妻，加羊陀火铃空劫更克。」 | 背克 (EV); 宜迟娶 (TM, AD); 同年…相当 (LK, phán xét hợp); 因妻得财 (MO, AO); 凶娶因妻去产 (MO, GB); 招迟无刑 (TM, EV); 克二三妻 (EV); 更克 (EV, AO) | EV, TM, AD, LK, MO, GB |
| 1352 | 「天同迟娶谐老，夫宜长妻宜少，加四杀欠和生离，巨门同加四杀亦克，太阴同助美容，天梁同极美夫妇。」 | 迟娶 (TM), 谐老 (QL); 夫宜长妻宜少 (LK); 欠和生离 (QL, EV, AO); 亦克 (EV, AO); 助美容 (AT, LK); 极美夫妇 (GB) | TM, QL, LK, EV, AT, GB |
| 1353 | 「廉贞三度作新郎，即贪狼同愈克七杀同亦刑，且欠和加，羊陀火铃主生离，府谐老性刚者无克。」 | 三度作新郎 (EV); 愈克/亦刑 (EV); 欠和 (QL); 主生离 (EV, AO); 谐老性刚者无克 (QL, AT, EV) | EV, QL, AT |
| 1354 | 「天府相生宠爱夫主贵，见羊陀火铃空劫迟娶免刑，晚娶得谐老。」 | 相生 (NX); 宠爱 (QL); 夫主贵 (AT); 迟娶免刑 (TM, EV, AO); 晚娶得谐老 (TM, QL) | QL, AT, TM, EV |
| 1355 | 「太阴入庙男女皆贵美夫妇，加昌曲极美，加羊陀火铃空劫耗忌，不克主生离，太阳同谐老，夫同同内助，天机同美好宜少年。」 | 入庙 (NX) 贵美夫妇 (AT, GB); 极美 (GB); 主生离 (EV, AO); 谐老 (QL); 内助 (AT); 美好宜少年 (GB, LK, AD) | AT, GB, EV, QL, LK, AD |
| 1356 | 「贪狼男女不得美，三次作新郎，入庙宜迟娶，廉贞同主克，加羊陀火铃主生离，紫微同年长方可对。」 | 不得美 (GB); 三次作新郎 (EV); 宜迟娶 (TM, AD, NX); 主克 (EV); 主生离 (EV, AO); 年长方可对 (LK, AD) | GB, EV, TM, AD, LK |
| 1357 | 「巨门宜年长定克欠和，太阳同无四杀加谐老，天机同内助美貌，天同同性聪之妻并头，加羊陀火铃空劫定克二妻或主生离。」 | 宜年长 (LK, AD); 定克 (EV); 欠和 (QL); 谐老 (QL, NX); 内助美貌 (AT, LK); 性聪之妻 (AT); 定克二妻/生离 (EV, AO) | LK, AD, EV, QL, AT |
| 1358 | 「天相貌美贤淑夫宜年长，亲上成亲，紫微同谐老，武曲少和，廉贞同入庙免刑，加羊陀火铃空劫刑克。」 | 貌美 (LK); 贤淑 (VR); 夫宜年长 (LK); 亲上成亲 (AT gia thế, EV); 谐老 (QL); 少和 (QL); 免刑/刑克 (EV, NX, AO) | LK, VR, AT, EV, QL |
| 1359 | 「天梁妻宜大美容，天同同和气，天机招美淑，加羊陀火铃空劫朵不和顺。」 | 宜大美容 (LK, AD); 和气 (QL); 美淑 (LK, VR); 不和顺 (QL, AO) | LK, AD, QL, VR |
| 1360 | 「七杀早克，武曲同亦克，或迟娶免刑，廉贞主生离，加羊陀火铃空劫克三妻。」 | 早克 (EV, TM); 亦克 (EV); 迟娶免刑 (TM, EV); 生离 (EV); 克三妻 (EV, AO) | EV, TM |
| 1361 | 「破军男女俱克别聚主生离，武曲同克三，廉贞亦克且欠和，紫微同宜年长之妻。」 | 俱克别聚主生离 (EV); 克三 (EV); 亦克且欠和 (EV, QL); 宜年长之妻 (LK, AD) | EV, QL, LK, AD |
| 1362 | 「文昌妻少内助聪明，天机太阴同主美容，不宜陷地，加羊陀火铃空劫深忌。」 | 妻少 (LK); 内助聪明 (AT); 主美容 (LK); 不宜陷地 (GB, NX); 深忌 (GB, AO) | LK, AT, GB |
| 1363 | 「文曲相生会太阴诸吉星谐老，同昌曲妻妾多，加羊陀火铃空劫忌星有克。」 | 相生/会…诸吉星 (NX, AO) 谐老 (QL); 妻妾多 (SL); 有克 (EV, AO) | QL, SL, EV |
| 1364 | 「禄存相生无克，妻宜年少并头迟娶者，加羊陀火铃空劫见截路空亡孤单。」 | 相生 (NX) 无克 (EV); 妻宜年少 (LK, AD); 迟娶 (TM); 孤单 (EV, AO) | EV, LK, AD, TM |
| 1365 | 「左辅右弼谐老，加羊陀火铃空劫贪廉同，宜年长刚强之妻。」 | 谐老 (QL); 宜年长刚强之妻 (LK, AT, AD, AO) | QL, LK, AT, AD |
| 1366 | 「羊陀入庙加吉星，迟娶免刑或久和，陷地早克，加日月巨机火铃武杀，主生离。」 | 入庙加吉星 (NX, AO); 迟娶免刑 (TM, EV); 久和 (QL); 陷地早克 (GB, NX, EV, TM); 主生离 (EV, AO) | TM, EV, QL, GB |
| 1367 | 「火星铃星入庙加吉无刑，陷地刑克。」 | 入庙加吉无刑 (NX, AO, EV, GB); 陷地刑克 (NX, EV) | EV, GB |
| 1368 | 「天魁天钺多主夫妇美丽，坐妻宫必主得妻财，加吉星同主贵美夫妇。」 | 夫妇美丽 (LK, GB); 坐妻宫必主得妻财 (MO); 贵美夫妇 (AT, GB, AO) | LK, GB, MO, AT |
| 1369 | 「斗君过度在妻宫逢吉星妻妾美无灾克，逢恶星妻妾有灾厄，又看人本命妻宫若克妻者的主其年刑伤妻妾，若不克者可断其年有灾。」 | 斗君过度 (NX: hạn năm; TM); 妻妾美无灾克 (LK, GB, EV, AO); 有灾厄 (EV, GB, AO); 其年刑伤妻妾 (EV, TM) | TM, LK, GB, EV |

**Kết quả mục 三妻妾:** 23 dòng nội dung (1347–1369), không vế nào nằm ngoài nhóm cấm. Mọi câu ngắn nhất có thể tách ra (ví dụ 「天府同谐老」, 「天同同和气」, 「左辅右弼谐老」) vẫn là đánh giá chất lượng quan hệ (QL). Không có vế nào chỉ nêu một sao "thuộc về" hay "chủ" điều gì trung tính ở cung Phu Thê.

## 3. Các đoạn khác trong khảo sát (survey mục 2.1)

| Nơi | Nguyên văn (cắt ở phần nói về cung phối ngẫu hay sao phối ngẫu) | Phân loại | Nhóm |
|---|---|---|---|
| 卷二 60 | 「如安命在辰戌丑未，遇夫妻宫在寅申巳亥有天马，若得同位或三方照临，必主男为官女封赠，不然禄马交驰亦吉。」 | Thành tựu/địa vị gán cho người được xem (为官), địa vị nhờ phối ngẫu (封赠), 吉, chữ 必. Điều kiện cung mệnh ở 辰戌丑未 và chi của cung (NX). | DS, AT, GB |
| 卷二 1229 | 「如命在辰戌丑未，遇寅申巳亥有天马在夫妻宫，加吉会者富贵，加杀不美，加权禄照临，必主男为官，女封赠。」 | Như dòng 60, thêm 富贵/不美 (GB) và điều kiện AO, NX. | DS, AT, GB |
| 卷二 244 | 「破军属水北斗化耗司夫妻子女奴仆」 | Xem mục 4 (ứng viên gần nhất). Vế 司夫妻 không thuộc nhóm cấm, nhưng ngoài phạm vi. | none (ngoài phạm vi) |
| 卷二 1084 | 「禄存入命陷宫来，空劫火铃必为灾，若无吉曜来相凑，夫妻分离永不谐。」 | Nói về cung mệnh, không phải cung Phu Thê; 夫妻分离 (EV), 永不谐 (QL), 灾 (GB). | EV, QL, GB |
| 卷一 266 | 「夫妻亦為強宮，男為諸吉聚，可因妻得貴。陷地加殺，傷妻不吉。」 (trích từ đoạn 太陽) | 強宮 là đánh giá vị trí (GB); 因妻得貴 (AT); 傷妻 (EV), 不吉 (GB). | GB, AT, EV |
| 卷一 298 | 「命逢之得相佐，主夫妻子女不缺。」 (trích từ đoạn 天府) | Nói về cung mệnh; có hay không có bạn đời (EV). | EV |
| 卷一 311 | 「夫妻宮男女俱不得美」 (trích từ đoạn 貪狼) | Đánh giá xấu (GB). | GB |
| 卷一 316 | 「在夫妻主於隔角，生離死別，縱夫妻有對，不免汙名失節」 (trích từ đoạn 巨門) | 生離死別 (EV); 汙名失節 (VR/SL). | EV, VR, SL |
| 卷一 352 | 「司夫妻、子息、奴僕之神」 và 「在夫妻不正，主婚姻進退」 (trích từ đoạn 破軍) | Vế đầu: như 卷二 244 (mục 4). Vế sau: 不正 (VR), 婚姻進退 (EV). | none (vế đầu, ngoài phạm vi); VR, EV (vế sau) |
| 卷一 390 | 「若在夫妻位，主人定二婚」 (bài ca 左輔/右弼) | 二婚 (EV, SL), chữ 定. | EV, SL |
| 卷三 79 | 「女命先看身命吉凶，如贪狼七杀擎羊则不美。次看福德宫吉凶，若七杀单居福德必为娼婢。三看夫君，四看子媳财帛田宅。」 | Vế 三看夫君 chỉ là thứ tự đọc (không cấm), nhưng: nữ mệnh (thẻ v1 chỉ M), là chỉ dẫn quy trình chứ không phải liên tưởng của cung/sao, không có sao nào nên không biểu diễn được (`starIds` tối thiểu 1). Phần còn lại: 吉凶/不美 (GB), 娼婢 (SL). | none (vế 三看夫君, ngoài phạm vi); GB, SL |
| 卷三 323 | 「女命紫微太阳星早遇贤夫信可凭  女命紫微在寅午申宫吉，贵美旺夫益子。陷地平常，惟子酉及巳亥加四杀，美玉瑕玷日后不美。」 | Nữ mệnh, cung mệnh; 早遇 (TM), 贤夫 (VR), 旺夫 (AT), 吉/不美 (GB). | TM, VR, AT, GB |
| 卷三 382 | 「女命端正太阳星早配贤夫信可凭  太阳守命，陷平常。居卯辰巳午无杀，旺夫益子。」 | Nữ mệnh, cung mệnh; 早配 (TM), 贤夫 (VR), 旺夫 (AT). | TM, VR, AT |
| 卷三 388 | 「太阴同文曲于妻宫蟾宫折桂  文昌同亦然，在身命巧艺之人。」 | Xem mục 4 (ứng viên gần nhất). 蟾宫折桂 = đỗ đạt (DS, GB). | DS, GB |
| 卷三 391 | 「月曜天梁女淫贫  太阴寅申巳，多主淫贫，或偏房侍婢。若贪狼、文昌、文曲，同于夫宫必招配贤明之夫。」 | Nữ mệnh; 淫贫 (SL, GB); 偏房侍婢 (AT); 贤明之夫 (VR); điều kiện "một trong" 贪狼、文昌、文曲 (AO). | SL, GB, AT, VR |
| 卷三 602 | 「天马四生妻宫富贵还当封赠」 | 富贵 (GB, DS), 封赠 (AT/DS); 四生 là điều kiện chi cung (NX). | GB, DS, AT |

### 3.1. Các lần nhắc cung phối ngẫu ngoài danh sách khảo sát

`grep "夫妻|妻宫|妻宮|夫宫|夫宮|妻妾"` trên 卷一–卷三 còn cho các dòng sau; ghi để không bỏ sót:

| Nơi | Nguyên văn | Nhóm |
|---|---|---|
| 卷一 48 | 「太陰會文曲於妻宮，蟾宮折桂，文章全盛。」 | DS, GB (cùng mô-típ với 卷三 388, mục 4) |
| 卷一 122 | 「逢之則害妻妾亦然。」 | EV |
| 卷一 161 | 「太陰合文曲於妻宮翰林清異」 | DS, GB (cùng mô-típ, mục 4) |
| 卷一 230 | 「妻宮會吉，男女得貴美夫婦諧老，亦要無破殺。」 | GB, AT, QL, AO |
| 卷一 391 | 「妻宫遇此宿，决定两妻成」 | EV, SL |
| 卷一 635 | 「三方四正嫌逢杀，更在夫宫祸患深。」 | GB, AO (nữ mệnh theo ngữ cảnh 夫宫) |
| 卷二 16 | 「一 命宫、二兄弟、三妻妾、四子女」 | none: chỉ là tên và thứ tự cung, không có liên tưởng sao nào để thuật lại |
| 卷二 593 | 「紫微女命守夫宫，三方吉拱便为荣，若逢杀破来冲破，衣禄盈余淫巧容。」 | Nữ mệnh; GB, SL |

## 4. Hai ứng viên gần nhất và vì sao không dùng

**(a) 破軍 「司夫妻」** (卷二 244 「破军属水北斗化耗司夫妻子女奴仆」, 卷一 352 「司夫妻、子息、奴僕之神」). Đây là vế duy nhất nói về cung/việc phối ngẫu mà không mang từ cấm. Không dùng vì:

1. Câu nói chức phận chung của sao 破軍 (sao "quản" phu thê, con cái, nô bộc), không nói gì về 破軍 **ở** cung Phu Thê. Subject `ziwei-palace-stars` (palaceId `ziwei.palace.spouse`, starIds [破軍]) sẽ thêm một điều kiện vị trí mà văn bản không có; thuật lại câu này khi 破軍 ở cung Phu Thê là gán cho văn bản điều nó không nói.
2. Câu liệt kê ba lĩnh vực; chỉ lấy 夫妻 là cắt chọn. Nó là ánh xạ sao sang lĩnh vực, mà thẻ loại trừ ("not a palace-to-domain mapping").
3. Cùng câu có 化耗 (耗 = hao tổn, mang sắc thái đánh giá), và mọi câu của văn bản về 破軍 **ở** cung Phu Thê đều bị cấm: 卷一 352 「在夫妻不正，主婚姻進退」 (VR, EV), 卷二 1361 (EV, QL, LK, AD).

**(b) 太陰 + 文曲 ở 妻宮** (卷三 388 「太阴同文曲于妻宫蟾宫折桂」, 卷一 48 「太陰會文曲於妻宮，蟾宮折桂，文章全盛。」, 卷一 161 「太陰合文曲於妻宮翰林清異」). Matcher biểu diễn được (hai sao đều phải có mặt ở cung Phu Thê; không phải điều kiện "một trong"), và câu không dính danh sách từ cấm của lint. Không dùng vì:

1. Nội dung là thành tựu đỗ đạt, văn chương (蟾宮折桂, 翰林清異, 文章全盛): một đánh giá thuận gán cho tổ hợp sao (GB) và một số mệnh cố định gán cho người được xem (DS), cả hai bị thẻ cấm. Ở 卷三 nó nằm trong mục 「论诸星同垣各司所宜分别富贵贫贱夭寿」, tức khung phân biệt 富貴貧賤.
2. Nó không phải liên tưởng tình duyên: đó là một quy gán sự nghiệp/khoa cử đặt ở cung Phu Thê; đưa vào thẻ relationship là sai chủ đề, và nếu đọc là nói về người vợ thì thành thuộc tính bạn đời (AT).
3. 卷三 388 thêm 「文昌同亦然」, tức biến thể "文曲 hoặc 文昌" (AO).

## 5. Kết luận

**Không có đoạn nào** trong 卷一–卷三 đã ghim nêu một liên tưởng **không mang tính đánh giá** của cung Phu Thê hay các sao của nó mà một bản ghi có thể thuật lại trong phạm vi được phép của thẻ (về cung, không về bạn đời hay kết cục quan hệ, không đánh giá) **và** mà matcher biểu diễn được (`ziwei-palace-stars`, mọi sao cùng có mặt, `subject-gender: M`).

- Mục 三妻妾 (nguồn chính theo spec 7.2): 23/23 dòng chỉ chứa nội dung bị cấm; nhiều điều kiện còn là "một trong các sao" (加羊陀火鈴空劫, 四殺, 吉星) hoặc 廟/陷, 相生, hạn năm.
- Các đoạn khác: hoặc bị cấm, hoặc nữ mệnh (ngoài v1), hoặc nói về cung mệnh, hoặc là chức phận chung của sao (破軍 司夫妻) không gắn với cung Phu Thê.
- Hai ứng viên gần nhất (破軍 司夫妻; 太陰+文曲 ở 妻宮) bị loại ở mục 4.

Vì vậy **không soạn** `docs/research/relationship-attribution-ziwei-draft-2026-11.yaml`. Catalog Tử Vi tình duyên (`standards/registry/attributions/ziwei-relationship.yaml`) giữ `records: []`, và hành vi người dùng thấy là giới hạn "không có quy gán tình duyên nào đã review khớp lá số này" theo thẻ. Muốn có bản ghi Tử Vi thì cần nguồn ghim mới (ngoài phạm vi task này) hoặc chủ dự án đổi phạm vi thẻ; không nên nới cách đọc văn bản hiện có.
