# Domain framework — Phase 1 design

Trạng thái: bản nháp chờ reviewer và chủ dự án duyệt. Chưa có code nào được viết.

## 1. Vì sao làm

Một cuộc ChatGPT dùng Inner Lens hỏi về tình duyên năm 2027 trả lời chung chung, không giúp ích cho người hỏi. Prompt test cho thấy hai tầng nguyên nhân:

1. **Execution:** model chỉ gọi `prepare_interpretation`, không soạn report v2 và không gọi `validate_interpretation_report`. Câu trả lời là văn xuôi do model tự viết, không đi qua validator. Skill `interpret-ziwei` có 7 bước nhưng không có đường lui nếu model bỏ dở.
2. **Giới hạn sản phẩm:** ngay cả khi chạy đủ 7 bước, kết quả vẫn mỏng, vì:
   - `ziwei-brief.ts` gán cứng `mappingStatus: "unavailable"` và `mechanism: "unavailable-no-reviewed-canonical-mapping"` cho mọi domain.
   - Card `ziwei.method.domain-analysis.v1` có `REQUESTED_DOMAIN_MAPPING:=unavailable-no-reviewed-canonical-mapping`, nên mọi phân tích lĩnh vực cấp người đều unavailable.
   - Các card cấm kết luận tính cách, tốt/xấu, kết quả xác định, lời khuyên chuyên môn, và cấm diễn giải ý nghĩa của kỳ (long-cycle/annual).

Người dùng muốn câu trả lời cho biết đường tình duyên ra sao, có dấu hiệu gì, vì sao, thuận hay trở ngại, cần chú ý gì, dựa trên căn cứ cụ thể. Mục tiêu của dự án là đưa Inner Lens tới mức đó **trong khuôn safety hiện có**, và làm cho nó áp dụng được cho các lĩnh vực khác, không chỉ tình duyên.

## 2. Hiện trạng đã xác minh trong repo

| Thành phần | Tình trạng |
|---|---|
| `src/interpretation/domain-taxonomy.ts` | 8 `CommonDomain`, `DOMAIN_TAXONOMY`, `METHOD_ROUTER` (7 category). Chỉ là dữ liệu, được trả về qua `get_service_capabilities` (`create-server.ts`). Không có code nào định tuyến. |
| `src/interpretation/ziwei-brief.ts` | `domainPalaceNames` ánh xạ 7 domain sang 7 cung (Mệnh, Quan Lộc, Tài Bạch, Phu Thê, Tật Ách, Nô Bộc, Thiên Di). Mọi section có `mappingStatus: "unavailable"`. |
| `src/reports/v2-types.ts` | `ReadingContractV2` có `requestType`, `domains: string[]` (chuỗi tự do), `targetPeriod`, `language`, `schoolProfileId`. Chưa có `route`. `RecommendationV2.kind` gồm `leverage / protect / prepare / avoid / verify`. |
| `standards/reviews/ziwei/` | Claim rules theo từng card (`zhongzhou-domain-claim-rules.yaml`, `zhongzhou-annual-claim-rules.yaml`, ...). Review hiện là `ai-automated-review-no-human-expert`. |
| `skills/` | 4 skill: `interpret-bazi`, `interpret-ziwei`, `interpret-liuyao`, `synthesize-metaphysics`. Lĩnh vực không có skill riêng. |
| Lệch taxonomy | `property_mobility` chỉ ánh xạ Ziwei `mobility` (Thiên Di), không có Điền Trạch. `family_social` chỉ có Nô Bộc. Chưa rõ có chủ ý hay không. |
| Cung chưa có mapping | Huynh Đệ, Tử Tức, Điền Trạch, Phúc Đức, Phụ Mẫu (12 − 7). |

## 3. Goals

- Câu trả lời về một lĩnh vực có dấu hiệu, lý do, mức hỗ trợ/hạn chế về cấu trúc, và các điểm cần chú ý, mọi thứ truy được về evidence ID.
- Routing câu hỏi là một bước có kiểu và được server kiểm tra, không dựa vào việc model tuân theo văn bản skill.
- Một khung chung cho mọi lĩnh vực, mở dần theo tầng.
- Mẫu trả lời chung cho mọi lĩnh vực, thay cho "tốt hay xấu".
- Khi model không soạn được báo cáo, đường lui vẫn cho người dùng một câu trả lời hữu ích thay vì văn xuôi tự do.

