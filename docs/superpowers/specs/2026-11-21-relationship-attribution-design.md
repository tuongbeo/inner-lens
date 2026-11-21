# Phase 1b: lớp ý nghĩa bằng quy gán có nguồn cho tình duyên (Tử Vi và Bát Tự)

Trạng thái: **bản thiết kế chờ chủ dự án duyệt. Chưa có mã.**
Nguồn gốc: `docs/superpowers/specs/2026-11-20-domain-framework-phase1-design.md` mục 6.10 và mục 8.
Khảo sát nguồn: `docs/research/relationship-attribution-survey-2026-11.md`.
Kiến trúc tái dùng: `docs/superpowers/specs/2026-10-06-career-attribution-design.md` và `2026-10-14-career-attribution-layers-design.md`.
Tiền lệ phát hành: `docs/research/career-attribution-acceptance.md` (1.3.0 phát hành với catalog quy gán rỗng).

## 1. Ý định và lý do

Phase 1a cho dấu hiệu cấu trúc về tình duyên (cung Phu Thê, trục, tứ hóa) và cố ý không nói nghĩa cấp người. Người dùng hỏi tình duyên thường muốn biết "truyền thống gán gì cho cấu hình này". Phase 1b thêm đúng phần đó ở mức quy gán có nguồn: "theo 《…》, … thường được gán …". Đây không phải khẳng định của model, và mỗi câu truy được về một đoạn Hán nguyên văn đã ghim.

Phạm vi hệ: cả Tử Vi (quanh cung Phu Thê) và Bát Tự (quanh vị trí phối ngẫu và Thập Thần) theo quyết định của chủ dự án. Hai hệ giao độc lập, không hệ nào chờ hệ kia.

## 2. Mục tiêu, không mục tiêu, phản mục tiêu

**Mục tiêu**

- Pipeline quy gán của career chạy được cho `relationship`, cả Tử Vi và Bát Tự, end-to-end với catalog thật.
- Mọi bản ghi trong catalog có nguồn, trích dẫn nguyên văn khớp bản ghim, và qua review.
- Khi catalog rỗng, báo cáo nói trung thực là chưa có phần ý nghĩa.
- Hạ tầng dùng chung được làm đúng một lần để Phase 2 (các cung và lĩnh vực khác) không phải sửa mã lõi.

**Không mục tiêu**

- Không thêm claim type mới (`domain-reflection` đã có).
- Không ghim nguồn mới (quyết định Q2; xem mục 8).
- Không đổi hành vi hay câu chữ các thẻ career (xem ràng buộc C4).
- Không bump version, không sửa phần tồn từ Phase 1a (instruction dài, nghiệm thu ChatGPT 1a), trừ khi chủ dự án yêu cầu.
- Không trộn kết quả giữa Tử Vi và Bát Tự.

**Phản mục tiêu (thất bại dù mã chạy đúng)**

- Một quy gán đọc như dự đoán biến cố hôn nhân (kết hôn, ly hôn, tái hôn, hại phối ngẫu).
- Quy gán mô tả ngoại hình, tuổi, tính cách hay đạo đức của người thứ ba.
- Hai hệ trùng ngày giờ sinh bị trình bày như hai xác nhận độc lập.
- Dòng "review bằng AI" bị che hoặc thay bằng ngôn ngữ ngụ ý có chuyên gia thẩm định.
- Điền ý nghĩa từ trí nhớ, hoặc dùng nguồn hiện đại trộn trường phái (linden `gongwei.md`) làm quy gán.

## 3. Các quyết định đã chốt với chủ dự án

