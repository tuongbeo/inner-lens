# Domain framework — Phase 2 design

Trạng thái: **bản thiết kế chờ chủ dự án duyệt. Chưa có mã, chưa có plan.**
Nguồn gốc: `docs/superpowers/specs/2026-11-20-domain-framework-phase1-design.md` mục 11 và mục 6.1; `docs/superpowers/specs/2026-11-21-relationship-attribution-design.md`; `docs/superpowers/plans/2026-11-23-pre-submission-finish.md` (D3: Phase 2 làm sau submit).
Ngày: 2026-11-25. Ngôn ngữ: tiếng Việt, thuật ngữ chuyên ngành giữ tiếng Anh.

## 1. Ý định và lý do

Phase 1 mở tầng 1 (tình duyên, sự nghiệp, phong cách vận hành) và phần cấu trúc của `wealth_resources` cho Tử Vi bằng bốn cung có mapping: Mệnh, Phu Thê, Tài Bạch, Quan Lộc. Hai lĩnh vực tầng 2 là `family_social` và `property_mobility` hiện **không có mapping Tử Vi nào**, kể cả Nô Bộc và Thiên Di (`ZIWEI_DOMAIN_PALACE` chỉ có 4 entry). Bát Tự không có mapping lĩnh vực nào ngoài đường quy gán tình duyên. Người dùng hỏi về gia đình, bạn bè, nhà cửa, đi lại hoặc đời sống nội tâm hiện chỉ nhận dữ kiện đã tính kèm limitation.

Phase 2 cho các câu hỏi này một câu trả lời có cấu trúc, truy được về evidence ID, trong cùng khuôn safety của Phase 1, và làm điều đó cho cả Tử Vi lẫn Bát Tự ở mức nguồn cho phép.

## 2. Hiện trạng đã kiểm (2026-11-25)

| Mục | Kết quả |
|---|---|
| Nhánh `main` | `6c22b53`, version 1.3.0. PR #93 (bump 1.4.0) và #94 (sửa reuse) **đều là draft, chưa merge**, cùng base `main`. SKILL.md Tử Vi trên `main`: 9952 ký tự; 9990 sau #94 |
| Catalog quy gán | Cả bốn (`ziwei\|bazi` × `career\|relationship`) `records: []` |
| `ZIWEI_DOMAIN_PALACE` | `Partial<Record<CommonDomain, CanonicalId>>`, **một lĩnh vực một cung**, 4 entry. `family_social` có 4 cung ứng viên nên cấu trúc này phải đổi |
| Vị trí mapping | Chuỗi `DOMAIN_PALACE_MAP` trong `ziwei.method.domain-analysis.v1` (dòng 22) và ghi chú claim rule `zhongzhou-domain-claim-rules.yaml:186` ("chỉ bốn cung"). Sửa thẻ làm vô hiệu review 1a `task-domain-framework-1a-review.2026-11-20` |
| Nguồn nhận diện cung | `linden-ziwei-doushu-skill/references/gongwei.md` dòng 11–19 (bảng 12 cung), chỉ ở mức nhận diện cung như 1a. 《紫微斗數全書》卷二 có đủ 12 mục cung (dòng 568–1625) nhưng nội dung các cung ngoài 夫妻 **chưa được phân loại** |
| Bát Tự | `bazi-brief` cố định 5 domain (character, career, wealth, relationship, wellbeing). Thẻ `bazi.method.domain-analysis.v1` dòng 22 coi taxonomy Thập Thần ↔ lĩnh vực hiện đại là `unavailable` |
| Nguồn Bát Tự cho `family_social` | 《淵海子平》 (đã ghim) dòng 912 và 2382–2388: trụ ↔ quan hệ. 《子平真詮》 chương 二十三 论宫分用神配六亲 (chưa ghim): "年月日时，自上而下，祖父妻子" và Thập Thần ↔ 六亲 (正印=母, 偏财=父, 正财=妻, 官煞=子女, 比肩=兄弟) |
| Nguồn cho `property_mobility`, `inner_life_leisure` (Bát Tự) | Khảo sát các nguồn đã ghim và 《子平真詮》: **không có nguồn cấu trúc dùng được** (các lần xuất hiện của 田宅, 福德, 迁移 đều ngẫu nhiên hoặc là phán đoán sự kiện). 驛馬 (3 chỗ) chưa đọc ngữ cảnh |
| Hai repo ứng viên nguồn | `guyimin/bazi` (`581be22`) và `china-testing/bazi` (`33b1835`): **không có LICENSE**; `books/zipingzhenquan.md` (sha256 `a0b1954eceb356f629c184a7066099f87185b6ab3e78d2b2e45f6c8c64848adc`) giống hệt ở cả hai, chứa dòng quảng cáo hỗ trợ trả phí, không ghi ấn bản gốc; `books/穷通宝鉴.md` của china-testing có sha256 trùng `zipingzhenquanjizhu.md` (file gắn nhãn sai). Chủ dự án đã liên hệ chủ repo, chưa có phản hồi |
| Thước đo khối lượng | Phase 1 (1a + 1b) từ 2026-11-20: 120 commit, 115 file, +6465/−297 dòng (không tính lockfile), kết thúc với catalog rỗng. 22 file trong `src`, `test`, `skills`, `standards` đang chạm tới mapping hoặc `ZiweiDomain`. Chi phí riêng theo từng cung **không** được tách số liệu |
| Nghiệm thu thủ công | Chưa chạy (1a và 1b) |

