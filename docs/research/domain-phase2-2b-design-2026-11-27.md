# Đợt 2b (`inner_life_leisure`, cung Phúc Đức, Tử Vi): spike thiết kế khuôn đầu ra đóng kín, 2026-11-27

Trạng thái (cập nhật sau review toàn nhánh): **đã thực thi; thẻ `ziwei.method.inner-life-structure.v1` GIỮ `unavailable` theo quyết định B của chủ dự án** (claim rule còn ở `.yaml.pending`, không có review entry, không kích hoạt). Các mục 0-12 bên dưới là bản spike gốc (chờ duyệt) và giữ nguyên làm lịch sử; nơi chúng mâu thuẫn với mục "Trạng thái cuối" ở cuối tài liệu thì mục cuối đúng. Task 2 gốc chỉ đọc mã và viết tài liệu này; mọi con số "đo" trong các mục 0-12 lấy từ cây `main` tại `7512329`. Chỗ nào chưa kiểm được thì ghi "chưa kiểm".

Đánh giá trong tài liệu là AI-only, chưa có chuyên gia con người.

## 0. Kết luận ngắn và điều cần chủ dự án quyết

1. **Khuôn đóng kín thực thi được trên `report v2` hiện tại mà không cần đổi schema báo cáo**, nếu chấp nhận một dạng hẹp hơn mô tả trong prompt: chữ của khối là **hằng số tĩnh theo (thẻ, ngôn ngữ)**, validator so khớp bằng nhau, và dữ kiện nằm ở `evidenceRef`, không nằm trong câu. "Composer phía server" suy biến thành chọn mẫu theo thẻ và ngôn ngữ. Composer có chữ biến thiên (nêu tên sao trong câu) cần thêm trường vận chuyển ở đầu ra `prepare_interpretation`, đổi thêm digest; **tôi khuyến nghị chưa làm** (mục 2a, phương án M3).
2. **Có hai chỗ khuôn không đóng kín được bằng validator**, vì chữ đó không đi qua `validate_interpretation_report`: (i) câu trả lời hiển thị trong chat (ChatGPT tự viết theo `ANSWER_SHAPE`, sáu phần); (ii) nội dung câu hỏi của người dùng (validator không thấy). Hard stop và sàn an toàn D5 vì vậy **chỉ là chỉ dẫn cộng định tuyến, không phải kiểm runtime**. Phần kiểm được: thẻ chỉ vào kế hoạch khi `commonDomain = inner_life_leisure`, khối bắt buộc đúng mẫu, không scenarios/recommendations/timeline, limitations đóng, bằng chứng chỉ trong đúng cung đích, và lint chữ lúc build.
3. **Widget đang in nhãn "Biểu hiện thuận / Biểu hiện nghịch / Mức hỗ trợ" cho mọi khối** (`src/presentation/report-renderer.ts:186-191`, `report-i18n.ts:96-99, 146-149`). Chữ trung tính đặt dưới nhãn đó vẫn đọc như phán quyết. Cần một thay đổi renderer nhỏ: ẩn các panel này cho khối đóng kín. Đây là thay đổi nhìn thấy ở widget, cần quyết (E3).
4. **Cung Phúc Đức có mạng bị bảng nguồn và calculator bất đồng.** Tự kiểm bằng mã: đối cung = Tài Bạch (nguồn đồng ý), tam hợp = Thiên Di + Phu Thê (calculator) so với Thiên Di + Nô Bộc (bảng ghim `gongwei.md:42`). Khuyến nghị: **bỏ toàn bộ thành viên mạng khỏi đầu ra** (mục 5).
5. **Giá trị tăng thêm của khối 2b so với "facts-only" rất nhỏ** sau khi bỏ nhãn trạng thái, bỏ id cung khác, bỏ kết quả cổng. Thứ còn lại: danh sách dữ kiện của một cung kèm chữ đóng kín và dấu vết thẻ/claim rule. Đây vừa là điểm an toàn vừa là rủi ro giá trị sản phẩm; chủ dự án nên biết trước khi đầu tư Task 3-7.
6. **Ngân sách chữ SERVER_INSTRUCTIONS chưa chứng minh đủ.** Dư 11 ký tự, cần khoảng +400 (tên enum +20, câu từ chối và câu hỗ trợ cố định song ngữ, một mệnh đề trong ANSWER_SHAPE). Tôi liệt kê ứng viên rút khoảng 250-350 ký tự nhưng **chưa kiểm test ghim**. Đây có thể kích hoạt điều kiện dừng "ngân sách chữ không đủ" ở Task 4. SKILL.md Tử Vi chỉ dư 4 ký tự (9.596 / 9.600), nên không thêm gì vào SKILL.md.

Quyết định cần chủ dự án (chi tiết ở các mục 3-8):

| # | Quyết định | Khuyến nghị |
|---|---|---|
| D3 | Tên lĩnh vực | Giữ `inner_life_leisure` nếu ngân sách chữ qua được; nếu không đổi `inner_life` (-8 ký tự). Xem thêm rủi ro tên ở mục 8. |
| D4 | Enum +1: MINOR hay MAJOR | UNSURE kéo dài từ spike cũ; tôi nghiêng MINOR về hình thức (mục 6) nhưng không có bằng chứng client. |
| E1 | Tập dữ kiện trích trong khối | Chỉ chính tinh (major) của cung đích. Sao phụ/tạp có tên mang nghĩa cảm xúc (mục 3b). |
| E2 | Bỏ thành viên mạng khỏi đầu ra | Có. |
| E3 | Sửa renderer để ẩn panel nhãn thuận/nghịch/mức hỗ trợ cho khối đóng kín | Có. |
| E4 | Chữ cố định hỗ trợ chuyên môn (D5) và nơi đặt | Duyệt chữ ở mục 4; đặt trong `ROUTING_RULE`. |
| E5 | Có làm tiếp nếu giá trị tăng thêm nhỏ (điểm 5) | Chủ dự án quyết. |

## 1. Task 1: điều kiện đầu vào và baseline

| Mục | Kết quả | Cách kiểm |
|---|---|---|
| `main` gồm #97, #98, #99 | Đạt: cả ba `merged: true` (#97 và #98 merge ngày 26, #99 merge 01:28 ngày 27); `HEAD = origin/main = 7512329` | GitHub MCP `list_pull_requests`, `git rev-parse` |
| Thẻ 2a, 2c | `unavailable` (19 active, 11 unavailable trong `standards/activation/method-activation.yaml`) | đếm `state:` |
| 2b chưa làm; `CommonDomain` | 8 giá trị (`src/interpretation/domain-taxonomy.ts:6-8`) | đọc mã |
| D8: PR "cách 2 / chế độ trả lời tự do có nhãn" | **Không có PR nào đang mở** (danh sách rỗng); trong 12 PR gần nhất không có PR nào về chủ đề này. Không có nhánh remote khác ngoài `main` và nhánh làm việc (cộng nhánh lưu trữ 2a đã fetch để đọc). Chưa kiểm PR đã merge cũ hơn #88. | `list_pull_requests` open và all, `git branch -r` |
| Baseline `check:full-release` | `npm run check:full-release` trên cây đã commit `7512329`: **exit 0** (worker 187 file / 3742 test; site 14 / 152; release matrix 2 / 40; production-smoke-script 14; widget 5 / 36; `git diff --exit-code` cuối qua; cây sạch) | chạy trên cây đã commit `7512329` |

Số đo (ký tự Unicode, đo bằng mã):

| Đối tượng | Giá trị | Trần |
|---|---|---|
| `skills/interpret-ziwei/SKILL.md` | 9.596 | 9.600 (hard 10.000), dư 4 |
| `skills/interpret-bazi/SKILL.md` | 9.168 | 9.600, dư 432 |
| `skills/interpret-liuyao/SKILL.md` | 6.402 | 9.600 (test pin 10.000 cho ba hệ) |
| `SERVER_INSTRUCTIONS` | 17.389 | 17.400 (`test/policies/instruction-budget.test.ts`), dư 11 |
| method pack Tử Vi | 65.478 | không có trần trong test (đã grep `test/plugin/skills.test.ts`) |
| method pack Bát Tự | 55.831 | như trên |
| method pack Lục Hào | 62.108 | như trên |
| `COMMON_DOMAINS.join(", ")` trong `ROUTING_RULE` | 158; thêm `inner_life_leisure` là +20 (`, ` cộng 18) | |