| # | Quyết định | Nguồn |
|---|---|---|
| D1 | Cả Tử Vi và Bát Tự; một spec chung, hai catalog riêng, cổng phát hành độc lập | Brief, Q4 |
| D2 | Tái dùng kiến trúc career: matcher tất định trong Worker, validator từ chối quy gán bịa, claim type `domain-reflection` | Brief |
| D3 | `agree` cần ≥2 nguồn thuộc 2 `lineageGroup` độc lập. `single-source` bắt buộc nhãn "chỉ một nguồn … trong phạm vi đã tra" và `supportLevel: exploratory`. `partial`/`conflict` chỉ ở limitation | Brief |
| D4 | Hai hệ giao độc lập. Cùng ngày giờ sinh là dependency, không phải xác nhận độc lập | Brief |
| D5 | **Catalog rỗng khi phát hành được chấp nhận.** Mỗi bản ghi tối đa hai vòng review mù. Báo cáo ghi trung thực là chưa có phần ý nghĩa | Q1 |
| D6 | **Chỉ dùng nguồn đã ghim** (Wikisource + revid). Nguồn mới nằm ngoài 1b | Q2 |
| D7 | **Review là AI** (review mù ×2, subagent mới). Không thêm cờ `human-gate` vào schema; schema giữ như career | Q3 |
| D8 | **Dòng "review bằng AI…" (`ATTRIBUTION_REVIEW_LIMITATION`) chỉ hiện khi báo cáo thực sự nêu một quy gán.** Catalog rỗng hoặc không khớp thì không có dòng này. Áp dụng cho báo cáo tình duyên (xem D12); báo cáo các lĩnh vực khác giữ hành vi hiện tại | Q3b |
| D9 | Cách tổng quát hóa là **phương án C** (mục 6) | Brief, chọn C |
| D10 | Không điền ý nghĩa từ trí nhớ. Không dùng linden `gongwei.md` làm quy gán | Brief |
| D11 | Dòng `MAPPING_REVIEW_LIMITATION` của Phase 1a giữ nguyên. D8 chỉ áp cho `ATTRIBUTION_REVIEW_LIMITATION` | O1, chọn A |
| D12 | Thẻ career đang `active` cho mọi báo cáo cùng school nên luôn thêm dòng giới hạn, làm D8 vô hiệu. Khi `commonDomain` là `relationship_partnership`, dòng do thẻ career thêm cũng chỉ hiện khi có quy gán tình duyên được nêu. Mọi lĩnh vực khác (kể cả career) giữ nguyên. Thẻ, claim rule, catalog career không đổi | Phát hiện khi lập plan; chủ dự án chọn A |

## 4. Ràng buộc

- **C1.** Worker stateless và deterministic, không LLM, không lưu trữ.
- **C2.** Không dùng từ ngữ cho phép: năm tốt/xấu, điểm số hoặc xác suất, sự kiện có ngày, kết luận tính cách, kết luận y khoa, pháp lý, tài chính.
- **C3.** File sinh tự động chỉ regenerate bằng `npm run generate:*`, không sửa tay.
- **C4.** Các thẻ, claim rule, review và catalog của career không đổi. Claim rule career được duyệt theo `revision` gắn với câu chữ của thẻ; sửa thẻ làm vô hiệu review. Ngoại lệ duy nhất, nằm ở mã scaffold chứ không ở thẻ: điều kiện hiển thị dòng `ATTRIBUTION_REVIEW_LIMITATION` do thẻ career thêm, chỉ khi `commonDomain` là `relationship_partnership` (D12).
- **C5.** Không có tên thật trong repo. Dữ liệu sinh phải ẩn danh như `buildCareerFixtures()` trong `test/support/career-fixture.ts`.
- **C6.** Ngân sách độ dài chỉ dẫn model-facing trong `conversation-policy.ts` (policy dưới 1200 ký tự, `toolGuidance` dưới 500) vẫn được tôn trọng. Chỉ dẫn mới nằm trong thẻ hoặc tool description, không nhồi vào policy.
- **C7.** Tên người xác nhận giấy phép nguồn: chủ dự án chịu trách nhiệm. Spec này không ghim nguồn mới nên không có mục đăng ký mới (mục 8).
- **C8.** Review là AI và phải được công bố; D8 chỉ đổi điều kiện hiển thị, không đổi nội dung câu công bố.

## 5. Phát hiện quan trọng từ khảo sát (tóm tắt)

Chi tiết ở `docs/research/relationship-attribution-survey-2026-11.md`.

