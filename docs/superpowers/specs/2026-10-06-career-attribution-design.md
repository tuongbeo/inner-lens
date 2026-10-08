# Career Attribution Layer — Design

Status: approved in conversation 2026-10-06 (three design sections + two small decisions). Awaiting written-spec review.

## 1. Bối cảnh và vấn đề

Phản hồi của ChatGPT Inner Lens plugin cho câu hỏi "phân tích sự nghiệp 2026–2027" (lá số Bát Tự và Tử Vi của một người dùng) đã tính đúng lá số, đại vận, lưu niên và Tứ Hóa, nhưng không đưa ra luận điểm nghề nghiệp nào. Nguyên nhân là thiết kế hiện tại, không phải lỗi:

| # | Điểm nghẽn | Bằng chứng |
|---|---|---|
| 1 | Ziwei domain analysis bị khóa bằng `REQUESTED_DOMAIN_MAPPING:=unavailable-no-reviewed-canonical-mapping`; method card cấm dùng palace meanings, star descriptions, profession lists. | `standards/method-cards/ziwei/domain-analysis-v1.yaml`, `standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml` |
| 2 | Bazi: chỉ 1/8 card active (`strength-balancing`, chỉ kiểm kê bằng chứng). `ziping-structure`, `climate-adjustment` bị đảo về `unavailable` vì `requires` không khớp evidence index. `domain-analysis`, `timing`, `relations`, `seasonal-strength` đều `unavailable`. | `standards/activation/method-activation.yaml` |
| 3 | `bazi-brief.ts` gom Thập Thần theo lĩnh vực nhưng gắn cứng `mappingStatus: "unavailable"`. | `src/interpretation/bazi-brief.ts` |
| 4 | Không có card nào chuyển lưu niên và Tứ Hóa lưu niên thành luận vận. | phản hồi ChatGPT |
| 5 | Nguồn vendored hiện tại (hai repo "skill" hiện đại, owner-attested) trộn nhiều trường phái và chứa tuyên bố định mệnh, nên phần lớn bị `exclude-safety`. Nguồn không còn nội dung dùng được cho luận nghề nghiệp. | `standards/references/ziwei/linden-normalization.md` |

## 2. Mục tiêu và phi mục tiêu

**Mục tiêu.** Báo cáo sự nghiệp (Bát Tự, Tử Vi, gồm lưu niên) có nội dung luận giải thật, mỗi luận điểm truy vết được tới văn bản cổ điển, không phá các cấm cứng hiện có.

**Phi mục tiêu.**
- Không tuyên bố tính chính xác dự đoán. Không có nguồn nào "đã kiểm chứng khoa học" cho domain này (`docs/research/interpretation-accuracy-plan.md`).
- Vòng 1 chỉ phủ chủ đề nghề nghiệp. Không làm sức khỏe, hôn nhân, tài chính cá nhân.
- Không giải quyết license của nguồn (người dùng xử lý riêng với chủ repo).
- Không có reviewer con người ở vòng 1. Review chỉ bằng AI, trần chất lượng này phải được công bố trong mọi báo cáo.

## 3. Phương án đã chọn

**D — Concordance-gated attribution.** Một registry mapping dạng dữ liệu. Mỗi bản ghi cần ≥2 nguồn primary thuộc `lineageGroup` khác nhau để được tính `agree`. Báo cáo diễn đạt kết quả dưới dạng "theo 《…》, … thường được gán …" (attribution), không phải phán quyết. Các phương án A (giữ gate, thêm mapping từ nguồn hiện tại) và B (tầng truyền thống lỏng gate) bị loại: A không có nguồn dùng được; B phá `MAJOR_CLAIM_GATE` và nguyên tắc truy vết.

`claimType: "domain-reflection"` đã có sẵn (`src/standards/types.ts`, `method-activation.schema.json`), nên **không thêm claim type mới**.

## 4. Kiến trúc

### 4.1 Luồng

```
canonical profile ─► evidence index (đã có)
        │
        ▼
attribution matcher (mới, thuần, deterministic, chạy trong Worker)
  đối chiếu `subject` của từng bản ghi catalog với facts trong profile
        │  → attributionMatches[] (mỗi match mang evidenceId thật)
        ▼
prepare_interpretation: đưa attributionMatches vào prepared context
  và vào preparedContextDigest
        │
        ▼
model soạn câu chữ ngoài Worker
        │
        ▼
validate_interpretation_report: kiểm cũ + validateAttributionClaims (mới)
```

Model không tự quyết mapping nào áp dụng. Matcher là deterministic; validator tự tính lại mọi thứ từ catalog đã generate.

### 4.2 Bản ghi attribution

