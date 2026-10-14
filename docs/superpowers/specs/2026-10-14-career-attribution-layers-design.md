# Career attribution: hai lớp hiển thị, tiêu chí 身旺, Tử Vi — Design

Status: APPROVED 2026-10-14 bởi chủ dự án, kèm chọn phương án B cho 身旺 (§5.2) và chấp nhận mọi "[Quyết định của tôi]" như đã viết. k chưa được đặt: chủ dự án đặt sau P2a. Chưa có mã, registry hay file generated nào bị đổi. Base: `claude/cool-pasteur-3tgnr9` tại `3881bde` (đã gồm 1.2.0, registry Bát Tự rỗng, PR #74 đã merge).

Nhãn trong tài liệu: **[Chủ dự án]** = điều chủ dự án đã nói trong phiên này. **[Quyết định của tôi]** = lựa chọn của người soạn spec, chủ dự án có thể đảo khi duyệt. **[Chờ duyệt]** = chỉ chủ dự án quyết được.

## 1. Vì sao làm

Hạ tầng quy gán nghề nghiệp từ cổ thư đã xong nhưng catalog Bát Tự rỗng, Tử Vi chưa có gì. Bản ghi `single-source` đầu tiên (煞印) không qua được blind review vì một ràng buộc cấu trúc: reviewer đòi cùng lúc "ngắn hơn" và "khai nhiều giới hạn hơn", và một đoạn `attributionText` đơn không thỏa được cả hai (REVISE x2 ở cả 3 vòng, 6 reviewer, không ai REJECT; vòng 2 và 3 đều gợi ý chia lớp). Mọi bản ghi `single-source` về sau, kể cả Thiên Tài và các câu 偏財, sẽ vấp cùng giới hạn đó.

Một phát hiện từ mã quyết định thiết kế: câu chữ hiển thị cho người đọc hiện **không phải** `attributionText`. `attributionText` chỉ đi vào `attributionMatches` để mô hình "giữ giọng không mạnh hơn"; widget chỉ thấy văn xuôi do mô hình tự viết cộng một huy hiệu "Theo cổ thư" (`src/presentation/report-renderer.ts:64-68`). Vì vậy văn bản mà reviewer duyệt và văn bản người đọc thấy là hai thứ khác nhau, và validator chỉ kiểm từ vựng trên văn xuôi mô hình (`carriesSingleSourceLabel`, `namesAttributionSource`). Chia lớp mà vẫn để mô hình tự soạn thì không sửa được gốc rễ.

## 2. Phạm vi

**[Chủ dự án]** Làm cả ba phần trong một spec: (1) hai lớp hiển thị, (2) tiêu chí 身旺, (3) Tử Vi.

**[Quyết định của tôi]** Giao thành ba pha tuần tự trên cùng nhánh, mỗi pha là các commit tách được, một lần bump version ở cuối:

| Pha | Nội dung | Điều kiện bắt đầu |
|---|---|---|
| P1 | Hai lớp hiển thị (§4) | Spec được duyệt |
| P2a | Script đo tỉ lệ kích hoạt cho tiêu chí đã chọn, ghi kết quả vào file nghiên cứu; không đổi sản phẩm | Spec được duyệt **và** chủ dự án chọn A hoặc B ở §5.2 |
| P2b | Requirement 身旺 trong matcher (§5) | P2a xong và chủ dự án đặt k |
| P3 | Tử Vi (§6) | Spec được duyệt; không phụ thuộc P2a hay P2b; dùng hạ tầng P1 |
| P4 | Review mù lại bản ghi 煞印 bằng bố cục mới (§7) | P1 xong |

P1, P3 và P4 không phụ thuộc quyết định 身旺, nên không bị chặn bởi nó. **[Quyết định của tôi]** Bản 1.3.0 phát hành với P1, P3, P4 dù P2b chưa xong. Nếu k được đặt trước khi cắt bản thì P2b vào 1.3.0; nếu không, P2b là bản MINOR sau (1.4.0). P4 là task cuối của kế hoạch kỹ thuật và không chặn phát hành: kết quả review chỉ quyết định bản ghi có vào registry hay không. Chủ dự án có thể tách PR theo pha khi duyệt; mặc định là một draft PR.

## 3. Mục tiêu, phi mục tiêu, anti-goal

**Mục tiêu**
- Văn bản người đọc thấy ở phần quy gán là văn bản đã qua blind review, do máy dựng từ catalog, không do mô hình soạn lại.
- Câu gốc Hán luôn nằm ở lớp ngắn. **[Chủ dự án]**
- Giới hạn, phạm vi tra, biến thể chữ và điều kiện máy có chỗ riêng, kiểm được bằng cổng build thay vì bằng từ vựng.
- Mở đường cho các bản ghi cần 身旺 và độ sáng sao, không hứa trước bản ghi nào vào registry.

**Phi mục tiêu**
- Không thêm bản ghi vào registry trong spec này, trừ khi qua blind review theo §7 (kết quả không ảnh hưởng việc phát hành hạ tầng).
- Không dịch tiếng Anh cho phần diễn giải của bản ghi (catalog hiện chỉ có tiếng Việt; người đọc `en` vẫn thấy Hán + diễn giải tiếng Việt, và nhãn cố định bằng tiếng Anh). Ghi nhận là giới hạn đã biết.
- Không đổi cổng `agree`, không đổi `MAJOR_CLAIM_GATE`, không đổi danh sách `protectedClaims`.
- Không nâng độ tin cậy: vẫn chỉ AI review, dòng `ATTRIBUTION_REVIEW_LIMITATION` giữ nguyên.

**Anti-goal (thất bại dù test xanh)**
- Lớp ngắn đọc được như lời hứa về người dùng.
- Lớp chi tiết khai giới hạn nhưng bị ẩn đến mức người đọc không biết nó tồn tại.
- Một khẳng định "đã tra/đã đối chiếu" trong văn bản không đúng với việc đã làm thật.
- Có chữ "chuyên gia" ở bất kỳ đâu khi không có chuyên gia.

## 4. P1: hai lớp hiển thị

### 4.1 Bản ghi

**[Quyết định của tôi]** Giữ tên `attributionText` làm **lớp ngắn** (không đổi tên, không phá bản ghi cũ) và thêm trường mới `attributionDetail` cho **lớp chi tiết**.

`attributionText` (lớp ngắn), cổng build mới ngoài lint hiện có:
- bắt đầu bằng "Theo 《" (giữ);
- chứa nguyên văn (sau chuẩn hóa opencc cn→tw hai phía, như cổng quote) ít nhất một `sources[].quote` ở dạng 「…」 **[Chủ dự án: câu gốc ở lớp ngắn]**;
- dài tối đa 420 ký tự (Unicode code points) tính trên **cả chuỗi**, gồm tiền tố "Theo 《…》" và câu gốc **[Quyết định của tôi]**. Giới hạn là hằng `ATTRIBUTION_SHORT_MAX_CHARS` trong module lint; đổi nó là đổi mã (qua review thường), không phải cấu hình. Nếu một câu gốc hợp lệ không nhét vừa, đó là tín hiệu để sửa spec này, không phải để lách cổng. Giới hạn được nâng từ 280 lên 420 sau vòng review mù đầu tiên của bản ghi thật đầu tiên (煞印): cả hai reviewer yêu cầu lưu ý về nguồn, chữ khác (相生/相聚) và ý nghĩa của việc khớp phải thấy được mà không cần mở lớp chi tiết.

`attributionDetail` (lớp chi tiết), **bắt buộc** khi `concordance === "single-source"`, tùy chọn với các giá trị khác:

| Trường | Kiểu | Nội dung | Cổng build |
|---|---|---|---|
| `searchScope` | string | Đã tra gì: từ khóa, tập file đã ghim. Dùng động từ "tra", không dùng "đối chiếu". | lint |
| `machineCondition` | string | Máy kiểm điều kiện nào và **không** kiểm điều kiện nào. | lint |
| `variants` | `AttributionSourceRef[]` (có thể rỗng) | Chữ khác của cùng câu hoặc bản chép song song, mỗi mục kèm `sourceId`, `locator`, `quote` nguyên văn. | quote là substring của bản ghim; `lineageGroup` của nguồn phải trùng `lineageGroup` của nguồn chính (nếu khác, đó là nhân chứng độc lập và bản ghi phải là `agree`/`partial`/`conflict`, không phải `single-source`) |
| `limits` | string[] (≥1) | Các giới hạn cần khai, mỗi mục một ý. | lint |

**Dấu vân review.** **[Quyết định của tôi]** Record `review` nhận trường tùy chọn `reviewedTextDigest` (sha256 của JSON ổn định gồm `attributionText` và `attributionDetail`). Với bản ghi mới (có `attributionDetail`), cổng build đòi review `approved` của `ai-automated-review-no-human-expert` mang digest **khớp** văn bản hiện tại; sửa lớp ngắn hoặc lớp chi tiết sau khi duyệt làm cổng fail cho tới khi review lại. Huy hiệu cố định (§4.2) không nằm trong digest: đổi chữ huy hiệu là đổi mã có test, không cần review lại từng bản ghi.

Lint chạy trên `attributionText` và mọi chuỗi trong `attributionDetail`: bộ cấm hiện có (%, điểm, chắc chắn, protected claims, ngày/năm) cộng một lý do mới: **cấm cụm "đối chiếu"** trong hai lớp này. Lý do: reviewer chỉ ra "đối chiếu" bị dùng cho hai việc (tra từ khóa và so với bản in). Locator có số (revid, số dòng) nằm trong `variants[].locator`, không nằm trong chuỗi bị lint ngày/năm.

Dòng `ATTRIBUTION_REVIEW_LIMITATION` (có chữ "đối chiếu" theo nghĩa thứ ba, "cross-checked by AI") nằm ngoài lớp bản ghi nên không đổi trong spec này; ghi nhận là rủi ro còn lại.

### 4.2 Nhãn cố định do máy dựng

**[Quyết định của tôi]** Lớp ngắn đi kèm các huy hiệu dựng từ trường có cấu trúc, là chuỗi hằng có test, không phải văn xuôi của người viết bản ghi nên reviewer không duyệt câu chữ của chúng:

| Điều kiện | vi | en |
|---|---|---|
| luôn có | Theo cổ thư | Per classical text |
| `concordance: single-source` | Chưa có nguồn độc lập thứ hai | No independent second source |
| `single-source` (kèm `supportLevel: exploratory` của khối) | Mức thăm dò, độ tin cậy thấp | Exploratory, low confidence |
| `partial` / `conflict` | không bao giờ hiển thị như quy gán (giữ nguyên quy tắc hiện tại) | |

Lý do tôi không chọn "lớp ngắn chỉ có câu gốc": câu gốc đứng một mình là lời hứa công danh không có hiệu chỉnh; đó chính xác là lỗi người đọc hiểu nhầm mà vòng review 煞印 nêu. Huy hiệu cố định thêm hiệu chỉnh mà không thêm văn xuôi cần duyệt.

### 4.3 Đường dữ liệu: máy dựng, không để mô hình soạn

1. `attribution-matcher` truyền `attributionDetail` vào `AttributionMatch` (trường mới, tùy chọn) để mô hình biết giới hạn khi viết văn xuôi của khối.
2. Kết quả của `validate_interpretation_report` có thêm trường tùy chọn `attributionDisplays`: với mỗi `attributionId` được trích trong `validatedReport`, một mục `{ attributionId, concordance, short, detail?, badges[] }` **dựng từ catalog đã generate**, không từ báo cáo. Validator đã tính lại mọi thứ từ catalog; việc này chạy cùng nguồn đó.
3. Widget (`report-renderer.ts`) dựng dưới khối trích attribution: dòng huy hiệu, lớp ngắn, và một vùng mở rộng `<details>` mặc định **đóng** với các đề mục cố định (i18n): "Phạm vi đã tra", "Máy kiểm gì và không kiểm gì", "Chữ khác", "Giới hạn". Toàn bộ nội dung đi qua `escapeHtml`; `attributionDisplays` được kiểm hình dạng như `validatedReport` (toolOutput có thể bị làm giả, xem comment hiện có ở `report-app.ts`).
4. Host không có widget: người đọc **không** thấy lớp chi tiết. **[Quyết định của tôi]** Chấp nhận đây là khoảng hở đã biết, ghi vào §9 và vào checklist nghiệm thu, không thêm trường dự phòng; `attributionDisplays` vẫn nằm trong kết quả công cụ nên mô hình thấy được. Nếu chủ dự án coi đây là vi phạm anti-goal thứ hai ở §3, đảo ở bước duyệt (cách sửa: đưa `limits` vào văn xuôi bắt buộc của khối, kiểm bằng cổng chứa nguyên văn). Văn xuôi mô hình vẫn mang nhãn và cụm phạm vi theo kiểm từ vựng cũ. **[Quyết định của tôi]** Giữ các kiểm từ vựng hiện có (không nới), vì chúng là lưới an toàn cho host không dựng widget; có thể gỡ sau khi có dữ liệu cho thấy host nào cũng dựng widget.

**[Quyết định của tôi]** Đổi hằng `ATTRIBUTION_SINGLE_SOURCE_SCOPE`: vi `trong phạm vi đã đối chiếu` → `trong phạm vi đã tra`; en `within the compared scope` → `within the searched scope`. Lý do: cùng lỗi "đối chiếu hai nghĩa" nằm ngay trong cụm bắt buộc. Registry rỗng nên không có bản ghi sống nào bị ảnh hưởng. Nơi phải đổi: `report-scaffold.ts`, `standards/method-cards/bazi/career-attribution-v1.yaml`, `scripts/generate-plugin-skills.ts`, các test nhắc cụm cũ, ô K7 trong `docs/research/career-attribution-acceptance.md`, rồi sinh lại các file generated.

### 4.4 Các file chạm tới

Schema và kiểu: `standards/schemas/attribution.schema.json`, `src/standards/types.ts`. Cổng: `src/standards/attribution-catalog.ts`, `src/standards/attribution-lint.ts`. Matcher và hợp đồng: `src/interpretation/runtime/attribution-matcher.ts`, `contracts.ts`, `standards/schemas/interpretation-context.schema.json`. Validator và công cụ: `src/tools/validate-interpretation-report.ts`. Widget: `src/presentation/report-renderer.ts`, `report-i18n.ts`, `report-view-model.ts`. Skill và thẻ: `scripts/generate-plugin-skills.ts`, `career-attribution-v1.yaml`. Generated (chỉ bằng tooling): `generate:attributions`, `generate:omds`, `generate:runtime-manifest`, `generate:compatibility`, `generate:report-browser-contract`, `generate:skills`.

### 4.5 Version

**[Quyết định của tôi]** MINOR, 1.2.0 → **1.3.0**, một lần cho cả ba pha. Lý do: các trường mới (`attributionDetail`, `attributionDisplays`, huy hiệu) đều tùy chọn và không xóa hay đổi tên trường nào; cách phân loại này trùng tiền lệ 1.2.0 (digest đổi, thay đổi additive). Digest sẽ đổi: `interpretation-context-schema`, `prepare-interpretation-output`, và (mới so với 1.2.0) `validate-interpretation-output`. Báo cáo v2 (`interpretation-report-v2.schema.json`) **không đổi**. Việc đổi hằng cụm phạm vi và việc thu hẹp ý nghĩa của `attributionText` là thay đổi hành vi nhưng không ảnh hưởng bản ghi sống nào (registry rỗng). Nếu chủ dự án coi bất kỳ thay đổi digest nào của output công cụ là MAJOR, đảo ở bước duyệt này.

## 5. P2a và P2b: tiêu chí 身旺

Mục đích: mở khóa hai câu 《三命通會》 卷五 「偏財身旺趂求商賈之人」 và 「時上偏財身主旺白屋公卿」, và Thiên Tài đang chờ cổng 身旺 ở staging. Calculator hiện cố ý không chấm điểm thân vượng (`src/interpretation/bazi-brief.ts:48`); hai thẻ phương pháp liên quan (`seasonal-strength`, `strength-balancing`) không cho một ngưỡng nào dùng làm tiêu chí.

### 5.1 Phần tôi quyết (không phải định nghĩa 身旺)

**[Quyết định của tôi]** Vị trí tính: một **requirement lúc so khớp** (`kind: day-master-strong`, mang `criterionId` có version, ví dụ `bazi.criterion.day-master-strong.v1`) tính trong matcher từ các fact **đã có** (nguyệt chi, can, tàng can, thập thần), trích bằng chứng là các fact path đã có trong evidence index, giống `yang-blade`. Không thêm fact vào calculator. Lý do: thêm fact vào calculator đổi `omds.bazi-profile.v1`, kéo theo version calculator, oracle và digest calculator, cho một suy diễn không phải dữ kiện lịch; đặt ở matcher giữ calculator "chỉ dữ kiện" như thiết kế hiện tại. Nếu chủ dự án muốn fact trong calculator đúng như brief, đảo ở bước duyệt; chi phí thêm đã nêu ở trên.

Tiêu chí là **định nghĩa của dự án**, không phải lời trích cổ thư, và phải được ghi như vậy trong `attributionDetail.machineCondition` của mọi bản ghi dùng nó. Không dùng điểm số cho người dùng.

### 5.2 [Chờ duyệt] Chọn tiêu chí

Phương án (A) và (B) dùng đúng các fact đã có; (C) là không làm. Bất kỳ ngưỡng nào dưới đây (k) là tham số chủ dự án đặt, tôi không đề xuất con số.

**Phương án A: đếm bè đảng.** `身旺` ⇔ số vị trí (can năm/tháng/giờ, tàng can của mọi trụ, theo cùng quy ước vị trí như matcher hiện có) có thập thần thuộc nhóm "bè đảng" (Tỉ, Kiếp, Chính/Thiên Ấn) ≥ k.

| | |
|---|---|
| Strengths | Đơn giản, xác định, giải thích được trong một câu; chỉ dùng can và tàng can đã có; dễ test và đo tỉ lệ kích hoạt. |
| Weaknesses | Không tính nguyệt lệnh; coi mọi vị trí ngang nhau nên có thể gọi "vượng" một lá số sinh tháng bất lợi. |
| Opportunities | Nền cho phương án B (B = A + điều kiện nguyệt lệnh). |
| Threats | Người đọc biết Bát Tự thấy lệch so với cách họ thường xét, khiến review mù chê "máy gọi vượng sai". |
| Risk | Kích hoạt quá rộng hoặc quá hẹp tùy k. Mitigation: đo tỉ lệ trên mẫu 2640 lá số (1950–2004 × 15/1,15/4,15/7,15/10 × đủ 12 giờ × nam) trước khi chọn k; ghi tỉ lệ vào spec của bản ghi. |

**Phương án B: nguyệt lệnh bắt buộc + đếm bè đảng.** `身旺` ⇔ (tàng can chính khí của nguyệt chi thuộc nhóm bè đảng) **và** số vị trí bè đảng khác ≥ k.

| | |
|---|---|
| Strengths | Gần cách xét truyền thống chú trọng tháng sinh hơn A (nhận định chung, chưa tra bằng cổ thư trong phiên này, không dùng làm trích dẫn); loại được ca A gọi sai ở tháng bất lợi. |
| Weaknesses | Cần quy ước "chính khí của tàng can" từ bảng tàng can đã ghim (hiện có `hiddenStemsByBranch`, thứ tự chính/trung/dư phải được xác nhận là thứ tự trong bảng); thêm một điều kiện để giải thích. |
| Opportunities | Tái dùng được cho các bản ghi 身弱/從 sau này và cho thẻ `seasonal-strength` đang `unavailable`. |
| Threats | Dễ bị hiểu là "đã chấm điểm thân vượng" và bị dùng ngoài phạm vi tra cổ thư. |
| Risk | Lẫn với tranh cãi `bazi.dispute.useful-god-concepts`. Mitigation: requirement chỉ trả đúng/sai theo định nghĩa, `machineCondition` ghi rõ "định nghĩa của dự án, không phải của sách", thẻ giữ nguyên "không giải quyết tranh cãi dụng thần". |

**Phương án C: không định nghĩa 身旺.** Hai câu 偏財 và Thiên Tài ở lại staging.

| | |
|---|---|
| Strengths | Không chịu rủi ro tự định nghĩa tiêu chí; không đổi matcher. |
| Weaknesses | Không mở khóa gì; registry Bát Tự có thể còn rỗng lâu. |
| Opportunities | Dành công cho P1 và P3. |
| Threats | Các bản ghi nhiều khả năng lọt qua blind review (câu 偏財 chưa có phản đối) nằm đó. |
| Risk | Dự án đứng ở "hạ tầng không nội dung". Mitigation: P3 (Tử Vi) và 煞印 (P4) vẫn có thể cho bản ghi đầu tiên. |

**[Chủ dự án] Đã chọn B (2026-10-14).** Khuyến nghị ban đầu của tôi cũng là B, với k do chủ dự án đặt sau khi xem tỉ lệ kích hoạt đo được. Lý do ngắn: A dễ bị chê gọi vượng sai ở tháng bất lợi, và cái giá của B (một điều kiện nữa, một bảng tàng can cần xác nhận) nhỏ hơn rủi ro bị reviewer bác ở vòng review mù. Nếu chủ dự án không chọn trước khi duyệt, P2a và P2b không bắt đầu và spec vẫn có hiệu lực cho P1, P3, P4.

### 5.3 Phần chung dù chọn A hay B

- Requirement mới trong `attribution.schema.json` và `AttributionRequirement`; xử lý trong `attribution-matcher.ts` với bằng chứng là fact path đã có; mở rộng test matcher như các requirement hiện có.
- Hai bản ghi (偏財身旺, 時上偏財身主旺) chỉ được soạn **sau** khi P1 và P2b xong, đi qua cổng `assertAttributionCatalog` và blind review §7, mỗi câu độc lập; không đảm bảo vào registry.

## 6. P3: Tử Vi

Nguồn dữ liệu đã khảo sát (`docs/research/career-attribution-acceptance.md` §5): 《紫微斗數全書》 chỉ ghim 卷一–卷三; dòng truyền thừa `ziwei-doushu-quanshu` đã xác minh nên được phép `single-source`, không thể `agree`. Câu hẹp nằm ở 九官祿 (卷二). Subject `ziwei-palace-stars` đã diễn đạt được các cặp sao đồng cung; các câu thường kèm 入廟/廟旺 mà subject chưa kiểm.

### 6.1 Requirement độ sáng

**[Quyết định của tôi]** Thêm requirement `star-brightness` vào `ziwei-palace-stars`: `{ kind: "star-brightness", starId, brightnessIds[] }`, đúng khi sao `starId` trong cung của subject (`palaceId`, đã có trong `ziwei-palace-stars`, nên không cần thêm id cung vào requirement) có `brightnessId` thuộc danh sách. Bằng chứng là entry `palaces[i].stars[j].brightnessId` đã có trong evidence index (`evidence-index.ts:42`). Id độ sáng lấy từ catalog định nghĩa (đã dùng: `ziwei.brightness.miao|wang|de|bu|xian`; builder phải xác minh danh sách đầy đủ gồm 利 và 平 từ catalog, không tự đặt id). Hiện chưa thêm 四化 (`ziwei-annual-transformation` vẫn chưa hỗ trợ); ghi là phi mục tiêu của spec này.

### 6.2 Thẻ phương pháp Tử Vi cho quy gán nghề nghiệp

**[Quyết định của tôi]** Thẻ mới `ziwei.method.career-attribution.v1`, `schoolProfileId: ziwei.school.zhongzhou.v1`, `attributionCatalog: true`, claim rule `ziwei.claim.career-attribution.v1` (`claimType: domain-reflection`, như đã chốt ở spec 2026-10-06 §3), mô phỏng `bazi.method.career-attribution.v1`. Việc cần làm:
- file thẻ, claim rule review (AI review, cùng nhãn `ai-automated-review-no-human-expert`, thêm file dưới `standards/reviews/ziwei/`), dòng activation;
- khái quát hóa `scripts/generate-plugin-skills.ts` (hiện hằng `CAREER_ATTRIBUTION_CARD_ID` chỉ có thẻ Bát Tự, và `attributionInstruction` chỉ phát cho `system === "bazi"`) để `interpret-ziwei` nhận cùng lời dặn;
- đường tải catalog: tệp registry `standards/registry/attributions/ziwei-career.yaml` (rỗng khi phát hành);
- sinh lại OMDS, runtime manifest, skills.

**Hệ quả phải nói thẳng:** kích hoạt thẻ này khiến **mọi** báo cáo Tử Vi có dòng `ATTRIBUTION_REVIEW_LIMITATION` và ràng buộc `ATTRIBUTION_REQUIRED`, dù catalog rỗng, đúng như Bát Tự hiện nay. **[Quyết định của tôi]** Phát hành kích hoạt luôn, không đặt sau cờ: brief yêu cầu thẻ này, và cờ thêm máy móc cho một khác biệt một dòng. Cần cập nhật checklist nghiệm thu (C1–C8, K6 hiện nói "Tử Vi chưa được giao") và ghi trong ghi chú phát hành. Chủ dự án chưa xác nhận hệ quả này riêng; đảo ở bước duyệt nếu không muốn.

**Ranh giới.** P3 giao hạ tầng và (nếu qua review mù) tối đa một bản ghi ứng viên đã khảo sát, 紫微+天相 ở Quan Lộc. Lý do chọn: khảo sát cho thấy cả hai chiều của cặp này cùng nói 權貴, không dính 武職/軍旅. Không bản ghi nào bị coi là chắc chắn vào registry trước review.

## 7. P4: review mù bản ghi 煞印 bằng bố cục mới

**[Quyết định của tôi]** Có review lại, sau P1, vì đây là phép thử trực tiếp của giả thuyết "chia lớp giải quyết được phản hồi". Giao thức:
- Reviewer là subagent mới, chỉ dặn được không dùng công cụ (harness không ép), thấy: câu Hán, đúng chuỗi lớp ngắn và huy hiệu như widget dựng, đúng chuỗi lớp chi tiết như trong vùng mở rộng, và mô tả bố cục (lớp chi tiết mặc định đóng). Không thấy kết quả các vòng trước.
- Hai reviewer mỗi vòng; duyệt **chỉ khi cả hai APPROVE mà không đổi chữ nào**.
- Tối đa 2 vòng (ngân sách mới, vì ba vòng cũ dùng cho bố cục không còn tồn tại); mỗi vòng reviewer mới hoàn toàn; không đổi reviewer để tìm kết quả dễ hơn; không đạt thì dừng, giữ ở staging.
- Văn bản gốc để viết lại: bản nháp `docs/research/career-attribution-bazi-xiangsheng-draft-2026-10.yaml` (quote, counterChecks và log tra từ khóa trong header đã kiểm nguyên văn). Người soạn bản đầu của `attributionText` và `attributionDetail` là người thực hiện kế hoạch; chính chữ đó là thứ review mù thử, nên không cần chủ dự án viết trước.
- Bản ghi viết lại: lớp ngắn chứa 「殺印相生，功名顯達」 từ 《淵海子平》; `variants` chứa bản chép thứ hai của bài vận (相聚) và dòng 《三命通會》 卷五 (煞印相生), cả hai kiểm nguyên văn bằng cổng, cùng `lineageGroup` `ziping-corpus` nên bản ghi vẫn `single-source`; `searchScope` ghi đúng phép tra thật (grep 煞印/殺印/杀印 trên các file ghim; không khẳng định đã tra bản in vì chưa làm); `machineCondition` nêu điều kiện (Thất Sát và Ấn ở thiên can trụ năm/tháng/giờ, không Chính Quan ở thiên can) và điều máy không kiểm; tỉ lệ kích hoạt của bản ghi đo lại bằng mẫu §5.2 (2640 lá số, đủ 12 giờ) và **không** hiển thị cho người dùng (lint cấm %); con số 10,8% so với 8,4% ở mẫu cũ chưa được giải thích, và được ghi là chưa giải thích.
- Mọi câu "đã tra" trong `searchScope` phải đúng việc đã làm; reviewer không có công cụ nên không tự kiểm được, vì vậy người soạn giữ log lệnh tra trong file nghiên cứu.

## 8. Test plan

| Tầng | Kiểm tra | Chạy bằng |
|---|---|---|
| Cổng bản ghi (P1) | Fixture bản ghi giả: lớp ngắn thiếu quote bị từ chối; quá 420 ký tự bị từ chối; `single-source` thiếu `attributionDetail` bị từ chối; `variants` quote không có trong bản ghim bị từ chối; `variants` khác `lineageGroup` bị từ chối; chuỗi chứa "đối chiếu" hoặc số ngày/năm bị lint từ chối | `test/standards/attribution-catalog.test.ts` (mở rộng) |
| Schema (P1) | `attributionDetail` bắt buộc theo `concordance`; `additionalProperties: false` giữ | `test/standards/schema-contracts.test.ts` |
| Matcher (P1) | `AttributionMatch` mang `attributionDetail` khi có, và không có khóa khi bản ghi không có | `test/interpretation/attribution-matcher.test.ts` |
| Công cụ validate (P1) | `attributionDisplays` dựng từ catalog (không từ báo cáo); đổi văn xuôi mô hình không đổi display; id bịa không sinh display; không có khối attribution thì không có trường | `test/e2e/career-attribution-flow.test.ts` (mở rộng, bản ghi tiêm cho test) |
| Widget (P1) | Huy hiệu và lớp ngắn hiển thị; `<details>` đóng mặc định; đề mục đúng ngôn ngữ; escape HTML (nhồi `<script>` vào chuỗi bản ghi); hình dạng `attributionDisplays` sai bị bỏ qua | `test/presentation/attribution-evidence-marker.test.ts` (mở rộng) |
| Hằng cụm phạm vi (P1) | Nhãn cũ bị từ chối, cụm mới được chấp nhận; skill và thẻ đã sinh lại chứa cụm mới | `test/skills/career-attribution-skill.test.ts`, `runtime-report-validation.test.ts` |
| Requirement 身旺 (P2b) | Với tiêu chí đã chọn: ca đúng, ca sai, ca sát ngưỡng, ca thiếu tàng can; bằng chứng trích đúng fact path; mọi `requires` vẫn cùng đúng | `test/interpretation/attribution-matcher.test.ts` |
| Tỉ lệ kích hoạt (P2a, P4) | Đo bằng `matchAttributions` + `evidenceIndex` từ `prepareInterpretation`, mẫu 2640 lá số, đủ 12 giờ, nam; script đo được lưu vào repo lần này (script cũ không lưu) | script mới dưới `scripts/` hoặc `docs/research/`, ghi kết quả vào file nghiên cứu |
| Độ sáng (P3) | `star-brightness`: sao đúng độ sáng khớp, sai độ sáng không khớp, sao không có mặt không khớp; bằng chứng là entry `brightnessId` | `attribution-matcher.test.ts` |
| Thẻ Tử Vi (P3) | Catalog rỗng: không khớp, vẫn có dòng giới hạn; `ATTRIBUTION_REQUIRED`/`ATTRIBUTION_UNRESOLVED` như Bát Tự | `test/e2e/career-attribution-flow.test.ts` (mở rộng cho Tử Vi) |
| Release | `check:omds`, `check:attributions`, `check:runtime-manifest`, `check:compatibility`, `check:report-browser-contract`, `check:skills`, `check:plugin`, `check:chart-app`, `tsc`, `typecheck:contracts`, `typecheck:ui`; `npm run build:site` trước vitest; `git add` file mới trước nested conformance test; cổng đầy đủ `npm run check:full-release` (~11 phút) | cục bộ |

GitHub Actions trên repo này không chạy (lỗi billing), nên cổng cục bộ là bằng chứng tự động duy nhất; PR phải ghi đúng điều đó và ghi điều chưa xác nhận (nghiệm thu thủ công trên ChatGPT, trạng thái production).

## 9. Điều chưa xác nhận

- Chưa chạy nghiệm thu trên ChatGPT thật; hành vi của host khi có `attributionDisplays` (ChatGPT có thể không hiển thị widget cho một số bề mặt) chưa biết.
- Chưa kiểm thứ tự chính/trung/dư trong `hiddenStemsByBranch` (cần cho phương án B).
- Chưa kiểm danh sách đầy đủ id độ sáng Tử Vi trong catalog định nghĩa.
- Chưa kiểm xem có test nào khác khóa văn bản cụm phạm vi cũ ngoài các file đã liệt kê (grep khi lập kế hoạch).
- Khoảng hở host không có widget (§4.3 mục 4): người đọc ở host đó không thấy lớp chi tiết.
- Đã xác minh (Task 1): thêm một trường tùy chọn vào `interpretationValidationOutputSchema` chỉ đổi đúng một khóa `contractDigests` là `validate-interpretation-output`; `check:compatibility` fail với "prepared runtime contract validate-interpretation-output is not pinned to its checked-in artifact" và `generate:compatibility` không tự sửa digest này (nó chỉ render lại `compatibility-manifest.ts` sau khi đã xác thực YAML). Cần sửa tay `version: sha256:…` của khóa đó trong `compatibility/inner-lens-compatibility.yaml`, rồi chạy `generate:compatibility` (đổi đúng một dòng `version` trong `src/standards/generated/compatibility-manifest.ts`); sau đó check và `test/standards/compatibility-manifest.test.ts` đều qua. Không đòi tài liệu migration, changelog hay trường schema nào khác.
- Chưa giải thích được vì sao 煞印 đo 10,8% trên mẫu 12 giờ so với 8,4% ở mẫu gốc.

## 10. Việc để builder quyết (không đổi kết quả)

Tên trường TypeScript và thứ tự khóa trong `attributionDisplays`; cách chia commit trong mỗi pha; vị trí đặt chuỗi i18n cho huy hiệu; cách đặt tên file test mới; cách khái quát hóa `generate-plugin-skills.ts` miễn là thẻ Bát Tự phát ra đúng lời dặn cũ ngoài cụm phạm vi.

## 11. Quyết định cần chủ dự án khi duyệt

1. **Chọn phương án 身旺** (A, B hay C). Nếu A hoặc B: P2a đo tỉ lệ rồi chủ dự án đặt k trước P2b. Không chọn thì P2a/P2b không bắt đầu; 1.3.0 vẫn phát hành với P1, P3, P4.
2. Xác nhận hoặc đảo các **[Quyết định của tôi]** đã gạch ở trên, quan trọng nhất theo thứ tự: nhãn cố định do máy dựng (§4.2); đường dữ liệu `attributionDisplays` (§4.3); đổi cụm phạm vi (§4.3); MINOR 1.3.0 (§4.5); vị trí tính 身旺 ở matcher thay vì calculator (§5.1).
