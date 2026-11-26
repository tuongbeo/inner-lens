# Nghiệm thu Domain Framework Phase 2

Trạng thái: **mới xong đợt 2a. Đợt 2b bị bỏ qua, đợt 2c và "Wave cuối" chưa làm.** Tài liệu này ghi nhận kết quả thật, kể cả các giới hạn chưa xử lý.

## Đợt 2a

### Phạm vi

- Tử Vi (Ziwei), hai domain mở rộng: `family_social` và `property_mobility`.
- Thẻ phương pháp (method card): `ziwei.method.family-property-domain.v1`, trạng thái `active`.
- Claim rule: `ziwei.claim.family-property-domain.v1` (`standards/reviews/ziwei/family-property-domain-claim-rules.yaml`, decision approved).
- Thẻ chỉ mô tả cấu trúc cung (đồng cung, tam hợp, đối cung); không nói về người thân hay tài sản thật.

### Kết quả review

Nguồn: `docs/research/domain-phase2-review-result-2026-11.md`. AI-only, chưa có chuyên gia con người.

| Vòng | Verdict | Ghi chú |
|---|---|---|
| R1 | APPROVE kèm sửa (0 Blocking, 9 Should-fix, 6 Minor) | Các mục đã được sửa ở bản revision |
| R2 | REVISE (2 Blocking, 7 Should-fix, 7 Minor) | Đã sửa B1, B2 và các mục còn lại |
| R3 | APPROVE (0 Blocking, 7 Should-fix, 9 Minor) | Review mù, độc lập, không xem các vòng trước |

7 Should-fix (S1–S7) và 9 Minor (M1–M9) của vòng 3 **CHƯA được xử lý** vì đã hết 3 vòng; owner quyết định. Chi tiết trong file review-result. Cả ba vòng đều là AI-only, chưa có chuyên gia con người.

### Ngân sách (đo ngày 2026-11-26 bằng lệnh thật)

`SKILL.md` đo trên file đóng gói thật (`readFileSync(...).length`, trùng `renderPackagedSystemSkill(...).skillMarkdown.length`; giới hạn `< 10_000`). Lưu ý: `test/plugin/skills.test.ts` đo bản `renderSystemSkill` cô lập theo profile (bazi 8688), không phải bản đóng gói. `SERVER_INSTRUCTIONS` đo bằng `npx tsx` như `docs/research/domain-phase2-baseline-2026-11.md`.

| Mục | Ký tự | Giới hạn | Còn lại |
|---|---|---|---|
| `interpret-ziwei` SKILL.md | 9596 | 10_000 | 404 |
| `interpret-bazi` SKILL.md | 9168 | 10_000 | 832 |
| `interpret-liuyao` SKILL.md | 6402 | 10_000 | 3598 |
| `SERVER_INSTRUCTIONS` | 17387 | 17_400 | 13 |

Với mục tiêu owner 9_600 cho SKILL.md: ziwei còn dư 4, bazi còn dư 432, liuyao còn dư 3198 ký tự.

Mã thoát check:full-release và SHA đầu nhánh: ghi trong mô tả PR (không ghi vào file để không đổi head).

### Nghiệm thu thủ công (A2)

| Kịch bản | Kết quả trên ChatGPT | Trạng thái |
|---|---|---|
| A2: hỏi family_social và property_mobility trên lá số Tử Vi |  | nghiệm thu thủ công trên ChatGPT CHƯA chạy |

### Giới hạn đã biết và mục hoãn

- Các khối `structuralDiagnosis` có trích thẻ này chưa gắn với cung cụ thể (không palace-bound).
- Snapshot R3 chỉ phủ Ziwei natal.
- S1–S7 (và M1–M9) của review vòng 3 vẫn mở.
- Đợt 2b bị bỏ qua (enum compat recommendation UNSURE, theo `docs/research/domain-phase2-enum-compat-spike-2026-11.md`), nên `inner_life_leisure`/Phúc Đức chưa được giao.
- Bazi có giới hạn "no reviewed structure" cho `property_mobility` và `family_social` cho đến đợt 2c.

## Đợt 2c

Chưa làm.

## Wave cuối

Chưa làm.
