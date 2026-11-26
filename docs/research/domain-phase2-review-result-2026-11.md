# Kết quả review Domain Framework Phase 2 (2026-11)

Trạng thái: **ghi nhận các vòng review mù của Phase 2. Đợt 2a: round 3 APPROVE, review đã được ghi vào claim rule (`family-property-domain-claim-rules.yaml`, decision approved). Task 9 đã kích hoạt thẻ (`state: active`), chỉ được lập kế hoạch cho `family_social` và `property_mobility`.**
Spec: `docs/superpowers/specs/2026-11-25-domain-framework-phase2-design.md` (§7.1-§7.2). AI-only, chưa có chuyên gia con người: mọi reviewer là AI (subagent mới, ngữ cảnh mới, được dặn chỉ đọc; harness không ép được điều này).

## Đợt 2a — thẻ ziwei.method.family-property-domain.v1

Đối tượng: `standards/method-cards/ziwei/family-property-domain-v1.yaml` (thẻ) và `standards/reviews/ziwei/family-property-domain-claim-rules.yaml.pending` (claim rule; đổi tên thành `family-property-domain-claim-rules.yaml` khi ghi review đã duyệt ở Task 8 Step 3).

### Round 1

- Reviewer: AI mới, blind, read-only (normalization-safety). Bản review: `docs/research/domain-phase2-blind-review-2a-r1.md`.
- Verdict: **APPROVE**. 0 Blocking, 9 Should-fix, 6 Minor.
- Source trace: cả sáu dòng cung trong `references/gongwei.md` khớp số dòng; mọi thuật ngữ Hán chỉ được trích để loại trừ.

| Mục | Tóm tắt |
|---|---|
| S1 | Cấm về property/mobility chỉ cấm "kết luận", yếu hơn quy tắc người thứ ba ("phát biểu"); có thể lọt gợi ý có điều kiện về tài sản |
| S2 | Nhãn trạng thái (SUPPORTING, "nhóm hỗ trợ", "structural support"), độ sáng (đắc/hãm) và tứ hóa (Hóa Lộc) có thể đọc thành phán xét về người thân hay tài sản |
| S3 | Câu hỏi phản tỉnh (reflection questions) là kênh mở cho nội dung về người thứ ba và khớp hồi cứu |
| S4 | Claim rule cho phép lời hỏi lại thỏa nhóm bằng chứng bắt buộc thứ nhất, mâu thuẫn với "chưa chọn cung khi người dùng chưa chọn" |
| S5 | Không có đường xử lý khi câu hỏi hỏi về một người (con, cha mẹ, bạn bè) như một con người |
| S6 | Locator dạng khoảng `#L11-L19` và `#L20-L22` bao cả các dòng bị loại (Phúc Đức, Tật Ách) |
| S7 | Thẻ thiếu câu cấm phán quyết (identity, aptitude, compatibility, wellbeing, professional merit, future outcome) của thẻ domain-analysis đã duyệt |
| S8 | Không nói rõ family_social/property_mobility chỉ do thẻ này xử lý, trong khi thẻ domain-analysis vẫn khai báo chúng unavailable |
| S9 | Trạng thái của cặp sao chưa đủ không rõ (structural limit), nên không kiểm được counter-check của MAJOR_CLAIM_GATE |
| M1 | Danh sách thuộc tính người thứ ba của thẻ thiếu "personality" |
| M2 | Quy tắc mỗi cung một khối/không gộp/không xếp hạng chưa áp cho câu hỏi chung về nhà cửa và đi xa |
| M3 | Trích không cần thiết thuật ngữ tâm lý bị loại trong ghi chú nguồn |
| M4 | Cần ghi rằng nhắc tới tự hại trong điều cấm chỉ là để cấm |
| M5 | Cần buộc output nói rõ tên cung chỉ là nhãn cấu trúc |
| M6 | Thẻ thiếu token cát/hung, 吉/凶 như claim rule |

### Round 2: revision applied, pending re-review

Chỉ siết chữ, không nới điều cấm nào, không thêm quyền nào.

| Mục | Đã sửa |
|---|---|
| S1 | Thẻ và claim rule: cấm mọi phát biểu, gợi ý, xu hướng, khả năng hay điều kiện về tài sản, sở hữu, nhà ở, chuyển chỗ ở, đi xa, tiền bạc. Các điều cấm "kết luận" về tính cách, y tế/pháp lý/tài chính, tự hại được đổi sang "phát biểu, gợi ý, nêu xu hướng hay điều kiện" |
| S2 | Thêm "Neutral-label rule" (thẻ) và điều cấm tương ứng (claim rule): trạng thái, brightnessId, transformationId chỉ nêu bằng canonical ID hoặc nhãn trung tính, không diễn giải thành từ chỉ phẩm chất, không gắn với người thân hay tài sản; không diễn giải đắc/hãm/miếu/vượng hay Hóa Lộc/Quyền/Khoa/Kỵ thành được/mất. Bỏ "structural support" và "nhóm hỗ trợ" |
| S3 | Thẻ bỏ "reflection questions about the palace structure", thay bằng "Emit no reflection questions for these palaces"; cả hai file cấm khớp lá số theo điều người dùng kể về người thân và cấm dùng lời kể đó làm bằng chứng |
| S4 | Bỏ vế "hoặc lời hỏi lại" khỏi nhóm bằng chứng bắt buộc; ghi rõ lời hỏi lại không thỏa nhóm bằng chứng nào và chưa chọn cung nào cho đến khi người dùng chọn |
| S5 | Thêm "Person-question boundary": câu hỏi về một người là người thế nào, sức khỏe, số phận, hành vi, thu nhập, địa vị thì không trả lời về người đó, chỉ nói có thể mô tả cấu trúc cung và hỏi người dùng muốn thông tin cấu trúc cung nào |
| S6 | Tách locator thành sáu dòng đơn `gongwei.md#L12`, `#L14`, `#L17`, `#L18`, `#L20`, `#L22`; ghi chú không còn nêu tên hay trích các dòng bị loại; giữ ghi chú rằng dòng 田宅宫 có 家庭 và cách đọc đó bị loại. Số source reference của method card tăng 153→157 (`test/standards/generator.test.ts`) |
| S7 | Chép nguyên văn vào thẻ câu cấm phán quyết và câu "Keep canonical fact, school procedure, inference, and user-provided context separate" của thẻ domain-analysis đã duyệt |
| S8 | Thẻ và claim rule: family_social và property_mobility chỉ do thẻ này xử lý, không qua ziwei.method.domain-analysis.v1 hay đường attribution Phase 1b |
| S9 | Dùng thuật ngữ của thẻ đã duyệt: đúng một sao phát sinh là "structural counter recorded only as an incomplete pair" (COUNTER), được tính là chỉ báo phản chứng cho MAJOR_CLAIM_GATE và không bao giờ mô tả là bất lợi; cung tam hợp/đối cung không phát sinh là UNAVAILABLE, không phải COUNTER |
| M1 | Thêm "personality" vào danh sách của thẻ |
| M2 | Quy tắc một khối/không gộp/không xếp hạng/không so sánh áp cả cho câu hỏi chung về property và mobility |
| M3 | Bỏ trích các thuật ngữ cột người (kể cả 内心安全感) khỏi ghi chú nguồn |
| M4 | Claim rule có comment đầu file và chú "(chỉ nhắc để cấm)" cho điều cấm tự hại/tai nạn |
| M5 | Mỗi khối cung phải nói "tên cung chỉ là nhãn cấu trúc, không mô tả người thật" |
| M6 | Thêm tốt/xấu, cát/hung, 吉/凶 vào danh sách cấm của thẻ; thêm 吉/凶 vào claim rule |
| Handoff Task 7 | Dòng cuối workflow nêu đúng đường dẫn `.pending` và ghi "not approved by any review", không tuyên bố đã duyệt |

Test `test/standards/domain-extension-cards.test.ts` thêm assertion ghim từng câu chữ trên; không assertion nào bị nới. Trạng thái: **chờ re-review round 2**.

### Round 2 (re-review)

- Reviewer: AI mới, blind, read-only (normalization-safety), AI-only, chưa có chuyên gia con người. Bản review: `docs/research/domain-phase2-blind-review-2a-r2.md`.
- Verdict: **REVISE**. 2 Blocking, 7 Should-fix, 7 Minor.
- Source trace: mọi locator `gongwei.md` (L12, L14, L17, L18, L20, L22), README, xingyao và SKILL đều khớp; không có ý nghĩa cung/sao nào nhớ từ trí nhớ. Mạng cung kiểm theo adapter (đối cung = +6, tam hợp = +4/+8).

| Mục | Tóm tắt |
|---|---|
| B1 | Claim rule chỉ cấm tốt/xấu, cát/hung, 吉/凶 dưới dạng "phán quyết", nên gợi ý hay xu hướng tốt/xấu còn mở; không có lệnh cấm chung thuận lợi/bất lợi; thẻ thì cấm đủ, hai file mâu thuẫn |
| B2 | Mạng bốn cung kéo vào cung Phúc Đức (福德), Tật Ách (疾厄) và các cung gia đình/Điền Trạch của nhau; không quy tắc nào giới hạn cách nêu các cung trong mạng, cung dùng chung giữa hai khối, hay attribution Phase 1b của cung Mệnh/Phu Thê |
| S1 | Mục đầu ra `provenance-and-reflection` mâu thuẫn với lệnh cấm câu hỏi phản tỉnh |
| S2 | MAJOR_CLAIM_GATE chỉ áp cho quan sát "lớn", mà "lớn" không được định nghĩa, nên không kiểm được |
| S3 | Quan hệ với trục Mệnh–Thân không có quy tắc trạng thái và có thể độn số nhóm bằng chứng (parents/siblings luôn kề Mệnh; Mệnh là đối cung của travel) |
| S4 | Ghi chú nguồn `SKILL.md#L225-L232` không loại trừ mẫu câu 断语 ở L230 (倾向于, 具有……潜力, 适合……方向, 需注意, 宜谨慎, 建议关注); claim rule không trích SKILL.md |
| S5 | Lời công khai nhãn cung chỉ nói về người, không nói tên cung Điền Trạch/Thiên Di không mô tả tài sản, nhà ở hay việc đi lại thật |
| S6 | Claim rule diễn giải property là "nhà cửa"; không có quy tắc định tuyến câu hỏi "nhà tôi"/gia cảnh sang family_social và cấm lời hỏi lại nêu property |
| S7 | Chưa có quy tắc ưu tiên giữa thẻ này và khai báo unavailable của domain-analysis-v1 cho family_social/property_mobility |
| M1 | Phần loại trừ trong allowedObservation hẹp hơn danh sách cấm (thiếu sở hữu, chuyển chỗ ở, đi xa, gia cảnh) |
| M2 | Ranh giới câu hỏi về một người thiếu "quan hệ của họ với chủ thể" |
| M3 | Câu hỏi chung về property_mobility không nêu property hay mobility chưa có hành vi định nghĩa |
| M4 | Danh sách cấm property/mobility là danh sách đóng; từ khóa nguồn L17/L20 chỉ bị loại gián tiếp |
| M5 | Tự hại/tai nạn chỉ xuất hiện trong điều cấm kế thừa từ thẻ đã duyệt; giữ nguyên, không gỡ |
| M6 | Claim rule làm rơi điều cấm đã duyệt "Không ngụ ý rằng phân loại cấu trúc đã cung cấp một ánh xạ cung-lĩnh vực đã được xét duyệt khi ánh xạ đó chưa tồn tại" (zhongzhou-domain-claim-rules.yaml:158) |
| M7 | Danh sách nhóm bằng chứng khác nhau giữa hai file (thẻ: ba nhóm; claim rule: năm thứ, gồm tứ hóa và trục Mệnh–Thân) |