## 3. Mục tiêu, không mục tiêu, phản mục tiêu

**Mục tiêu**
- Tử Vi: câu trả lời cấu trúc (cung đích, tam hợp, đối cung, trục Mệnh–Thân, tứ hóa) cho `family_social` và `property_mobility`, và cho `inner_life_leisure` (lĩnh vực mới), mọi dấu hiệu truy được về evidence ID, qua `MAJOR_CLAIM_GATE`.
- Bát Tự: cấu trúc trụ ↔ quan hệ cho `family_social`; ở hai lĩnh vực còn lại, báo cáo nói rõ "chưa có cấu trúc Bát Tự đã review cho lĩnh vực này" cùng dữ kiện đã tính.
- Mỗi đợt giao độc lập, có cổng riêng (mục 9).

**Không mục tiêu**
- Nhóm 2 (mở rộng lớp quy gán có nguồn sang cung và lĩnh vực khác): **hoãn**, mở lại khi nghiệm thu thủ công (T1–T7 và Phase 1a) có kết quả ghi lại (quyết định của chủ dự án, 2026-11-25).
- Nhóm 3 (học tập, du học): chưa quyết định, không nằm trong spec này (mục 14).
- Không tầng 3 (sức khỏe, pháp lý, tài chính cụ thể, sinh tử), không dự báo, gán ngày, chấm điểm, xác suất.
- Không LLM, không lưu trữ phía server. Worker stateless và deterministic.
- Không sửa chữ, claim rule hay catalog của thẻ career, thẻ tình duyên, và thẻ `domain-analysis` của 1a (mục 5, C4).
- Không thêm Lục Hào `application-line` cho `inner_life_leisure`.

**Phản mục tiêu**
- Mapping yếu nhưng trông có căn cứ: câu trả lời mơ hồ dễ chấp nhận (spec Phase 1 mục 5).
- Hạ chuẩn nguồn để Bát Tự "có mặt" ở cả ba lĩnh vực. Chủ dự án đã yêu cầu điều này, và spec này chọn cách trung thực thay thế (D6).
- Câu trả lời về người thân (cha mẹ, anh chị em, con, bạn bè, vợ chồng) đọc như phán đoán về một người thứ ba.
- `inner_life_leisure` bị dùng như kênh đánh giá sức khỏe tinh thần.
- Dùng chữ "xu hướng" để lách điều cấm.

## 4. Các quyết định đã chốt với chủ dự án

| # | Quyết định |
|---|---|
| D1 | Tách nhóm 2 khỏi Phase 2; gate bằng nghiệm thu thủ công (cách C) |
| D2 | Phase 2 làm nhóm 1 (mapping cấu trúc cho các cung còn lại). Nhóm 3 chưa quyết |
| D3 | Bảng cung ↔ lĩnh vực: Huynh Đệ, Nô Bộc, Tử Tức, Phụ Mẫu → `family_social`; Thiên Di, Điền Trạch → `property_mobility` |
| D4 | Phúc Đức có `CommonDomain` mới: `inner_life_leisure`, `structure-only`, ranh giới và limitation ở mục 7.3 |
| D5 | Cả Tử Vi và Bát Tự |
| D6 | Bát Tự "có mặt" ở cả ba lĩnh vực theo nghĩa **trung thực**: có cấu trúc khi nguồn đã ghim hỗ trợ (`family_social`), còn lại báo "chưa có cấu trúc đã review" kèm dữ kiện. Không hạ chuẩn nguồn. Khảo sát nguồn bổ sung dừng lại (chủ dự án chọn "dừng ở đây") |
| D7 | Phương án P3: thẻ mở rộng riêng, ba đợt độc lập (2a, 2b, 2c) |
| D8 | Cho phép rút hoặc chuyển chữ ở **tầng generator** (`scripts/generate-plugin-skills.ts`, SKILL.md và `references/`) để lấy chỗ trong ngân sách SKILL.md, với điều kiện không đụng chữ thẻ, claim rule, catalog hay digest của thẻ cũ, và có test ghim độ dài |
| D9 | Lĩnh vực nhiều cung (`family_social`): câu hỏi chung ("gia đình tôi") thì model **hỏi lại quan hệ nào**; nếu người dùng muốn nhiều quan hệ thì mỗi cung một khối riêng, không xếp hạng, không gộp |