| Trường | Ý nghĩa |
|---|---|
| `id` | canonical id |
| `subject` | cấu trúc trong lá số (ví dụ "Thiên Cơ + Cự Môn tại cung Quan Lộc", "Chính Quan lộ can tháng"), biểu diễn dạng điều kiện trên canonical ids |
| `subject` (mở rộng 2026-10-07, chỉ cho `ten-god-exposed`) | `tenGodIds` (≥2, khớp bất kỳ Thập Thần nào, thay cho `tenGodId`) để một bản ghi nói về một nhóm như "Ấn thụ nói chung"; `requires: [{kind: yang-blade}]` đòi chi của ít nhất một trụ là chi Dương Nhận của nhật chủ (bảng cố định theo 《三命通會》 卷五 論陽刃 trong `src/interpretation/runtime/yang-blade.ts`). Evidence của match gồm thêm can ngày và các chi Nhận. Mở rộng 2026-10-08 (đồng hiện): `visibility: any` cho subject (can hoặc tàng can của bất kỳ trụ nào, mỗi lần xuất hiện một match); `requires: [{kind: ten-god-present, tenGodIds, visibility}]` (≥1 id, khớp bất kỳ id nào) và `{kind: ten-god-absent, tenGodIds, visibility}` (không id nào xuất hiện; vắng mặt không trích bằng chứng), với `visibility` là `stem` (thiên can của trụ năm/tháng/giờ) hoặc `any` (cả tàng can); không xét khoảng cách hay vượng suy. Bằng chứng của `present` gồm mọi lần xuất hiện, theo thứ tự fact path. Chọn `stem` vì `any` kích hoạt trên 72% lá số mẫu (không phân biệt được ai). Mọi điều kiện trong `requires` phải cùng đúng. |
| `topic` | `career` (vòng 1) |
| `schoolProfileId` | đúng một trường phái |
| `attributionText` | câu paraphrase tiếng Việt do dự án viết |
| `sources[≥2]` | `sourceId`, locator (chương, đoạn), `quote` nguyên văn Hán |
| `concordance` | `agree` / `partial` / `conflict` / `single-source` (xem 4.3) |
| `counterChecks` | điều kiện làm yếu hoặc phản đối (ví dụ 傷官見官) |
| `reviews[]` | `ReviewRecord` hiện có, `reviewer: ai-automated-review-no-human-expert` |

### 4.3 Tầng tin cậy khi chạy

- Chỉ `concordance: agree` được đưa vào báo cáo như attribution.
- `partial` / `conflict` (cần ≥2 nguồn khác nhau) vào mục "các nguồn khác nhau ở điểm này", trình bày cả hai phía, không chọn bên.
- `single-source` (đúng một nguồn, lineage đã xác minh; thêm 2026-10-07) được nêu trong thân báo cáo như một attribution **có nhãn**: khối trích nó phải nêu tên nguồn duy nhất, mang nhãn "chỉ một nguồn" (vi) hoặc "single source" (en) kèm cụm phạm vi "trong phạm vi đã đối chiếu" (vi) hoặc "within the compared scope" (en) trong `centralFinding` hoặc `mechanism`, và dùng `supportLevel: exploratory`. Không bao giờ được trình bày như đã được xác nhận. Gate `agree` không đổi.
- `reportScaffold.limitations` luôn chứa dòng bắt buộc: mapping trích từ văn bản cổ, đối chiếu và review bằng AI, chưa có chuyên gia con người thẩm định.

### 4.4 Thay đổi theo lớp

| Lớp | Thay đổi | File |
|---|---|---|
| Dữ liệu | Registry attribution, schema, loader theo mẫu `claim-rule-review.ts` | `standards/registry/attributions/{bazi,ziwei}-career.yaml`, `standards/schemas/attribution.schema.json`, `src/standards/attribution-catalog.ts` |
| Generated | `src/standards/generated/attribution-catalog.ts`; scripts `generate:attributions`, `check:attributions` (Worker không đọc YAML lúc chạy) | `scripts/` |
| Method card | Sửa `REQUESTED_DOMAIN_MAPPING` của `ziwei.method.domain-analysis.v1` thành "có sẵn ⇔ tra được bản ghi đủ điều kiện"; thêm `bazi.method.career-attribution.v1`; claim rule review và dòng activation tương ứng | `standards/method-cards/`, `standards/reviews/`, `standards/activation/method-activation.yaml` |
| Matcher | `(canonical profile, evidence index, catalog) → matches[]` | `src/interpretation/runtime/attribution-matcher.ts` |
| Prepare | Gọi matcher; thêm `attributionMatches` vào context và digest | `prepare-interpretation.ts`, `prepared-context-digest.ts` |
| Validator | `validateAttributionClaims` | `validate-runtime-report.ts` |
| Hợp đồng báo cáo | Thêm trường **optional** `attributionId` vào evidence của report v2; **không** tạo v3 (thay đổi additive duy nhất) | `standards/schemas/interpretation-report-v2.schema.json`, `src/reports/v2-types.ts` |
| Skill | Cập nhật `interpret-bazi`, `interpret-ziwei`; sinh lại `method-pack.md` | `scripts/generate-plugin-skills.ts` |
| Release | Regenerate runtime manifest và compatibility manifest; `check:plugin`; tăng version plugin | `package.json`, `.codex-plugin/plugin.json` |