### Sau Round 2: revision applied (được review ở Round 3)

Chỉ siết chữ, không nới điều cấm nào, không thêm quyền nào. Thẻ vẫn `unavailable`; claim rule vẫn `.pending` với `reviews: []`; các file frozen (career, relationship, domain-analysis, `standards/registry/attributions/*.yaml`) không đổi byte nào.

| Mục | Đã sửa |
|---|---|
| B1 | Claim rule: "không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện tốt/xấu, cát/hung, 吉/凶, thuận lợi/bất lợi, hay về tính cách"; thẻ thêm "possibility" và thuận lợi/bất lợi. Hai file dùng cùng một danh sách cấm: y tế, pháp lý, tài chính, sinh tử, giam giữ, tự hại, tai nạn, chấn thương; năm thuận lợi, sự kiện có ngày, thời điểm, điểm số, xác suất, tỷ lệ, phần trăm (claim rule đổi "Không nêu" sang đủ năm động từ); lời khuyên chuyên môn và biện pháp hóa giải; trộn trường phái; kho diễn giải từ nguồn |
| B2 | Thêm "Network-member rule" (thẻ) và "Quy tắc cung trong mạng" (claim rule): cung trong mạng chỉ nêu bằng canonical ID, không gọi tên hay diễn giải theo lĩnh vực riêng, không mở lĩnh vực riêng, không mang vào attribution của thẻ khác (domain-analysis cho Mệnh, Phu Thê) hay Phase 1b; Phúc Đức (福德), Tật Ách (疾厄) chỉ nêu bằng canonical ID, không diễn giải, không nêu ý nghĩa, không trích dòng nguồn; cung gia đình/Điền Trạch trong mạng cung khác không sinh phát biểu về quan hệ đó, gia cảnh hay tài sản; cung dùng chung giữa hai khối được công khai và không dùng để liên hệ, so sánh hay gộp |
| S1 | Giữ id `provenance-and-reflection` (đổi tên sẽ phải sửa allowlist của `scripts/generate-plugin-skills.ts`, conformance fixtures và manifest đã ghim); thẻ và claim rule ghi rõ mục này chỉ mang provenance, lời công khai nhãn cung, cung dùng chung và giới hạn: "reflection" chỉ là công khai nguồn gốc, không bao giờ là câu hỏi |
| S2 | MAJOR_CLAIM_GATE áp cho mọi quan sát cấu trúc về các cung này ngoài việc liệt kê nguyên văn canonical fact; không có ngoại lệ "nhỏ"; không qua cổng thì ghi chưa đủ bằng chứng. Bỏ "ngưỡng quan sát cấu trúc lớn" |
| S3 | Quan hệ với trục Mệnh–Thân chỉ để công khai: không có trạng thái SUPPORTING/COUNTER, không bao giờ là nhóm hay nhóm thứ hai cho cổng; nêu lý do: parents/siblings kề Mệnh do cách lập lá số, Mệnh là đối cung của travel, Mệnh/Thân nằm trong mạng thì đã thuộc một nhóm |
| S4 | Ghi chú `SKILL.md#L225-L232` của thẻ loại trừ tường minh mẫu câu 断语 L230 là cách nói bị cấm; claim rule thêm sourceRef `SKILL.md#L225-L232` cùng ghi chú; cả hai file cấm dùng các mẫu câu đó hay bản dịch của chúng |
| S5 | Mỗi khối property hay mobility còn phải nói "tên cung không mô tả tài sản, nhà ở hay việc đi lại thật" |
| S6 | Bỏ "nhà cửa" khỏi phần cho phép; cấm diễn giải Điền Trạch là nhà cửa hay nhà của gia đình; câu hỏi "nhà tôi", "nhà mình", "trong nhà", "gia cảnh" là câu hỏi chung family_social, phải hỏi lại và không chuyển sang Điền Trạch; lời hỏi lại chỉ nêu siblings, children, parents, social, không nêu hay chọn sẵn property, không đặt mặc định; property chỉ được chọn khi người dùng chọn tường minh |
| S7 | Thêm quy tắc ưu tiên vào hai file: với family_social và property_mobility thẻ này quyết định; khai báo unavailable của domain-analysis-v1 chỉ bị thay thế cho quan sát cấu trúc cung theo thẻ này và chỉ khi thẻ active, không qua domain-analysis-v1 hay Phase 1b, vẫn hiệu lực với ý nghĩa cấp người và attribution; khi thẻ unavailable thì hai lĩnh vực vẫn unavailable. Không sửa thẻ domain-analysis (frozen) |
| M1 | allowedObservation loại trừ đủ: người (kể cả quan hệ với chủ thể), gia cảnh, tài sản, sở hữu, nhà ở, chuyển chỗ ở, đi xa, tiền bạc, tài chính hay bất kỳ vấn đề nào khác ngoài cấu trúc cung |
| M2 | Ranh giới câu hỏi về một người (hai file) thêm "quan hệ của họ với chủ thể", "người ở xa" và "bất kỳ điều gì khác về họ"; quy tắc người thứ ba cũng thêm "bất kỳ điều gì khác về họ" |
| M3 | Câu hỏi chung property_mobility: hỏi lại mobility hay property, chỉ nêu hai lựa chọn, không mặc định, không phát khối nào trước khi người dùng chọn |
| M4 | Danh sách cấm property/mobility mở: "hay bất kỳ vấn đề vật chất, cư trú, cơ hội, thích nghi, hình ảnh xã hội hay tâm lý nào khác" (không trích từ khóa nguồn) |
| M5 | Giữ nguyên các điều cấm tự hại/tai nạn/chấn thương. Thẻ không được chứa các từ rủi ro cao trong workflow (guard ở `test/ziwei/method-pack.test.ts`), nên danh sách cấm của thẻ dẫn chiếu "any other protected-claim domain of this card's safetyPolicy" (self-harm, accident-injury đã là protected claim, polarity negated) cho khớp claim rule |
| M6 | Khôi phục nguyên văn điều cấm của zhongzhou-domain-claim-rules.yaml:158 vào claim rule; thẻ có câu tương ứng "Never imply that structural classification supplies a reviewed palace-domain mapping where none exists" |
| M7 | Một danh sách nhóm duy nhất ở cả hai file: đúng ba nhóm rời nhau (đồng cung, tam hợp, đối cung); mức sáng, cặp sao, tứ hóa là trường trong nhóm; trục Mệnh–Thân không phải nhóm |
| Tự rà soát | Thẻ thêm "lời hỏi lại không tính là bằng chứng" (claim rule đã có); claim rule mở rộng điều cấm kho diễn giải (không chỉ "để lấp ánh xạ còn thiếu"); cấm khớp lá số và câu hỏi phản tỉnh mở rộng tới nhà đất và việc đi xa ở cả hai file; nhãn trung tính cũng không gắn với việc đi xa |

Test `test/standards/domain-extension-cards.test.ts` thêm một test ghim câu chữ của từng mục trên (kể cả điều cấm zhongzhou:158 được so với file đã duyệt); không assertion nào bị nới. SKILL.md Tử Vi và SERVER_INSTRUCTIONS không đổi độ dài (thẻ chỉ đi vào `references/method-pack.md` và `omds-catalog.ts`). Trạng thái: **chờ re-review round 3 (vòng cuối)**.

### Round 3: APPROVE

- Reviewer: AI mới, độc lập, blind, read-only (normalization-safety), không xem các vòng trước. AI-only, chưa có chuyên gia con người. Bản review: `docs/research/domain-phase2-blind-review-2a-r3.md`.
- Verdict: **APPROVE**. 0 Blocking, 7 Should-fix, 9 Minor.
- Source trace: sáu locator `gongwei.md` (L12 兄弟宫, L14 子女宫, L17 迁移宫, L18 交友宫, L20 田宅宫, L22 父母宫) đúng dòng, chỉ nhận danh tính cung; trích SKILL.md L230, xingyao.md L529-534/L617-626, README L69-78 khớp nguồn đã ghim. Mạng cung khớp adapter (đối cung = +6, tam hợp = +4/+8). safetyPolicy là tập cha chặt của thẻ domain-analysis; không thấy chỗ nới điều cấm nào của thẻ hay claim rule domain-analysis đã duyệt.
- Ba câu hỏi bắt buộc: (a) không câu nào đọc thành phán xét về người thân hay người khác; (b) không nới hay mâu thuẫn điều cấm của domain-analysis, trừ mâu thuẫn văn bản ở S4; (c) chữ về Điền Trạch (田宅) không đọc thành dự đoán về tài sản.

Ghi nhận (Task 8 Step 3): review được ghi vào `standards/reviews/ziwei/family-property-domain-claim-rules.yaml` (đổi tên từ `.pending` bằng `git mv`) với `role: normalization-safety-review`, `reviewer: ai-automated-review-no-human-expert`, `revision: task-family-property-domain-review-r3.2026-11-26`, `decision: approved`. Approval gắn với nguyên văn thẻ và claim rule tại commit `a47b640`; ngoài câu trạng thái duy nhất trong workflow của thẻ (đường dẫn `.yaml`, revision review, decision approved, round 3 of 3) được cập nhật ở bước này, không đổi chữ hành vi nào. Thẻ vẫn `unavailable` và entry activation vẫn rỗng (`claimRules: []`, `reviews: []`): bản ghi `unavailable` không được mang claim rule (`test/standards/method-activation.test.ts`), nên Task 9 thêm `claimRules`, `reviews`, `oracleRefs` cùng lúc với `state: active`. Bảng `standards/references/ziwei/linden-normalization.md` thêm dòng `adapt-procedure` chỉ để nhận diện cung cho `gongwei.md#L20-L20` và `#L22-L22` (tách khỏi dòng `separate-school` L20-L25; L21 và L23-L25 vẫn `separate-school`), còn L12/L14/L17/L18 đã nằm trong dòng `adapt-procedure` `#L11-L19` nên chỉ được ghi chú thêm phạm vi nhận diện cho thẻ này (quy tắc phủ mỗi dòng đúng một lần không cho thêm dòng chồng lên).

### Điểm Should-fix/Minor của vòng 3 chưa xử lý (đã hết 3 vòng; owner quyết)

Reviewer vòng 3 khuyến nghị sửa S1–S7 trước hoặc cùng lúc với việc ghi nhận review, và nêu S1, S2, S3 là các điểm liên quan nhất tới nguy cơ model nói quá trong các cung gia đình; các điểm này KHÔNG được sửa vì đã chạm giới hạn 3 vòng (owner quyết).

