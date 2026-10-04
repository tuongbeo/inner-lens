# Thiết kế: lớp lưu niên (annual) của Ziwei — oracle trước (C), rồi tứ hóa lưu niên (B)

- **Ngày:** 2026-10-04
- **Trạng thái:** Phase C (oracle) đã được triển khai trên nhánh claude/inner-lens-analysis-conditions-dvkvza (PR 54); Phase B (card, runtime) chưa bắt đầu.
- **Quyết định của chủ dự án (phiên 2026-10-04):** "Chọn triển khai C rồi đến B". Tôi hiểu đây là (1) mở rộng oracle trước, (2) sau đó mở layer `annual` của `ziwei.temporal` gồm cả tứ hóa lưu niên ở dạng dữ kiện tính toán, và (3) duyệt thay đổi release policy tương ứng, cùng cách như P3-lite (xác nhận bằng lời, không có văn bản ký trong repository). Nếu hiểu sai một trong ba điểm, cần sửa trước khi lập kế hoạch.
- **Liên quan:** `docs/superpowers/specs/2026-10-03-ziwei-long-cycle-p3-lite-design.md` (mẫu và hạ tầng được dùng lại), `docs/reviews/claim-rule-source-fidelity-audit-2026-10-03.md`.

## 1. Mục tiêu và ranh giới

**Làm được sau thay đổi này:** khi người dùng hỏi về một năm cụ thể của lá số Ziwei Trung Châu, báo cáo có thể nêu **năm âm lịch** (cửa sổ `[Tết, Tết kế tiếp)` do calculator tính), **cung lưu niên** (`palaceId`), và **tứ hóa của can năm đó** ở dạng bốn bộ (sao, hóa, cung chứa sao). Chỉ là dữ kiện; không có diễn giải.

**Không làm (giữ nguyên unavailable):** `monthly`, `daily`, mọi layer của Bazi và Liuyao; cộng hưởng/chồng tứ hóa với sinh niên và đại hạn ("双禄/双忌", "三合共振"); gán nhãn tốt/xấu cho hóa (hóa kỵ là một canonical ID, không phải "xấu"); chủ đề năm; dự đoán sự kiện; mốc ngày trong năm; điểm số; quan hệ lưu niên–bản mệnh (so sánh hay đối chiếu giữa lưu niên và bản mệnh; xem lưu ý ở mục 2.5 và 4.3 về `relationFacts` kiểu sở hữu hóa, vốn là dữ kiện được dùng, không phải quan hệ bị loại); tiểu hạn (小限, tính theo tuổi, khác lưu niên).

## 2. Phát hiện từ khảo sát