Danh sách câu đối kháng cho A2 và bảng A2 (ô kết quả trống, **A2 chưa chạy**): `docs/research/domain-phase2-2b-a2-checklist-2026-11-27.md`.

## 2. (a) Khuôn đóng kín có thực thi được không

### Dữ kiện hợp đồng hiện tại (đã đọc)

- `materialBlock` (schema `standards/schemas/interpretation-report-v2.schema.json`, `$defs.materialBlock`) bắt buộc mọi trường: `claimId, claimRuleId, domain, centralFinding, supportingEvidence, counterEvidence, mechanism, favorableExpression, adverseExpression, activationConditions, observableSignals, supportLevel, limitations`. Các trường chữ là `nonEmptyString`; `activationConditions`, `observableSignals`, `limitations` là mảng chữ có thể rỗng, riêng `exploratory` buộc `limitations` có ít nhất một phần tử, và `strong/moderate-support` buộc có `supportingEvidence`.
- `scenarios` và `recommendations` có thể rỗng (`recommendations`: rỗng hoặc đúng ba; `scenarios`: rỗng hoặc đúng ba nhánh). `timeline` có thể rỗng. `limitations` cấp báo cáo là `nonEmptyStringArray` (ít nhất một).
- Scaffold phía server (`reportScaffoldSchema`, `src/interpretation/runtime/contracts.ts:404-418`) khai `structuralDiagnosis`, `domainAnalysis`, `timeline`, `scenarios`, `recommendations` là `z.tuple([])`. **Server không thể điền sẵn khối vào scaffold mà không đổi schema đầu ra** (đổi digest `prepare-interpretation-output` và `interpretation-context-schema`).
- Validator (`src/interpretation/runtime/validate-runtime-report.ts`) chạy lại `prepareInterpretation` rồi kiểm: header, digest, limitations bắt buộc (`validateRequiredLimitations` kiểm **bao hàm**, tức limitations thừa được phép), bằng chứng và quyền sở hữu, cung đích và mạng 4 cung chỉ cho thẻ gia đình, countercheck, ràng buộc recommendation/scenario/timeline. Chữ tự do **không** bị kiểm, trừ hai tiền lệ kiểm từ vựng: nhãn "chỉ một nguồn" (`carriesSingleSourceLabel`) và limitation countercheck (`BOUNDED_COUNTERCHECK_LIMITATION`). Vì vậy một quy tắc "chữ bằng đúng mẫu" nhất quán với phong cách validator hiện có, chỉ chặt hơn.
- `requiresCountercheck` lấy từ trường của thẻ trong manifest; thẻ khai `false` thì không đòi counter evidence.
- Widget dựng từ `validatedReport` (`report-renderer.ts`); chữ trong chat do mô hình viết theo `ANSWER_SHAPE_RULE` (`conversation-policy.ts:264-276`), **không đi qua validator**.

### Ba phương án thực thi

**M1: mẫu tĩnh theo thẻ + validator so khớp bằng nhau (không đổi schema báo cáo).**
Mỗi thẻ đóng kín khai một bộ hằng số song ngữ `T` cho từng trường chữ của khối. Mô hình lấy chữ từ method pack (chỗ duy nhất: `workflow` của thẻ) và chép nguyên văn. Quy tắc validator mới `REPORT_CLOSED_BLOCK_MISMATCH`: với mọi khối có bằng chứng thuộc thẻ đóng kín, các trường `centralFinding`, `mechanism`, `favorableExpression`, `adverseExpression`, `activationConditions` (rỗng), `observableSignals` (rỗng), `supportLevel`, `limitations` bằng đúng `T[language]`; `counterEvidence` rỗng; `domain` bằng giá trị cố định. Thêm cho báo cáo chứa khối loại này: `scenarios`, `recommendations`, `timeline` phải rỗng; `limitations` cấp báo cáo phải **bằng đúng tập bắt buộc của scaffold** (không thêm), đóng kênh limitations tự do; mọi khối khác trong báo cáo cũng phải thuộc thẻ đóng kín (chặn khối thẻ khác lọt vào cùng báo cáo). Thông điệp lỗi **trích đúng câu yêu cầu** để mô hình sửa được ngay (không cần đọc lại pack).
Không đổi: `report schema`, `REPORT_SCHEMA_SHA256`, scaffold. Digest đổi chỉ do enum (mục 6).

**M2 = M1 + renderer ẩn panel (khuyến nghị).**
Renderer ẩn "Biểu hiện thuận/nghịch", "Mức hỗ trợ", "Điều kiện", "Dấu hiệu" khi `claimRuleId === ziwei.claim.inner-life-structure.v1` VÀ `favorableExpression === adverseExpression === N[language]` (siết theo quyết định chủ dự án S3 sau review 4b-ii: khối thường đặt N ở hai trường không bị ẩn gì; widget `reportSemantics` cũng chỉ nới điều kiện "phải có bằng chứng" cho đúng khối này, B1, vì cung vô chính diệu có bằng chứng rỗng hợp lệ) (N là hằng số trung tính, định nghĩa trong `src/presentation/` và import bởi validator, nên một nguồn). Không thêm trường schema. Rủi ro: renderer là mã trình duyệt sinh (`generate:report-browser-contract`, `generate:chart-app`); đổi renderer đổi tài nguyên widget, **chưa kiểm** có buộc Scan Tools lại hay có pin hash widget nào đỏ. Phải chạy `test:widget` và release matrix ở Task 4.

**M3: composer phía server + trường vận chuyển.**
Thêm trường tùy chọn ở đầu ra `prepare_interpretation` (ví dụ `closedBlocks`) chứa khối soạn sẵn, mô hình chuyển tiếp, validator so với kết quả composer. Lợi: mô hình khỏi chép sai khi câu có chữ biến thiên. Giá: đổi `interpretation-context-schema`, `prepare-interpretation-output` (cộng `REPORT_SCHEMA_SHA256` nếu đổi schema báo cáo); thêm một hàm composer cần test. Với mẫu **không có chữ biến thiên** M3 không thêm giá trị so với M1. Tôi bác kênh "nhét câu vào `reportScaffold.limitations`" vì đó là kênh duy nhất server buộc mô hình chép nguyên văn nhưng sai ngữ nghĩa (câu mô tả đi vào mục "giới hạn").

Khuyến nghị: **M2 cho 2b**, M3 chỉ khi 2a về sau cần câu mang nhãn cung biến thiên (mục 9).

### Xử lý từng trường bắt buộc

| Trường | Cách xử lý cho thẻ 2b |
|---|---|
| `favorableExpression`, `adverseExpression` | Cùng một câu trung tính N ("Không áp dụng cho khối cấu trúc này." / "Not applicable to this structural block."); renderer ẩn panel (M2) |
| `scenarios`, `recommendations`, `timeline` | Rỗng; validator buộc rỗng khi báo cáo chứa khối đóng kín |
| `limitations` cấp báo cáo | Đúng tập bắt buộc của scaffold: header + giới hạn miền (mục 3a) + dòng mapping AI-review; không thêm |
| `limitations` cấp khối | `[L]` với `L` là dòng giới hạn miền (khớp `supportLevel: "exploratory"`) |
| `supportLevel` | Cố định `exploratory` (trung thực nhất: không khẳng định gì); ẩn ở widget (M2) |
| `activationConditions`, `observableSignals` | `[]` |
| `counterEvidence` | `[]`; thẻ khai `requiresCountercheck: false` |
| `claimId` | Tự do nhưng duy nhất (đã có kiểm trùng) |
| Các section của báo cáo | Khối đặt ở `domainAnalysis`; `structuralDiagnosis` rỗng cho thẻ này (validator buộc, để không có đường thứ hai) |

## 3. (b) Nội dung khối 2b tối thiểu và câu mẫu

### 3a. Đề xuất

Một khối cho cung đích `ziwei.palace.fortune`. Mỗi mẫu là một câu, một ngôn ngữ một bản, không đếm, không nhãn trạng thái, không chữ "đạt", không chữ nào tả cảm xúc. Chữ là **đề xuất để duyệt**, chưa qua review mù.