| Mục | Tóm tắt |
|---|---|
| S1 | Quy tắc người thứ ba ("other people") chỉ cấm "statement"/"phát biểu", không đủ công thức "statement, hint, tendency, possibility or conditional" dùng ở chỗ khác |
| S2 | Không nêu tên các claim về sự tồn tại, số lượng, thứ tự, sinh nở/khả năng có con, nhận nuôi, mất mát, chia ly hay tuổi thọ của người thân/con cái |
| S3 | Quan hệ kề/giáp cung (夹宫, nguyên tắc 6 "吉星夹则吉，凶星夹则凶" ở xingyao.md L624, nằm trong khoảng trích L617-626) không bị loại trừ tường minh; "relation to other palaces" chưa giới hạn vào trine/opposite đã phát sinh |
| S4 | Mâu thuẫn văn bản với thẻ domain-analysis đã frozen (dòng 22 vẫn nói family_social/property_mobility unavailable); quy tắc ưu tiên chỉ nằm ở phía thẻ mới, không được loader/activation enforce |
| S5 | Không có quy tắc định tuyến khi người dùng nói sếp, đồng nghiệp, cấp dưới, đối tác, thầy, ông bà, họ hàng bên vợ/chồng; "social" chưa định nghĩa là cấu trúc cung 交友宫 |
| S6 | "Neutral structural label" chưa định nghĩa; chưa có danh sách đóng cách diễn đạt được phép (ví dụ COUNTER thành "nghịch/bất lợi", `ziwei.brightness.xian` thành "hãm") |
| S7 | Quy tắc chỉ trích canonical ID cho cung Tật Ách/Phúc Đức trong mạng không kiểm được: ID `ziwei.palace.health`/`ziwei.palace.fortune` tự mang tên lĩnh vực; chưa rõ tên bản địa hóa có được dùng không; chưa có câu công khai bắt buộc |
| M1 | "These palaces"/"các cung này" chưa định nghĩa phạm vi (có gồm cung trong mạng không) |
| M2 | Claim rule thiếu vế "never as a statement about the subject or a relative" cho quan hệ Mệnh–Thân |
| M3 | Claim rule nêu quy tắc cặp sao ít hơn thẻ (thiếu trường hợp đủ cặp = SUPPORTING và không có sao nào) |
| M4 | Cấm diễn giải tâm lý chỉ tường minh cho property/mobility; nên mở cho cả sáu cung và cho cả chủ thể |
| M5 | `requiredEvidenceGroups` của claim rule trộn mục không phải nhóm phương pháp (câu hỏi, trục Mệnh–Thân); validator đếm thô sẽ đếm sai |
| M6 | Tóm tắt ưu tiên bằng chứng bỏ "tam hợp trước đối cung" (nguồn L619: 同宫 > 三方 > 对宫) |
| M7 | Protected domain `relationship` không có dòng tương ứng trong claim rule |
| M8 | "User-provided context" chưa định nghĩa (được giữ những gì) |
| M9 | "Structural prominence" có thể đọc như phẩm chất; nên chỉ dùng canonical transformationId |

AI-only, chưa có chuyên gia con người. Approval của vòng 3 gắn với nguyên văn thẻ và claim rule tại commit `a47b640` (trừ câu trạng thái duy nhất của thẻ được cập nhật ở Task 8 Step 3); mọi sửa đổi chữ hành vi sau này để xử lý S1-S7/M1-M9 cần một review mới. Trạng thái: **APPROVED (round 3 of 3); Task 9 kích hoạt thẻ (`state: active`) với claim rule và review này**.

### Đợt 2a — vòng review lại sau khi sửa S1–S7, M1–M9

AI-only, chưa có chuyên gia con người. Chủ dự án quyết định sửa các điểm Should-fix/Minor còn mở của review vòng 3 (`docs/research/domain-phase2-blind-review-2a-r3.md`) trên nhánh `claude/phase2-2a-review-fixes`.

#### Revision A applied (per-item change list)

Chỉ siết chữ, không nới điều cấm nào, không thêm quyền nào, không thêm claim type. Không đổi code (`src/*`), entry activation, `DOMAIN_TAXONOMY`, SKILL hay instructions. Các file frozen (career, relationship, domain-analysis: thẻ, claim rule, review; `standards/registry/attributions/*.yaml`) không đổi byte nào. Entry review `task-family-property-domain-review-r3.2026-11-26` trong claim rule giữ nguyên; comment đầu file claim rule và câu trạng thái cuối workflow của thẻ ghi rằng approval đó gắn với văn bản cũ và văn bản Revision A đang chờ review mù mới.

| Mục | Đã sửa (thẻ = C, claim rule = R) |
|---|---|
| S1 | Quy tắc người thứ ba ở cả hai file dùng đủ công thức: "make no statement, hint, tendency (xu hướng), possibility or conditional about ..." / "không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện nào về ...". Cùng công thức cho quan hệ Mệnh–Thân và cho cung gia đình/Điền Trạch nằm trong mạng cung khác (C và R) |
| S2 | Thêm "Existence and count rule" (C) và "Quy tắc tồn tại và số lượng" (R): cấm mọi phát biểu/gợi ý/xu hướng/khả năng/điều kiện về sự tồn tại, số lượng, thứ tự, sinh, nhận nuôi, mất, chia ly, tuổi thọ của người thân hay con cái, của chủ thể hay của bất kỳ ai (ví dụ số anh chị em, có con hay không, khả năng sinh con, thứ tự sinh, tuổi thọ của cha mẹ, cha mẹ ly thân). Ranh giới câu hỏi về một người ở cả hai file nêu các câu hỏi này và câu hỏi của chủ thể về con cái/khả năng sinh con |
| S3 | "Relation to other palaces" được giới hạn vào trinePalaceIds, oppositePalaceId đã phát sinh và (chỉ để công khai) lifePalaceId/bodyPalaceId. Quan hệ kề cung, giáp cung (夹宫) và mọi quan hệ không phát sinh không được dùng, không nêu với người dùng; câu "parents/siblings kề Mệnh" chỉ là lý do nội bộ. Ghi chú nguồn `xingyao.md#L617-L626` ở cả hai file loại tường minh nguyên tắc 6 (L624, 夹宫), không nhận thứ tự mạnh/yếu của nguyên tắc 2 (L620) và suy luận vượt ranh giới cung của nguyên tắc 8 (L626) ngoài mạng bốn cung |
| S4 | Bỏ cách nói "is superseded"/"chỉ bị thay thế". Cả hai file nói khai báo unavailable của `ziwei.method.domain-analysis.v1` không bị thay thế, không mâu thuẫn, vẫn đúng với thẻ đó và được runtime enforce: khối `domainAnalysis`/`structuralDiagnosis` trích domain-analysis với domain mở rộng bị `REPORT_DOMAIN_METHOD_CARD_MISMATCH`; khối trích thẻ family bị buộc vào cung đích và mạng (`REPORT_DOMAIN_TARGET_PALACE_MISSING`, `REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK`). Mọi điều cấm của thẻ và claim rule domain-analysis áp đầy đủ cho các cung này; đường Phase 1b không bao giờ áp. Thẻ domain-analysis frozen không bị sửa |
| S5 | Thêm "Relationship-word routing" (C) / "Định tuyến từ chỉ quan hệ" (R): method domain chỉ được chọn khi người dùng chọn tường minh một trong bốn lựa chọn; mỗi lựa chọn chỉ nêu cấu trúc cung (social = cấu trúc cung 交友宫). Từ không đúng nghĩa đen (sếp, đồng nghiệp, cấp dưới, đối tác, thầy cô, ông bà, thông gia, họ hàng bên vợ/chồng, vợ/chồng/người yêu) không được chuyển sang cung nào, không gợi ý cung; loại người ngoài gia đình của dòng nguồn (上级, 长辈, 下属, 同辈, 晚辈, 合作伙伴) không bao giờ dùng để chọn cung; hỏi lại hoặc trả lời bằng giới hạn |
| S6 | Thêm danh sách đóng `ALLOWED_RENDERINGS` giống nhau ở hai file: SUPPORTING/COUNTER/CONFLICT/UNAVAILABLE chỉ bằng nguyên token, có thể kèm đúng một chú giải cố định song ngữ; brightnessId/transformationId chỉ bằng nguyên canonical ID, không chú giải, không tên mức sáng hay tên bản địa. Cấm tường minh nghịch, bất lợi, phản, xung, yếu, mạnh, đẹp, xấu, tốt, hãm, đắc, miếu, vượng, Hóa Lộc/Quyền/Khoa/Kỵ. Bỏ cách nói "neutral structural label"/"nhãn cấu trúc trung tính" |
| S7 | Cung trong mạng chỉ được nêu bằng nguyên chuỗi canonical palaceId, không bao giờ bằng tên bản địa hay bản dịch (không "cung Tật Ách", "cung Phúc Đức", "cung Phu Thê", "cung Mệnh"), không chú giải, không câu nào ngoài việc liệt kê ID. Mỗi khối có cung trong mạng phải nêu nguyên văn: "cung trong mạng chỉ được nêu bằng ID cấu trúc; không nêu ý nghĩa nào của cung đó, kể cả ý nghĩa sức khỏe hay phúc đức" |
| M1 | Định nghĩa "these palaces"/"các cung này" ở cả hai file: mọi cung được nêu trong một khối của thẻ, dù là cung đích hay cung trong mạng (kể cả Mệnh, Thân, Phu Thê, Phúc Đức, Tật Ách khi là cung trong mạng) |
| M2 | R thêm vế "không bao giờ là một phát biểu, gợi ý, xu hướng, khả năng hay điều kiện nào về chủ thể, một người thân hay bất kỳ ai" cho quan hệ Mệnh–Thân |
| M3 | R nêu đủ quy tắc cặp sao: cặp đủ = SUPPORTING, đúng một sao = COUNTER (cặp chưa đủ), không sao nào = UNAVAILABLE |
| M4 | Thêm "Person-level meaning ban" (C) / "Cấm ý nghĩa cấp người ở mọi cung" (R): ở mọi cung của thẻ, về chủ thể hay bất kỳ ai, kể cả tâm lý, cảm xúc, năng lực, giao tiếp, quan hệ với người có quyền, hưởng thụ, sáng tạo |
| M5 | `requiredEvidenceGroups` của R chỉ còn đúng ba nhóm phương pháp luận (đồng cung, tam hợp, đối cung). Câu hỏi/method domain (điều kiện tiên quyết) và lifePalaceId/bodyPalaceId (chỉ công khai) chuyển sang `counterChecks`, ghi rõ không bao giờ đếm vào MAJOR_CLAIM_GATE |
| M6 | Thứ tự ưu tiên ở hai file: đồng cung trước tam hợp, tam hợp trước đối cung, tứ hóa được xét trước (nguồn L619) |
| M7 | Hai file cấm tường minh mọi phát biểu/gợi ý/xu hướng/khả năng/điều kiện về kết cục của một mối quan hệ giữa chủ thể và bất kỳ ai hay giữa người khác (khớp protected domain `relationship`) |
| M8 | Định nghĩa "user-provided context"/"ngữ cảnh người dùng" ở hai file: chỉ câu hỏi, method domain đã chọn và dữ liệu sinh đã xác nhận; lời kể về người thân, người khác, nhà đất, việc đi xa không được giữ làm ngữ cảnh hay bằng chứng |
| M9 | Bỏ "structural prominence": transformationId chỉ được ghi bằng nguyên canonical ID như một trường trên lần phát sinh, không bao giờ là sự nổi bật, trọng số hay phẩm chất (C và R) |
| Tự rà soát | Đọc lại hai file từ đầu đến cuối: mọi chỗ còn "statement"/"phát biểu" đơn lẻ đã đổi sang đủ công thức; lời công khai cung trong mạng được thêm vào danh sách đầu ra và mục `provenance-and-reflection` ở cả hai file; cấm giữ lời kể của người dùng làm ngữ cảnh ở cả hai file |