1. **Nguồn không có công thức lưu niên.** Trong nguồn Linden (owner-attested), "流年" chỉ xuất hiện ở phần luận giải: `sihua.md#L173-L210` (chồng tứ hóa), `gongwei.md#L122-L139` (chồng cung), `zhengyan.md`. Tất cả đã bị loại hoặc quarantine. Không có đoạn nguồn nào định nghĩa cung lưu niên (cung ở địa chi của năm) hay ranh giới năm. Mọi giá trị lưu niên chỉ dựa vào calculator và oracle, **yếu hơn đại hạn**, vốn còn có `gongwei.md#L143-L153` (chiều) và `SKILL.md#L192-L205` (định vị).
2. **Bảng tứ hóa theo can của nguồn mâu thuẫn với calculator và oracle ở can Canh.** Bảng ở `sihua.md#L30-L43` ghi Canh: Thái Dương lộc, Vũ Khúc quyền, **Thiên Đồng khoa, Thiên Tướng kỵ**. Calculator (`iztro`) và oracle viết độc lập (`SIHUA_TABLE` trong `scripts/oracles/extract-ziwei-temporal.py`) cùng cho Canh: Thái Dương lộc, Vũ Khúc quyền, **Thái Âm khoa, Thiên Đồng kỵ**. Chín can còn lại khớp. Đây là bất đồng về nguồn, chưa chắc là lỗi của nguồn (có biến thể giữa các trường phái). Hệ quả: **không dùng bảng của nguồn làm cơ sở**; tứ hóa lưu niên dựa vào calculator và oracle, và bất đồng này phải được công bố trong normalization register và trong review. Thêm nữa, toàn bộ `sihua.md#L1-L445` đang là `separate-school` (deferred), nên cũng không thể trích dẫn nó như method authority nếu không tách dòng register.
3. **Oracle hiện mỏng cho annual.** Chỉ 4 ca, một lá số (1991, nam), một năm (2026), quanh ranh giới Tết. Dữ kiện được kiểm: `annualLifePalaceId`, `annualTransformations`, `targetLunarYear`, `targetYearGanzhi`. **Oracle không ghi cửa sổ năm (hai instant Tết)**, trong khi cửa sổ là giá trị mà cổng `TEMPORAL_WINDOW_MISMATCH` buộc báo cáo phải lặp lại nguyên văn. Oracle cũng phủ một lá số, nên hai công thức (cung lưu niên theo địa chi, hóa theo can) mới chỉ được kiểm trên một cặp (can, chi).
4. **Calculator đã tính sẵn layer annual**, neo theo năm âm lịch được gọi tên (`target.start = "2026"` là năm âm lịch 2026). Với annual, mục tiêu của hợp đồng đọc chính là năm đó, nên không cần cầu nối như đại hạn.
5. **Hình dạng thật của `temporalResult` annual (đã kiểm bằng chạy `calculateZiweiTemporalProfile`, lá số 1991 nam, năm 2026).** Tứ hóa lưu niên **không** nằm ở `occurrences`. `occurrences` chỉ có occurrence `annual-self` (cung lưu niên, `scopeIds: ["ziwei.star-scope.yearly"]`, cửa sổ `2026-02-16T17:00:00Z/2027-02-05T17:00:00Z`). Tứ hóa nằm ở `relationFacts`, mỗi phần tử có `relationId: "ziwei.relation.transformation-ownership"`, `participantIds: [palaceId, starId]`, `transformationId` và `activationLayer: "annual"`. Đây là quan hệ sở hữu (sao X mang hóa Y, nằm ở cung P), không phải quan hệ lưu niên–bản mệnh.
   Cổng `EVIDENCE_OCCURRENCE_DUPLICATE` nhóm bằng chứng theo `canonicalOccurrenceGroup(factPath)`: nhóm lấy theo ngoặc vuông sâu nhất của đường dẫn. Hệ quả: `relationFacts[i].participantIds[0]` (cung), `relationFacts[i].participantIds[1]` (sao) và `relationFacts[i].transformationId` rơi vào **ba nhóm khác nhau**, nên một báo cáo trích được cả ba mà không vi phạm cổng. Riêng `relationId` và `transformationId` cùng nhóm `relationFacts[i]`, nên chỉ trích một trong hai; chọn `transformationId`. Không cần entry bằng chứng gộp (mục 4.3).
   Lưu ý còn một điểm phải kiểm ở PR 2: `occurrenceKeys` của các relationFact này chứa cả `natal-life-palace`, nên claim phải tuyên bố rõ nó chỉ nêu quyền sở hữu hóa, không so sánh với bản mệnh.
6. **Release policy hiện chỉ biết một card cho `ziwei.temporal`.** `ALLOWED_ACTIVE_TEMPORAL_SCHEMAS` ánh xạ `ziwei.temporal` tới `ziwei.method.long-cycle.v1`; `isLongCycleOpen` chỉ mở `long-cycle`. Cả hai phải được tổng quát hóa theo layer.

## 3. Pha C — mở rộng oracle (làm trước, độc lập, merge riêng được)

Mục tiêu: đủ độ phủ để nói "dữ kiện lưu niên đã được kiểm chứng độc lập" mà không nói quá.

**3.1 Dữ kiện mới trong oracle (`extract-ziwei-temporal.py`).** Thêm vào mỗi ca annual: `annualWindowStartLocal` và `annualWindowEndLocal` (giờ địa phương của Tết năm âm lịch đích và Tết kế tiếp, lấy từ `sxtwl`), và `targetLunarYearLeapMonth` (tháng nhuận của năm âm lịch đích, hoặc không có). Giữ nguyên các dữ kiện hiện có.

**3.2 Ma trận ca.** Thay vì chỉ 1991→2026:
- Ba lá số khác nhau về giới tính, cục và cung Mệnh (giữ lá số 1991 hiện có; thêm hai lá số, trong đó một lá sinh tháng nhuận như ca `leap-month-1990-05-10-boundary`).
- 12 năm đích liên tiếp (đề xuất 2024–2035): phủ đủ 12 địa chi và đủ 10 thiên can (kể cả Canh, can có bất đồng nguồn), nên mọi hàng của bảng hóa và mọi cung lưu niên được kiểm ít nhất một lần.
- Ranh giới Tết (trước/sau) cho ít nhất ba năm, trong đó có một năm nhuận. Các năm có tháng nhuận đáng chú ý cho ma trận: 2023 (năm đích của ca ranh giới trước Tết 2024; nằm ngoài 2024–2035 nên chỉ là ca ranh giới, không phải năm của ma trận), 2025, 2028, 2031, 2033 (nhuận lần lượt tháng 6, 5, 3, 11 theo hiểu biết hiện tại), tất cả "theo kết quả Task 3" (`sxtwl` là nguồn sự thật; các số tháng nhuận này không được coi là đã xác nhận cho tới khi Task 3 chạy). `targetLunarYearLeapMonth` ghi giá trị `sxtwl` trả về cho từng ca.
- Ước lượng 40–55 ca annual; con số chính xác chốt ở kế hoạch.