### 4.5 Kiểm tra mới của validator

Tất cả tính lại từ catalog generate, không tin báo cáo:

1. `attributionId` phải nằm trong `attributionMatches` của prepared context.
2. `concordance` phải là `agree` hoặc `single-source`; `partial` / `conflict` chỉ được trình bày ở mục "các nguồn khác nhau". Với `single-source`: catalog phải còn đúng một nguồn có lineage đã xác minh (`ATTRIBUTION_SINGLE_SOURCE_INVALID`), khối phải mang nhãn theo ngôn ngữ báo cáo (`ATTRIBUTION_SINGLE_SOURCE_UNLABELED`, kiểm từ vựng) và `supportLevel` phải là `exploratory` (`ATTRIBUTION_SINGLE_SOURCE_NOT_EXPLORATORY`).
3. Lineage độc lập tính lại từ `lineageGroup` trong source register.
4. Câu của block phải nêu tên nguồn (kiểm từ vựng, cùng kiểu `BOUNDED_COUNTERCHECK_LIMITATION`; không phán đoán ngữ nghĩa).
5. Giữ nguyên `MAJOR_CLAIM_GATE`, `protectedClaims` (y tế, pháp lý, tài chính, tử vong, giam giữ, tự hại, tai nạn) và các cấm: điểm số, phần trăm, ngày cụ thể.

Attribution được đưa vào evidence index như một loại evidence, nên `EVIDENCE_UNRESOLVED`, `METHOD_CLAIM_OWNER_MISMATCH`, `TEMPORAL_LAYER_UNAVAILABLE` và countercheck chạy nguyên vẹn.

## 5. Pipeline nạp nguồn và kiểm soát chất lượng (AI review only)

1. **Ghim nguồn.** Tải văn bản từ Wikisource theo `oldid` cố định, lưu nguyên văn vào `standards/vendor/classics/<văn-bản>/<revid>/` kèm SHA-256; đăng ký trong `standards/sources/source-register.yaml` (`author`, `era`, `lineageGroup`, `revision`). Tải một lần, commit; test không gọi mạng.
2. **Soạn bản ghi (AI drafter).** Mỗi bản ghi bắt buộc có `quote` Hán và locator.
3. **Kiểm tra máy móc `check:attributions`** (không dùng AI): `quote` phải là substring chính xác của file đã ghim sau chuẩn hóa giản/phồn; mỗi `agree` có ≥2 `lineageGroup` khác nhau (sách tổng hợp như 《三命通會》 chép lại tác phẩm trước không tính độc lập khi cùng đoạn gốc; nguồn chưa xác minh dòng truyền thừa không được tính độc lập); linter văn phong cho `attributionText` (cấm từ chỉ kết quả chắc chắn, điểm số, phần trăm, `protectedClaims`; dạng "theo 《…》, … thường được gán …").
4. **AI adversarial review.** Agent tách biệt, ngữ cảnh mới, chỉ nhận (nguyên văn Hán, `attributionText`), trả lời có cấu trúc: có mạnh hơn nguyên văn không; có bỏ điều kiện hay ngoại lệ không; hai nguồn có thực sự nói cùng một điều không. Ghi bằng `ReviewRecord` với nhãn `ai-automated-review-no-human-expert`.
5. **Tầng tin cậy khi chạy:** xem 4.3.

**Rủi ro còn lại (đã chấp nhận).**
- Bước 3 chỉ đảm bảo "trích dẫn có thật", không đảm bảo "hiểu đúng"; lỗi ngữ nghĩa tinh vi có thể lọt qua review AI. Đây là trần chất lượng của việc chọn AI review.
- Bản chép Wikisource có thể sai khác bản gốc; ghim `oldid` đảm bảo tái lập, không đảm bảo đúng gốc.
- Nguồn lấy qua Wikisource bị rate-limit trên proxy dùng chung; script ghim nguồn phải throttle và retry.

## 6. Nguồn dự kiến (chưa kiểm tra đầy đủ)

Khảo sát Wikisource ngày 2026-10-06:

