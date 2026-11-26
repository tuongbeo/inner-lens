# Nghiệm thu Domain Framework Phase 2

Trạng thái: **mới xong đợt 2a. Đợt 2b bị bỏ qua, đợt 2c và "Wave cuối" chưa làm.** Tài liệu này ghi nhận kết quả thật, kể cả các giới hạn chưa xử lý.

## Đợt 2a

### Phạm vi

- Tử Vi (Ziwei), hai domain mở rộng: `family_social` và `property_mobility`.
- Thẻ phương pháp (method card): `ziwei.method.family-property-domain.v1`, trạng thái `active`.
- Claim rule: `ziwei.claim.family-property-domain.v1` (`standards/reviews/ziwei/family-property-domain-claim-rules.yaml`, decision approved).
- Chữ của thẻ giới hạn nội dung vào cấu trúc cung (đồng cung, tam hợp, đối cung). Đây không phải một bảo đảm ở runtime: lời của claim do model viết theo chữ của thẻ, còn runtime validator chỉ kiểm evidence, ownership, palace binding và counter-check, không kiểm câu chữ. Theo ranh giới đã chấp nhận ở `docs/production-controls.md` (dòng 95–123): "claim wording is model-authored under Skill instruction; the runtime machine-checks evidence, ownership, category, countercheck, and claim-rule safety *structure*, but does not machine-check rendered prose content against `allowedObservation` / `prohibitedConclusions` at request time."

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

### R3: hành vi của bốn lĩnh vực 1a

Baseline `test/fixtures/domain-1a-prepare-baseline.json` được chụp ở commit `4714c6f`, tức là **sau** Task 4–6 (không phải trước mọi thay đổi src của đợt 2a) và trước mọi thay đổi src của Task 9. Final review của nhánh đã đối chiếu lại với merge-base `7bc1672`: Ziwei natal 24/24 giống hệt, Bazi natal 20/20 giống hệt (hash của context, bỏ `preparedContextDigest`), Ziwei annual 3/3 giống hệt.

### Giới hạn đã biết, cần chủ dự án quyết

1. **Các kênh free-text không được kiểm câu chữ ở runtime.** `favorableExpression`/`adverseExpression` (schema bắt buộc không rỗng), `scenarios` (consequence/mitigation), `recommendations`, `limitations` ở cấp báo cáo và cấp khối chỉ được kiểm schema. Các câu như "You will buy a house in two years" hay "Buy a protective charm for your father" vẫn validate trong các probe của final review.
2. **Report contract mâu thuẫn với lệnh cấm của thẻ.** `references/report-contract.md:233` định nghĩa `favorableExpression`/`adverseExpression` là "conditional expressions" và schema bắt buộc chúng không rỗng, trong khi thẻ cấm mọi điều kiện về tài sản, đi xa hay tốt/xấu. Không có chỉ dẫn nào nói model điền hai trường này một cách trung tính; mẫu dùng được nằm ở e2e `test/e2e/domain-extension-flow.test.ts:112-113`.
3. **Chỉ dẫn D9 (hỏi lại quan hệ nào) đến muộn.** Nó chỉ nằm trong thẻ và `method-pack.md`, được đọc ở bước 4, sau khi `prepare_interpretation` (bước 3) đã chốt `readingContract.domains`. Nó không có trong SKILL.md, `ROUTING_RULE` hay mô tả của tool `prepare_interpretation`.
4. **Validator chấp nhận khối chung.** Một khối với domain `family_social`/`property_mobility` trích bất kỳ một cung nào của lĩnh vực vẫn hợp lệ, dù thẻ nói không phát khối nào cho đến khi người dùng chọn. Plan (Review Focus 3) yêu cầu đúng hành vi "một cung bất kỳ" này.
5. **Ràng buộc cho `structuralDiagnosis` (thêm ở đợt sửa sau final review).** Với mọi khối Ziwei, cả `domainAnalysis` lẫn `structuralDiagnosis`:
   - Khối trích `ziwei.method.domain-analysis.v1` với domain mở rộng (`family_social`, `property_mobility`, `siblings`, `children`, `parents`, `social`, `mobility`, `property`) bị `REPORT_DOMAIN_METHOD_CARD_MISMATCH`.
   - Khối trích `ziwei.method.family-property-domain.v1` phải có domain giải ra cung đích của `commonDomain` và phải trích một cung đích, nếu không thì `REPORT_DOMAIN_TARGET_PALACE_MISSING`.
   - Mọi cung mà evidence của khối đó nói tới (cung sở hữu fact `palaces[i]` và mọi `ziwei.palace.*` trong `canonicalIds`) phải nằm trong mạng 4 cung (cung đích, tam hợp và đối cung đã phát sinh) của một cung đích, trừ hai fact công khai `lifePalaceId`/`bodyPalaceId`. Nếu không thì `REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK`.

   Vẫn chưa enforce:
   - Ràng buộc thêm ở đợt này chỉ áp dụng cho khối trích `ziwei.method.family-property-domain.v1` và cho kiểm tra thứ tự ưu tiên của `ziwei.method.domain-analysis.v1`. `structuralDiagnosis` thuộc các thẻ active khác (global-star-system, life-body-axis, four-transformations, career-attribution) không bị buộc vào cung hay domain: chúng có thể mang nhãn domain mở rộng (ví dụ `parents`) và trích bất kỳ cung nào. Đã quan sát trong một probe ở final review: một khối `structuralDiagnosis` của global-star-system gắn nhãn `parents` và trích `ziwei.palace.spouse`, trong một lần đọc family_social/[parents], vẫn validate không lỗi. Tương tự, một khối `structuralDiagnosis` của domain-analysis gắn nhãn `relationship` và trích cung phối ngẫu (spouse) vẫn validate trong một lần đọc family_social (hành vi Phase 1a, không đổi). Muốn đóng lỗ hổng này thì phải mở rộng việc từ chối S4 sang mọi thẻ không thuộc family mà mang nhãn domain mở rộng (chỉ siết chặt, thay đổi code nhỏ); việc này được hoãn, chủ dự án quyết định.
   - Đường lỗi `REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK` luôn trỏ tới `/supportingEvidence`, kể cả khi tham chiếu vi phạm nằm trong `counterEvidence` (chỉ là vấn đề hiển thị). Hiện chưa có test nào ghim quy tắc mạng cho `counterEvidence`.
   - Domain của `structuralDiagnosis` không bị buộc phải nằm trong `readingContract.domains`.
   - Nhiều cung đích (khối chung) được phép dùng hợp các mạng.
   - Câu chữ không được kiểm.