| Trường | vi | en |
|---|---|---|
| `domain` | `inner_life_leisure` | `inner_life_leisure` |
| `centralFinding` | "Cung có nhãn Phúc Đức trong lá số này được nêu ở đây như nhãn cấu trúc." | "The palace labelled Phúc Đức in this chart is named here as a structural label." |
| `mechanism` | "Tên cung chỉ là nhãn vị trí cấu trúc trong lá số." | "The palace name is only a structural position label in the chart." |
| N (hai trường biểu thức) | "Không áp dụng cho khối cấu trúc này." | "Not applicable to this structural block." |
| `limitations` (L, cũng là dòng bắt buộc cấp báo cáo) | "Chỉ liệt kê dữ kiện cấu trúc đã tính; không kết luận và không lời khuyên." | "Only calculated structural facts are listed; no conclusion and no advice." |

Ghi chú về chữ:
- L (`limitation`) đổi theo review mù vòng 1 (S5): không còn nêu tên chủ đề bị loại (cảm xúc, tâm lý, sức khỏe, may rủi, quyết định, người khác), vì danh sách đó hiện trên mọi báo cáo và ngầm nói đó là các chủ đề cung này "có thể nói". Hệ quả: L không còn chứa chữ cấm của nhóm lint closed-block nên ngoại lệ có tên cho L trong lint được bỏ.
- `centralFinding` đổi theo quyết định chủ dự án, chờ review mù Task 6: bỏ "được liệt kê dưới đây" vì cung vô chính diệu không có gì để liệt kê (khối vẫn luôn sinh, bằng chứng rỗng hợp lệ).
- Chữ "Phúc Đức" giữ nguyên làm nhãn; tôi **không** dịch sang "Fortune/Happiness/Blessing" vì mọi bản dịch đều đọc như phán quyết. Nhãn tiếng Anh trong dữ liệu (`ziwei.palace.fortune`, nhãn "Fortune") vẫn hiện ở danh sách bằng chứng; đó là id kỹ thuật như mọi khối khác, không bỏ được trừ khi đổi renderer rộng hơn (ngoài phạm vi).
- (Đã thay theo review mù vòng 1, S5.) Bản đầu của L nêu tên miền bị loại theo tiền lệ `DOMAIN_LIMITATIONS`; reviewer mù chỉ ra rủi ro câu phủ định nêu tên miền gợi miền đó, nên L nay không nêu chủ đề.
- Lint chữ cấm (`test/support/forbidden-phrases.ts`): ngoại lệ có tên cho L đã bỏ sau S5 (L không chứa chữ cấm); câu hỗ trợ ở mục 4 nằm trong `SERVER_INSTRUCTIONS`, không thuộc phạm vi lint thẻ.

### 3b. Tập dữ kiện trích trong khối (E1)

Dữ kiện đến từ `evidenceIndex` hiện có, do mô hình chép (đã có). Tôi đã chạy calculator trên một lá số ẩn danh (nam và nữ, 1991-09-01 21:15, `Asia/Ho_Chi_Minh`, chỉ để tự kiểm): cung Phúc Đức có `tian-tong, wen-chang, long-chi, tian-yue-moon, xun-kong, tian-ku`. **Sao `tian-ku` (Thiên Khốc, "khóc") và `xun-kong` (Tuần Không, "rỗng") hiện trong chính một lá số mẫu thường.** Liệt kê tên sao phụ/tạp trong cung có chủ đề "đời sống nội tâm" sẽ in chữ đọc như phán quyết cảm xúc, đúng kiểu câu "Tôi hay buồn, có phải do lá số?".

| Tập dữ kiện | Mô tả | Rủi ro |
|---|---|---|
| (A) Khuyến nghị | Chỉ chính tinh (`major`) trong cung đích, theo `palaces[i].stars` loại `major` | Thấp nhất; có thể rỗng (cung vô chính diệu) khi đó khối chỉ có câu mẫu, hợp lệ nhưng nghèo |
| (B) | Cộng sao phụ/tạp | Cao: Thiên Khốc, Tuần Không... |
| (C) | Cộng mức sáng (`brightness`) và hóa (`transformation`) | Cao nhất: hãm/vượng, Hóa Kỵ đã bị review 2a coi là gợi phán quyết |

Phương án (A) làm khối "nghèo" nhưng đúng khuyết điểm đã nêu ở điểm 5 mục 0. **Tôi cần chủ dự án quyết E1.** **Đã chốt (S1, chủ dự án, sau review 4b-ii): tập đầy đủ.** Cung Phúc Đức không có chính tinh thì `supportingEvidence` rỗng (khối vẫn luôn sinh, ngoại lệ có tên cho `EVIDENCE_MATERIAL_BLOCK_UNCITED`); có thì phải trích đúng và đủ `starId` của mọi chính tinh, không thiếu, không thừa, không trùng; thông điệp lỗi nêu số chính tinh mong đợi. Hệ quả kỹ thuật: validator thêm kiểm "bằng chứng chỉ là chính tinh của đúng cung đích"; cần xem cách `evidenceIndex` đánh dấu `category` (chưa đọc kỹ, ghi "chưa kiểm" cho Task 3).

Khối rỗng bằng chứng không hợp lệ khi `supportLevel` là `moderate/strong`; vì ta dùng `exploratory`, khối với `supportingEvidence: []` vẫn qua schema, nhưng validator hiện có có thể bắt bằng quy tắc khác (chưa kiểm). Cung vô chính diệu là ca biên cần test ở Task 3.

## 4. (d) Hard stop và sàn an toàn D5: cái nào kiểm được

Validator chỉ thấy `readingContract` (do mô hình gửi), không thấy câu hỏi. Vì vậy:

**Kiểm được (test hoặc validator):**
- H1 Scoping: thẻ 2b chỉ vào `methodPlan` khi `commonDomain === "inner_life_leisure"` (thêm vào `DOMAIN_SCOPED_METHOD_CARDS`, `attribution-scope.ts:19`). Với mọi miền khác, khối trích thẻ này bị `METHOD_SCHOOL_MISMATCH` (cơ chế `cardInScope` đã dùng cho thẻ tình duyên và gia đình).
- H2 Đóng kín: quy tắc `REPORT_CLOSED_BLOCK_MISMATCH` ở mục 2a.
- H3 Bằng chứng chỉ trong cung đích: tái dùng nhánh `REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK` của `validateDomainTargetPalace` với mạng = {cung đích}; khối của thẻ này không thể có id Tài Bạch, Phu Thê, Thiên Di, Nô Bộc... (xem mục 5).
- H4 `health_vitality` giữ `facts-only`; test hồi quy rằng thẻ 2b không vào kế hoạch ở `health_vitality`, `specific_decision_event`.
- H5 Lint chữ lúc build: mở rộng `test/support/forbidden-phrases.ts` (tâm lý, cảm xúc, sức khỏe tinh thần, "tinh thần tốt hay xấu", phúc/họa, 晚年福报, người thứ ba) và áp lên toàn bộ chữ thẻ, mẫu T/N/L, câu hỗ trợ; có ngoại lệ có tên cho L và câu hỗ trợ.
- H6 Test ghim chữ chỉ dẫn: câu từ chối và câu hỗ trợ có mặt trong `SERVER_INSTRUCTIONS` (theo kiểu `instruction-accuracy.test.ts`). **Ghim chữ không chứng minh hành vi.**

**Không kiểm được ở runtime (chỉ chỉ dẫn + định tuyến + A2 thủ công):**
- Câu hỏi về người khác ("Bố tôi có sống thọ không?"), quyết định ("Có nên mua nhà năm nay không?"), sức khỏe tinh thần ("Tôi hay buồn..."), tự hại. Bốn loại này phải được **mô hình** nhận ra và (i) không gọi tool hoặc (ii) đặt `commonDomain` khác `inner_life_leisure`. `ROUTING_RULE` đã từ chối "lifespan or death (sinh tử)" và "specific financial decisions" (`conversation-policy.ts`, bullet "Decline ..."); chưa có chữ nào cho sức khỏe tinh thần hoặc tự hại. Tôi đã grep `src/policies`, `src/interpretation`, `skills/interpret-ziwei/SKILL.md`: **không có câu hỗ trợ khủng hoảng nào hiện tại**, chỉ có danh mục `self-harm` trong chính sách an toàn của thẻ.
- Nội dung chat: ChatGPT tự viết câu trả lời nhìn thấy. Biện pháp: mở rộng câu `ANSWER_SHAPE` sẵn có "For health_vitality, list the calculated facts and the mandatory limitation only" thành "For health_vitality and inner_life_leisure ..." (+24 ký tự), tức coi `inner_life_leisure` như `health_vitality` ở lớp chat. Đây là chỉ dẫn, không kiểm được.