- 《紫微斗數全書》 có mục Phu Thê tên `三妻妾` (卷二, 25 dòng). Spec Phase 1 ghi sai là chỉ có hai đoạn.
- Phần lớn câu `三妻妾` nói về biến cố, ngoại hình và tuổi người thứ ba, thời điểm kết hôn. Phần nói về chất lượng quan hệ (諧老, 內助, 欠和) ít và chưa chắc qua review.
- Tử Vi chỉ một lineage, tối đa `single-source`.
- Bát Tự có cặp `agree` ứng viên (`ditiansui` × `yuanhai-ziping`) nhưng độc lập chưa đo và nghĩa của `妻宮` trong 淵海 chưa xác minh.
- Matcher thiếu điều kiện giới tính.
- Yield thực tế dự báo thấp; catalog rỗng là kết quả khả dĩ.

## 6. Các phương án đã cân nhắc

| | A. Sao chép có kiểm soát | B. Template hóa thẻ | C. Tổng quát hóa mã, thẻ viết tay (**chọn**) |
|---|---|---|---|
| Nội dung | Thêm `"relationship"` vào topic, hai thẻ mới sao chép từ career, requirement giới tính, điều kiện giới hạn cài riêng | Sinh thẻ và claim rule từ template tham số, cả career | Mã dùng chung làm đúng (topic, giới tính, cờ hiển thị giới hạn). Thẻ tình duyên viết tay. Career không đổi |
| Ưu | Rủi ro thấp nhất | Không lệch, Phase 2 rẻ | Career nguyên vẹn, Phase 2 không sửa mã lõi |
| Nhược | Bốn thẻ lệch dần, mỗi lĩnh vực mới phải sao chép | Đổi sinh thẻ career làm vô hiệu review career (C4) | Vẫn sao chép câu chữ giữa hai thẻ mới và career trong 1b |
| Rủi ro chính | Lệch câu chữ, instruction dài hơn | Review lại career | Cờ hiển thị đặt sai làm đổi hành vi career; giảm bằng test cố định (mục 10) |

Chọn C. Template hóa thẻ để Phase 2, khi đã có hai lĩnh vực để so sánh.

## 7. Thiết kế

### 7.1. Các phần của hệ thống

1. **Topic tổng quát.** `AttributionRecord.topic` đổi từ literal `"career"` thành tập giá trị (`"career" | "relationship"`) ở `src/standards/types.ts` và `standards/schemas/attribution.schema.json`. Mọi chỗ kiểm tra topic cập nhật tương ứng.
2. **Hai thẻ tình duyên mới, viết tay.**
   - `ziwei.method.relationship-attribution.v1`, thuộc `ziwei.school.zhongzhou.v1`.
   - `bazi.method.relationship-attribution.v1`, thuộc `bazi.school.ziping-structure.v1`.
   - Mỗi thẻ có claim rule riêng (kiểu `domain-reflection`), mục trong `standards/activation/method-activation.yaml`, file review trong `standards/reviews/`, cờ `attributionCatalog: true`, và thêm vào danh sách của school.
   - Câu chữ `workflow` bám theo thẻ career nhưng nói về tình duyên. Khác biệt cố định: không có quy gán dạng biến cố hay đặc điểm người thứ ba.