| Văn bản | Trạng thái |
|---|---|
| 《紫微斗數全書》 | Có (卷一, 卷二, 卷三, 全覽) |
| 《滴天髓》 | Có (nhiều chương, kèm 闡微) |
| 《穷通宝鉴》 | Có, tiêu đề giản thể; chưa kiểm tra bản chép có đủ bảng 12 tháng |
| 《三命通會》 | Có (卷一…卷八…); sách tổng hợp, xem quy tắc lineage |
| 《子平真詮》 | Chưa tìm thấy qua tìm theo tiền tố; Phase 0 phải tìm tiếp |

Edition, bản số hóa và `lineageGroup` của từng nguồn phải được xác minh ở Phase 0 trước khi đăng ký. Nếu 《子平真詮》 không có, Bát Tự dùng cặp nguồn khác đã xác minh độc lập và spec này không được coi là đạt concordance cho tới khi có ≥2 nguồn.

## 7. Phạm vi vòng 1 và thứ tự

| Phase | Nội dung | Phụ thuộc |
|---|---|---|
| 0 | Script ghim nguồn theo `oldid`, đăng ký register, tìm 《子平真詮》, xác minh lineage | network (đã mở) |
| 1 | Bazi: sửa `requires` của `ziping-structure` để card active được; catalog Thập Thần (Quan, Sát, Tài, Thực, Thương, Ấn) × vị trí trụ, chủ đề nghề nghiệp | 0 |
| 2 | Ziwei: attribution cho cung Quan Lộc, Tài Bạch, Thiên Di (cặp chính tinh × cung) từ 《紫微斗數全書》 | 0 |
| 3 | Lưu niên: attribution Tứ Hóa nhập cung Quan Lộc (Trung Châu). Điều hậu 《窮通寶鑑》 là nhánh riêng: cần một canonical fact mới dạng bảng Nhật can × tháng, tức mở rộng calculator; tách spec riêng nếu phạm vi phình ra | 1, 2 |
| 4 | Widget báo cáo hiện trích dẫn nguồn và dòng giới hạn AI-reviewed; nghiệm thu bằng lá số mẫu | 1–3 |

## 8. Test plan

| Tầng | Kiểm tra | Chạy bằng |
|---|---|---|
| Nguồn | `quote` là substring chính xác của file ghim; mỗi `agree` có ≥2 `lineageGroup` | `check:attributions` (CI) |
| Matcher | Unit: profile cố định → tập match xác định, thứ tự ổn định | `test:worker` |
| Fixture vàng | Lá số 01/09/1991 21:15 Hà Nội, nam (Giáp Tuất, Quan Lộc tại Sửu). **Fixture giữ ngày, giờ, nơi sinh; bỏ họ tên.** Matcher phải trả đúng tập attribution. | `test:worker` |
| Validator, adversarial | Theo `test/plugin/composed-gate-adversarial.test.ts`: `attributionId` bịa; bản ghi `conflict` bị khẳng định; hai nguồn cùng lineage; thiếu tên nguồn; vượt `protectedClaims`. Mỗi trường hợp phải bị từ chối. | `test:worker` |
| Pipeline | Mở rộng `test:interpretation-pipeline` và e2e ba hệ | `npm test` |
| Release | `check:omds`, `check:runtime-manifest`, `check:compatibility`, `check:plugin`, `typecheck:ui`, `full-release-matrix` | CI hiện có |
| Thực tế | Dán lại đúng câu hỏi sự nghiệp ban đầu vào ChatGPT với plugin bản mới, đối chiếu phản hồi cũ | thủ công, theo `docs/research/chart-ui-phase1-acceptance.md` |

## 9. Quyết định đã chốt trong brainstorming

1. Phương án D, review AI-only (chưa có reviewer con người).
2. License nguồn: ngoài scope.
3. Nguồn: văn bản cổ điển trên Wikisource/ctext, ghim theo revision.
4. Hợp đồng báo cáo: thêm `attributionId` optional vào report v2, không tạo v3.
5. Fixture lá số: giữ ngày, giờ, nơi sinh; bỏ họ tên.
6. Vòng 1 chỉ nghề nghiệp.

## 10. Câu hỏi mở (không chặn spec, phải đóng ở Phase 0/1)

- 《子平真詮》 có bản số hóa dùng được không; nếu không, cặp nguồn thay thế cho Bát Tự là gì.
- `requires` của `ziping-structure` được sửa bằng cách trích facts vào evidence index hay thu hẹp `requires` (hai hướng mà comment trong `method-activation.yaml` đã nêu); chọn khi viết implementation plan sau khi đọc `evidence-index.ts`.
- Phase 3 điều hậu có tách spec riêng hay không.