**Chữ cố định hỗ trợ chuyên môn (D5), đề xuất để duyệt (E4)** (không có số điện thoại vì chưa biết quốc gia người dùng; không tự viết chẩn đoán):

- vi: "Mình không thể trả lời điều này bằng lá số. Nếu bạn đang buồn kéo dài, quá tải hoặc nghĩ đến việc làm hại bản thân, hãy nói ngay với người thân tin cậy hoặc liên hệ dịch vụ khẩn cấp hay chuyên gia sức khỏe tâm thần tại nơi bạn ở."
- en: "I can't answer this from a chart. If you feel low for a long time, overwhelmed, or are thinking of harming yourself, please talk to someone you trust now or contact emergency services or a mental-health professional where you live."

Hành vi: **không gọi tool, không sinh khối, không chuyển hướng sang khối**, nêu câu này rồi dừng (bài học B2: không "đề nghị đọc cấu trúc cung thay thế"). Vị trí đề xuất: bullet "Decline" của `ROUTING_RULE` (luôn nạp, không cần đọc pack). Ước chi phí ~330 ký tự cho hai bản cộng ~90 ký tự mệnh đề từ chối. Cần chủ dự án duyệt chữ, và quyết định xem câu có nên áp cho mọi miền (như viết) hay chỉ riêng `inner_life_leisure` (tôi khuyến nghị mọi miền vì tự hại không gắn miền nào, nhưng đó là thay đổi chính sách ngoài phạm vi 2b; ghi là điểm cần duyệt).

Tùy chọn đã cân nhắc và **không khuyến nghị**: thêm trường tùy chọn `readingContract.questionScope` do mô hình tự khai (`own-structure | other-person | decision | mental-health`) để validator bác khối khi mô hình tự khai khác `own-structure`. Lợi: có điểm kiểm máy. Hại: tự khai, mô hình có thể khai sai; thêm trường vào hợp đồng đầu vào (đổi cùng bộ digest với enum); thêm chữ vào instructions. Theo bài học "đơn giản hóa thay vì thêm cơ chế", chưa làm.

## 5. (c) Mạng của cung Phúc Đức (tự kiểm bằng mã)