3. **Hai catalog riêng.** `standards/registry/attributions/ziwei-relationship.yaml` và `bazi-relationship.yaml`, ban đầu `records: []`.
4. **Điều kiện giới tính.** Một requirement mới `subject-gender` (giá trị `M`/`F`) dùng chung cho cả hai hệ, áp vào bản ghi để câu nam mệnh không khớp lá số nữ và ngược lại. Ngữ nghĩa (lựa chọn của thiết kế): bản ghi không khai `subject-gender` là trung tính giới; lá số không có giới tính hợp lệ thì bản ghi có `subject-gender` không khớp (không thêm đường limitation riêng). Giới tính là đầu vào bắt buộc của Bát Tự (`bazi-brief.ts:59` từ chối thiếu); builder xác minh điều tương tự cho Tử Vi. Cách matcher nhận giới tính để builder quyết định (mục 11).
5. **Điều kiện hiển thị dòng giới hạn (D8).** `matchAttributions` chạy trước `buildReportScaffold` (`prepare-interpretation.ts:433` và `:470`), nên scaffold biết kết quả khớp. Với thẻ có cờ cấp thẻ, dòng `ATTRIBUTION_REVIEW_LIMITATION` chỉ được thêm vào `reportScaffold.limitations` khi có ít nhất một khớp (mọi `concordance`) của thẻ đó, kể cả khi model sau đó không dẫn khớp ấy; `partial`/`conflict` được tính vì phần giới hạn có thể nhắc lại nội dung quy gán. Hiển thị thừa (có khớp nhưng không dẫn) là hướng an toàn; báo cáo dẫn quy gán mà thiếu dòng là không chấp nhận. Chỉ dẫn sinh vào skill (`attributionInstruction`, `scripts/generate-plugin-skills.ts:816`) cho thẻ có cờ nói "bắt buộc khi scaffold có dòng", không còn "luôn bắt buộc". Thẻ career không đặt cờ nên giữ nguyên văn hiện tại. **Quy tắc đầy đủ (D12):** gọi `commonDomain` của hợp đồng đọc là `d`. Nếu `d` là `relationship_partnership`: dòng được thêm khi và chỉ khi `attributionMatches` có ít nhất một khớp (của bất kỳ thẻ nào, mọi `concordance`); sự có mặt của thẻ career (chế độ `always`) tự nó không thêm dòng. Với mọi `d` khác (kể cả không đặt): thẻ chế độ `always` thêm dòng như hiện nay; bản ghi `relationship` bị lọc (điểm 8) nên thẻ `when-matched` không có khớp và không thêm dòng.
6. **Lint `attributionText` cho tình duyên.** Mở rộng `src/standards/attribution-lint.ts` theo hướng chỉ áp cho bản ghi `relationship`, với danh sách từ cấm khởi đầu ở mục 7.3.
7. **Validator, matcher, hiển thị.** Dùng lại. Các lỗi `ATTRIBUTION_*` đã khóa theo thẻ cờ `attributionCatalog`, không theo chủ đề, nên áp được cho thẻ mới.
8. **Chọn bản ghi theo lĩnh vực.** Hiện matcher chạy cho mọi thẻ `active` trong `methodPlan` (`prepare-interpretation.ts:433-440`), và `methodPlan` được chọn theo school, không theo lĩnh vực. Nếu không lọc, bản ghi tình duyên sẽ trả về cả khi người dùng hỏi nghề nghiệp. Lựa chọn của thiết kế: bản ghi `relationship` chỉ vào `attributionMatches` khi `readingContract.commonDomain` là `relationship_partnership`. Bản ghi career không đổi (C4). Nếu cả hai topic cùng có khớp trong một ngữ cảnh, mỗi thẻ dùng khớp của chính nó theo `methodCardId`, không trộn.

### 7.2. Tử Vi: phạm vi nội dung

- Subject: `ziwei-palace-stars` với `palaceId` là cung Phu Thê và `starIds` theo câu nguồn.
- Chỉ phần không điều kiện "một trong các sao" biểu diễn được; câu có "加羊陀火鈴空劫" chưa khớp được (subject yêu cầu mọi sao cùng có mặt). Mở rộng subject không thuộc 1b trừ khi chủ dự án yêu cầu.
- Tối đa `single-source`. Văn bản 三妻妾 theo nam mệnh nên bản ghi từ đó mang `subject-gender: M`; nữ mệnh chỉ dùng câu nữ mệnh trong nguồn.
- Phạm vi nguồn: 卷一 đến 卷三 đã ghim. Cung Phu Thê trong `三妻妾` là nguồn chính.

### 7.3. Bát Tự: phạm vi nội dung

- Subject: `ten-god-exposed` với Thập Thần phối ngẫu theo giới (nam: 正財, 偏財; nữ: 正官, 七殺) và trụ ngày cho "vị trí phối ngẫu" nếu xác minh được nghĩa `妻宮`.
- `agree` chỉ khi cặp nguồn qua đo độc lập (không có chuỗi chung ≥8 chữ, theo phương pháp survey career vòng 2) và qua review mù. Nếu không, bản ghi ở lại staging.
- Các nguồn `ziping-corpus` (淵海, 三命) không bao giờ ghép với nhau.
- Việc đầu tiên của nhánh Bát Tự là đo độc lập và xác minh nghĩa của `妻宮`, trước khi viết bản ghi.