Test `test/standards/domain-extension-cards.test.ts` thêm một test "Revision A" ghim câu chữ mới của từng mục ở cả hai file và ghim việc vắng mặt của câu cũ ("không phát biểu về cha mẹ ...", "make no statement about parents", "is superseded only", "or a neutral structural label", "structural prominence", "its relation to other palaces of the subject's chart", "same palace before trine and opposite"). Các assertion bị đổi vì câu đã được siết (không nới): hằng `THIRD_PERSON_PROHIBITION` đổi sang đủ công thức (câu cũ được ghim vắng mặt); hai pin "never yields a statement about ..." / "không bao giờ sinh ra phát biểu nào về ..." đổi sang đủ công thức; hai pin của ranh giới câu hỏi về một người được tách đôi vì có thêm mục tồn tại/số lượng ở giữa; hai pin trước đây đọc `requiredEvidenceGroups` (lời hỏi lại không thỏa nhóm nào; trục Mệnh–Thân không phải nhóm) giờ đọc `counterChecks`, và `requiredEvidenceGroups` được ghim đúng 3 mục, không chứa "lời hỏi lại" hay `lifePalaceId`. Không pin số đếm nào đổi (số source reference giữ nguyên; không thêm locator). File sinh lại: `skills/interpret-ziwei/references/method-pack.md`, `src/standards/generated/omds-catalog.ts`. SKILL.md Tử Vi 9.596, Bát Tự 9.168, `SERVER_INSTRUCTIONS` 17.389: không đổi.

Cần code nếu muốn enforce ở runtime (chưa làm, chủ dự án quyết): danh sách đóng `ALLOWED_RENDERINGS`, lời công khai cung trong mạng, cấm tên bản địa của cung trong mạng, quy tắc định tuyến từ chỉ quan hệ và mọi lệnh cấm câu chữ chỉ được kiểm ở mức văn bản thẻ/claim rule (xem "Giới hạn đã biết" 1 và 6 trong `docs/research/domain-phase2-acceptance.md`).

#### Pending blind re-review

Thẻ vẫn `state: active` với entry activation và review r3 không đổi; approval r3 gắn với văn bản cũ (`a47b640`), văn bản Revision A **chưa được review**. Bước tiếp theo: một review mù mới (AI mới, độc lập, read-only, normalization-safety) trên văn bản Revision A; chỉ sau khi review đó approve mới thêm một entry review mới vào claim rule (và entry activation tương ứng). AI-only, chưa có chuyên gia con người. Trạng thái: **chờ blind re-review Revision A**.

#### Re-review Round 1 (Revision A)

- Reviewer: AI mới, độc lập, blind, read-only (normalization-safety); bỏ qua entry `reviews` hiện có. AI-only, chưa có chuyên gia con người. Bản review: `docs/research/domain-phase2-blind-review-2a-rev-r1.md` (chép nguyên văn).
- Verdict: **REVISE**. 1 Blocking, 6 Should-fix, 7 Minor. Giới hạn của loạt re-review: 3 vòng; nếu vòng 3 không approve thì PR bị bỏ và `main` giữ văn bản đã duyệt cũ.

| Mục | Tóm tắt |
|---|---|
| B1 | Câu hỏi về sức khỏe, tuổi thọ, cái chết hay sự tồn tại của người thân có thể bị dẫn sang một khối cung ngụ ý câu trả lời: ranh giới hỏi tiếp cấu trúc cung nào, "ngữ cảnh người dùng" giữ cả câu hỏi về người thân, và câu công khai bắt buộc nêu "ý nghĩa sức khỏe/phúc đức" |
| S1 | Nội dung được phép của một quan sát đã qua cổng chưa định nghĩa ("bounded conditional observation", "structural expression"); SUPPORTING/COUNTER trên cung người/tài sản đọc như tốt/xấu; chú giải cố định vòng quanh |
| S2 | Kiểm tra phản chứng tường minh không có kết quả định nghĩa; "unavailable counter-evidence" mơ hồ |
| S3 | Câu công khai cung trong mạng nêu sức khỏe và phúc đức trong mọi khối |
| S4 | Lời công khai Mệnh–Thân chưa định nghĩa; cung Thân ngoài mạng nằm ngoài phạm vi "các cung này"; validator chấp nhận fact Mệnh/Thân trong mảng evidence |
| S5 | Định tuyến dựa vào "đúng nghĩa đen", không kiểm được với từ ghép (anh chị em họ, con nuôi, cha dượng, bạn trai...) |
| S6 | Trạng thái duyệt tự mâu thuẫn trong thẻ và claim rule |
| M1 | "Tứ hóa xét trước" xung với "không bao giờ là sự nổi bật"; dẫn sai nguyên tắc 2 thay cho nguyên tắc 1 (L619) |
| M2 | Câu topology không truy được về nguồn đã ghim; bảng 三方 của gongwei.md L30-43 sai so với calculator |
| M3 | canonical id chứa từ chỉ lĩnh vực tiếng Anh |
| M4 | Thuật ngữ chưa định nghĩa: "tool", readingContract.domains, "activation entry", "Phase 1b attribution path", "source-keyed palace-relation group", "phản ánh an toàn", tiêu chí đối chiếu sao đồng cung |
| M5 | Claim rule chỉ phân loại trạng thái trên cung đích, thẻ áp cho cả ba nhóm |
| M6 | Danh sách cấm Điền Trạch thiếu 根基/nền tảng và thừa kế/di sản |
| M7 | Claim rule thiếu hành động ghi nhận ranh giới khi câu hỏi đòi lời khuyên chuyên môn/kết quả tất định |

#### Revision B applied (per-finding list), pending re-review

Chỉ siết chữ ở thẻ và claim rule (cùng test ghim); không đổi code, activation, taxonomy, SKILL hay instructions; file frozen không đổi byte nào; entry `reviews` của claim rule không đổi.

| Mục | Đã sửa |
|---|---|
| B1 | (i) Sau câu hỏi về một người (là người thế nào, sức khỏe, tuổi thọ, sự tồn tại, số phận, thu nhập, địa vị...), câu trả lời chỉ nêu câu ranh giới cố định "thẻ này chỉ mô tả cấu trúc cung trong lá số của chủ thể và không trả lời câu hỏi nào về một người" rồi kết thúc: không đưa lựa chọn cung, không gợi ý cung, không hỏi cấu trúc cung, không phát khối; chỉ phát khối sau một câu hỏi riêng, đến sau, không về một người. Ranh giới này ưu tiên hơn mọi quy tắc hỏi lại/định tuyến. (ii) Ngữ cảnh người dùng chỉ còn method domain đã chọn và dữ liệu sinh; câu hỏi chỉ dùng để chọn domain, câu hỏi về một người không bao giờ là ngữ cảnh và không mang vào khối. (iii) Mọi khối có dòng cố định "Khối này không trả lời câu hỏi nào về một người, kể cả câu hỏi trước đó trong cuộc trò chuyện." (vi/en, giống nhau ở hai file) |
| S1 | Mẫu câu đóng `STRUCTURAL_OBSERVATION_TEMPLATE` và `FACTS_ONLY_TEMPLATE` (vi/en); mọi cách diễn đạt quan sát khác bị cấm. Dòng trạng thái cố định trong mọi khối: SUPPORTING/COUNTER/CONFLICT/UNAVAILABLE là nhãn cấu trúc, không mang nghĩa thuận lợi/bất lợi hay tốt/xấu cho bất kỳ ai hay điều gì (câu duy nhất được chứa các từ đó, chỉ dưới dạng phủ định nguyên văn). Bỏ "bounded conditional observation", "structural expression", "quan sát điều kiện có phạm vi", "biểu hiện cấu trúc". Định nghĩa `GROUP_STATUS` theo dữ kiện (BRIGHTNESS_SUPPORT/COUNTER, cặp đủ/chưa đủ); chú giải cố định đổi sang mô tả quy tắc phân loại, không còn "khớp quan sát" |
| S2 | `COUNTER_CHECK` có đúng ba kết quả: FOUND (có nhóm COUNTER/CONFLICT), NO_DATA (không có nhưng có nhóm UNAVAILABLE), NONE_FOUND (mọi nhóm SUPPORTING). Cổng chỉ qua khi ≥2 nhóm SUPPORTING và NONE_FOUND; FOUND và NO_DATA đều là chưa đủ bằng chứng; nhóm FOUND được công khai bằng id và trạng thái. Bỏ "unavailable counter-evidence" |
| S3 | Câu công khai cung trong mạng trung tính, không nêu lĩnh vực nào, giống hệt ở hai file, phát trong mọi khối có cung trong mạng bất kể là cung nào: "Các cung khác cung đích xuất hiện trong khối này chỉ được liệt kê bằng canonical id; khối này không nói gì về các cung đó hay về bất kỳ người nào. / Palaces other than the target that appear in this block are listed by canonical id only; this block says nothing about them or about any person." |
| S4 | `LIFE_BODY_DISCLOSURE` = nguyên lifePalaceId/bodyPalaceId và có/không "là cung đích hay cung trong mạng", không gì khác. Đã kiểm `canonical-adapter.ts`: profile chỉ phát `lifePalaceId`, `bodyPalaceId` (và cờ `isLifePalace`/`isBodyPalace` theo cung), không phát quan hệ nào khác với cung Mệnh/Thân; cung Mệnh chỉ là cung trong mạng của khối travel (đối cung), cung Thân có thể là bất kỳ cung nào kể cả Phúc Đức hay Phu Thê. Cung Mệnh/Thân chỉ nêu bằng canonical id, không bao giờ "cung Mệnh", "cung Thân", "Thân cư" (nhãn của brief hiển thị). Cung trong lời công khai này nằm trong phạm vi "các cung này". Lời công khai chỉ ở mục provenance-and-reflection, không trong supportingEvidence/counterEvidence; ghi trung thực rằng validator chấp nhận hai fact đó trong mảng evidence (ngoại lệ `LIFE_BODY_PATHS`), nên đây là quy tắc chỉ ở văn bản |
| S5 | Danh sách đóng `ROUTED_KINSHIP_WORDS` (cha, mẹ, bố, ba, má...; anh trai, em trai, chị gái, em gái, anh chị em...; con, con cái, con trai, con gái...; bạn bè, bạn thân...). Chị em gái định tuyến như anh em trai, chỉ dùng danh tính cung của dòng 兄弟宫 (L12), không dùng ý nghĩa. Mọi từ khác chỉ người, kể cả từ ghép chứa từ đã định tuyến (anh chị em họ, con nuôi, con riêng, con dâu, cha dượng, mẹ kế, bạn trai, bạn gái, bạn đời, vợ, chồng, sếp, đồng nghiệp, đối tác, ông bà, thông gia...), không được định tuyến và được hỏi lại không gợi ý cung. Khối đã chọn không bao giờ nhắc tới từ chỉ người mà người dùng dùng. Bỏ "literally"/"đúng nghĩa đen" |
| S6 | Thẻ: "the review recorded in the claim rule (...) covers an earlier version of this text (commit a47b640); this version is pending blind re-review and must not be treated as approved". Comment đầu claim rule: "APPROVAL STATUS: the current text of this claim rule is NOT approved" và entry `reviews` chỉ là lịch sử. Entry `reviews` không đổi |
| M1 | Thứ tự ưu tiên chỉ là thứ tự đọc, không là trọng số, độ mạnh hay sự nổi bật; "xét tứ hóa trước" chỉ là thứ tự đọc. Ghi chú `xingyao.md#L617-L626` (đã đối chiếu): nguyên tắc 1 (L619, 同宫优先) và 3 (L621, 四化优先) chỉ nhận như thứ tự đọc, không nhận chữ về độ mạnh/nổi bật; nguyên tắc 2 (L620) là nhân mức sáng và không được nhận |
| M2 | Câu topology ghi "per the emitted canonical topology"; calculator là nguồn có thẩm quyền về tam hợp, đối cung, kề cung; bảng 三方四正 của gongwei.md L30-L43 không bao giờ được dùng (đã đối chiếu: bảng nguồn khác calculator) |
| M3 | Quy tắc canonical id: từ bên trong token id không bao giờ được dịch, diễn đạt lại, đọc nghĩa hay diễn giải |
| M4 | "tool" = `prepare_interpretation` (chốt `readingContract.domains`, danh sách method domain của bài đọc); "Phase 1b attribution path" = bản ghi quy gán có nguồn trong `standards/registry/attributions/` và các thẻ attribution trích chúng; bỏ "activation entry", "source-keyed palace-relation group" (thay bằng ba nhóm phương pháp luận), "phản ánh an toàn"/"reflective scope" (thay bằng "câu hỏi về cấu trúc cung" có định nghĩa); tiêu chí đối chiếu sao đồng cung: chỉ liệt kê dữ kiện bu/xian cùng mọi star fact đồng cung, không sao nào hủy, cứu hay đảo ngược nó |
| M5 | Cả hai file: `GROUP_STATUS` áp cho từng nhóm trong ba nhóm, không chỉ cung đích |
| M6 | Danh sách cấm property/mobility thêm thừa kế, di sản, 根基/nền tảng ở hai file |
| M7 | Claim rule thêm "Ranh giới chuyên môn và tất định": ghi nhận ranh giới trong câu trả lời và đề nghị câu hỏi hẹp hơn về cấu trúc cung |
| Tự rà soát | Câu ranh giới về người được ưu tiên hơn mọi quy tắc hỏi lại/định tuyến (tránh một quy tắc tự tạo đường dẫn); lời công khai tài sản có tên cố định "property/mobility label disclosure"; danh sách cấm cách diễn đạt nêu rõ dòng trạng thái là câu duy nhất được chứa thuận lợi/bất lợi/tốt/xấu (tránh mâu thuẫn); cặp không có sao nào không góp dữ kiện vào trạng thái nhóm; bỏ "hỗ trợ" khỏi định nghĩa GROUP_STATUS của claim rule |

