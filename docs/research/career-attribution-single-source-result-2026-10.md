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