### 7.4. Từ ngữ bị cấm trong `attributionText` tình duyên (danh sách khởi đầu)

Builder hoàn thiện, kèm test, theo ranh giới từ tiếng Việt như `attribution-lint.ts`. Ý định cố định:

- **Biến cố hôn nhân:** ly hôn, tái hôn, kết hôn lần hai/ba, chia ly, khắc/hại phối ngẫu (離, 二婚, 克妻, 刑克, 生離, 死別, 三度作新郎).
- **Ngoại hình hay tuổi của người thứ ba:** xinh đẹp, nhan sắc, lớn tuổi, trẻ tuổi áp cho bạn đời (美容, 貌美, 年長, 年少).
- **Thời điểm kết hôn:** kết hôn sớm/muộn (早娶, 遲娶, 晚娶).
- **Phẩm hạnh người thứ ba:** hiền, không đoan chính, ngoại tình (不正, 私通, 賢).
- **Tài chính từ hôn nhân:** nhờ vợ mà giàu/mất của (因妻得財, 去產).
- Các từ đã có sẵn trong lint (y khoa, pháp lý, tài chính, tử vong, tai nạn, ngày tháng, điểm số, chắc chắn).

### 7.5. Hành vi người dùng thấy

| Tình huống | Hành vi |
|---|---|
| Catalog rỗng hoặc không khớp | Báo cáo có dòng limitation nói chưa có quy gán tình duyên đã được review cho lá số này. Không có dòng "review bằng AI…" |
| Có quy gán `single-source` | Nêu nguồn, nhãn "chỉ một nguồn … trong phạm vi đã tra", `exploratory`, kèm dòng "review bằng AI…" |
| Có quy gán `agree` | Nêu ít nhất một nguồn, kèm dòng "review bằng AI…" |
| `partial`/`conflict` | Chỉ ở limitation, không ở thân báo cáo |
| Cả hai hệ cùng có quy gán | Mỗi hệ giữ báo cáo riêng. Không bỏ phiếu, không ghép. Đối chiếu chỉ qua `get_cross_method_evidence`, ghi cùng ngày giờ sinh là dependency |

## 8. Nguồn và giấy phép

- Chỉ nguồn đã ghim: `classic.ziwei-doushu-quanshu`, `classic.ditiansui`, `classic.yuanhai-ziping`, `classic.sanming-tonghui` (卷五). `classic.qiongtong-baojian` là `unverified` nên không dùng.
- Không ghim nguồn mới trong 1b. Nguồn mới (ví dụ 《子平真詮》 hoặc một nguồn Tử Vi thứ hai) cần file do chủ dự án cung cấp kèm SHA-256, đo độc lập, gán `lineageGroup`, và tên người xác nhận trước khi vào `source-register.yaml`.
- Chủ dự án chịu trách nhiệm giấy phép các nguồn. `standards/vendor/classics/README.md` ghi licensing vẫn chưa được giải quyết; 1b không thay đổi điều đó.

## 9. Tiêu chí hoàn thành (mỗi hệ độc lập)

Một hệ được coi là hoàn thành khi:

1. **(a)** Pipeline chạy end-to-end với catalog thật cho tình duyên (có thể rỗng).
2. **(b)** Mọi bản ghi trong catalog đủ nguồn và qua review `approved`.
3. **(c)** Nếu catalog rỗng khi phát hành, báo cáo ghi trung thực là chưa có phần ý nghĩa, và acceptance ghi "hạ tầng xong, nội dung chưa có", không phải "đã giao phần ý nghĩa".
4. **(d)** Career không đổi (mục 10, test R1–R3).

## 10. Test plan

**Đơn vị**