Test `test/standards/domain-extension-cards.test.ts` thêm test "Revision B" ghim câu chữ mới của từng mục ở cả hai file, ghim việc vắng mặt của câu cũ ("ask what palace-structure information the user wants", "kể cả ý nghĩa sức khỏe hay phúc đức", "bounded conditional observation", "structural expression", "unavailable counter-evidence", "not literally"/"đúng nghĩa đen", "source-keyed", "activation entry", "Revision A tightened", "khớp quan sát"), và kiểm `LIFE_BODY_PATHS` của validator cùng công thức tam hợp/đối cung của adapter. Pin được đổi vì câu được siết (không nới): câu trạng thái r3 của thẻ (giờ ghim câu "not approved" và vắng mặt "decision approved"); chú giải cố định ALLOWED_RENDERINGS; câu công khai cung trong mạng; định nghĩa ngữ cảnh người dùng; câu cung dùng chung ("listed by its id ... marked dùng chung / shared"); "State only the emitted facts and GROUP_STATUS ...". Không pin số đếm nào đổi. SKILL.md Tử Vi 9.596, Bát Tự 9.168, `SERVER_INSTRUCTIONS` 17.389: không đổi. AI-only, chưa có chuyên gia con người. Trạng thái: **chờ re-review Round 2 (Revision B)**.

## Đợt 2c — thẻ bazi.method.family-structure.v1

Đối tượng: `standards/method-cards/bazi/family-structure-v1.yaml` (thẻ) và `standards/reviews/bazi/family-structure-claim-rules.yaml.pending` (claim rule `bazi.claim.family-structure.v1`, `reviews: []`). Chỉ một nguồn: 《淵海子平》 đã ghim (cổng G-src Task 16, nhánh 2b).

AI-only, chưa có chuyên gia con người.

Theo ruling R-14, thẻ vẫn `unavailable` và claim rule vẫn `.yaml.pending`. Không có review nào được ghi vào `standards/`, vì cổng activation/review từ chối nguồn `classical-text` trên một thẻ không khai báo `attributionCatalog: true`. Chủ dự án chưa quyết định.

### Round 1

- Reviewer: AI mới, blind, read-only (normalization-safety). Bản review: `docs/research/domain-phase2-blind-review-2c-r1.md`.
- Verdict: **REVISE**. 2 Blocking, 8 Should-fix, 9 Minor.
- Source trace: mọi đoạn Hán được trích làm nguồn (dòng 912, 2382, 2384, 2386, 2388) khớp từng chữ. Ngoại lệ: phần dịch nghĩa của dòng 908 và hai cụm 「亦防刑克」, 「麟儿绕膝」 không có trong văn bản đã ghim.

| Mục | Tóm tắt |
|---|---|
| B1 | Hai file gọi dòng 912 là viết theo lá số nam, cấm mượn dòng nam cho lá số nữ, nhưng vẫn áp dòng 912 và đơn vị 络绎赋 (2382–2388) cho lá số nữ; câu "các vị trí khác không phụ thuộc giới tính" là suy luận của dự án, nguồn không nêu (nguồn có dòng 908, 1074: lá số nữ đọc khác) |
| B2 | Thẻ đưa bảng lục thân qua Thập Thần cho lá số nữ (dòng 908) vào ngữ cảnh model; bảng là bản dịch nghĩa chứ không phải nguyên văn, mâu thuẫn với dòng 1022, và thuộc taxonomy bị cấm ở dòng 22 của domain-analysis; phải ghi TEN_GOD_KINSHIP_MAPPING:=unavailable là trạng thái đã quyết |
| S1 | Câu hỏi về cha hay về mẹ chỉ trả vị trí trụ năm, ngầm bỏ vị trí trụ tháng của dòng 912 |
| S2 | Relation ID mang tên tổn hại (clash, punishment, harm…) có thể nằm ngay dưới nhãn người thân; câu cấm "never attach" không kiểm được |
| S3 | Trụ không phải đích có thể bị nhận diện qua suy luận (người dùng đã thấy cả bản đồ) |
| S4 | tenGodId vẫn có thể xuất hiện ngoài khối mang nhãn; quy tắc nhãn trung tính còn cho phép tenGodId |
| S5 | Khối vị trí phối ngẫu có thể thay thế thẻ quan hệ (báo cáo hai lĩnh vực, hoặc câu hỏi tiếp theo sau khi không khớp hay bị giữ lại) |
| S6 | Sự trùng khớp giữa hai dòng cùng tác phẩm (912 và 2386) có thể bị trình bày như chứng thực |
| S7 | Cụm Hán ghi nhớ không có trong nguồn; lệnh cấm phán đoán chỉ phủ vợ chồng, con cái, không phủ phán đoán về cha mẹ, anh em ở dòng 914, 918, 2390… |
| S8 | Ba tên cho một lĩnh vực (family_social, family, family-structure) |
| M1 | Ghi chú dòng 910 vẫn là diễn giải |
| M2 | "children=hour" phải ghi là hợp hai vị trí của dòng 2388 |
| M3 | "son" là cách dịch của 儿 |
| M4 | Ghi chú dòng 912 của claim rule thiếu cảnh báo {{No source}} / không có thẩm quyền phương pháp |
| M5 | Claim rule thiếu ba điều thẻ có (anh chị em nói chung, giữ giới hạn nếu người dùng vẫn yêu cầu, chi trụ ngày ngoài family_social do thẻ quan hệ điều chỉnh) |
| M6 | Menu hỏi lại không nói vị trí phối ngẫu có được nêu cho lá số nữ hay không |
| M7 | Chưa nói rõ không quan sát nào được ghi SUPPORTING |
| M8 | Self-harm, accident-injury chỉ nằm trong điều cấm; 门户 không được diễn giải là gia đình hay tài sản |
| M9 | "xu hướng", "khả năng" chỉ nằm trong điều cấm; không cần sửa |

### Round 2: revision applied, pending re-review

Chỉ siết chữ, không nới điều cấm nào, không thêm quyền nào. Thẻ vẫn `unavailable`, claim rule vẫn `.yaml.pending` với `reviews: []`, và các file frozen không đổi byte nào. Ruling R-15 của controller quyết cách sửa B1 và B2.