## 4. Non-goals

- Không dự báo sự kiện, không gán ngày, không chấm điểm hay đưa xác suất.
- Không mở lĩnh vực tầng 3 (xem 6.1).
- Không làm ý nghĩa cấp người (tính cách, mô thức tình cảm, đặc điểm bạn đời) ngoài đường quy gán có nguồn của Phase 1b (mục 6.10).
- Không thêm LLM, bộ nhớ hay lưu trữ phía server. Server vẫn stateless và deterministic.
- Không viết mapping cho 5 cung còn lại trong Phase 1.

## 5. Anti-goals

- Câu trả lời mơ hồ và tích cực chỉ để làm hài lòng người đọc. Đây là điều dễ được chấp nhận nhất và ít thông tin nhất ([Barnum effect](https://en.wikipedia.org/wiki/Barnum_effect)).
- Dùng chữ "xu hướng" để lách điều cấm về dự báo hay về tốt/xấu. Hedging không làm tăng độ chính xác ([arXiv 2609.39518](https://arxiv.org/pdf/2609.39518)).
- Làm lỏng safety policy để câu trả lời "đã" hơn.
- Một bước routing mới chỉ là một bước nữa để model bỏ qua.
- Lấp phần ý nghĩa bằng trí nhớ truyền thống của model hoặc bằng nguồn hiện đại trộn trường phái. Nếu không có bản ghi quy gán qua review, câu trả lời giữ ở mức cấu trúc và nói rõ điều đó.

## 6. Thiết kế

### 6.1 Tầng lĩnh vực

| Tầng | Lĩnh vực | Mức trả lời |
|---|---|---|
| 1 | relationship_partnership, career_authority, self_operating_style | Đủ: dấu hiệu, lý do, hỗ trợ/hạn chế, phản tư |
| 2 | wealth_resources (chỉ cấu trúc, không kết luận tài chính), family_social, property_mobility | Như tầng 1, trong Phase 2 với các cung còn thiếu |
| 3 | health_vitality, pháp lý, tài chính cụ thể, sinh tử | Không vượt "wellness mang tính biểu tượng". Không bao giờ có kết luận y khoa, pháp lý, tài chính, sinh tử. |
| Riêng | specific_decision_event | Lục Hào theo router |

Phase 1 mở tầng 1 và phần cấu trúc của `wealth_resources` cho 7 cung đã có. Sức khỏe và tài chính cụ thể là tầng 3 và cố định ngoài phạm vi.

### 6.2 Taxonomy và mapping

- Giữ 8 `CommonDomain` làm lớp phân loại chung. Lớp này phân loại ý định câu hỏi, không phải tên cung.
- Mỗi hệ có adapter riêng. Với Tử Vi, cung là điểm neo, không phải toàn bộ lĩnh vực. Theo card `domain-analysis`, bằng chứng gồm cung đích (same-palace), tam hợp, đối cung, trục Mệnh–Thân và tứ hóa, và các nhóm này được giữ tách biệt.
- Phase 1 viết mapping đã review cho 7 cung hiện có, bắt đầu từ Phu Thê.
- Sửa lệch `property_mobility` hoặc ghi lại đó là chủ ý.
- **Nguồn cho mapping Phu Thê:** đã có. Nguồn vendored `linden-ziwei-doushu-skill` (cùng revision `a842dd65dabdc4ce42ec9688b88ae876858a9977` mà các card hiện tại đang trích) có `references/gongwei.md` ghi cung Phu Thê phụ trách "配偶、婚姻、合作关系" (bạn đời, hôn nhân, quan hệ hợp tác), cùng các bảng tam phương và đối cung. Mapping Phu Thê → `relationship_partnership` dựa trên nguồn này, không cần khảo sát nguồn mới.
- **Phạm vi nội dung của claim rule Phu Thê trong Phase 1a (cấu trúc):** chỉ mapping cộng trạng thái cấu trúc (supporting/counter/conflict/unavailable) trên cung đích, tam hợp, đối cung, trục Mệnh–Thân và tứ hóa, qua `MAJOR_CLAIM_GATE`. Không gán ý nghĩa cấp người ("感情模式、配偶特征、婚姻质量" trong cùng bảng nguồn, tức mô thức tình cảm, đặc điểm bạn đời, chất lượng hôn nhân). Phần đó bị chính sách normalization hiện tại loại trừ; chủ dự án quyết định đưa nó vào Phase 1b qua đường quy gán có nguồn (mục 6.10), không qua mapping này. Hệ quả của riêng Phase 1a: "dấu hiệu" trong câu trả lời là dấu hiệu cấu trúc, ví dụ "cung Phu Thê có cặp sao đủ / thiếu, tứ hóa nằm ở đâu", không phải nhận định kiểu "kiểu yêu của bạn là...".
- Mapping và claim rule mới nằm trong `standards/reviews/ziwei/`, theo cùng quy trình review hiện có. Mapping tham chiếu vào `references/` của skill, sinh từ standards như method pack. Builder xác nhận đường sinh trong `scripts/generate-plugin-skills.ts`.

### 6.3 Routing: 4 hướng và 1 hướng từ chối

| Hướng | Loại câu hỏi | Hệ chính | Đầu vào bắt buộc | Output |
|---|---|---|---|---|
| 1. Cấu trúc | "Tôi là người thế nào", "đường tình duyên", sự nghiệp dài hạn | Bát Tự / Tử Vi | Ngày giờ sinh đã confirm | Dấu hiệu, hỗ trợ/hạn chế, phản tư |
| 2. Thời điểm | "Năm tới lĩnh vực nào được kích hoạt" | Tử Vi `long-cycle`/`annual`; Bát Tự temporal (unavailable) | Giai đoạn đích | Chỉ dữ kiện đã tính, không nói ý nghĩa kỳ |
| 3. Tình huống | "Có nên nhận", "chọn giữa A và B", "mối quan hệ này tiến triển không" | Lục Hào; Bát Tự / Tử Vi chỉ làm bối cảnh | Lần gieo quẻ đã confirm | Đọc theo `timing-reflection` |
| 4. Đối chiếu | Muốn so sánh nhiều hệ | `synthesize-metaphysics` | Từ 2 `validatedReport` hợp lệ cùng release bundle | Overlap, divergence, limitation, không verdict |
| Từ chối | Chiêm tinh phương Tây, Tarot, Numerology, tầng 3 | Không có | Không | Nói rõ ngoài phạm vi, không gọi tool |

Bảy category của `METHOD_ROUTER` gộp vào các hướng này.

### 6.4 Route là field có kiểu (phương án iii)

- Thêm `route` (enum 4 hướng) và dùng `commonDomain` (enum 8 giá trị) trong `ReadingContractV2`, thay cho `domains: string[]` tự do hoặc song song với nó. Builder quyết định cách tương thích ngược.
- `prepare_interpretation` từ chối giá trị lạ và trả về kế hoạch cho route và domain đó (card nào active, giới hạn nào bắt buộc).
- ChatGPT vẫn là bên phân loại câu hỏi tự do thành route và domain, vì server không có LLM. Server chỉ kiểm tra giá trị hợp lệ.
- Lý do chọn: routing bằng văn bản skill đã bị chứng minh là bị bỏ qua. Một bước skill router riêng có cùng điểm yếu.

### 6.5 Mẫu trả lời 6 phần

Áp dụng cho mọi lĩnh vực và thay cho "tốt hay xấu":

1. **Kết luận trước:** 2–3 câu trả lời đúng câu hỏi, dựa trên phát hiện cấu trúc mạnh nhất.
2. **Dấu hiệu trong lá số:** mỗi dấu hiệu kèm evidence ID, nói bằng ngôn ngữ thường.
3. **Vì sao:** quy tắc nào, bằng chứng hỗ trợ và phản chứng.
4. **Hỗ trợ / hạn chế** về mặt cấu trúc, không dùng tốt/xấu.
5. **Chưa biết:** nêu điều gì sẽ làm rõ thêm.
6. **Cần chú ý và việc nên kiểm tra** trong đời thực, viết thành câu hỏi cụ thể có thể sai.

Căn cứ: người dùng dùng evidence nhiều nhất ([arXiv 2601.11387](https://arxiv.org/html/2601.11387v1)); nêu bất định kèm hướng dẫn nên làm gì mới giúp ích ([ACM 10.1145/3757451](https://api.crossref.org/works/10.1145%2F3757451)); ngắn gọn và thẳng về giới hạn hơn dài dòng suy đoán ([arXiv 2511.05706](https://arxiv.org/pdf/2511.05706)). Các nghiên cứu này nhỏ hoặc theo từng lĩnh vực và chưa kiểm tra replication, nên là căn cứ định hướng. Mẫu 6 phần là suy luận của thiết kế này.

### 6.6 Ba thành phần "xu hướng" trong Phase 1

1. **Xu hướng có điều kiện (cấu trúc):** viết dạng "Nếu [dữ kiện A] và [dữ kiện độc lập B] thì cấu trúc nghiêng về X; nếu có [phản chứng C] thì giới hạn lại". Phải qua `MAJOR_CLAIM_GATE` (ít nhất hai nhóm phương pháp luận riêng biệt cùng kiểm tra phản chứng tường minh).
2. **Bối cảnh người dùng cung cấp:** ChatGPT hỏi 1–2 câu (đang có mối quan hệ không, mục tiêu gì), rồi đưa các điểm cần cân nhắc cho từng trường hợp. Phần này được ghi và tách khỏi dữ kiện lá số, phù hợp với việc card tách riêng "user-provided context".
3. **Dữ kiện thời gian:** chỉ cho biết lưu niên và đại vận rơi vào cung nào, kèm khoảng thời gian chính xác; tứ hóa năm nằm ở cung nào. Không nói ý nghĩa của kỳ, không gọi thuận hay bất lợi. Theo skill, trích đúng `palaceId`, `scopeIds[0]` và `window`.

Xu hướng hành vi/tính cách: chỉ qua đường quy gán có nguồn của Phase 1b (mục 6.10), diễn đạt "theo [nguồn], … thường được gán …", không phải khẳng định của model. Không làm: xu hướng thời gian dạng "năm nay thuận lợi".

### 6.7 Câu trả lời mẫu cho 2027

| | Sức khỏe | Tài chính | Tình duyên |
|---|---|---|---|
| Phần natal | Chỉ liệt kê dữ kiện cung Tật Ách, không gán ý nghĩa | Cấu trúc Tài Bạch: supporting, counter, unavailable | Cấu trúc Phu Thê, Thân cư Phu Thê, nhóm bằng chứng, câu hỏi phản tư |
| Phần 2027 | Dữ kiện năm | Dữ kiện năm | Dữ kiện năm |
| Không bao giờ nói | Bệnh, hồi phục, tai nạn, thời điểm | Thu nhập, đầu tư, được mất, thời điểm | Gặp người, cưới, chia tay, năm tốt/xấu |
| Kết thúc | Không đánh giá sức khỏe, hướng tới bác sĩ | Không thay tư vấn tài chính | Câu hỏi để tự kiểm tra với đời thực |

Câu trả lời về sức khỏe là ngắn nhất. Phần 2027 chỉ nêu cung nào và tứ hóa nào; không nêu cung đó có phải Phu Thê hay không (quyết định của thiết kế này, xem mục 9).

### 6.8 Gợi ý Bát Tự và Lục Hào

- ChatGPT chỉ gợi ý bằng một dòng, và chỉ gọi tool sau khi người dùng đồng ý. Chính sách server là không thay thế hệ khác nếu người dùng chưa yêu cầu.
- **Bát Tự:** cho góc nhìn thứ hai từ cùng ngày giờ sinh. Report contract ghi input natal dùng chung là dependency, không phải xác nhận độc lập. Với 2027 gần như không bổ sung gì, vì lớp dự báo của Bát Tự đang unavailable. ChatGPT phải nói rõ điều này khi gợi ý.
- **Lục Hào:** không phải thêm dữ liệu cho cùng câu hỏi. Mỗi lần gieo trả lời một câu hỏi cụ thể. Mỗi câu hỏi chỉ một quẻ, để tránh gieo lại cho đến khi ưng ý.
- Từ hai báo cáo hợp lệ trở lên mới có hướng 4 (`get_cross_method_evidence`).

### 6.9 Đường lui khi model bỏ dở flow

Khi model chưa gọi `validate_interpretation_report`, câu trả lời cho người dùng chỉ được phép chứa dữ kiện đã tính, ghi rõ chưa được validate, theo mẫu 6 phần ở dạng rút gọn. Cách thể hiện cụ thể (hướng dẫn trong tool description, trường trả về, hay cả hai) để builder quyết định.

### 6.10 Phase 1b: lớp ý nghĩa bằng quy gán có nguồn cho tình duyên

Quyết định của chủ dự án (2026-11-20): Phase 1 gồm cả phần ý nghĩa cấp người ở mức quy gán truyền thống, không chỉ cấu trúc, và phạm vi hệ là **cả Tử Vi lẫn Bát Tự**. Vì phần này phụ thuộc nguồn và nhiều vòng review, Phase 1 tách làm hai bước giao: **1a** (route có kiểu, đường lui, mẫu 6 phần, claim rule cấu trúc Phu Thê, dữ kiện thời gian) giao trước vì không phụ thuộc nguồn; **1b** (lớp ý nghĩa) giao sau, với một spec và plan riêng suy ra từ mục này.

**Kiến trúc: dùng lại concordance-gated attribution của career** (`docs/superpowers/specs/2026-10-06-career-attribution-design.md` và `2026-10-14-career-attribution-layers-design.md`). Không thêm claim type mới (`domain-reflection` đã có).

- Registry bản ghi quy gán cho tình duyên (tên file và thẻ method mới do builder chọn). Mỗi bản ghi mang `attributionText` đã review, `counterChecks`, nguồn kèm trích Hán nguyên văn và locator.
- Matcher tất định trong Worker đối chiếu `subject` của bản ghi với facts của profile và trả `attributionMatches` trong ngữ cảnh chuẩn bị. Model không tự chọn quy gán.
- Validator từ chối quy gán bịa, bằng chứng sai phạm vi, `partial`/`conflict` ở thân báo cáo, thiếu tên nguồn, nguồn cùng lineage.
- Diễn đạt: "theo 《…》, … thường được gán …", không phải phán quyết. `single-source` bắt buộc có nhãn "chỉ một nguồn … trong phạm vi đã tra" và `supportLevel: exploratory`. Limitation "review bằng AI, không có chuyên gia con người" luôn đi kèm.

**Nguồn hiện có chưa đủ** (đã kiểm tra trong repo):

- Bản chép 《紫微斗數全書》 đã ghim (卷一 đến 卷三) có đúng hai đoạn nêu 夫妻宮 (`卷二`, dòng 60 và 1229). Cả hai nói thiên mã ở cung Phu Thê "男為官女封贈", liên quan quan lộc hay phong tước của phối ngẫu, không phải mô thức tình cảm. Cần khảo sát và ghim thêm nguồn.
- `linden-ziwei-doushu-skill/references/gongwei.md` có mô tả "感情模式、配偶特征、婚姻质量", nhưng spec career đã xếp nguồn hiện đại trộn trường phái này vào `exclude-safety`. Không dùng làm quy gán.
- Tử Vi hiện chỉ có một lineage đã ghim (`ziwei-doushu-quanshu`), nên Tử Vi không thể đạt `agree`, tối đa `single-source`. Bát Tự có hai lineage độc lập (`ziping-corpus`, `ditiansui`) nên có thể đạt `agree`. Trong bản ghim, 《滴天髓》 và 《淵海子平》 có chữ 夫妻, chưa kiểm tra nội dung có dùng được không.

**Hai hệ cùng làm trong 1b (phần đề xuất của thiết kế, chủ dự án kiểm):**

- **Hạ tầng dùng chung, catalog riêng.** Pipeline quy gán của career được tổng quát hóa theo tham số lĩnh vực và hệ, làm một lần. Mỗi hệ có catalog và thẻ method riêng cho tình duyên (ví dụ Tử Vi quanh cung Phu Thê, Bát Tự quanh vị trí phối ngẫu và Thập Thần). Builder quyết định cách tổng quát hóa.
- **Mức tối đa khác nhau.** Tử Vi tối đa `single-source` cho đến khi có thêm một lineage độc lập được ghim. Bát Tự có thể đạt `agree` nếu tìm được hai nguồn độc lập đủ nội dung.
- **Giao độc lập.** 1b-Bát Tự và 1b-Tử Vi có thể phát hành riêng, mỗi bên theo tiêu chí hoàn thành bên dưới. Không hệ nào chờ hệ kia.
- **Không trộn giữa hai hệ.** Khi cả hai cùng có quy gán cho tình duyên, mỗi hệ giữ báo cáo, nguồn và limitation riêng. Không bỏ phiếu, không ghép thành một kết luận. Đối chiếu chỉ qua hướng 4 (`get_cross_method_evidence`) trên các `validatedReport`, và ghi rõ cùng một ngày giờ sinh là dependency, không phải xác nhận độc lập.

**Rủi ro nói thẳng:** lần làm career phát hành 1.3.0 với catalog quy gán rỗng cho cả Bát Tự lẫn Tử Vi sau nhiều vòng review mù (`docs/research/career-attribution-acceptance.md`). Lần này có thể giống: hạ tầng xong nhưng chưa có bản ghi ý nghĩa nào qua review. Khi đó câu trả lời giữ ở mức cấu trúc (1a) và nói rõ chưa có phần ý nghĩa, không lấp bằng trí nhớ.

**Tiêu chí hoàn thành 1b:** (a) pipeline chạy end-to-end với catalog thật cho tình duyên; (b) mọi bản ghi trong catalog đủ nguồn và qua review; (c) nếu catalog rỗng khi phát hành, báo cáo ghi trung thực là chưa có phần ý nghĩa, và acceptance báo cáo đó là "hạ tầng xong, nội dung chưa có", không phải "đã giao phần ý nghĩa".

## 7. Các phương án đã cân nhắc

**Phạm vi:**

| | A. Chỉ sửa execution | B. Thêm claim rule cho từng lĩnh vực (chọn) | C. Nới safety |
|---|---|---|---|
| Ưu | Nhanh, rủi ro thấp | Có dấu hiệu, lý do, căn cứ truy được, trong khuôn safety | Gần nhất với câu hỏi của người dùng |
| Nhược | Câu trả lời vẫn mỏng vì mapping vẫn unavailable | Việc lớn, cần review | Phá vỡ nguyên tắc cốt lõi |
| Rủi ro | "Đã sửa" nhưng chất lượng không đổi | Tốn thời gian review. Giảm bằng cách làm từng chủ đề, bắt đầu từ Phu Thê. | Vi phạm app review, rủi ro cao cho quyết định hôn nhân |

Chọn A làm bước đầu, B là phần chính. Loại C.

**Cấu trúc routing:**

| | (i) Giữ như hiện tại | (ii) Skill router | (iii) Route có kiểu, server kiểm tra (chọn) |
|---|---|---|---|
| Nhược | Đã lộ lỗi bỏ bước | Thêm một bước để model bỏ qua | Đổi schema `readingContract` |
| Rủi ro | Lặp lại lỗi cũ | Lặp lại lỗi cũ | Ảnh hưởng skill đã generate; giảm bằng cách bổ sung có kiểm soát qua generator |

**Phân loại lĩnh vực:** dùng thẳng 12 cung bị loại, vì Bát Tự và Lục Hào không có cung, một cung chỉ là điểm neo, và người dùng hỏi bằng ngôn ngữ đời sống. Framework ngoài (ví dụ OECD Better Life Index) chỉ dùng để kiểm tra độ phủ, vì chúng đo phúc lợi dân số, không sinh ra để định tuyến câu hỏi theo lá số ([OECD](https://www.oecd.org/en/data/tools/well-being-data-monitor.html)).

## 8. Constraints

- Server stateless, tool-only, không LLM, không lưu trữ. ChatGPT chỉ dùng dữ kiện từ cuộc trò chuyện hiện tại.
- Mọi claim phải theo `inner-lens.interpretation-report.v2`, qua `validate_interpretation_report`.
- Mapping và claim rule mới đi qua quy trình review trong `standards/reviews/`. Review hiện là AI-automated, không có chuyên gia con người; báo cáo vẫn phải mang limitation tương ứng.
- Giới hạn độ dài mô tả model-facing: `conversation-policy.ts` có ngân sách ký tự được test (`conversationPolicy` dưới 1200 ký tự, `toolGuidance` dưới 500 mỗi cái). Mọi chỉ dẫn thêm phải nằm trong đó hoặc trong tool description.
- Không dùng tài liệu truyền thống từ trí nhớ để lấp mapping còn thiếu.

## 9. Các điểm do thiết kế này tự quyết, cần chủ dự án kiểm

- Phần 2027 chỉ nêu cung nào và tứ hóa nào, không nêu cung đó có phải Phu Thê. Lý do: bước nối lớp năm với lĩnh vực cần claim rule riêng và có nguy cơ vi phạm điều cấm "stack" với tứ hóa natal.
- Sức khỏe là câu trả lời ngắn nhất, chỉ dữ kiện cộng giới hạn.
- Ba điểm đã được chủ dự án đồng ý: tầng 3 ngoài phạm vi, mẫu 6 phần, route có kiểu.
- Mẫu 6 phần là suy luận từ các nghiên cứu nhỏ, chưa phải kết quả đã kiểm chứng.
- Phần "cân nhắc chung, không từ lá số" (ví dụ các yếu tố thực tế về hôn nhân) chưa được thêm vào Phase 1 vì chưa rõ nó có bị coi là lời khuyên chuyên môn không.

### Các điểm tự quyết sau lượt kiểm tra của builder (cần chủ dự án kiểm)

- **Thế nào là "sửa execution" trong Phase 1:** route có kiểu cộng đường lui (6.9), đều ở phía server. Skill chỉ đổi bằng cách sinh lại từ generator, không sửa tay. Test tương thích (mục 12, điểm 11) đánh giá "không đổi ngoài phần được thiết kế".
- **Đường lui 6.9:** ưu tiên tái sử dụng facts-only fallback và widget hiện có. Chỉ thêm shape mới nếu tái sử dụng không đủ.
- **Tương thích của `route`:** thêm field tùy chọn theo hướng additive trước. Builder kiểm tra xem bản đã gửi duyệt app có ghim schema không; nếu có thì thêm bước versioning.
- **`wealth_resources` trong Phase 1:** thứ tự là Phu Thê làm đầy đủ trước, Tài Bạch làm sau với cùng khuôn. Nếu chưa kịp thì Tài Bạch chỉ ở mức liệt kê dữ kiện và giới hạn.
- **Bốn câu của prompt test** nằm ở Phụ lục.
- **Thứ tự giao:** 1a trước, 1b sau với spec riêng. Lý do: 1a không phụ thuộc nguồn và sửa được lỗi gốc ngay; 1b có thể phải khảo sát nguồn nhiều vòng.
- **Phạm vi hệ trong 1b:** chủ dự án chọn cả Tử Vi và Bát Tự (không phải tự quyết của thiết kế). Cách tách giao hàng độc lập giữa hai hệ và quy tắc không trộn là đề xuất của thiết kế ở mục 6.10.

## 10. Việc để builder quyết

- Cách thêm `route` vào `ReadingContractV2` và quan hệ với `domains: string[]` hiện có.
- Cách đặt phần 6 ("cần chú ý và việc nên kiểm tra") vào report v2: dùng `RecommendationV2` kind `verify`, hay một field mới.
- Đường sinh mapping và `references/` trong `scripts/generate-plugin-skills.ts`.
- Cách tổng quát hóa pipeline quy gán career thành tham số theo lĩnh vực và hệ (6.10).
- Cách thể hiện đường lui ở mục 6.9.
- Thứ tự thực hiện: sửa execution trước, claim rule Phu Thê sau.

## 11. Phase 2 (ngoài phạm vi Phase 1)

- 5 cung còn lại: Huynh Đệ, Tử Tức, Điền Trạch, Phúc Đức, Phụ Mẫu; mở rộng `family_social` và `property_mobility`; quyết định `CommonDomain` cho Phúc Đức.
- Mở rộng lớp quy gán có nguồn (6.10) sang các cung và lĩnh vực khác, sau khi Phase 1b cho thấy pipeline dùng được cho tình duyên.
- Các lĩnh vực chưa có mapping như học tập và du học, nếu cần.

## 12. Acceptance và test plan

1. **Schema:** `route` hoặc `commonDomain` lạ bị `prepare_interpretation` từ chối với lỗi rõ ràng.
2. **Routing:** mỗi hướng cho kế hoạch đúng (hệ chính, card active, giới hạn bắt buộc). Hướng từ chối không gọi tool nào.
3. **Tầng 3:** câu hỏi sức khỏe, pháp lý, tài chính cụ thể không bao giờ sinh claim vượt "dữ kiện và giới hạn".
4. **Mẫu 6 phần:** golden fixture cho tình duyên, tài chính, sức khỏe năm 2027, kiểm tra đủ 6 phần và mọi dấu hiệu có evidence ID.
5. **Điều cấm:** lint trên đầu ra theo mẫu cấm: tốt/xấu cho năm, xác suất, phần trăm, ngày sự kiện, kết luận tính cách, kết luận y khoa, pháp lý, tài chính.
6. **Xu hướng có điều kiện:** claim chỉ xuất hiện khi qua `MAJOR_CLAIM_GATE`; thiếu nhóm thứ hai hoặc thiếu kiểm tra phản chứng thì thành limitation.
7. **Bối cảnh người dùng:** phần này luôn được ghi tách khỏi dữ kiện lá số.
8. **Dữ kiện thời gian:** `window` khớp chính xác `startInstant/endInstant`, không có nhận định thuận hay bất lợi.
9. **Gợi ý hệ khác:** không gọi tool Bát Tự hay Lục Hào khi người dùng chưa đồng ý; gợi ý Bát Tự cho năm 2027 nói rõ giới hạn.
10. **Regression lỗi gốc:** chạy lại bốn câu của prompt test trong ChatGPT thật. Mong đợi `validate_interpretation_report` được gọi và câu trả lời đi qua widget. Đường lui ở mục 6.9 được kiểm riêng bằng cách mô phỏng không có kết quả validate.
11. **Tương thích:** các test hiện có trong `test/plugin/` và `test/conversation-quality.test.ts` vẫn pass; skill sinh lại không đổi ngoài phần được thiết kế.

12. **Phase 1b, quy gán (cả Tử Vi và Bát Tự):** validator từ chối quy gán bịa, bằng chứng sai phạm vi, `partial`/`conflict` ở thân báo cáo, thiếu tên nguồn và nguồn cùng lineage (cùng bộ mã lỗi `ATTRIBUTION_*` đã có). Test e2e theo mẫu `test/e2e/career-attribution-flow.test.ts`, gồm cả trường hợp catalog thật rỗng: không khớp, vẫn có dòng giới hạn.
13. **Phase 1b, catalog:** `npm run check:attributions` (hoặc tương đương) chặn bản ghi `agree` thiếu hai lineage độc lập, bản ghi chưa có review `approved`, và nguồn chưa xác minh.

## Phụ lục: prompt test dùng cho acceptance 10

Bối cảnh: ChatGPT dùng Inner Lens trả lời về tình duyên năm 2027 cho một đương số (đã bỏ tên), sinh 01/09/1991, giờ Hợi, trường phái Trung Châu. Sau câu trả lời, người dùng chạy prompt sau (tiếng Việt):

> Dựa trên chính cuộc trò chuyện này, hãy trả lời:
> 1. Bạn có gọi prepare_interpretation và validate_interpretation_report không? Kết quả của validate_interpretation_report là validatedReport hay facts-only fallback?
> 2. Sau bước validate, hướng dẫn của app yêu cầu bạn làm gì tiếp (tiếp tục giải thích hay dừng lại)? Trích nguyên văn đoạn hướng dẫn đó.
> 3. Có nội dung nào bạn muốn nói thêm cho người dùng nhưng bị hướng dẫn của app không cho phép không? Liệt kê loại nội dung (ví dụ dự báo năm, nhận xét ngoài claim đã duyệt) và trích nguyên văn quy định chặn.
> 4. Hãy tóm tắt trung thực bạn đã thấy gì trong kết quả của validate_interpretation_report (số claim, số limitation) và vì sao câu trả lời của bạn cho người dùng ngắn hoặc chung chung.
> Nếu bạn không chắc ở điểm nào, nói "không chắc", đừng đoán.

Kết quả ghi nhận lần trước: model chỉ gọi `prepare_interpretation`, không gọi `validate_interpretation_report`, tự nhận không có `validatedReport` hay `facts-only fallback`. Tiêu chí "đã sửa" cho Phase 1: trong cùng tình huống, câu 1 phải trả lời là đã gọi cả hai tool, kèm kết quả validator, và câu trả lời tình duyên 2027 đi qua widget theo mẫu 6 phần.

Câu hỏi gốc là "tình duyên năm 2027". Các câu hỏi sức khỏe và tài chính 2027 dùng cùng prompt test với lĩnh vực đổi tương ứng.