- U1. Matcher: requirement `subject-gender` khớp đúng giới và không khớp giới còn lại, cho cả hai hệ.
- U2. Lint: từng nhóm từ cấm ở mục 7.4 bị bắt cho bản ghi `relationship`; cùng chuỗi không bị bắt cho `career` nếu không nằm trong lint career hiện có.
- U3. Schema và type: `topic: "relationship"` hợp lệ, giá trị lạ bị từ chối.
- U4. Điều kiện hiển thị giới hạn: thẻ có cờ không thêm dòng khi không có quy gán, thêm khi có; thẻ không cờ (career) luôn thêm như cũ.
- U5. Catalog: `npm run check:attributions` chặn bản ghi `agree` thiếu hai lineage độc lập, chặn bản ghi chưa có review `approved`, chặn nguồn chưa xác minh, và kiểm trích dẫn là chuỗi con của bản ghim.

**Tích hợp / e2e** (theo mẫu `test/e2e/career-attribution-flow.test.ts`)

- E1. Catalog thật rỗng, Tử Vi: không khớp, có dòng limitation về chưa có quy gán, không có `ATTRIBUTION_REVIEW_LIMITATION`. Dòng `MAPPING_REVIEW_LIMITATION` của Phase 1a vẫn có trong báo cáo Tử Vi tình duyên (O1 = A, mục 13); E1 chỉ khẳng định sự vắng mặt của `ATTRIBUTION_REVIEW_LIMITATION`. Thêm test cố định: dòng 1a không đổi.
- E2. Như E1 cho Bát Tự.
- E8. Bản ghi `relationship` không vào `attributionMatches` khi `commonDomain` không phải `relationship_partnership`.
- E9. Bản ghi tiêm khớp nhưng báo cáo không dẫn: dòng `ATTRIBUTION_REVIEW_LIMITATION` vẫn có trong scaffold (hướng an toàn, mục 7.1 điểm 5).
- E3. Bản ghi tiêm cho test, `single-source`: validator chấp nhận khi đủ nhãn, phạm vi, `exploratory`; từ chối bằng đúng mã (`ATTRIBUTION_SINGLE_SOURCE_*`) khi thiếu.
- E4. Bản ghi tiêm `agree` Bát Tự với hai lineage: chấp nhận. Hai nguồn cùng `ziping-corpus`: từ chối (`ATTRIBUTION_LINEAGE_DEPENDENT`).
- E5. `attributionId` bịa, bằng chứng sai phạm vi, `partial`/`conflict` ở thân báo cáo, thiếu tên nguồn: bị từ chối với `ATTRIBUTION_UNRESOLVED`, `ATTRIBUTION_EVIDENCE_MISMATCH`, `ATTRIBUTION_NOT_AGREED`, `ATTRIBUTION_SOURCE_NOT_NAMED`.
- E6. Giới tính: lá số nữ không khớp bản ghi nam mệnh.
- E7. Cả hai hệ cùng có quy gán: hai báo cáo tách biệt, không có đối chiếu trộn.

**Hồi quy career**

- R1. Toàn bộ test career hiện có vẫn pass.
- R2. Với `commonDomain` khác `relationship_partnership` (kể cả không đặt), báo cáo career có dòng "review bằng AI…" như cũ, kể cả khi catalog career rỗng.
- R4. Với `commonDomain = relationship_partnership` và catalog tình duyên rỗng, báo cáo Tử Vi và Bát Tự không có `ATTRIBUTION_REVIEW_LIMITATION` dù thẻ career đang `active` (D12).
- R3. Digest và nội dung sinh của thẻ, claim rule, catalog career không đổi (so với bản trước thay đổi).

**Nghiệm thu**

- A1. `npm run check:full-release` (gồm `check:attributions`, `check:skills`, `check:plugin`, `git diff --exit-code`) xanh sau khi regenerate bằng `npm run generate:*`.
- A2. Nghiệm thu thủ công trên ChatGPT thật: chưa chạy trong 1b; ghi vào `docs/research/relationship-attribution-acceptance.md` như career, kèm ô kết quả trống.

## 11. Việc để builder quyết