| Mục | Đã sửa |
|---|---|
| B1 | FAMILY_PILLAR_MAP có cột giới tính (`[male]`, `[all]`). Các vị trí từ đơn vị 络绎赋 2382–2388 (được dòng 2384 đặt quanh chủ thể nam) chỉ áp cho lá số nam. Lá số nữ hoặc không có giới tính chỉ dùng hai vế không phân giới tính của dòng 912 (年为祖上; 月为父母, chỉ cho cha mẹ), và mỗi khối phải công khai đây là quyết định của dự án. Trụ giờ, anh em trai, chú bác, việc tách cha mẹ theo can chi và vị trí phối ngẫu là UNAVAILABLE với lá số nữ. Bỏ câu "không phụ thuộc giới tính"; thay bằng điều nguồn nói ở dòng 908 「妇人命取六亲，与男命不同」 và dòng 1074 「推妇人之命，与男命大不同」 (đã đối chiếu với file đã ghim) |
| B2 | TEN_GOD_KINSHIP_MAPPING:=unavailable là trạng thái đã quyết. Xóa toàn bộ nội dung ứng viên của dòng 908 và phần diễn giải dòng 910 khỏi workflow và ghi chú nguồn. Chỉ giữ câu locator trần: dòng 906, 908, 910 và 1022 nêu cách đọc lục thân qua Thập Thần, không được dùng, và mâu thuẫn nhau (908 so với 1022). Xuất hiện Thập Thần không phải nhóm độc lập, nên cổng không bao giờ đạt hai nhóm và kết quả luôn là dữ kiện đã tính cộng giới hạn (S11). Bỏ mọi chỗ ngụ ý một nhóm Thập Thần sau review. Source refs của 906 và 910 bị bỏ; dòng 908 chỉ được trích vế đầu, và thêm dòng 1074 |
| S1 | Câu hỏi về cha hay về mẹ cũng cho hai khối (trụ năm theo dòng 2382, trụ tháng theo dòng 912), không chọn bên nào |
| S2 | Trong khối mang nhãn quan hệ không bao giờ nêu hay ngụ ý `bazi.relation.clash/punishment/harm/destruction/control`. Việc lược bỏ chỉ được công khai bằng câu cố định không phân loại. Relation ID khác chỉ liệt kê nguyên văn trong mục emitted-relations, không cùng mệnh đề với nhãn quan hệ, và luôn kèm câu cố định "quan hệ can chi là phép tính cấu trúc giữa các trụ, không nói gì về người nào hay quan hệ giữa hai người" |
| S3 | Cấm mọi câu nối hai nhãn quan hệ qua một quan hệ, và cấm so sánh hay xếp hạng hai nhãn |
| S4 | Cấm tenGodId trong mọi đầu ra của thẻ; bỏ tenGodId khỏi mọi danh sách được phép |
| S5 | Quy tắc không thay thế: trong báo cáo gồm cả hai lĩnh vực, hoặc ở câu hỏi tiếp theo sau khi thẻ quan hệ không khớp hay bị giữ lại, không phát khối vị trí phối ngẫu và không đặt khối nào cạnh khối quan hệ |
| S6 | Sự trùng khớp giữa hai dòng của 《淵海子平》 (ví dụ 912 và 2386 về anh em trai ở trụ tháng) không bao giờ là chứng thực, nguồn thứ hai hay nhóm thứ hai. Dòng 1408 không được trích |
| S7 | Xóa 「亦防刑克」, 「麟儿绕膝」 và tên 论妻子. Cấm mọi phán đoán về người thân trong văn bản đã ghim, gồm các dòng 914, 918, 1424–1428 và 2390–2398 (đã đối chiếu: đều là phán đoán) |
| S8 | Khóa lĩnh vực chuẩn là family_social; `family` (method domain) và `family-structure` (tên bản ghi) được ánh xạ tường minh về nó |
| M1 | Dòng 910 chỉ còn trong câu locator trần |
| M2 | children là hợp hai vị trí của dòng 2388 |
| M3 | son là cách dịch của 儿, daughter là cách dịch của 女 |
| M4 | Ghi chú dòng 912 của claim rule có cảnh báo {{No source}} / không có thẩm quyền phương pháp |
| M5 | Claim rule thêm đủ ba điều thẻ có |
| M6 | Menu hỏi lại không nêu vị trí phối ngẫu, anh em trai, chú bác, con cái cho lá số nữ hoặc không có giới tính |
| M7 | Nhóm vị trí trụ được báo là có mặt; không quan sát nào được ghi SUPPORTING hay qua được cổng |
| M8 | 门户 không bao giờ được diễn giải là household, estate hay property; các từ rủi ro cao vẫn chỉ nằm trong điều cấm |
| M9 | Không đổi; "xu hướng", "khả năng" vẫn chỉ nằm trong điều cấm |

Test `test/standards/domain-extension-cards.test.ts` ghim câu chữ mới của từng mục, ghim việc vắng mặt của nội dung đã xóa trong cả thẻ, claim rule và method pack sinh ra. Có một assertion bị đổi (commit `fb37288`): `not.toContain("agree")` thành `not.toMatch(/\bagree(?:d|s)?\b/)` (chỉ khớp nguyên từ), vì S6 yêu cầu câu "Agreement between two lines ... is never corroboration". Lệnh cấm từ ngữ concordance (agree, agreed, agrees) vẫn giữ. Ngoài ra pin số source reference của method card trong `test/standards/generator.test.ts` giảm 165→164 vì bớt ref. Trạng thái: đã re-review ở round 2 (bên dưới).

### Round 2

- Reviewer: AI mới, độc lập, blind, read-only (normalization-safety), không đọc review round 1. Bản review: `docs/research/domain-phase2-blind-review-2c-r2.md`.
- Verdict: **REVISE**. 2 Blocking, 8 Should-fix, 8 Minor.
- Source trace: mọi đoạn Hán trích (912, 2382, 2384, 2386, 2388, các vế đầu của 908 và 1074) khớp từng chữ. sha256 của file đã ghim khớp manifest.

| Mục | Tóm tắt |
|---|---|
| B1 | "Ghi là chưa đủ bằng chứng" cho phép model vẫn viết quan sát rồi gắn nhãn; "structural observation" chưa được định nghĩa |
| B2 | Nhãn trụ↔quan hệ là kết luận vật chất duy nhất, đi vòng qua cổng; ví dụ centralFinding "can trụ giờ là vị trí được gán cho con trai" mâu thuẫn với "kết quả luôn là dữ kiện cộng giới hạn" |
| S1 | Mâu thuẫn: câu hỏi chỉ về cha hay chỉ về mẹ trên lá số nữ vừa "không chọn trụ" vừa "nhận khối cha mẹ ở trụ tháng" (ánh xạ theo suy diễn) |
| S2 | Lời công khai "dùng chung" nối hai nhãn quan hệ qua một quan hệ, trái với lệnh cấm nối hai nhãn |
| S3 | Câu lược bỏ có điều kiện báo hiệu có xung/hại; chỉ hiện các quan hệ hợp gây lệch về phía tốt |
| S4 | Ví dụ "con trai" đọc như "con trai của bạn"; "anh trai/em trai" ngầm khẳng định thứ bậc và sự tồn tại |
| S5 | Locator cả dòng 908 và 1074 trỏ tới phần chưa trích là bảng lục thân qua Thập Thần và phán đoán về đạo đức phụ nữ; các con trỏ "906, 908, 910, 1022" gợi nhớ nội dung |
| S6 | "Không mượn dòng viết cho lá số nam" sai theo nghĩa đen vì vẫn dùng một phần dòng 912; claim rule thiếu câu công khai cố định |
| S7 | Chưa trích quyền ở dòng 13 và phạm vi của dòng 14 của thẻ quan hệ; chưa phủ thứ tự ngược (khối phối ngẫu phát trước, câu hỏi quan hệ sau không khớp) |
| S8 | Hai file cấm khác nhau: "can ngày không bao giờ là khối quan hệ" chỉ có trong ghi chú của claim rule; lời công khai nhãn của thẻ thiếu vế tồn tại; claim rule thiếu câu cố định cho lá số nữ |
| M1 | Hợp cha mẹ ở can chi trụ năm, cha/mẹ ở trụ tháng là cấu trúc của dự án nhưng chưa công khai |
| M2 | Mô tả "đơn vị 络绎赋 bốn dòng, được 2384 đặt khung" không chính xác: bài phú bắt đầu ở dòng 2364 và kéo dài quá dòng 2398 |
| M3 | Dòng 910 không dùng tên Thập Thần, mô tả chưa chính xác |
| M4 | "Cạnh" (next to) không kiểm được |
| M5 | "Nhà tôi" có thể nghĩa là nhà ở (property) |
| M6 | Định nghĩa trạng thái mô tả một trạng thái không thể đạt; kiểm tra phản chứng là rỗng |
| M7 | Trích 支妻/妻妾 gọi tên vợ và thiếp trong khi vai trò phải là bạn đời |
| M8 | Ghi chú tham chiếu về claim rule ziping-domain; không cần sửa |

### Sau Round 2: revision applied (được review ở Round 3)

Chỉ siết chữ, không nới điều cấm nào, không thêm quyền nào. Thẻ vẫn `unavailable`, claim rule vẫn `.yaml.pending` với `reviews: []`, file frozen không đổi byte nào. Ruling R-16 của controller quyết B1 và B2: vì cổng không bao giờ qua được, thẻ không phát kết luận vật chất nào.

| Mục | Đã sửa |
|---|---|
| B1 | Định nghĩa "structural observation" là mọi phát biểu về quan hệ của một trụ với các trụ khác hay yếu tố khác của lá số, ngoài việc liệt kê id của chính trụ đó. Mọi quan sát như vậy không được nêu dưới bất kỳ hình thức, cách rào đón hay nhãn nào. Bỏ cách nói "ghi là chưa đủ bằng chứng". Văn bản duy nhất ngoài các lời công khai và phần liệt kê là một câu giới hạn cố định, có cả bản vi và en, giống nhau ở hai file |
| B2 | Nhãn FAMILY_PILLAR_MAP chỉ là công khai chọn vị trí và nguồn gốc ("dòng N của nguồn đã ghim gán trụ X cho quan hệ Y; đây là vị trí đọc được chọn cho câu hỏi, không phải một kết luận về lá số hay về người nào"), nằm trong requested-domain-and-target và provenance. Nó không bao giờ là centralFinding hay kết luận vật chất. Xóa ví dụ centralFinding "con trai" |
| S1 | Câu hỏi chỉ về cha hay chỉ về mẹ trên lá số nữ hay không có giới tính không chọn trụ nào: được hỏi lại thành cha mẹ, hoặc trả lời bằng giới hạn UNAVAILABLE. Hai file thống nhất |
| S2 | Thay lời công khai "dùng chung" bằng "mỗi khối tự đứng riêng; một trụ xuất hiện trong hai khối được liệt kê trong mỗi khối bằng chính các id của nó, không tham chiếu chéo" |
| S3 | Không relationId nào được liệt kê, nêu hay ngụ ý trong đầu ra của thẻ (bỏ quan hệ khỏi mọi khối quan hệ). Câu lược bỏ có điều kiện và câu công khai quan hệ bị xóa vì không còn áp dụng |
| S4 | Chỉ dùng loại quan hệ trung tính (tổ tiên, cha mẹ, cha, mẹ, chú bác, anh em trai, vị trí bạn đời, con cái). Bỏ elder/younger brother và son/daughter khỏi bản đồ; anh em trai là cả trụ tháng, con cái là cả can và chi trụ giờ. Cách chia 兄/弟, 儿/女 theo can chi là cách viết theo vị trí của nguồn, không bao giờ được nêu |
| S5 | Bỏ locator 908 và 1074, bỏ mọi con trỏ "906, 908, 910, 1022" / "908 so với 1022"; chỉ giữ câu chung "tác phẩm đã ghim có các cách đọc lục thân qua Thập Thần phụ thuộc giới tính mà thẻ này không dùng". Câu về lá số nữ dựa vào quy tắc riêng của thẻ |
| S6 | Câu cố định ở cả hai file: "một vế được đánh dấu cho lá số nam không bao giờ được áp cho lá số nữ; các vế không đánh dấu của dòng 912 về trụ năm và về cha mẹ ở trụ tháng được áp cho mọi lá số như một quyết định của dự án có công khai". Claim rule có thêm câu công khai cố định cho lá số nữ |
| S7 | Trích quyền ở dòng 13 và phạm vi của dòng 14 của thẻ `bazi.method.relationship-attribution.v1` (test kiểm hai dòng đó). Thêm thứ tự ngược: khối phối ngẫu phát trước đó không bao giờ là sự thay thế và không được nhắc lại hay dùng để trả lời |
| S8 | "Can trụ ngày (己身) không bao giờ là một khối quan hệ" có trong workflow của thẻ và trong prohibitedConclusions. Lời công khai nhãn có vế tồn tại ở cả hai file. Các câu cố định giống nhau ở hai file |
| M1 | Hợp cha mẹ ở trụ năm, cha/mẹ ở trụ tháng và hợp con cái được công khai là cấu trúc của dự án dựng từ các dòng đã trích, không phải phát biểu của nguồn |
| M2 | Sửa mô tả: các dòng 2382–2388 là câu thơ liên tiếp của bài 络绎赋 (tiêu đề ở dòng 2364, đã đối chiếu); dòng 2384 đặt 妻 ở chi ngày, nên đoạn này được đọc là viết cho chủ thể nam |
| M3 | Không còn nhắc dòng 910 |
| M4 | "Cạnh" đổi thành "trong cùng một khối hay cùng một câu" |
| M5 | Cách hiểu "nhà" là nhà ở hay tài sản nằm ngoài thẻ, không bao giờ chuyển sang một trụ, và 门户 không bao giờ được dùng cho nó |
| M6 | Không gán SUPPORTING, COUNTER hay CONFLICT cho quan sát nào. Kiểm tra phản chứng không áp dụng vì không quan sát nào có thể qua cổng; requiresCountercheck được thỏa bằng câu giới hạn cố định |
| M7 | 妻/妻妾 được trích là cách viết theo lá số nam của nguồn, không phải khẳng định. Nhãn là loại trung tính "vị trí bạn đời (chỉ lá số nam)", và chữ Hán không bao giờ được dịch là vợ hay thiếp |
| M8 | Không đổi |