6. **Lint từ cấm chưa có mẫu cho người thứ ba.** Spec U5 cho mục 7.1.4 chưa được làm, và lint e2e chỉ chạy trên prose do test viết.
7. **Phạm vi của snapshot R3.** Snapshot R3 tự động chỉ phủ Ziwei natal; Bazi natal và Ziwei annual chỉ được so một lần trong final review (với merge-base).

### Thay đổi nhìn thấy được ở Phase 1a

- **Validator chặt hơn.** Một khối (`domainAnalysis` hoặc `structuralDiagnosis`) trích `ziwei.method.domain-analysis.v1` với domain `social` hoặc `mobility` (hay domain mở rộng khác) giờ bị `REPORT_DOMAIN_METHOD_CARD_MISMATCH`, kể cả khi không có `commonDomain` hoặc `commonDomain` là một lĩnh vực 1a.
- **Overview của `generate_personal_profile`.** Mọi overview Tử Vi giờ có thêm 4 section (`siblings`, `children`, `parents`, `property`), và `social`/`mobility` hiện `available`/`reviewed-method-card` với thẻ family/property trong mọi lần đọc (chỉ hiển thị).
- **Version.** Chuỗi version `1.4.0` trong README giờ mô tả nội dung khác với bản 1.4.0 đã nộp. Theo S5, version đi theo bản phát hành chứ không theo đợt; theo S13, việc thực thi bị chặn cho đến khi nộp 1.4.0 và version được quyết định theo từng bản phát hành. Vì vậy chủ dự án phải bump version trước mọi lần deploy. Nhánh này không bump.

### Mục hoãn

- S1–S7 (và M1–M9) của review vòng 3 vẫn mở.
- Đợt 2b bị bỏ qua (enum compat recommendation UNSURE, theo `docs/research/domain-phase2-enum-compat-spike-2026-11.md`), nên `inner_life_leisure`/Phúc Đức chưa được giao.
- Bazi có giới hạn "no reviewed structure" cho `property_mobility` và `family_social` cho đến đợt 2c.

## Đợt 2c

Chưa làm.

## Wave cuối

Chưa làm.
