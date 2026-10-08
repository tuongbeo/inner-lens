# Giá trị `single-source` và hai bản ghi đầu tiên (2026-10-07)

Theo quyết định của chủ repo: thêm concordance `single-source`, hiển thị chỉ trong phần giới hạn (như `partial`), bỏ Chính Quan.

## Quy tắc

| Concordance | Điều kiện của gate dữ liệu | Khi chạy |
|---|---|---|
| `agree` | ≥2 nguồn, mỗi nguồn một `lineageGroup` khác nhau, không `unverified` (không đổi) | được nêu như attribution |
| `partial`, `conflict` | **≥2 nguồn khác nhau** (mới; trước đây cho phép một nguồn, là nhãn sai) | chỉ trong phần giới hạn, nêu cả hai phía |
| `single-source` | **đúng một mục nguồn**, lineage đã xác minh (không `unverified`) | chỉ trong phần giới hạn: nhắc lại `attributionText`, nêu nguồn duy nhất và rằng chưa có nguồn thứ hai độc lập xác nhận |

Validator không đổi hành vi: chỉ `agree` được trích (`ATTRIBUTION_NOT_AGREED` cho mọi loại khác, test đối kháng thêm cho `single-source`).

## Thay đổi

Schema bản ghi và hợp đồng ngữ cảnh, kiểu `AttributionConcordance`, gate `assertAttributionCatalog`, thông báo của validator, thẻ `bazi.method.career-attribution.v1` (workflow), claim rule, văn bản skill `interpret-bazi`, spec §4.3; sinh lại `omds-catalog`, `method-pack.md`, manifest tương thích; cập nhật pin digest `interpretation-context-schema` và `prepare-interpretation-output` trong `compatibility/inner-lens-compatibility.yaml` và hash công khai của tool `prepare_interpretation` trong `test/plugin/conversation-policy.test.ts` (thêm một giá trị enum).

## Bản ghi trong registry (`standards/registry/attributions/bazi-career.yaml`)

Cả hai chỉ có nguồn `classic.sanming-tonghui`, qua blind review AI mới ×2 (reviewer chỉ thấy câu Hán và `attributionText`).

| Bản ghi | Vòng review | Kết quả |
|---|---|---|
| Thực Thần (`career-eating-god-stem`) | C, D: revise; E, F: revise; G, H: **approve** | vào registry |
| Thiên Tài (`career-indirect-wealth-stem`) | C, D: revise; E, F: revise; G, H: revise; I, J: **approve** | vào registry |
| Chính Ấn (`career-direct-resource-stem`) | C, D: revise, gần reject | **bỏ** |

Các vòng revise sửa dịch thuật và nêu rõ những gì câu trích không nói (lộ can, tiêu chí 身旺, định nghĩa 君子/小人/福聚/禍聚), phạm vi của nhãn (chỉ trong các đoạn 《滴天髓》 đã đọc, không suy ra sách khác không nói, không đánh giá đúng sai), và bỏ chú giải do người soạn tự thêm.

Chính Ấn bị bỏ vì câu duy nhất (「為官多為正官受宣勅不拘文武皆掌印信」) nói về 印綬 nói chung dưới mục 論印綬, không riêng Chính Ấn; hai reviewer đều nêu đó là gán sai phạm vi, và không sửa được bằng câu chữ vì subject `ten-god-exposed` không có giá trị "Ấn nói chung". Muốn có lại cần mở rộng subject (thay đổi `src/`).

## Còn lại

- Chính Quan, Thất Sát ở vòng 2 vẫn ở staging (`docs/research/career-attribution-bazi-draft-round2-2026-10.yaml`).
- Chưa có `agree` nào; mọi nội dung career hiện ra báo cáo qua phần giới hạn.
- Review chỉ bằng AI; trần chất lượng này phải nêu trong mọi báo cáo (dòng `ATTRIBUTION_REVIEW_LIMITATION` vẫn bắt buộc).

## Cập nhật 2026-10-07: mức hiển thị A (thân báo cáo, có nhãn)

Theo quyết định của chủ repo, `single-source` không còn chỉ nằm ở phần giới hạn. Khối báo cáo được trích bản ghi `single-source` khi:

- nêu tên nguồn duy nhất (luật sẵn có `ATTRIBUTION_SOURCE_NOT_NAMED`);
- mang nhãn theo ngôn ngữ báo cáo trong `centralFinding` hoặc `mechanism`: `chỉ một nguồn` (vi) hoặc `single source` (en), không phân biệt hoa thường (`ATTRIBUTION_SINGLE_SOURCE_UNLABELED`, kiểm từ vựng);
- dùng `supportLevel: exploratory` (`ATTRIBUTION_SINGLE_SOURCE_NOT_EXPLORATORY`). Đây là ràng buộc tôi thêm để một nguồn không bao giờ được mang mức hỗ trợ ngang `agree`;
- catalog còn đúng một nguồn có lineage đã xác minh, validator tính lại từ catalog (`ATTRIBUTION_SINGLE_SOURCE_INVALID`).

`partial` và `conflict` vẫn chỉ ở phần giới hạn. `ATTRIBUTION_REQUIRED` nay chấp nhận cả bản ghi `agree` lẫn `single-source`. Ví dụ báo cáo hợp lệ trên catalog thật: `test/e2e/career-attribution-flow.test.ts`.

Giới hạn cần biết: kiểm nhãn chỉ là kiểm từ vựng; một khối vẫn có thể diễn đạt quá tay quanh nhãn. Hai bản ghi hiện có (Thực Thần, Thiên Tài) là các bản ghi mà hai reviewer đã duyệt cho tầng "chỉ trong phần giới hạn"; chưa review lại cho tầng hiển thị trong thân.

## Cập nhật 2026-10-08: review lại cho mức hiển thị thân báo cáo

Hai reviewer mới (S, T) đọc từng bản ghi với bối cảnh hiển thị mới (thân báo cáo, có nhãn, `exploratory`, người dùng đọc lá số của chính mình).

| Bản ghi | S | T | Hệ quả |
|---|---|---|---|
| Thực Thần | REJECT | REJECT | Về staging. Lỗi nằm ở câu nguồn (bao phủ mọi kết cục, không phân biệt được gì), sửa lời không cứu được. |
| Thiên Tài | REVISE | REVISE (REJECT nếu không gate được 身旺) | Về staging (quyết định của chủ repo, hướng 1): calculator cố ý không chấm điểm thân vượng (`src/interpretation/bazi-brief.ts`), nên chưa có gate 身旺. |

Thay đổi đi kèm: nhãn `chỉ một nguồn` / `single source` bắt buộc đi cùng cụm phạm vi `trong phạm vi đã đối chiếu` / `within the compared scope` trong cùng khối (`ATTRIBUTION_SINGLE_SOURCE_UNLABELED`), vì reviewer cho rằng nhãn đứng một mình bị hiểu là quan điểm lẻ. Kiểm tra vẫn chỉ là từ vựng.

Việc còn mở cho Thiên Tài: bỏ gloss nơi chốn/nghề, nêu 驚神賦 là nguồn thứ cấp qua 三命通會, đánh dấu "lộ can" là phân loại của tool, và gate 身旺.