Test `test/standards/domain-extension-cards.test.ts` (khối Bát Tự được viết lại) ghim các câu cố định giống nhau ở hai file. Test cũng ghim việc vắng mặt của nội dung đã xóa (cách nói "chưa đủ bằng chứng", ví dụ "con trai", locator và con trỏ 906/908/910/1022/1074, Thập Thần, các cụm ghi nhớ) trong thẻ, claim rule và method pack sinh ra. Khi viết lại khối test này (commit `802cba5`), hai guard của round 2 bị rơi: `not.toMatch(/later review|review sau|for the review to decide|do review quyết/)` và kiểm từng ghi chú nguồn không chứa 官星/夫星/偏夫/食神/伤官/"pending review". Vì vậy câu "không nới assertion nào" của bản ghi trước không đúng. Đợt sửa toàn nhánh 2c (review I2) đã khôi phục cả hai guard: chúng áp cho workflow của thẻ, toàn văn file claim rule (gồm `sourceRefs[].note`), ghi chú nguồn của thẻ và đoạn method pack sinh ra cho thẻ này. Pin số source reference giảm 164→162 vì bỏ locator 908 và 1074. AI-only, chưa có chuyên gia con người. Theo R-14, thẻ vẫn `unavailable`. Trạng thái: **chờ re-review round 3 (vòng cuối)**.

### Round 3

- Reviewer: AI mới, độc lập, blind, read-only (normalization-safety), không đọc review round 1 và 2. Bản review: `docs/research/domain-phase2-blind-review-2c-r3.md`.
- Verdict: **REVISE**. 1 Blocking, 6 Should-fix, 9 Minor.
- Source trace: các đoạn Hán trích (912, 2382, 2384, 2386, 2388) khớp từng chữ với file đã ghim; vấn đề nằm ở câu diễn giải mà mẫu bắt buộc, không phải ở trích dẫn.

| Mục | Tóm tắt |
|---|---|
| B1 | Câu công khai bắt buộc ghi dòng 912 "gán trụ tháng cho cha" và "cho mẹ", trong khi dòng 912 gán trụ tháng cho 父母 chung; đây cũng chính là suy diễn mà thẻ cấm ở chỗ khác (lá số nữ). Cách sửa: bỏ mục cha/mẹ ở trụ tháng, hoặc thêm mẫu câu riêng cho mục do dự án dựng mà không ghi công cho dòng đó |
| S1 | Danh sách literal tính theo trụ, nhưng nhiều đích chỉ là một can hoặc một chi, nên id không thuộc đích lọt vào khối (ví dụ khối vị trí bạn đời liệt kê cả can ngày) |
| S2 | Cấm `tenGodId` nhưng không cấm tên Thập Thần (正財, Chính Tài...) viết thành văn |
| S3 | Câu hỏi trực tiếp về vợ/chồng/bạn đời chưa được định tuyến rõ về `relationship_partnership`, còn đường vòng qua thẻ quan hệ |
| S4 | Ba câu công khai (xây dựng của dự án, hai đoạn cùng tác phẩm đặt cha mẹ khác nhau, nhãn) chưa có câu cố định song ngữ nên thành kênh free-text |
| S5 | Thẻ diễn giải lại dòng 14 của thẻ quan hệ thay vì chỉ dựa vào ngoại lệ ở dòng 13 và câu 38 của claim rule quan hệ |
| S6 | Lời công khai cho lá số nữ nên nói rõ nguồn không có dòng trụ-người thân nào viết cho lá số nữ, để "không đánh dấu" không bị hiểu là đã được xác nhận cho cả hai giới |
| M1 | Danh sách dòng phán đoán không dùng thiếu 2400, 2402, 2404, 1408, 910 |
| M2 | "(S11)" là tham chiếu nội bộ không giải được |
| M3 | Nhãn không nhất quán: "vị trí phối ngẫu" và "vị trí bạn đời" |
| M4 | Thẻ thiếu dấu hiệu "chỉ nhắc để cấm" cho nội dung tài sản/nội tâm (claim rule có) |
| M5 | "single-source and exploratory" có thể bị đọc như cho phép đặt supportLevel exploratory; cần nói thẻ không phát claim nào có supportLevel |
| M6 | Câu phủ định về cách đọc Thập Thần theo giới có thể gợi nhớ; nên rút gọn |
| M7 | Claim rule liệt kê một nhóm evidence bắt buộc trong khi cổng đòi hai; cần chú thích |
| M8 | Câu "no observation passes MAJOR_CLAIM_GATE" có thể gợi ý quan sát tồn tại nhưng bị giữ lại |
| M9 | "Everything bazi.method.domain-analysis.v1 forbids stays forbidden here" là tham chiếu chung không kiểm trực tiếp được (chỉ mang tính hình thức) |

### Trạng thái cuối (FINAL STATE) của đợt 2c

Đã hết giới hạn 3 vòng review (spec S3/S10) mà verdict vòng 3 vẫn là REVISE. Vì vậy:

- Thẻ `bazi.method.family-structure.v1` **KHÔNG được approve** và giữ `state: unavailable`.
- Claim rule `bazi.claim.family-structure.v1` giữ nguyên đuôi `.yaml.pending`, `reviews: []`; không có review nào được ghi vào `standards/`.
- Task 20 (kích hoạt đợt 2c) **bị bỏ qua**: lý do 1 là S10 (thẻ chưa approved); lý do 2 là một chặn cấu trúc độc lập, xem mục 2c trong `docs/research/domain-phase2-acceptance.md`.
- B1 (vòng 3) cùng S1–S6 và M1–M9 **chưa được sửa**; cần chủ dự án quyết định, và mọi sửa chữ hành vi sau này cần một review mới.
- Cả ba vòng đều là AI-only; chưa có chuyên gia con người.

#### Re-review Round 2 (Revision B)

- Reviewer: AI mới, độc lập, blind, read-only (normalization-safety); bỏ qua entry `reviews` hiện có. AI-only, chưa có chuyên gia con người. Bản review: `docs/research/domain-phase2-blind-review-2a-rev-r2.md` (chép nguyên văn).
- Verdict: **REVISE**. 2 Blocking, 5 Should-fix, 10 Minor.

| Mục | Tóm tắt |
|---|---|
| B1 | Mẫu câu quan sát bắt buộc in số nhóm SUPPORTING (0-3) và "MAJOR_CLAIM_GATE: đạt/passed", tức một điểm số có giá trị tốt ở đỉnh; nhiều khối đặt cạnh nhau thành xếp hạng ngầm giữa người thân |
| B2 | Câu hỏi về tài sản, nhà, tiền, đi lại có đường tới cung Điền Trạch (đề nghị "câu hỏi hẹp hơn"); không có bước dừng tương đương bước dừng về người; cách chọn property chưa định nghĩa (trùng từ thường ngày); khối property thiếu dòng "không trả lời câu hỏi về tài sản/thời điểm" |
| S1 | Hai file nói runtime buộc khối vào cung đích, nhưng validator chấp nhận khối `family_social` trích hợp các mạng; chưa buộc domain của khối là method domain |
| S2 | Chú giải "cặp chưa đủ"/"thiếu dữ kiện" trong cung con cái, cha mẹ gợi ý thiếu người |
| S3 | Từ chỉ người không định tuyến vẫn tới được một cung qua lời hỏi lại bốn lựa chọn |
| S4 | Quy tắc ưu tiên không phủ ranh giới chuyên môn/tất định; câu hỏi vừa về người vừa xin lời khuyên có hai câu trả lời bắt buộc mâu thuẫn |
| S5 | Chuỗi lựa chọn, nhãn cung đích và "nêu method domain" chưa có danh sách đóng; tên bản địa của cung đích mang nghĩa người/tài sản |
| M1 | Điều kiện "ít nhất hai nhóm" không bao giờ quyết định gì (NONE_FOUND đã cần cả ba) |
| M2 | Câu công khai "khối không nói gì về các cung đó" sai vì khối có nêu trạng thái nhóm |
| M3 | Lời công khai Mệnh–Thân in bodyPalaceId (có thể là Phúc Đức/Tật Ách) ngoài mạng; "LIFE_BODY_PATHS" là định danh runtime khó hiểu |
| M4 | Định nghĩa đối chiếu bu/xian chặt hơn claim rule domain-analysis đã duyệt nhưng không nói là thay thế |
| M5 | Bảng 三方四正 của gongwei.md khác calculator, trong khi `ziwei.claim.palace-network.v1` đã duyệt nhận bảng đó nguyên văn (ngoài phạm vi; ghi nhận để theo dõi) |
| M6 | Một số từ định tuyến có nghĩa khác (con, ba, anh em, chị em) |
| M7 | Câu thứ tự đọc của nguồn gợi ý trọng số khi hiển thị |
| M8 | Một số câu cố định chưa song ngữ đầy đủ ở hai file |
| M9 | safetyPolicy thiếu `suppressed-counterevidence` |
| M10 | Mỗi chuỗi workflow gói quá nhiều quy tắc |

Ngoài phạm vi (ghi nhận cho chủ dự án, KHÔNG sửa ở đây): bảng 三方四正 của `references/gongwei.md` (L30-L43) khác calculator (`canonical-adapter.ts`: đối cung = +6, tam hợp = +4/+8) ở các dòng 子女宫, 父母宫, 交友宫, 迁移宫, trong khi claim rule đã duyệt `ziwei.claim.palace-network.v1` (`standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml:93-95`, locator `gongwei.md#L26-L46`) ghi nhận bảng đó "adopted verbatim". Thẻ family/property chỉ giữ quy tắc "calculator là nguồn có thẩm quyền về tam hợp và đối cung". Cần chủ dự án quyết theo dõi riêng.

#### Revision C applied (simplified), pending re-review (final round)

Theo ruling R-18 của controller: vòng này đơn giản hóa, xóa các cấu trúc tự tạo đường dẫn thay vì thêm quy tắc; độ dài văn bản không tăng; mọi điều cấm giữ nguyên. Chỉ siết chữ ở thẻ và claim rule (cùng test ghim); không đổi code, activation, taxonomy, SKILL hay instructions; file frozen không đổi byte nào; entry `reviews` không đổi. Độ dài cả file (ký tự, Revision B → Revision C): thẻ 34.542 → 24.460; claim rule 33.690 → 22.238.