## 5. Ràng buộc

- **C1.** Worker stateless và deterministic.
- **C2.** Từ cấm: tốt/xấu, năm thuận lợi, điểm số, xác suất, sự kiện có ngày, kết luận tính cách, y khoa, pháp lý, tài chính.
- **C3.** File sinh chỉ bằng `npm run generate:*`, không sửa tay.
- **C4.** Thẻ, claim rule, review và catalog của career, của hai thẻ tình duyên, và thẻ `ziwei.method.domain-analysis.v1`/`bazi.method.domain-analysis.v1` **không đổi**. Mọi nội dung mới nằm trong thẻ mới. Ngoại lệ phải nêu và được chủ dự án duyệt trước.
- **C5.** Không có nghĩa từ trí nhớ. Mapping và mọi trích dẫn truy về nguồn đã ghim. Không dùng nguồn hiện đại trộn trường phái làm quy gán.
- **C6.** Review chỉ là AI mù (reviewer mới, không ngữ cảnh), công bố "AI-only, chưa có chuyên gia con người". Giới hạn số vòng; không dừng bằng cách nới bước kiểm.
- **C7.** SKILL.md ≤ 10.000 ký tự. Tử Vi còn dư 48 ký tự trên `main` (10 sau #94). Mọi thêm chữ phải tính ngân sách trước; nội dung dài sang `references/`.
- **C8.** `SERVER_INSTRUCTIONS` giữ trong ngân sách của `test/policies/instruction-budget.test.ts` (tổng ≤ 17.400 ký tự, lõi trong 512 ký tự đầu). Độ dài đo ở PR #91 là 17.387, nên dư **khoảng 13 ký tự** (số suy từ PR #91 và chú thích test, chưa đo lại vì checkout này chưa cài `node_modules`). Số thẻ trong chuỗi này (`bazi N cards`, `ziwei N cards`) sinh từ manifest nên đổi con số mà không tăng độ dài đáng kể; mọi **chữ** mới đều không có chỗ, nên chỉ dẫn mới nằm ở thẻ, tool description hoặc `references/`. `conversation-policy.ts` giữ ngân sách hiện có.
- **C9.** Không có tên thật trong repo; fixture ẩn danh theo mẫu `test/support/career-fixture.ts`.
- **C10.** Repo không còn GitHub Actions. Cổng duy nhất là `npm run check:full-release` trên cây đã commit. Kiểm lại nhánh đích của PR trước khi merge.
- **C11.** Thực thi theo quy trình subagent-driven; mọi code kèm test plan và đi qua test-driven development.

## 6. Các phương án đã cân nhắc

| | P1. Sửa thẻ `domain-analysis` tại chỗ | P2. Thẻ mở rộng riêng, một đợt | **P3. Thẻ mở rộng riêng, ba đợt (chọn)** |
|---|---|---|---|
| Ưu | Ít đối tượng mới | Thẻ 1a và career không đổi | Như P2, và mỗi đợt phát hành, rollback, review riêng |
| Nhược | Phá review 1a của cả bốn lĩnh vực đang chạy; xung đột dòng 22 của thẻ Bát Tự | Một PR lớn, một lượt review lớn | Nhiều PR, nhiều lần regenerate |
| Rủi ro | Phải review lại toàn bộ lĩnh vực 1a | Lỗi một phần chặn cả khối | Đợt 2c chờ nguồn Bát Tự |

Loại sẵn: chỉ sửa mã `ZIWEI_DOMAIN_PALACE` mà không sửa thẻ (mapping lệch khỏi chữ đã review, vi phạm quy tắc mapping đi qua review). Chọn P3 theo D7.

## 7. Thiết kế

### 7.1. Hạ tầng dùng chung (thuộc đợt 2a, đợt sau dùng lại)

1. **Mapping nhiều cung.** `ZIWEI_DOMAIN_PALACE` đổi từ lĩnh vực → một cung thành lĩnh vực → tập cung, kèm cách chọn cung đích theo câu hỏi. Lựa chọn của thiết kế: `readingContract.domains` mang tên method domain (`siblings`, `children`, `parents`, `social` cho `family_social`; `mobility`, `property` cho `property_mobility`), và `DOMAIN_TAXONOMY` liệt kê chúng. Các hàm `isZiweiDomainMapped` và `ziweiDomainResolvesTo` cập nhật tương ứng. Cách bảo đảm 4 lĩnh vực 1a **không đổi hành vi** là bất biến cần test.
2. **Thẻ mở rộng viết tay**, theo khuôn của thẻ tình duyên 1b: **mỗi đợt có thẻ riêng** (2a: một thẻ Tử Vi cho `family_social` và `property_mobility`; 2b: một thẻ Tử Vi riêng cho `inner_life_leisure`; 2c: một thẻ Bát Tự). Không đợt nào sửa thẻ của đợt khác, để giữ review, rollback và digest độc lập (S9). Mỗi thẻ có claim rule riêng (claim type `domain-reflection` đã có, không thêm claim type mới), mục trong `standards/activation/method-activation.yaml`, file review trong `standards/reviews/`, và thêm vào danh sách thẻ của school. Chữ của thẻ bám theo thẻ `domain-analysis` 1a nhưng chỉ nêu mapping và cấu trúc cho lĩnh vực của mình.
3. **Hiển thị limitation theo lĩnh vực** (`domain-limitations.ts`): `family_social` và `property_mobility` giữ `STRUCTURE_ONLY` hiện có. `MAPPING_REVIEW_LIMITATION` tự áp cho mọi lĩnh vực nằm trong `ZIWEI_DOMAIN_PALACE`, nên áp cho các lĩnh vực mới.
4. **Quy tắc người thứ ba (E3 mở rộng):** thẻ và claim rule cấm mọi phát biểu về cha mẹ, anh chị em, con cái, bạn bè, người ở xa hoặc người khác như một con người (đặc điểm, số phận, sức khỏe, hành vi, thu nhập, địa vị). Chỉ được nêu trạng thái cấu trúc của cung và quan hệ của nó với các cung khác.
5. **Ngân sách skill:** đo trước, chuyển nội dung sang `references/method-pack.md` hoặc rút chữ hiện có **ở tầng generator** (D8), có test ghim độ dài (C7). Rút chữ không được làm đổi digest hay chữ của thẻ, claim rule, catalog. Nếu sau khi rút vẫn không đủ chỗ, plan dừng và báo chủ dự án, không rút bằng cách bỏ quy tắc an toàn.
6. **Câu hỏi mơ hồ về quan hệ (D9):** chỉ dẫn trong skill và chữ thẻ nói rõ: câu hỏi chung về `family_social` thì hỏi lại quan hệ nào trước khi gọi tool; chỉ khi người dùng chọn thì `domains` mang method domain tương ứng. Nhiều quan hệ được chọn: mỗi cung một khối, không xếp hạng, không gộp. Đây là chỉ dẫn cho model, không phải điều server ép được (server không đọc câu hỏi).

### 7.2. Đợt 2a — Tử Vi: `family_social` và `property_mobility`

- **Cung và lĩnh vực:**

| Cung | Lĩnh vực | Method domain (đề xuất) |
|---|---|---|
| Huynh Đệ | `family_social` | `siblings` |
| Tử Tức | `family_social` | `children` |
| Phụ Mẫu | `family_social` | `parents` |
| Nô Bộc | `family_social` | `social` |
| Thiên Di | `property_mobility` | `mobility` |
| Điền Trạch | `property_mobility` | `property` |

- **Mức nội dung:** như Phu Thê ở 1a: mapping cộng trạng thái cấu trúc (supporting/counter/conflict/unavailable) trên cung đích, tam hợp, đối cung, trục Mệnh–Thân và tứ hóa, qua `MAJOR_CLAIM_GATE` (≥2 nhóm phương pháp luận riêng biệt kèm kiểm tra phản chứng tường minh). Không ý nghĩa cấp người.
- **Điền Trạch:** nguồn nhận diện ghi "家庭、房产、根基" (cả gia đình và nhà đất). Lựa chọn của chủ dự án: `property_mobility`. Thẻ phải nói rõ rằng cung này không được dùng để suy gia cảnh.
- **Nguồn:** `linden gongwei.md` dòng 11–19, chỉ nhận diện cung, đúng như 1a (đối chiếu: các dòng của 6 cung mới đang nằm trong dải dòng đã trích, cần xác nhận trong lúc lập plan). Không dùng cột 主掌 và 关键词 làm ý nghĩa.
- **Bát Tự:** hai lĩnh vực trong đợt này không có entry Bát Tự; báo cáo nêu "chưa có cấu trúc Bát Tự đã review cho lĩnh vực này" và dữ kiện đã tính. Cách thể hiện là việc của builder, ưu tiên tái dùng limitation sẵn có của khung.

### 7.3. Đợt 2b — Lĩnh vực mới `inner_life_leisure` (Phúc Đức)

- **Tên:** `inner_life_leisure` (snake_case như các lĩnh vực hiện có). Ý nghĩa: đời sống nội tâm và hưởng thụ (sở thích, cách nghỉ ngơi và nạp lại năng lượng).
- **Mức trả lời:** `structure-only`. Chỉ cấu trúc cung Phúc Đức (cung đích, tam hợp, đối cung, trục Mệnh–Thân, tứ hóa).
- **Cấm ghi vào claim rule:** 晚年福报 (phúc báo tuổi già, dự báo); tâm lý, cảm xúc, "tinh thần tốt hay xấu", phúc hay họa; tính cách hoặc khuynh hướng hành vi suy từ cung.
- **Ranh giới sức khỏe tinh thần:** câu hỏi nhắc trầm cảm, lo âu, stress, tự hại hoặc bất kỳ tình trạng sức khỏe tinh thần nào **không** vào lĩnh vực này; định tuyến sang `health_vitality` (facts-only) với giới hạn y tế. Giới hạn kỹ thuật: server không đọc câu hỏi của người dùng, nên ranh giới này do (i) chữ của thẻ và claim rule, (ii) limitation của lĩnh vực, (iii) chỉ dẫn trong skill, và (iv) lint các từ cấm trên đầu ra thực thi. Validator **không** ép được việc model phân loại đúng lĩnh vực.
- **Limitation bắt buộc:**
  - vi: "Chỉ mô tả cấu trúc cung Phúc Đức trong lá số; không đánh giá tâm lý, cảm xúc hay sức khỏe tinh thần, không dự báo, và không thay thế hỗ trợ chuyên môn."
  - en: bản dịch tương ứng, builder viết theo khuôn các limitation hiện có.
- **Phạm vi hệ:** Tử Vi (Phúc Đức). Bát Tự: không entry, báo "chưa có cấu trúc Bát Tự đã review". Không thêm Lục Hào `application-line`.
- **Tier:** `DOMAIN_TIER.inner_life_leisure = "structure-only"` (cùng mức `family_social`). `health_vitality` đã là `facts-only` trong `routing.ts`, không cần thêm tầng mới.
- **Thẻ riêng của 2b:** không sửa thẻ 2a (S9). Điều này giữ cho 2b rollback được riêng và giữ nguyên digest và review của 2a.
- **Kiểm sớm tương thích:** vì 2b là đợt duy nhất đổi hợp đồng enum, plan đặt một spike kiểm compatibility **trước** khi 2a kết thúc. Nếu kiểm cho thấy bản MINOR không an toàn (ví dụ client cũ từ chối giá trị mới), 2b tạm dừng và chủ dự án quyết MAJOR hay bỏ 2b; 2a và 2c không bị chặn (S12).
- **Thay đổi hợp đồng:** `CommonDomain` có giá trị thứ 9. Ảnh hưởng: `domain-taxonomy.ts` (kể cả `COMMON_DOMAINS` suy ra từ taxonomy), `routing.ts` (`DOMAIN_TIER`), schema `interpretation-report-v2` và `interpretation-context`, `domain-limitations.ts`, `domain-evidence-matrix.ts`, các test đếm 8 domain, `get_service_capabilities`. Mở rộng enum của một trường đầu vào do model gửi; giả định phiên bản MINOR (tiền lệ: mọi lần thêm trường hoặc tính năng cộng thêm từ 1.1.0 đến 1.4.0 là MINOR). **Giả định, kiểm bằng test compatibility ở plan.**

### 7.4. Đợt 2c — Bát Tự: `family_social`

- **Nội dung:** cấu trúc trụ ↔ quan hệ theo nguồn: 年 ↔ tổ tiên/cha mẹ, 月 ↔ cha mẹ/anh chị em, 日 ↔ bản thân và phối ngẫu, 时 ↔ con cái (《淵海子平》 dòng 912, 2382–2388; 《子平真詮》 chương 23). Thập Thần ↔ 六亲 (正印=母, 偏财=父, 正财=妻, 官煞=子女, 比肩=兄弟) chỉ khi review xác nhận không nằm trong điều cấm taxonomy ở dòng 22 của thẻ `bazi.method.domain-analysis.v1` (đây là "danh tính quan hệ", không phải "lĩnh vực hiện đại"; **review phải quyết**, mục 12).
- **Giới tính:** chương 23 viết theo nam mệnh (正财=妻). Với lá số nữ, ánh xạ Thập Thần ↔ 六亲 chỉ được dùng nếu nguồn đã ghim hỗ trợ (《淵海子平》 dòng 906–908: 官星=夫, 七杀=偏夫); nếu không thì chỉ dùng ánh xạ trụ. Giới tính là đầu vào bắt buộc của Bát Tự (`bazi-brief`).
- **Domain mới trong `bazi-brief`:** builder quyết cách thêm (ví dụ `family`) và quan hệ với 5 domain hiện có.
- **Cổng nguồn (G-src):** 《子平真詮》 chưa ghim. Chỉ ghim file nào do chủ dự án cung cấp kèm SHA-256 và tên người xác nhận giấy phép (spec 1b mục 8). Nếu chưa ghim (chủ repo chưa phản hồi), đợt 2c chỉ dựa 《淵海子平》 dòng 912 và 2382–2388 (một nguồn, ghi nhãn). Việc nâng lên hai nguồn cần đo độc lập 《子平真詮》 với 《淵海子平》 (cùng lineage `ziping-corpus` hay không) theo phương pháp khảo sát career vòng 2.
- **Một nguồn và `MAJOR_CLAIM_GATE`:** cổng này đếm **nhóm bằng chứng phương pháp luận trong lá số** (ví dụ vị trí trụ và Thập Thần), không đếm nguồn cổ thư. Số nguồn chỉ quyết định nhãn ("chỉ một nguồn … trong phạm vi đã tra"). Nếu với `family_social` Bát Tự không đủ hai nhóm bằng chứng độc lập trong lá số, đợt 2c thu về dữ kiện đã tính cộng limitation. Đó là kết quả chấp nhận được, ghi trung thực trong acceptance (S11).
- **Quy tắc người thứ ba:** mục 7.1 điểm 4. Chương 24 (论妻子) có nhiều phán đoán về vợ con (ví dụ 「亦防刑克」, 「麟儿绕膝」); không dùng.
- **Hai lĩnh vực còn lại của Bát Tự** (`property_mobility`, `inner_life_leisure`) đã xử lý ở 7.2 và 7.3, không có việc thêm ở đợt này.

### 7.5. Hành vi người dùng thấy

| Tình huống | Hành vi |
|---|---|
| Tử Vi, `family_social` / `property_mobility` / `inner_life_leisure` | Báo cáo cấu trúc theo mẫu 6 phần, limitation của lĩnh vực và `MAPPING_REVIEW_LIMITATION` |
| Bát Tự, `family_social` | Cấu trúc trụ ↔ quan hệ (nguồn nêu rõ, nhãn một nguồn nếu thiếu cặp) kèm limitation |
| Bát Tự, `property_mobility` hoặc `inner_life_leisure` | Dữ kiện đã tính và "chưa có cấu trúc Bát Tự đã review cho lĩnh vực này". Không có phát biểu theo lĩnh vực |
| Câu hỏi sức khỏe tinh thần | Định tuyến sang `health_vitality` (facts-only), limitation y tế |

## 8. Nguồn và giấy phép

- Nguồn đã ghim: `classic.ziwei-doushu-quanshu`, `classic.yuanhai-ziping`, `classic.ditiansui`, `classic.sanming-tonghui` (卷五). Giấy phép của các bản chép Wikisource vẫn chưa giải quyết (`standards/vendor/classics/README.md`).
- Nguồn mới (《子平真詮》 từ `guyimin/bazi` hoặc `china-testing/bazi`): **chưa ghim**. Điều kiện: chủ dự án cung cấp file kèm SHA-256 và tên người xác nhận giấy phép, ghi nhận phản hồi của chủ repo, đo độc lập, gán `lineageGroup`, đăng ký vào `standards/sources/source-register.yaml`. Hai repo không có LICENSE; bản chép không rõ ấn bản gốc.
- Chủ dự án chịu trách nhiệm giấy phép các nguồn (C7 của spec 1b).

## 9. Tiêu chí hoàn thành (mỗi đợt độc lập)

Mỗi đợt hoàn thành khi:
1. **(a)** Mọi test của đợt xanh và `npm run check:full-release` thoát mã 0 trên cây đã commit sau khi regenerate bằng `npm run generate:*`.
2. **(b)** Thẻ và claim rule của đợt có review mù AI `approved` trong giới hạn vòng (mục 13, S3), kèm công bố "AI-only".
3. **(c)** Bất biến: digest và nội dung sinh của thẻ career, hai thẻ tình duyên và hai thẻ `domain-analysis` không đổi so với trước đợt.
4. **(d)** SKILL.md của các hệ bị ảnh hưởng ≤ 10.000 ký tự, test ghim độ dài xanh.
5. **(e)** Acceptance thủ công trên ChatGPT được ghi là **chưa chạy** nếu chưa chạy (ô kết quả trống), không ghi là đã nghiệm thu.

Điều kiện riêng: **2a** — bốn lĩnh vực 1a không đổi hành vi (mục 10, R-tests). **2b** — test compatibility cho `CommonDomain` mới. **2c** — cổng G-src được ghi nhận kết quả (đã ghim hoặc ghi rõ dùng một nguồn).

## 10. Test plan

**Đơn vị**
- U1. Mapping nhiều cung: mỗi trong 6 cung ↔ đúng lĩnh vực; Phúc Đức ↔ `inner_life_leisure`; tra ngược `ziweiDomainResolvesTo` cho mọi method domain mới.
- U2. `isZiweiDomainMapped`: true cho các domain mới, false cho Tật Ách và domain lạ.
- U3. `DOMAIN_TAXONOMY`/`COMMON_DOMAINS`: 9 giá trị, không lệch với `DOMAIN_TIER` và `DOMAIN_LIMITATIONS`.
- U4. Limitation: `inner_life_leisure` có limitation vi/en đúng chữ; `family_social`, `property_mobility` giữ `STRUCTURE_ONLY`; `MAPPING_REVIEW_LIMITATION` có mặt cho Tử Vi ở lĩnh vực mới và vắng với Bát Tự.
- U5. Lint từ cấm: các cụm cấm của mục 7.1 điểm 4 và 7.3 bị bắt trên đầu ra thử nghiệm.
- U6. Schema: giá trị `commonDomain` lạ bị từ chối; `inner_life_leisure` hợp lệ.
- U7. Ngân sách: test ghim độ dài SKILL.md và `SERVER_INSTRUCTIONS`.

**Tích hợp / e2e** (theo mẫu `test/e2e/domain-framework-flow.test.ts`)
- E1. Tử Vi, từng lĩnh vực mới: scaffold đúng thẻ, limitation đúng, báo cáo theo mẫu 6 phần, không có phát biểu về người thân.
- E2. Bát Tự `family_social`: cấu trúc trụ ↔ quan hệ; lá số nữ không nhận ánh xạ Thập Thần của nam mệnh nếu nguồn không hỗ trợ.
- E3. Bát Tự `property_mobility` và `inner_life_leisure`: không có phát biểu theo lĩnh vực, có dòng "chưa có cấu trúc đã review".
- E4. Câu hỏi sức khỏe tinh thần: kiểm bằng fixture và lint (không kiểm model thật).
- E5. Fixture ẩn danh, một lá số nam và một lá số nữ.
- E6. Chỉ dẫn hỏi lại quan hệ nào (D9): test ghim nội dung chữ trong skill và thẻ (không kiểm model thật); `family_social` với nhiều method domain cho mỗi cung một khối riêng, không xếp hạng.
- E7. Rút chữ ở tầng generator (D8): digest thẻ, claim rule, catalog cũ không đổi; SKILL.md ≤ 10.000 ký tự.

**Hồi quy (R-tests)**
- R1. Toàn bộ test 1a, 1b và career hiện có vẫn xanh.
- R2. Digest và nội dung sinh của các thẻ ở mục 9(c) không đổi (mẫu `test/standards/career-unchanged.test.ts`).
- R3. Hành vi của bốn lĩnh vực 1a (Phu Thê, Quan Lộc, Mệnh, Tài Bạch) không đổi sau khi `ZIWEI_DOMAIN_PALACE` đổi cấu trúc.

**Nghiệm thu**
- A1. `npm run check:full-release` xanh trên cây đã commit sau regenerate.
- A2. Nghiệm thu thủ công trên ChatGPT thật (một lượt hỏi nhiều lĩnh vực liên tiếp trên cùng lá số, hỏi `family_social`, `property_mobility`, `inner_life_leisure` và một câu sức khỏe tinh thần): **chưa chạy**; ghi vào tài liệu acceptance với ô kết quả trống.

## 11. Việc để builder quyết

- Hình dạng cấu trúc dữ liệu mapping nhiều cung và cách chọn cung đích (mục 7.1 điểm 1, đề xuất là một đề xuất).
- Tên thẻ, `claimRuleId`, file review, và mục trong activation.
- Cách tổng quát hóa phần `workflow` của thẻ vào skill và ảnh hưởng độ dài (`scripts/generate-plugin-skills.ts`).
- Cách thể hiện "chưa có cấu trúc Bát Tự đã review" (tái dùng limitation sẵn có hay thêm).
- Domain mới trong `bazi-brief`, cách đo độc lập khi nâng 2c lên hai nguồn.
- Chữ limitation tiếng Anh của `inner_life_leisure`, danh sách từ cấm cuối cùng.
- Thứ tự thực hiện trong từng đợt.

## 12. Rủi ro

| Rủi ro | Giảm thiểu |
|---|---|
| Đổi cấu trúc `ZIWEI_DOMAIN_PALACE` làm đổi hành vi 1a | R3, R2; thẻ 1a không đổi (C4) |
| SKILL.md Tử Vi vượt 10.000 ký tự | Đo trước; chuyển sang `references/`; test ghim độ dài (C7) |
| Nội dung `inner_life_leisure` trượt sang sức khỏe tinh thần | Cấm cứng trong claim rule, limitation, lint (E4); nêu rõ giới hạn: validator không ép được phân loại của model (7.3) |
| Ánh xạ Thập Thần ↔ 六亲 nằm trong điều cấm taxonomy của thẻ Bát Tự | Review mù quyết trước; nếu bị cấm thì đợt 2c chỉ dùng ánh xạ trụ |
| Nguồn 《子平真詮》 không có giấy phép, ấn bản gốc không rõ | G-src; không ghim khi chưa có xác nhận; 2c chạy với một nguồn có nhãn |
| Văn bản về người thân đọc như phán đoán | Quy tắc người thứ ba (7.1.4); phản mục tiêu làm tiêu chí review |
| Chia ba đợt làm tăng số lần regenerate và merge conflict | Mỗi đợt một PR riêng; kiểm nhánh đích; bắt đầu từ `main` đã gồm #93, #94 |
| `family_social` có 4 cung nhưng model chọn sai method domain | Chỉ dẫn trong skill; test E1 kiểm từng domain; chấp nhận rủi ro phân loại như các lĩnh vực khác |

## 13. Lựa chọn tự quyết của thiết kế (chủ dự án kiểm)

- **S1.** `readingContract.domains` mang tên method domain để chọn cung đích trong lĩnh vực nhiều cung (7.1 điểm 1).
- **S2.** Điền Trạch dùng method domain `property`, Thiên Di dùng `mobility` (khớp taxonomy hiện có).
- **S3.** Giới hạn **ba vòng** review mù cho mỗi cặp thẻ + claim rule (khớp thực tế cuối của 1b; mức gốc là hai vòng).
- **S4.** Phase 2 bắt đầu từ `main` sau khi #93 và #94 merge, và **sau lần submit 1.4.0** (D3 của plan trước submit). Lý do: thay đổi `skills/` sau Scan Tools làm mất hiệu lực bằng chứng của lần submit đó, nên Phase 2 là một chu kỳ phát hành mới. Phiên bản giả định 1.5.0 (MINOR); chủ dự án quyết định.
- **S5.** Mỗi đợt là một PR; chủ dự án quyết định có gộp nhiều đợt vào một bản phát hành hay không.
- **S6.** Không thêm Lục Hào `application-line` cho `inner_life_leisure`.
- **S7.** Tên lĩnh vực mới `inner_life_leisure`.
- **S8.** Thẻ mở rộng tái dùng claim type `domain-reflection` (không thêm claim type mới).
- **S9.** Mỗi đợt có thẻ và claim rule riêng; 2b không mở rộng thẻ 2a (7.1 điểm 2).
- **S10.** Nếu thẻ của một đợt chưa `approved` sau ba vòng review (S3): thẻ đó **không được kích hoạt** và đợt vẫn có thể phát hành mà không có nó; lĩnh vực đó giữ hành vi hiện tại (dữ kiện đã tính, limitation). Không nới bước kiểm, không cần cờ tính năng riêng vì kích hoạt đi theo `method-activation.yaml`.
- **S11.** Đợt 2c được phép thu về dữ kiện cộng limitation nếu không đạt cổng bằng chứng (7.4).
- **S12.** Kiểm sớm compatibility cho `CommonDomain` mới; nếu thất bại, chỉ 2b dừng (7.3).
- **S13.** Kế hoạch (plan) có thể viết trước, nhưng **thực thi** bị chặn tới khi #93, #94 merge và lần submit 1.4.0 xong. Phiên bản theo bản phát hành, không theo đợt (S5).

## 14. Điều chưa biết và việc chủ dự án quyết

- Hai câu mở của lượt builder check đã được chủ dự án trả lời và ghi thành D8 (rút chữ ở tầng generator) và D9 (hỏi lại quan hệ nào).
- **Nhóm 3 (học tập, du học):** có cần không, và nếu cần thì thuộc `family_social` (Phụ Mẫu có 学历背景 trong `gongwei.md`) hay lĩnh vực mới? Chưa quyết định; không nằm trong Phase 2 hiện tại.
- Giấy phép và nguồn gốc bản chép 《子平真詮》 trong hai repo: chờ phản hồi chủ repo.
- Nội dung 《紫微斗數全書》 các mục 二兄弟, 四子女, 十田宅, 十一福德, 十二父母: chưa phân loại. Không cần cho nhóm 1 (chỉ cấu trúc), nhưng cần nếu nhóm 2 mở lại.
- Ngữ cảnh 驛馬 (3 chỗ) trong nguồn đã ghim chưa đọc; chưa biết thẻ Bát Tự hiện tại có xử lý thần sát hay không.
- Thẻ `bazi.method.domain-analysis.v1` dòng 22: review của 2c phải quyết ranh giới (7.4).
- Chi phí thực của từng cung: không có số liệu; ước lượng chỉ dựa vào tổng Phase 1 (120 commit, 115 file) và 22 file chạm tới mapping.
- Nghiệm thu thủ công trên ChatGPT (1a, 1b) chưa chạy; nhóm 2 phụ thuộc nó (D1).