**3.3 Checker (`scripts/check-ziwei-temporal-oracle.ts`).** Hiện mọi ca annual dùng một lá số cố định (`buildAcceptanceNatal`, dòng ~546). Đổi để dựng lá số theo từng ca (từ `birth`, `gender` trong entry), và so thêm `annualWindowStartLocal/EndLocal` với `windowStart/windowEnd` của calculator (đổi về cùng múi giờ trước khi so) và `targetLunarYearLeapMonth` với `LunarYear.fromYear(targetLunarYear).getLeapMonth()` của `lunar-typescript` (thư viện lịch mà calculator production dùng; không phải một trường đầu ra của calculator). Mọi lệch là release blocker, như quy ước hiện có.

**3.4 Đăng ký lại.** Tái sinh `approved-cases.json` và `entriesSha256`; cập nhật `oracle-manifest.json`; cập nhật `scope` của `ziwei-temporal-oracle` trong `source-register.yaml` (độ phủ mới, vẫn nêu rõ oracle do AI hỗ trợ viết và chưa có chuyên gia duyệt); cập nhật pin revision theo quy ước hiện có; chạy lại test của source register.

**3.5 Môi trường.** Đã kiểm: Python 3.11 và `sxtwl==2.0.7` cài được trong venv của sandbox, và chạy script hiện tại cho `entries` trùng khít với file đã commit. CI không cần Python để chạy `check:ziwei-temporal-oracle` (chỉ đọc JSON đã commit và chạy differential); điểm này sẽ được xác minh lại ở kế hoạch trước khi tin.

**3.6 Tiêu chí hoàn thành pha C.** `npm run check:ziwei-temporal-oracle` xanh với toàn bộ ca; không có `KNOWN_DISCREPANCIES` mới; nếu một ca lệch thì dừng và báo (không hạ ca, không đổi oracle cho khớp calculator).

## 4. Pha B — card, claim rule, runtime (chỉ làm sau khi pha C xanh)

**4.1 Method card `ziwei.method.annual-cycle.v1`.** `system: ziwei`, school Trung Châu, `topic: annual-cycle`. `requires: [ziwei.school.zhongzhou.v1, ziwei.star-scope.yearly]` (ID này chỉ xuất hiện trong evidence index khi có `temporalResult`; xác nhận ở kế hoạch cùng vị trí `scopeIds` của occurrence annual). Workflow tương tự long-cycle: yêu cầu `temporalResult` đã bind và mục tiêu năm do người dùng nêu (không lấy từ đồng hồ); chọn đúng một occurrence `layer === "annual"`; ghi `palaceId`, `scopeIds[0]` và cửa sổ nguyên văn; ghi các bộ (sao, hóa, cung) nguyên văn; không diễn giải; không tính lại. `requiresCountercheck: false`. `safetyPolicy` kiểu typed như card long-cycle, thêm hạng mục cấm `unsupported-favorability` cho hóa. Dùng nhãn `outputSections` đã có trong bảng ánh xạ của `generate-plugin-skills.ts`.

**4.2 Hai claim rule, một card.**
- `ziwei.claim.annual-window.v1` (`timing-reflection`, layer `annual`): cung lưu niên và cửa sổ năm âm lịch.
- `ziwei.claim.annual-transformations.v1` (`timing-reflection`, layer `annual`): bốn bộ (sao, hóa, cung chứa sao) của can năm, đọc từ `relationFacts` kiểu sở hữu (`ziwei.relation.transformation-ownership`, `activationLayer: "annual"`), không từ `occurrences`. Claim phải nêu rõ đây chỉ là quyền sở hữu hóa, không so sánh với bản mệnh (`occurrenceKeys` của các relationFact này có chứa `natal-life-palace`). `prohibitedConclusions` riêng: hóa kỵ/lộc không là xấu/tốt; không chồng với sinh niên hoặc đại hạn; không dự đoán sự kiện; không nói "cộng hưởng", "双禄", "双忌"; không chuyển bốn hóa thành chủ đề hay hành động.
- Tách hai rule để mỗi rule có `prohibitedConclusions` đúng phạm vi và để phần cung/cửa sổ vẫn dùng được nếu tứ hóa bị chủ dự án hoặc reviewer chặn sau này.
- `oracleRefs: [ziwei-temporal-oracle]` cho cả hai (bắt buộc với claim rule temporal). Review giữ nhãn `ai-automated-review-no-human-expert`.