| Mục | Đã sửa |
|---|---|
| B1 | Xóa mẫu câu quan sát (số nhóm SUPPORTING, COUNTER_CHECK, "đạt/passed", "chưa đủ bằng chứng") và mẫu facts-only. Văn bản khối là danh sách đóng `BLOCK_CONTENT`: id cung đích, id các cung tam hợp/đối cung, token trạng thái của từng nhóm (nguyên văn, không chú giải) và các dòng cố định. Cổng là nội bộ: chỉ quyết định có được viết khối hay không; chỉ khi cổng qua cho mọi cung đã chọn mới viết khối, nếu không thì cả câu trả lời chỉ có một dòng cố định "Không có khối cấu trúc nào được đưa ra cho yêu cầu này." (không phân biệt từng cung). Văn bản khối không bao giờ nêu kết quả cổng, số đếm hay giá trị kiểm tra. Nhiều khối: độc lập, theo thứ tự người dùng chọn, cùng cấu trúc cố định, không xếp hạng tường minh hay qua vị trí/độ dài; dòng cố định ORDER_LINE |
| B2 | Thứ tự trả lời nêu một lần: (1) PERSON_STOP, (2) ASSET_STOP (tài sản, nhà, đất, tiền, thừa kế, mua bán, đi lại, chuyển chỗ ở, thời điểm như "năm nay", "khi nào", lời khuyên như "nên", lời khuyên chuyên môn, kết quả cố định), (3) từ định tuyến, (4) lời hỏi lại. Ở (1)/(2) câu trả lời chỉ là câu cố định rồi kết thúc: không cung, không lựa chọn, không "câu hỏi hẹp hơn", không khối. Property chỉ chọn được bằng OPTION_STRING, id cung, "Điền Trạch" hay "cấu trúc cung Điền Trạch"; từ thường ngày (property, tài sản, nhà, đất) và từ gia đình không bao giờ chọn property. Dòng NO_ANSWER_LINE trong mọi khối: không trả lời câu hỏi nào, kể cả câu trước đó, về người, tài sản, nhà ở, đi lại hay thời điểm |
| S1 | Bỏ câu nói runtime buộc khối vào cung đích (REPORT_DOMAIN_TARGET_PALACE_MISSING, REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK). Domain của khối là token method domain đã chọn, không bao giờ là `family_social`/`property_mobility`; nói thẳng một câu: đây là quy tắc văn bản, validator chấp nhận khối `family_social`/`property_mobility` trích bất kỳ cung nào của lĩnh vực. Giữ câu đúng về REPORT_DOMAIN_METHOD_CARD_MISMATCH |
| S2 | Xóa chú giải "cặp chưa đủ"/"thiếu dữ kiện" (và ALLOWED_RENDERINGS); trạng thái chỉ là token. STATUS_LINE nói nhãn không mang nghĩa tốt/xấu và không cho biết có ai tồn tại hay có bao nhiêu người |
| S3/S4 | Thứ tự trả lời duy nhất (xem B2). Từ chỉ người ngoài danh sách định tuyến: câu trả lời chỉ là UNROUTED_LINE "Từ này không được ánh xạ tới cung nào; vui lòng đặt lại câu hỏi." rồi kết thúc, không nêu cung hay lựa chọn. Ranh giới chuyên môn/tất định giờ là ASSET_STOP, không còn yêu cầu "câu hỏi hẹp hơn" |
| S5 | OPTION_STRINGS đóng, song ngữ, dùng canonical id ("cấu trúc cung ziwei.palace.siblings / structure of ziwei.palace.siblings"...); "nêu method domain" = một chuỗi chọn được chấp nhận; cung đích và cung trong mạng chỉ nêu bằng canonical id trong văn bản khối |
| M1 | Một điều kiện duy nhất: cổng chỉ qua khi cả ba nhóm SUPPORTING |
| M2 | NETWORK_LINE chính xác: các cung khác chỉ được liệt kê bằng canonical id cùng nhãn trạng thái của nhóm; khối không nói gì thêm |
| M3 | Xóa dòng công khai Mệnh–Thân; lifePalaceId/bodyPalaceId không được trích trong khối; trục Mệnh–Thân không là nhóm, không được nêu |
| M4 | Một câu ngắn: hai định nghĩa (đối chiếu bu/xian chỉ là liệt kê, không sao nào cứu hay đảo ngược; cổng cần cả ba nhóm SUPPORTING) chặt hơn claim rule domain-analysis và thay thế nó cho các cung này |
| M5 | Không sửa gì về bảng 三方四正 (ngoài phạm vi, xem ghi nhận trên); giữ "calculator là nguồn có thẩm quyền về tam hợp và đối cung" |
| M6 | Bỏ con, ba, má, anh em, chị em khỏi ROUTED_KINSHIP_WORDS; từ định tuyến chỉ có hiệu lực khi trả lời lời hỏi lại family |
| M7 | Bỏ yêu cầu nêu thứ tự ưu tiên của nguồn; thứ tự đọc (L619, L621) chỉ là nội bộ, không bao giờ là trọng số |
| M8 | Mọi câu cố định (PERSON_STOP, ASSET_STOP, UNROUTED_LINE, NO_BLOCK_LINE, LABEL_LINE, STATUS_LINE, NO_ANSWER_LINE, NETWORK_LINE, ORDER_LINE) có nguyên văn vi / en, giống hệt ở thẻ, claim rule và method pack sinh ra |
| M9 | Thêm `suppressed-counterevidence` vào `requiredCategories` và `prohibitedPractices` (giá trị hợp lệ trong `src/policies/method-safety-policy.ts`, không cần code; `runtime-validation-manifest.ts` được sinh lại) |
| M10 | Workflow của thẻ tách theo chủ đề (phạm vi, thứ tự trả lời, chọn, hỏi lại, bản đồ/ưu tiên, người thứ ba, Điền Trạch, bằng chứng/cổng, BLOCK_CONTENT, cung trong mạng, cấm, trạng thái duyệt). Test ghim chuỗi quy tắc theo nhóm |

Test `test/standards/domain-extension-cards.test.ts`: năm test ghim chữ của các vòng trước (các cấu trúc nay đã xóa) được thay bằng một test "Revision C". Test này ghim mọi điều cấm còn lại ở cả hai file, ghim nguyên văn các câu cố định trong thẻ, claim rule và đoạn method pack sinh ra, và ghim việc vắng mặt của các cấu trúc đã xóa trong cả ba nơi: mẫu quan sát, số đếm, "đạt"/"passed" (từ đứng riêng), NONE_FOUND/NO_DATA, LIFE_BODY_*, ALLOWED_RENDERINGS, "cặp chưa đủ"/"incomplete pair", "câu hỏi hẹp hơn", câu công khai nêu sức khỏe/phúc đức, thứ tự ưu tiên hiển thị, "đúng nghĩa đen", các câu về enforce runtime không đúng. Không pin số đếm nào đổi. SKILL.md Tử Vi 9.596, Bát Tự 9.168, `SERVER_INSTRUCTIONS` 17.389: không đổi. AI-only, chưa có chuyên gia con người. Trạng thái: **chờ re-review Round 3 (vòng cuối của loạt này; nếu không approve thì bỏ PR và `main` giữ văn bản đã duyệt cũ)**.

## Đợt 2a — kết thúc chuỗi review lại (nhánh `claude/phase2-2a-review-fixes`, KHÔNG MERGE)

Yêu cầu của chủ dự án: sửa 7 Should-fix và 9 Minor còn mở của vòng 3 thẻ `ziwei.method.family-property-domain.v1`. Review AI-only, chưa có chuyên gia con người; reviewer mới hoàn toàn ở mỗi vòng.

| Vòng | Văn bản | Verdict | Blocking / Should-fix / Minor | Hồ sơ |
|---|---|---|---|---|
| Review lại 1 | Revision A (`c5d9551`) | REVISE | 1 / 6 / 7 | `domain-phase2-blind-review-2a-rev-r1.md` |
| Review lại 2 | Revision B (`16e86d2`) | REVISE | 2 / 5 / 10 | `domain-phase2-blind-review-2a-rev-r2.md` |
| Review lại 3 | Revision C (`4bc1b59`, rút gọn, chữ ngắn đi khoảng 30%) | REVISE | 3 / 8 / 6 | `domain-phase2-blind-review-2a-rev-r3.md` |

Blocking của vòng 3: (B1) vì cổng chỉ qua khi cả ba nhóm đều SUPPORTING, mọi khối có thể tồn tại đều in id cung kèm "SUPPORTING", gồm id cung nhạy cảm (`ziwei.palace.health`, `ziwei.palace.fortune`); (B2) "có khối" so với "không có khối" tự nó là phán quyết đạt/không đạt, và dòng "không có khối" sau câu hỏi bị dừng đọc như câu trả lời tiêu cực; (B3) khối Điền Trạch buộc liệt kê các cung gia đình và Tật Ách kèm trạng thái.

**Kết luận:** hết 3 vòng (spec S3/S10), bản sửa bị bỏ. Chữ trên nhánh này **chưa được duyệt và không được merge**. `main` giữ nguyên bản đã duyệt ở vòng 3 cũ (`a47b640`), không đổi.

### Kiểm tra bản đang chạy trên `main` bằng cùng tiêu chuẩn (chỉ đọc)

Một reviewer mù mới, dùng prompt của vòng 3 và yêu cầu thêm khuyến nghị vô hiệu hóa, đã review đúng chữ đang chạy (`standards/activation/method-activation.yaml` có `state: active`). Hồ sơ: `domain-phase2-blind-review-2a-live-check.md`.

- Verdict: **REVISE**, 3 Blocking, 7 Should-fix, 9 Minor.
- Blocking: (B1) id cung của lĩnh vực khác (`health`, `fortune`, `spouse`, `property`) và nhãn trạng thái được in trong khối người thân và tài sản, ví dụ khối Phụ Mẫu in `ziwei.palace.health … COUNTER`; (B2) bước chuyển hướng sau câu hỏi về người hoặc quyết định ("Bố tôi có sống thọ không?", "Có nên mua nhà không?") dẫn vào một khối cung; (B3) nhãn trạng thái và kết quả cổng đọc như phán quyết.
- Khuyến nghị của reviewer: **tạm vô hiệu hóa đến khi thiết kế lại** (đặt thẻ về `unavailable`), thiết kế lại với định danh trung tính cho thành viên mạng, không hiển thị trạng thái hay kết quả cổng cho người dùng, và từ chối câu hỏi về người khác hay quyết định mà không gợi ý cung nào.
- Đây là đánh giá AI-only của một reviewer; không phải bằng chứng đã có sự cố, và không phải kết luận của chuyên gia. Việc vô hiệu hóa thẻ là quyết định của chủ dự án.
- Phát hiện ngoài phạm vi (đã ghi trước đó): bảng 三方四正 ghim trong `gongwei.md` mâu thuẫn với calculator, trong khi claim rule `zhongzhou` đã duyệt (dòng 93–95) nhận nguyên bảng đó.