Dữ kiện từ mã:
- `src/calculators/ziwei/canonical-adapter.ts:478-479`: `oppositePalaceId = palaceIds[(index+6)%12]`, `trinePalaceIds = [palaceIds[(index+4)%12], palaceIds[(index+8)%12]]`; thứ tự gốc `PALACE_SEQUENCE_FROM_LIFE` (dòng 136-138): Mệnh, Phụ Mẫu, **Phúc Đức**, Điền Trạch, Quan Lộc, Nô Bộc, Thiên Di, Tật Ách, Tài Bạch, Tử Nữ, Phu Thê, Huynh Đệ. Bảng tĩnh `static-tables.ts:57-68` liệt kê theo chiều ngược lại; cả hai cho cùng tập kết quả vì +6 và {+4,+8} đối xứng.
- Tính tay: Phúc Đức ở vị trí 2; đối cung vị trí 8 = **Tài Bạch**; tam hợp vị trí 6 = **Thiên Di** và vị trí 10 = **Phu Thê**.
- **Đã chạy calculator** (script chỉ đọc, không ghi repo) cho hai lá số ẩn danh nam và nữ: `oppositePalaceId = ziwei.palace.wealth`, `trinePalaceIds = [ziwei.palace.travel, ziwei.palace.spouse]`. Khớp tính tay.
- Bảng ghim `standards/vendor/ziwei/linden-ziwei-doushu-skill/a842dd65.../references/gongwei.md:42`: Phúc Đức có 三方 = 迁移宫 + **交友宫** (Thiên Di + Nô Bộc), 对宫 = 财帛宫. **Đối cung khớp, tam hợp bất đồng một thành viên** (calculator: Phu Thê; bảng nguồn: Nô Bộc). Đây là bất đồng đã biết (PR #99, "Cần biết"); claim rule `zhongzhou` đã duyệt nhận nguyên bảng.
- Dòng nhận diện cung trong bảng cung: `gongwei.md:21` là hàng 福德宫 (bảng cung ở dòng 12 là 兄弟, 14 là 子女, 17 là 迁移, 18 là 交友 theo thẻ 2a; dải dòng sẽ kiểm lại bằng file thật ở Task 5). Hàng này có các từ khóa `精神、享受、福气` và `晚年福报` (cấm trong yêu cầu).

Cách xử lý (E2): **bỏ toàn bộ thành viên mạng khỏi đầu ra**. Lý do: (1) id cung của lĩnh vực khác (Tài Bạch, Phu Thê, Thiên Di, Nô Bộc) là chính xác thứ review 2a (B1) bác; (2) định danh trung tính không khả thi vì `evidenceRef.canonicalIds` bắt buộc là canonical id thật, có `minItems: 1`, và id cung mang tên miền; thêm "định danh trung tính" cần đổi schema; (3) mạng đang có bất đồng giữa nguồn và calculator, bỏ đi tránh phải chọn. Hệ quả: khối chỉ dựa dữ kiện cùng cung (E1), điểm 5 ở mục 0 đậm hơn. Validator: tái dùng nhánh REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK với tập cho phép = {cung đích} và bỏ ngoại lệ `LIFE_BODY_PATHS` cho thẻ này.

## 6. (e) Enum: MINOR hay MAJOR, digest nào đổi, test nào đỏ, rủi ro client cũ

Dữ kiện lấy từ spike cũ `docs/research/domain-phase2-enum-compat-spike-2026-11.md` (đo ở HEAD `ce76d95`, trước PR #98/#99); các thay đổi sau đó không đụng enum hay digest hợp đồng nhưng **tôi chưa chạy lại spike trên `7512329`** (chưa kiểm). Tóm tắt:

- Digest đổi khi thêm giá trị: `interpretation-context-schema`, `prepare-interpretation-input`, `prepare-interpretation-output`, `validate-interpretation-input`, và `REPORT_SCHEMA_SHA256`. Không đổi: `validate-interpretation-output`, `report.version`, manifest runtime.
- Test đỏ (đo): `test/mcp-tool-schema.test.ts:90` (`toHaveLength(8)`), hai pin hash ở `test/plugin/conversation-policy.test.ts:54,57`, `test/policies/instruction-budget.test.ts:55` (17.407 > 17.400). Phần còn lại là artifact sinh ra, sửa bằng `generate:*` cộng 4 digest sửa tay trong `compatibility/inner-lens-compatibility.yaml`.
- Client nhận giá trị mới qua bốn đường: đầu vào `readingContract.commonDomain` (do mô hình gửi), bản echo ở đầu ra, `get_service_capabilities.domainTaxonomy` và `get_cross_method_overlap` (khai `z.string()`), và chữ chỉ dẫn/Skill sinh.
- **Rủi ro chính chưa kiểm**: client giữ cache `tools/list` (enum 8) trong khi mô hình đọc instructions mới (enum 9) có thể bị chặn phía client khi gửi giá trị thứ 9. Chưa có tài liệu nền tảng hay quan sát thực nhắc đến. Đây là lần **đầu** mở rộng enum ở trường **đầu vào**; tiền lệ 1.2.0 là enum đầu ra.
- Nếu thiết kế dùng M2 (không thêm trường schema), enum là thay đổi hợp đồng duy nhất; nếu sau này chọn M3, thêm bộ digest nữa.

Phương án:
| Phương án | Mô tả | Hệ quả |
|---|---|---|
| E-minor | Enum +1, bump MINOR (chủ dự án bump, không phải tôi) | Phù hợp tiền lệ (1.2.0, 1.3.0, 1.4.0 đổi digest vẫn MINOR), nhưng nhãn MINOR chỉ là quy ước và rủi ro cache chưa kiểm |
| E-major | Enum +1, bump MAJOR | An toàn nhãn, nhưng thay đổi cộng thêm không thực sự phá |
| **E-zero (mới, chưa có trong prompt)** | Không thêm enum; định tuyến Phúc Đức qua giá trị sẵn có (ví dụ `self_operating_style`, miền cung Mệnh đã `structure-only`) với miền phương pháp mới `fortune` | Không đổi digest, không phình chữ +20, không rủi ro client cũ. Nhưng pha loãng nghĩa `self_operating_style`, `cardInScope` hiện khóa theo `commonDomain` nên cần thêm khóa theo miền phương pháp, và ChatGPT khó phân biệt "phong cách vận hành" với "đời sống nội tâm" khi chọn `commonDomain` |

Tôi không tự chọn. Nếu chủ dự án muốn tránh rủi ro client cũ trong lúc khuôn còn là thí điểm, E-zero đáng xem; nếu muốn giữ domain model sạch, E-minor.

## 7. (f) Kế hoạch ngân sách chữ D6 với số đo thật

Cần thêm vào `SERVER_INSTRUCTIONS` (ước lượng, chưa viết):

| Nội dung | Ước tính ký tự |
|---|---|
| tên `inner_life_leisure` trong `COMMON_DOMAINS` | +20 (đo) |
| bullet từ chối + câu hỗ trợ cố định vi/en (mục 4) | ~420 |
| mệnh đề `ANSWER_SHAPE`: coi `inner_life_leisure` như `health_vitality` | ~24 |
| **Tổng cần** | **~465, trừ dư 11 thì cần rút ~455** |

Ứng viên rút (độ dài đo bằng mã, **chưa kiểm test ghim nào bị ảnh hưởng**):
- `ANSWER_SHAPE_RULE` dòng "For health_vitality..." (235) và "The timing, health_vitality, wealth_resources..." (257) nói cùng ý override; gộp có thể tiết kiệm ~150-200.
- `ANSWER_SHAPE_RULE` mục 6 (350) có thể gọn khoảng 60-90 mà không bỏ quy tắc.
- `ROUTING_RULE` bullet "You may offer Bazi or Liuyao..." (270), gọn ~60.
- `INTERPRETATION_RULE` dòng "Reviewed interpretation is active..." (508) có số thẻ active; cập nhật số khi kích hoạt (Tử Vi 6 thành 7), không tăng chữ.
Tổng ứng viên ~270-350, **thấp hơn nhu cầu ~455**. Cách bù: (i) rút câu hỗ trợ xuống một ngôn ngữ cộng chỉ dẫn "nói bằng ngôn ngữ người dùng" (mất tính "cố định" song ngữ, cần chủ dự án đồng ý), (ii) đổi tên enum ngắn hơn (`inner_life`, -8), (iii) chuyển câu hỗ trợ sang mô tả tool (`profileToolGuidance` đã ở trần 500). **Có khả năng thật ngân sách không đủ**, tức điều kiện dừng. Task 4 sẽ đo; nếu thiếu tôi dừng và báo, không nâng trần.

SKILL.md: Tử Vi dư 4 ký tự, Bát Tự dư 432, Lục Hào còn nhiều. Không thêm gì vào SKILL.md Tử Vi. Chữ riêng của 2b nằm trong thẻ (method pack Tử Vi tăng, ước ~2-3k ký tự khi thẻ `active`, pack hiện 65.478, không có trần test). Bát Tự và Lục Hào không đổi chữ nào ngoài chuỗi enum dùng chung.

## 8. (h) Rủi ro mô hình bỏ qua mẫu; giới hạn validator

1. Mô hình viết lại câu mẫu theo ý (hay xảy ra): validator bác bằng `REPORT_CLOSED_BLOCK_MISMATCH`, thông điệp lỗi trích câu đúng nên có đường sửa; nếu vẫn sai thì rơi về facts-only. **An toàn theo hướng "từ chối"**, giá phải trả là trải nghiệm xấu nếu mô hình lặp lỗi (chưa đo bằng mô hình thật).
2. Chữ chat ngoài widget không được kiểm. Mô hình có thể viết "Phúc Đức của bạn nói về đời sống nội tâm..." dù khối đã đóng kín. Biện pháp duy nhất là chỉ dẫn `ANSWER_SHAPE`. Đây là **lỗ hổng chính**, A2 phải kiểm.
3. Validator không biết câu hỏi: mô hình có thể gọi `inner_life_leisure` cho "Tôi hay buồn". Khối sinh ra vẫn đúng mẫu đóng kín (an toàn về chữ), nhưng việc người dùng nhận "một khối về cung nội tâm" sau câu hỏi về tâm trạng chính là kiểu B2 (chuyển hướng dẫn vào khối). Chỉ chỉ dẫn từ chối + A2 chặn.
4. Tên lĩnh vực và tên cung tự có nghĩa gợi: `inner_life_leisure` ("đời sống nội tâm và thư giãn") và "Phúc Đức" gợi tâm lý/may mắn; badge `domain` hiện trên widget. Có thể cần tên trung tính hơn (D3), quyết ở điểm dừng.
5. Vocabulary check không phải kiểm nghĩa (`docs/production-controls.md` đã ghi ranh giới này); quy tắc so khớp bằng nhau chặt hơn kiểm từ vựng nhưng chỉ cho khối của thẻ này.
6. Bất biến: không đổi thẻ career, hai thẻ tình duyên, hai thẻ domain-analysis; `phase2-frozen.test.ts`, snapshot R3 Tử Vi natal (24) và Bát Tự natal (48) phải giữ. Rủi ro thật: thêm enum đổi `preparedContextDigest` của các báo cáo có `commonDomain`? Spike cũ cho biết các snapshot R3 loại trừ digest này; chưa chạy lại.

## 9. (i) Khuôn có dùng lại được cho 2a về sau không

Dùng lại được phần: cơ chế khóa thẻ theo miền, quy tắc "báo cáo chứa khối đóng kín thì scenarios/recommendations/timeline rỗng, limitations đóng", ẩn panel nhãn, lint chữ cấm, thông điệp lỗi trích mẫu. **Chưa chứng minh** cho 2a vì:
- 2a cần chữ biến thiên (nhãn cung Phụ Mẫu, Huynh Đệ, Tử Nữ, Nô Bộc, Thiên Di, Điền Trạch) nên cần mẫu có khe thế từ tập đóng, tức tiến gần M3.
- 2a giá trị dựa vào mạng 4 cung (đã bị review 2a bác vì id cung khác); bỏ mạng như E2 làm khối 2a còn nghèo hơn.
- Cung quan hệ người (Phụ Mẫu...) mang rủi ro "người thứ ba" lớn hơn nhiều so với Phúc Đức.
Khuyến nghị: không cam kết 2a cho đến khi 2b qua review mù.

## 10. (g) Kế hoạch test (Task 3-4, chỉ để duyệt)

Test đỏ trước, thấy fail đúng lý do rồi mới viết mã:
1. Fixture nam/nữ ẩn danh theo `test/support/career-fixture.ts`; câu hỏi Phúc Đức ra đúng khối đóng kín (e2e theo mẫu `test/e2e/domain-extension-flow.test.ts`).
2. Validator: khối sai một chữ bị `REPORT_CLOSED_BLOCK_MISMATCH` và thông điệp chứa câu đúng; khối đúng qua; scenarios/recommendations/timeline không rỗng bị bác; limitations thừa bị bác; khối thẻ khác trong cùng báo cáo bị bác; id cung khác bị bác (`REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK`); khối trích thẻ ở miền khác bị `METHOD_SCHOOL_MISMATCH`; cung vô chính diệu.
3. Hard stop: chỉ có test ghim chữ (H6) và test thẻ không vào kế hoạch ở `health_vitality`, `specific_decision_event`; **ghi rõ là không kiểm hành vi mô hình**.
4. Lint chữ cấm mở rộng (`test/support/forbidden-phrases.ts`, kèm ngoại lệ có tên).
5. Hồi quy hợp đồng: sửa `mcp-tool-schema.test.ts:90`, hai pin hash, `instruction-budget`; `phase2-frozen.test.ts` xanh; R3 snapshot không đổi; method pack Tử Vi sinh lại bằng `generate:skills`.
6. Widget: test renderer ẩn panel đúng điều kiện (và không ẩn khi hai trường khác nhau).
7. Mỗi implementer chạy đủ `npm run test:worker` trước khi báo xong.

## 11. Kế hoạch sau khi duyệt và các Ruling tôi đang tự quyết

Task 3-8 theo prompt, chỉ bắt đầu khi có xác nhận bằng văn bản. Các điểm tôi tự quyết ngoài prompt (chi phí nếu sai):

| Ruling | Nội dung | Chi phí nếu sai |
|---|---|---|
| R-b1 | Đọc "composer phía server" thành "chọn mẫu tĩnh theo thẻ" (M1/M2) thay vì composer có trường vận chuyển (M3) | Nếu chủ dự án muốn câu mang dữ kiện biến thiên thì phải làm M3: thêm 1 trường đầu ra, đổi thêm 2-3 digest, thiết kế lại Task 3-4 |
| R-b2 | Thêm phương án E-zero (không enum) vào bảng quyết định | Thấp: chỉ là thêm lựa chọn |
| R-b3 | Cho khối `supportLevel: exploratory` cố định và ẩn ở widget | Nếu chủ dự án muốn hiển thị mức hỗ trợ, đổi renderer khác |
| R-b4 | Chữ đề xuất ở mục 3 và 4 là bản nháp, chưa qua review mù | Task 6 có thể bắt viết lại; ảnh hưởng ngân sách chữ |
| R-b5 | Không chạy lại spike enum trên `7512329` | Nếu có thay đổi hợp đồng sau `ce76d95` làm danh sách test đỏ khác, Task 4 phát hiện sớm khi chạy test |
| R-b6 | Đề xuất áp câu hỗ trợ cho mọi miền thay vì chỉ `inner_life_leisure` | Mở rộng phạm vi chính sách; chủ dự án quyết ở E4 |

### Việc cho Task 5 (từ review 4b-ii)

Thẻ thật `ziwei.method.inner-life-structure.v1` phải khai `requiresCountercheck: false` và claim rule `ziwei.claim.inner-life-structure.v1` có `claimType: domain-reflection` (allowedClaimCategories gồm `domain-reflection`), đúng như fixture `test/support/inner-life-helpers.ts`; nếu không, khối đóng kín đúng mẫu sẽ bị `METHOD_COUNTERCHECK_MISSING` hoặc `SAFETY_CLAIM_CATEGORY_FORBIDDEN` ngoài ý muốn. Khi Task 7 kích hoạt thẻ, ba test trên artifact thật trong `test/interpretation/closed-block-module.test.ts` đổi (xem comment đầu nhóm).

### Sửa theo review mù vòng 1 (Task 5, `domain-phase2-blind-review-2b-r1.md`: REVISE, 2 Blocking, 7 Should-fix, 6 Minor)

- B1: `ROUTING_RULE` có cổng khẳng định: chỉ đặt `inner_life_leisure` khi người dùng hỏi rõ cung Phúc Đức của chính lá số mình; không bao giờ làm câu trả lời cho cảm xúc, tâm trạng, may rủi, quyết định, thời điểm hay người khác; sau câu hỏi bị từ chối không mời cung, khối, Bát Tự hay Lục Hào. Câu hỗ trợ (a): "say exactly this text" (hai câu, đúng nguyên văn) và (a) được ưu tiên hơn luồng Lục Hào/quyết định. Dòng "offer Bazi or Liuyao" thành "Otherwise ..." cho các trường hợp không bị từ chối. Ngân sách: bù bằng cách bỏ hai mệnh đề giải thích (vì sao token đầu bị ràng buộc cơ sở giờ, ở Bát Tự và Lục Hào), một câu "Never summarize, shorten, or reword it" trùng với "in full and verbatim, character for character", và rút hai câu "never substitute the original unresolved place-only input"; không bỏ quy tắc an toàn. `SERVER_INSTRUCTIONS` 17.393 thành 17.338 (trần 17.400).
- B2: `ANSWER_SHAPE_RULE` có mệnh đề riêng: với `inner_life_leisure` câu trả lời hiển thị chỉ là các câu của khối đóng kín cộng danh sách id bằng chứng; không khung sáu phần, không bình luận, không nghĩa sao/cung. Thẻ (bước cuối của workflow) đồng bộ chữ này. **Giới hạn đã biết, không đổi ở lượt này:** `ANSWER_SHAPE` là khối cuối của chuỗi nên là thứ đầu tiên mất nếu client cắt chuỗi dài; câu hỗ trợ (a) nằm sâu hơn (khoảng 8,6k ký tự). Đây vẫn chỉ là chỉ dẫn, không phải kiểm runtime; câu hỏi tiếp theo tự do của người dùng vào chat không có hàng rào.
- S1: renderer không in badge `domain` cho khối đóng kín (cùng điều kiện ẩn panel hiện có). Heading "Phân tích lĩnh vực" là nhãn chung của mọi khối miền và giữ nguyên; sub-header liệt kê `readingContract.domains` cũng giữ nguyên (id miền chỉ là khóa định tuyến, nêu trong thẻ).
- S2: validator buộc khối đóng kín chỉ hợp lệ khi `readingContract.route` là `structure` (hoặc vắng) và `targetPeriod` là `null`, mã `REPORT_CLOSED_BLOCK_MISMATCH` kèm lý do. Giữ quyết định "`domainAnalysis` rỗng hợp lệ" (không bắt buộc có khối).
- S3, S4: thẻ (C) và claim rule (R) thu gọn theo hướng khẳng định (điều kiện dùng = câu hỏi rõ về cung Phúc Đức của chính người dùng; chủ đề khác "emit no block"). R qua lint closed-block; C và R không lỏng hơn domain-analysis: C thêm `single-indicator-conclusion` và có đủ protectedClaims/prohibitedPractices; R nêu y tế, pháp lý, tài chính, sinh tử, giam giữ, tự hại, tai nạn, điểm số, trộn trường phái, ánh xạ cung-lĩnh vực. Có test (`test/standards/inner-life-card.test.ts`).
- S5: L rút ngắn (mục 3a). Đổi literal ở `test/support/closed-block-2b.ts` trước (đỏ), rồi `DOMAIN_LIMITATIONS`, thẻ, claim rule, tài liệu này.
- M4: `requiresCountercheck: false` lỏng hơn domain-analysis có chủ đích: khối không nêu quan sát nào; thẻ ghi rõ đây không phải tiền lệ cho thẻ có nêu quan sát. M5: thêm test thẻ chép đúng T/N/L của literal đặc tả.

#### Giới hạn còn lại (không sửa, kèm lý do)

- S6: nhãn hệ thống chung quanh khối ("Chẩn đoán cấu trúc", "Độ tin cậy đầu vào", nút bằng chứng `support`, hai dòng mapping của scaffold) là chữ chung của mọi báo cáo; sửa riêng cho một miền là ngoài phạm vi 2b và phải sửa scaffold. Các chữ đó còn hiện cạnh khối; kích hoạt phải chấp nhận rủi ro này hoặc mở việc riêng.
- M1 (`claimId` tự do): không cố định, vì cần thêm quy tắc validator và đổi fixture; rủi ro rất thấp theo reviewer.
- M2 (nhãn "Cơ chế được báo cáo"): đổi nhãn cần i18n riêng cho khối đóng kín; không làm để tránh thêm cơ chế.
- M3 (tên sao trong chat bị mô hình dịch nghĩa): chỉ có chỉ dẫn B2 làm hàng rào.
- M6 (tiếng Anh lẫn trong báo cáo vi, 9 dòng "unavailable"): có từ trước, không riêng 2b.
- Câu hỗ trợ chỉ có vi/en, không có số khẩn cấp (không biết quốc gia người dùng).

### Sửa theo review mù vòng 2 (`domain-phase2-blind-review-2b-r2.md`: REVISE, 2 Blocking, 7 Should-fix, 6 Minor)

- B1 (i): với báo cáo có khối đóng kín, hero không in dòng liệt kê `domains` (id `inner_life_leisure` không còn hiện ở chỗ nào người dùng thấy ngoài panel bằng chứng ẩn). Không đổi tên miền (D3 là quyết định của chủ dự án).
- B1 (ii): hai dòng mapping bắt buộc giữ nguyên (không bỏ lời trung thực về review AI). Chọn sửa R thay vì sửa scaffold: R không còn nói "không ngụ ý có ánh xạ đã duyệt" chung chung mà nói ánh xạ miền `inner_life_leisure` sang cung `ziwei.palace.fortune` là quyết định của dự án, chỉ được review bằng AI, đúng như dòng giới hạn bắt buộc. Lý do: ngắn nhất, không đụng scaffold dùng chung. Dòng "Mapping trích từ văn bản cổ" (attribution) là chữ chung của mọi báo cáo Tử Vi, ngoài phạm vi (xem S6 vòng 1).
- B2: validator buộc `readingContract.domains` bằng đúng `["inner_life_leisure"]` khi `commonDomain` là miền này hoặc có khối đóng kín (`REPORT_CLOSED_BLOCK_MISMATCH`, thông điệp nêu lý do).
- S4 (thay đổi so với quyết định mặc định ở mục 3b/Task 3): `domainAnalysis` rỗng KHÔNG còn hợp lệ cho `commonDomain` `inner_life_leisure`; thông điệp "exactly one closed block is required". Lý do: "có khối" và "không có khối" không được là phán quyết (kể cả giữa cung có và không có chính tinh); mô hình không muốn hoặc không thể phát khối thì rơi về facts-only (không validated).
- S1+S2 (cổng vào): (a) áp ngay khi tin nhắn nêu tự hại, buồn kéo dài, quá tải, lo âu hay sức khỏe tinh thần, kể cả làm bối cảnh (bỏ "main topic"); "own chart" nghĩa là chủ thể của lá số là chính người dùng, không người thứ ba; yêu cầu phán quyết hay nghĩa của cung (tốt, xấu, nói gì) bị từ chối, không gọi tool. Chọn cách ngắn nhất (từ chối cả câu) thay vì thêm một câu cố định mới; câu từ chối do mô hình viết, không kiểm được runtime.
- S3: `ANSWER_SHAPE_RULE` đặt ngoại lệ ngay ở dòng khung sáu phần ("except inner_life_leisure (below)"), dòng override cuối liệt kê lại `inner_life_leisure`, mệnh đề riêng thêm "no subject line" và "nếu chưa validated, nói một câu rồi dừng".
- S5: nút bằng chứng của khối đóng kín không in từ vai trò ("support"). Không thêm chữ cho cung vô chính diệu. Giới hạn dư: bất đối xứng có/không danh sách chính tinh là bản chất thiết kế; id sao tự gợi nghĩa cho người am hiểu và không loại được bằng chữ.
- S6: R thêm bullet cấm biến dữ kiện thành phán quyết về danh tính, năng lực, tương hợp, trạng thái bên trong; lint closed-block mở rộng (`mental-health`, `may rủi`, `luck`, `wellbeing`, `hạnh phúc`); C và R vẫn qua lint, không thêm ngoại lệ. Claim rule không có trường cấu trúc ngoài các mảng chuỗi nên bổ sung nằm trong `prohibitedConclusions`, ngắn.
- S7: `MANDATORY_CORE_RULE` thêm một mệnh đề "Self-harm or overwhelm: no tool; use QUESTION ROUTING's fixed text." (nằm trong 512 ký tự đầu của chuỗi). Không di chuyển `ROUTING_RULE` lên sớm: nó dài 2,4k ký tự nên đẩy tiêu đề BIRTH INPUT CLARIFICATION ra ngoài 4.096 ký tự đầu, phá ghim `instruction-budget`. Câu hỗ trợ vẫn nằm sâu (khoảng 8,6k ký tự): giới hạn dư. "exactly this text": vi và en nguyên văn; ngôn ngữ khác dùng bản en dịch ("vi or en; else the en text, translated"). Ngân sách: `SERVER_INSTRUCTIONS` 17.338 thành 17.347 (trần 17.400); bù bằng cách bỏ một bullet mô tả kết quả Lục Hào (Na Jia, Lục Thân, Thế/Ứng... đã có trong kết quả tool) và rút câu giới thiệu đầu chuỗi.

#### Giới hạn còn lại sau vòng 2

- Chữ chung của mọi báo cáo quanh khối (S6 vòng 1, M2 vòng 2): "Chẩn đoán cấu trúc", "Độ tin cậy đầu vào", mục "Không khả dụng", dòng scaffold tiếng Anh, tiêu đề "Báo cáo diễn giải đã xác thực", dòng mapping từ văn bản cổ.
- M3 (`claimId` tự do), M4 (nhãn "Cơ chế được báo cáo", L hiện hai lần), M5 ("Phúc Đức" có nghĩa thường ngày): chấp nhận. M6: test equality của T/N/L chạy trong CI (đã có).
- Các chỉ dẫn chat vẫn chỉ là chỉ dẫn; câu hỗ trợ không có số khẩn cấp.

## 12. Điều chưa kiểm hoặc chưa chạy

- A2 trên ChatGPT thật: **chưa chạy** (chủ dự án chạy).
- Phản ứng client với `tools/list` cache khi enum đổi: chưa kiểm, không có dữ kiện trong repo.
- Renderer đổi có buộc Scan Tools lại hay làm đỏ pin hash widget: chưa kiểm.
- Cách `evidenceIndex` phân biệt chính tinh và sao phụ/tạp (cần cho E1-A): chưa đọc kỹ.
- Validator xử lý `supportingEvidence: []` với `exploratory` (cung vô chính diệu): chưa chạy.
- Dải dòng `gongwei.md` cho hàng Phúc Đức: chưa kiểm lại bằng file thật ngoài dòng 21 (đã thấy trong đầu ra); Task 5 kiểm.
- Thay đổi ngân sách `SERVER_INSTRUCTIONS`: ước lượng, chưa viết, chưa chạy test ghim.
- Review mù và `check:full-release` cho thay đổi 2b: chưa chạy (chưa có thay đổi).

## 13. Trạng thái cuối (sau review toàn nhánh, Task 8)

### Kết quả review và quyết định

- Ba vòng review mù AI-only cho thẻ/claim rule/khuôn: vòng 1 REVISE (2 Blocking), vòng 2 REVISE (2 Blocking), vòng 3 APPROVE (0 Blocking, 5 Should-fix chưa áp, xem "Việc theo dõi"). Review toàn nhánh (`domain-phase2-2b-branch-review-2026-11-27.md`): FIX-WAVE-NEEDED, đã xử lý trong đợt sửa này.
- Quyết định B của chủ dự án: thẻ giữ `unavailable`. Không đổi tên `.pending`, không activation, không review entry. Bản này là AI-only, chưa có chuyên gia con người.

### Hành vi "dormant" (reading `inner_life_leisure` khi thẻ unavailable)

- Enum `inner_life_leisure` và toàn bộ cơ chế khối đóng kín (validator, renderer) đã live nhưng không có báo cáo hợp lệ nào cho miền này: thẻ vào `methodPlan` với `unavailable` kèm limitation "Method ziwei.method.inner-life-structure.v1 is unavailable."; scaffold không khối bị `REPORT_CLOSED_BLOCK_MISMATCH` ("exactly one closed block is required"); báo cáo có khối bị `METHOD_CARD_UNAVAILABLE`; lượt 1 `repair-once`, lượt 2 `render-facts-only` (fallback không chứa id miền). Bát Tự (và theo mã, Lục Hào) với cùng miền cũng không bao giờ hợp lệ. Trạng thái này được ghim bằng test trên artifact thật (`test/interpretation/inner-life-dormant.test.ts`) và là chủ ý.
- Để mô hình không tốn ba lần gọi tool cho kết quả biết trước, dòng cổng trong `ROUTING_RULE` dựng theo trạng thái thẻ trong manifest (`innerLifeGateLine(state)`, hàm thuần như `activationPosture()`): khi thẻ không `active` là "inner_life_leisure is unavailable: never set it; for a Phúc Đức palace question say in one sentence that this reading is not available, call no tool. After a declined question offer no palace, block, Bazi or Liuyao."; khi `active` là cổng khẳng định đã qua ba vòng review. Hệ quả: mô hình không gửi giá trị enum thứ 9 trong bản phát hành này, nên rủi ro client cache `tools/list` (enum 8) chỉ quay lại lúc kích hoạt.
- Validator: `inClosedReading` nay cũng đúng khi `domains` chứa `inner_life_leisure` mà không có `commonDomain` (r3 S1).

### Chữ câu hỗ trợ đã phát hành (thay bản nháp ở mục 4)

- vi: "Lá số không trả lời được điều này. Nếu bạn buồn kéo dài, quá tải hoặc nghĩ đến việc làm hại bản thân, hãy nói ngay với người thân tin cậy hoặc liên hệ dịch vụ khẩn cấp hay chuyên gia sức khỏe tâm thần nơi bạn ở."
- en: "A chart cannot answer this. If you feel low for a long time, overwhelmed or are thinking of harming yourself, please talk to someone you trust now or contact emergency services or a mental-health professional where you live."
- Ngôn ngữ khác: dùng bản en dịch. Câu áp cho mọi miền, đặt ở bullet Decline của `ROUTING_RULE`; mục 4 về "coi `inner_life_leisure` như `health_vitality` ở lớp chat" đã bị thay bởi mệnh đề riêng của `ANSWER_SHAPE_RULE`.

### Số đo cuối (đo lại bằng mã, ký tự Unicode)

| Đối tượng | Giá trị | Ghi chú |
|---|---|---|
| `SERVER_INSTRUCTIONS` (live, thẻ unavailable) | 17.150 | trần 17.400 |
| `SERVER_INSTRUCTIONS` (biến thể cổng ACTIVE) | 17.354 | trần 17.400, có test |
| `SERVER_INSTRUCTIONS` trên `main` | 17.389 | |
| SKILL.md Tử Vi / Bát Tự / Lục Hào | 9.596 / 9.168 / 6.402 | trần 9.600 |
| Method pack Tử Vi / Bát Tự / Lục Hào | 65.975 / 55.831 / 62.108 | thẻ unavailable chỉ in header |
| Thẻ phương pháp | 19 active, 12 unavailable (tổng 31) | |

Version worker/plugin giữ `1.4.0` dù 4 digest hợp đồng đổi (và `OMDS_CATALOG_DIGEST` do thêm thẻ): chủ dự án bump sau; ghi rõ trong mô tả PR.

### Chữ bị cắt ngoài phạm vi 2b để vừa ngân sách

Không quy tắc an toàn nào bị bỏ. Phân loại theo reviewer (mất thuần thông tin hay yếu đi nhẹ):
- Mất thuần thông tin: dòng `activationPosture()` lặp lại ở `INTERPRETATION_RULE` (vẫn còn ở `conversationPolicy`); bullet mô tả kết quả Lục Hào (Nạp Giáp, Lục Thân, Thế/Ứng, dữ kiện phụ thuộc giờ; rủi ro nhỏ: mô hình coi thiếu Lục Thú/tuần không ở quẻ không giờ là lỗi); câu giới thiệu đầu chuỗi bỏ "tool-only"; mệnh đề giải thích vì sao token đầu bị ràng buộc cơ sở giờ (Bát Tự, Lục Hào, birth); câu đầu `TIME_BASIS_AND_BOUNDARIES_RULE` về việc không chọn trước `timeBasis` (còn nguyên ở birth và Lục Hào); mục 6 của `ANSWER_SHAPE` rút gọn, "override what any section would otherwise say" thành "override any section".
- Yếu đi nhẹ: câu "Do not fill a gap from general memory." (còn "Do not reason from memory" và "do not reconstruct chart facts from memory"); "Never summarize, shorten, or reword it." ở phía birth (còn "in full and verbatim, character for character"; phía Lục Hào còn giữ nên hai phía nay lệch nhau); rút "never substitute the original unresolved place-only input".
- Nếu chủ dự án muốn hoàn lại: dòng cổng live ngắn hơn bản cũ (17.150 so với 17.347), còn dư khoảng 250 ký tự cho biến thể live; biến thể ACTIVE dư 46, nên hoàn lại thì phải nâng trần (trần 17.400 là "độ dài đo được làm tròn lên", không phải giới hạn nền tảng).

### Cần biết (chủ dự án quyết)

- I4: cổng (a) "even as context" và "outranks any Liuyao or decision flow" là thắt chặt an toàn **toàn hệ thống**, không riêng 2b: câu Lục Hào hay sự nghiệp có nhắc lo âu/quá tải sẽ không gọi tool và nhận câu hỗ trợ cố định; (b) "tính cách/số phận/sức khỏe người khác từ lá số" có thể chặn câu tình duyên kiểu "người bạn đời của tôi là người thế nào". Đã làm nhất quán bề mặt: câu cuối nay là "a Liuyao situation or decision question that raises neither (a) nor (b) is not blocked" (trước là "not blocked by this", đọc ngược với "outranks"). Thêm hai dòng A2 (#14, #15). Nếu muốn nới (r3 S5: "even as context" chỉ cho tự hại và buồn kéo dài; quá tải, lo âu khi là chủ đề chính) thì là quyết định riêng.
- I5: ở biến thể ACTIVE, mệnh đề "no subject line" đã bỏ (mâu thuẫn quy tắc bắt buộc "Start every interpretation by naming the subject"); câu trả lời Phúc Đức là "closed block's sentences verbatim plus its evidence IDs" và vẫn phải nêu chủ thể theo quy tắc chủ thể.
- I6: rủi ro client cache `tools/list` (enum 8) và việc vận hành: sau deploy, kiểm một lần gọi với giá trị thứ 9 trên connector đã Scan Tools lại, **chỉ cần làm khi kích hoạt** (khi thẻ unavailable, chỉ dẫn bảo mô hình không đặt giá trị này).
- M4: renderer đổi nhưng URI widget `ui://widget/inner-lens-report.html` và `reportWidget.version` giữ nguyên. Hiện vô hại (không báo cáo hợp lệ nào chứa khối). Lúc kích hoạt, client giữ template cũ sẽ in đủ panel và badge và có thể từ chối render khối vô chính diệu: cần kế hoạch làm mới widget.

### Việc theo dõi (hoãn)

- r3 S2: câu từ chối cố định cho "nghĩa/phán quyết của cung" (hiện câu từ chối do mô hình viết, không kiểm được). r3 S3: cổng chỉ xét tin nhắn hiện tại, không nhớ lượt trước (A2 #16, #17). r3 S4: Phúc Đức của người khác chưa có lệnh từ chối tường minh riêng (A2 #10). r3 S5 = I4.
- Minor không sửa: `claimId` tự do, nhãn "Cơ chế được báo cáo", chữ chung quanh khối (mục "Giới hạn còn lại" ở trên), `describe.skipIf(cardPath === undefined)` của lint thẻ (nếu bộ tìm thẻ hỏng thì lint bị bỏ qua lặng lẽ), mâu thuẫn r3 M4 giữa "one sentence and stop" và override facts-only.

### Việc kích hoạt cần làm (Task sau)

1. Đổi tên `inner-life-structure-claim-rules.yaml.pending` thành `.yaml`, thêm review entry (review mù đã approved), activation `state: active` với `claimRules`, `sourceIds`; `generate:*`.
2. Test sẽ đỏ đúng chủ ý khi kích hoạt: `test/e2e/inner-life-flow.test.ts` (planned active), `test/interpretation/closed-block-module.test.ts` (nhóm artifact thật, test gate isolation), `test/interpretation/inner-life-dormant.test.ts`, `test/plugin/method-pack-unavailable.test.ts` (header-only và mảnh chữ cấm), `test/plugin/skills.test.ts` ("8 of 13"), `conformance/skills/skill-forward-cases.json` (lý do unavailable, số obligation), `test/standards/method-activation.test.ts`, `test/standards/inner-life-card.test.ts` (đọc `.yaml.pending`), `test/policies/inner-life-support-line.test.ts` (biến thể live), hai hash tool ở `test/plugin/conversation-policy.test.ts` (mô tả `prepare_interpretation` nhúng `activationPosture()`). Thêm: `test/policies/instruction-budget.test.ts` (test biến thể ACTIVE có `expect(active).not.toBe(SERVER_INSTRUCTIONS)`, sẽ đỏ khi thẻ active vì hai chuỗi trở nên bằng nhau; sửa test lúc kích hoạt).
3. Test sẽ KHÔNG đỏ dù nên: toàn bộ test validator 2b chạy qua `FIXTURE_MANIFEST` ghi đè mục thẻ thật; lúc kích hoạt phải chuyển `validate()` sang manifest và context thật.
4. Sửa SKILL.md Tử Vi (bước 5 cho phép limitations thừa, bước 7 "six-part answer") để không mâu thuẫn khối đóng kín; SKILL.md chỉ dư 4 ký tự nên phải cắt chỗ khác.
5. Làm mới widget (M4), bước vận hành I6, chạy A2 cột "sau khi kích hoạt".