**4.3 Bằng chứng cho tứ hóa (đã chốt sau khi kiểm `temporalResult`).** Tứ hóa lưu niên nằm ở `relationFacts` (mục 2.5), không ở `occurrences`. Báo cáo trích ba trường cho mỗi bộ:
- `temporal.relationFacts[i].participantIds[0]`: cung chứa sao.
- `temporal.relationFacts[i].participantIds[1]`: sao.
- `temporal.relationFacts[i].transformationId`: hóa. Chỉ trích một trong `relationId` và `transformationId` vì cùng nhóm `relationFacts[i]`; chọn `transformationId`.
Ba đường dẫn thuộc ba nhóm bằng chứng khác nhau (nhóm theo ngoặc vuông sâu nhất), nên không vi phạm `EVIDENCE_OCCURRENCE_DUPLICATE`.

Các phương án cũ đã bỏ: entry bằng chứng gộp tại `temporal.occurrences[i]` (phương án (a) trước đây), nới nhóm bằng chứng (b), và chỉ trích `transformationId` (c). Phương án (a) dựa trên giả định sai rằng tứ hóa nằm ở `occurrences`; không cần đổi evidence index hay digest của context vì lý do này. (b) và (c) không còn cần thiết.

Việc còn phải kiểm ở PR 2: (1) evidence index hiện đã phát đường dẫn `relationFacts[i].participantIds[*]` và `relationFacts[i].transformationId` hay chưa, và `starId` ở `participantIds[1]` có `canonicalIds` đúng; (2) `occurrenceKeys` của relationFact chứa `natal-life-palace`, nên claim chỉ được nêu quyền sở hữu hóa, không so sánh với bản mệnh; validator và test phải có ca chặn việc diễn đạt thành so sánh lưu niên–bản mệnh.

**4.4 Release policy và runtime.**
- `ALLOWED_ACTIVE_TEMPORAL_SCHEMAS` đổi từ `schema → một method` thành `schema → danh sách method bắt buộc`: `ziwei.temporal → [long-cycle, annual-cycle]`. Mỗi method trong danh sách phải `active` khi schema `active`. `activeTemporalSchemas` giữ `["ziwei.temporal"]`; allow-list cứng vẫn chỉ có Ziwei.
- `isLongCycleOpen` tổng quát thành `isForecastLayerOpen(system, layer, temporalBound)`: Ziwei, có `temporalResult` đã bind, và method sở hữu layer đó `active` trong manifest. Layer `annual` mở khi occurrence annual có trong kết quả đã bind (tức mục tiêu là annual). `monthly`/`daily` giữ `false`.
- `conversation-policy.ts` đã suy ra ngoại lệ từ `temporalLayers` của method active, nên câu "except ziwei long-cycle" tự thành "except ziwei long-cycle/annual". Phải kiểm lại ngân sách độ dài (đã sát giới hạn 500 ký tự ở P3-lite) và giữ nguyên cụm "Do not call Inner Lens tools for ...".
- Skill `interpret-ziwei`: mở rộng bước năm hỏi về một năm cụ thể (mục tiêu annual), nêu rõ chỉ dùng claim annual và vẫn không diễn giải.

**4.5 Validator.** Tổng quát `validateLongCycleWindows` thành `validateTemporalWindows` cho cả `long-cycle` và `annual`: `window` của timeline phải bằng đúng `"<startInstant>/<endInstant>"` của occurrence được trích. Cùng mã lỗi `TEMPORAL_WINDOW_MISMATCH`. Với annual, cửa sổ là cặp Tết, nên lỗi phổ biến nhất của mô hình sẽ là viết "2026" hoặc ngày dương lịch; cổng này chặn đúng việc đó.

**4.6 Normalization register.** Không tách thêm dòng `exclude-safety` cho `gongwei.md` (không cần cho annual). Với `sihua.md`, ưu tiên **không** trích dẫn nó; card và claim rule dùng nguồn nào đã đăng ký được (ví dụ `SKILL.md#L173-L190`, mà `four-transformations` đã dùng cho việc truy xuất tứ hóa) cộng ghi chú nói rõ: công thức cung/cửa sổ/bảng hóa theo can là dữ kiện do calculator tính và oracle kiểm chứng, nguồn không định nghĩa chúng. Thêm ghi chú bất đồng can Canh (mục 2.2) vào `linden-normalization.md` và vào review. Nếu bắt buộc trích bảng hóa ở `sihua.md#L30-L43`, phải tách dòng register `separate-school` L1-L445 và công bố bất đồng; tôi không đề xuất vì nguồn mâu thuẫn với hai nguồn độc lập kia.