- Cách matcher nhận giới tính: thêm trường vào canonical envelope hay truyền từ `rawProfile.input.gender` qua ngữ cảnh chuẩn bị.
- Tên cờ cấp thẻ và nơi tính điều kiện hiển thị dòng giới hạn (`prepare-interpretation.ts:470` là điểm gọi `buildReportScaffold`).
- Cách tổng quát hóa topic trong schema JSON và mọi chỗ gắn cứng `"career"` (`types.ts`, `attribution.schema.json`, `generate-plugin-skills.ts`, `scripts/measure-attribution-activation.ts`).
- Tên file và `claimRuleId` cụ thể.
- Cách sinh phần `workflow` của thẻ vào skill (`scripts/generate-plugin-skills.ts`) và ảnh hưởng độ dài chỉ dẫn.
- Danh sách từ cấm cuối cùng của mục 7.4.
- Thứ tự thực hiện: hạ tầng dùng chung trước, rồi nhánh Tử Vi và nhánh Bát Tự song song.

## 12. Rủi ro

| Rủi ro | Giảm thiểu |
|---|---|
| Catalog rỗng khi phát hành (khả năng cao) | Chấp nhận (D5). Acceptance ghi trung thực |
| Cờ hiển thị giới hạn làm đổi hành vi career | R2, R3 |
| Lệch câu chữ giữa thẻ career và relationship | Review claim rule riêng; để template hóa sang Phase 2 |
| `agree` giả do cùng kho văn | Đo độc lập, không ghép nguồn `ziping-corpus` |
| Câu cổ thư vẫn đọc như dự đoán dù qua lint | Review mù ×2 tối đa; phản mục tiêu mục 2 làm tiêu chí review |
| Dòng "review bằng AI…" biến mất khi có quy gán | E3, E4 kiểm dòng này khi có quy gán |
| Tử Vi chỉ còn câu hẹp không khớp được điều kiện sát tinh | Chấp nhận; mở rộng subject ngoài 1b |

## 13. Lựa chọn tự quyết sau lượt kiểm tra của builder (chủ dự án kiểm)

- **S1. Điều kiện hiển thị dòng giới hạn:** tính ở scaffold theo sự có mặt của khớp (mọi `concordance`), thừa chứ không thiếu (mục 7.1 điểm 5). Phạm vi đã mở rộng sang thẻ career trong báo cáo tình duyên theo D12.
- **S2. Giới tính:** bản ghi không khai `subject-gender` là trung tính; thiếu giới tính thì bản ghi có yêu cầu không khớp (mục 7.1 điểm 4).
- **S3. Chọn bản ghi theo lĩnh vực:** bản ghi `relationship` chỉ khớp khi `commonDomain` là `relationship_partnership` (mục 7.1 điểm 8).
- **S4. Phạm vi cam kết của kế hoạch:** làm chắc hạ tầng dùng chung, test bản ghi tiêm (E3, E4, E6, E9), và hai cổng nghiên cứu (đo độc lập `ditiansui` × `yuanhai-ziping`, xác minh nghĩa `妻宮`). Soạn bản ghi, review mù ×2 và đưa vào registry là phần nội dung, theo D5 và có thể ra kết quả rỗng; hoàn thành mỗi hệ vẫn theo mục 9.
- **S5. Số thẻ active:** thêm thẻ `active` làm đổi tổng số thẻ trong chỉ dẫn dịch vụ ("bazi 3 cards", "ziwei 5 cards") và các test đếm thẻ. Builder liệt kê và cập nhật các chỗ đó. R3 chỉ khẳng định bất biến nội dung sinh của thẻ, claim rule và catalog career, không khẳng định các con số tổng.

**O1 (đã chốt, chủ dự án chọn A):** Phase 1a đã có dòng `MAPPING_REVIEW_LIMITATION` ("Mapping cung–lĩnh vực được đối chiếu và review bằng AI, chưa có chuyên gia con người thẩm định", `src/interpretation/runtime/domain-limitations.ts:27`), thêm vào mọi báo cáo Tử Vi có `commonDomain` thuộc `ZIWEI_DOMAIN_PALACE`, trong đó có tình duyên. Quyết định: **giữ nguyên dòng này**. Yêu cầu "không ghi review bằng AI" của D8 chỉ áp cho `ATTRIBUTION_REVIEW_LIMITATION`. Hệ quả cần biết: báo cáo Tử Vi tình duyên luôn mang dòng mapping của 1a, kể cả khi catalog rỗng và không có quy gán, nên người dùng vẫn thấy lời công bố "review bằng AI" về phần mapping. Không sửa `domainLimitations` hay test của 1a.