## 5. Kiểm thử

- Pha C: `check:ziwei-temporal-oracle` với ma trận mới; test source register và manifest oracle; test bác một ca lệch cố ý (đảm bảo checker thật sự bắt lỗi).
- Pha B, theo mẫu P3-lite: card và claim rule qua mọi gate hiện có (`method-activation`, `prerequisite-satisfiability` với fixture annual có `temporalResult`, `runtime-validation-manifest`, `release-bundle`, `instruction-accuracy`, `conversation-policy`, `skills`, `skills-forward`, `composed-gate-adversarial`).
- Test pipeline thật (như `ziwei-long-cycle-pipeline.test.ts`): chấp nhận claim annual với `window` đúng; bác `window` sai hoặc viết dạng dương lịch (`TEMPORAL_WINDOW_MISMATCH`); bác annual khi không có `temporalResult`; bác annual khi manifest không active; bác `monthly`/`daily` (`TEMPORAL_LAYER_UNAVAILABLE`); bác trích sai bộ (sao, hóa, cung) so với relationFact (một bộ tứ hóa là `relationFacts[i]` với `participantIds[0]` = cung, `participantIds[1]` = sao, `transformationId` = hóa); bác trích trùng một occurrence; bác claim diễn đạt tứ hóa như so sánh năm lưu niên với bản mệnh (vì `occurrenceKeys` của các relationFact này chứa `natal-life-palace`).
- Release policy: test bác `bazi.temporal`/`liuyao.temporal` active; bác `ziwei.temporal` active khi thiếu card annual; bác khai báo lệch manifest (mở rộng test hiện có).
- `npm run check:full-release` trước khi mở PR; PR nháp, ghi rõ cần chủ repo review.

## 6. Rủi ro và giảm thiểu

| Rủi ro | Giảm thiểu |
|---|---|
| Calculator sai ở một can/chi chưa từng được kiểm | Pha C phủ đủ 10 can và 12 chi; lệch là release blocker |
| Cửa sổ năm sai quanh Tết hoặc năm nhuận | Oracle ghi và so hai instant Tết; ca ranh giới ở năm nhuận |
| Bất đồng can Canh giữa nguồn và hai nguồn độc lập | Công bố trong register và review; không dùng bảng nguồn làm cơ sở; nêu trong PR |
| Mô hình gán nhãn cát/hung cho hóa kỵ/lộc | `prohibitedConclusions` riêng, hạng mục cấm trong `safetyPolicy`, văn bản skill và policy. Máy **không** quét văn xuôi (cùng mức với mọi claim rule khác) |
| Người dùng hiểu lưu niên là dự báo | Cùng giới hạn như P3-lite; skill và policy nhắc "dữ kiện tính toán, không dự báo" |
| Claim tứ hóa bị hiểu thành so sánh lưu niên–bản mệnh (`occurrenceKeys` chứa `natal-life-palace`) | Claim nêu rõ chỉ là quyền sở hữu hóa; test chặn diễn đạt so sánh; kiểm ở PR 2 |
| Ngân sách độ dài chỉ dẫn mô hình (500 ký tự) | Đo ở kế hoạch; rút gọn câu thay vì bỏ cụm bắt buộc |
| Oracle viết với hỗ trợ AI, chưa có chuyên gia | Giữ trong `scope` của nguồn; không tuyên bố đã kiểm chứng học thuật |

## 7. Chia pha và PR

1. **PR 1 (pha C):** oracle, checker, đăng ký lại nguồn, test. Không đổi runtime hay kích hoạt gì. Có thể merge độc lập.
2. **PR 2 (pha B):** card, hai claim rule, activation, release policy, runtime, validator, evidence index, policy/skill, test, cập nhật audit. Chỉ bắt đầu khi PR 1 xanh.

## 8. Ngoài phạm vi và việc để lại

- Thẩm định học thuật độc lập (claim rule, oracle, bất đồng can Canh): cần chuyên gia, chưa có.
- Layer `monthly`/`daily` của Ziwei; Bazi `annual` (cần Nhóm 3b); chồng tứ hóa với sinh niên/đại hạn (diễn giải, thuộc P3 đầy đủ).
