# Baseline Phase 2 domain framework (Wave 0)

Ngày đo: 2026-11-25. Tài liệu này ghi điều kiện đầu vào và các số đo gốc để mọi task Phase 2 sau đó so sánh.

## 1. Điều kiện đầu vào

- PR #93 và PR #94 đã merge vào `main` (controller đã xác nhận).
- `package.json` version là `1.4.0`; bản submit 1.4.0 đã được chủ dự án xác nhận hoàn tất.
- Nhánh làm việc: `claude/phase2-wave-2a`, tạo từ `main` tại SHA `7bc1672364a2c444a37604195178fd2927d4f592`.

## 2. Baseline xanh

- Lệnh: `npm run check:full-release` (sau `npm ci`), chạy trên commit `7bc1672364a2c444a37604195178fd2927d4f592`, working tree sạch.
- Mã thoát: **0**.

## 3. Test đóng băng (R2)

- Test: `test/standards/phase2-frozen.test.ts` ("frozen files are byte-identical to baseline").
- Fixture: `test/fixtures/phase2-frozen-sha256.json` (map `path -> sha256`, 16 file, sinh bằng `sha256sum` trên cây baseline).
- Phạm vi: 6 method card (`{ziwei,bazi}/{career-attribution,relationship-attribution,domain-analysis}-v1.yaml`), 4 claim-rules attribution, `zhongzhou-domain-claim-rules.yaml`, `ziping-domain-claim-rules.yaml`, và toàn bộ `standards/registry/attributions/*.yaml` (4 file: bazi-career, bazi-relationship, ziwei-career, ziwei-relationship).
- Test cũng fail nếu thiếu file mong đợi hoặc fixture không khớp tập file hiện có (thêm file mới vào `attributions/` phải cập nhật fixture có chủ đích).

## 4. Số đo

Độ dài `SKILL.md` (ký tự, đo trên file đã đóng gói trên đĩa `skills/interpret-*/SKILL.md`, giới hạn `< 10_000`). Lưu ý: đây **không** phải cùng phép đo với các test cũ trong `test/plugin/skills.test.ts`, vốn đếm `renderSystemSkill(...).skillMarkdown.length` (bản render riêng lẻ); với Bát Tự hai số khác nhau (ví dụ sau đợt 2a: render riêng lẻ 8.688, file trên đĩa 9.168). Từ đợt sửa sau final review, test cũng ghim file trên đĩa (Tử Vi và Bát Tự ≤ 9.600, cả ba < 10.000):

| File | Ký tự | Byte | Còn lại so với 10_000 |
|---|---|---|---|
| `skills/interpret-ziwei/SKILL.md` | 9990 | 10015 | 10 ký tự |
| `skills/interpret-bazi/SKILL.md` | 9397 | 9422 | 603 ký tự |
| `skills/interpret-liuyao/SKILL.md` | 6698 | 6713 | 3302 ký tự |

Lưu ý: ziwei gần như hết ngân sách; mọi câu thêm vào `SKILL.md` Ziwei trong Phase 2 phải đi kèm cắt giảm tương đương hoặc đổi chủ đích giới hạn.

`SERVER_INSTRUCTIONS` (`src/policies/conversation-policy.ts:294`): **17387 ký tự** (17492 byte). Trần no-growth trong `test/policies/instruction-budget.test.ts:15` là `MAX_LENGTH = 17_400`, tức còn 13 ký tự.

## 5. Chỗ cứng số 8 domain / số thẻ

Chỗ phụ thuộc trực tiếp vào số domain (cần đổi 8 -> 9 khi thêm `inner_life_leisure`):

- `test/mcp-tool-schema.test.ts:90` — `commonDomain.enum` `toHaveLength(8)`.

Chỗ suy ra từ `COMMON_DOMAINS` (không cứng số, tự theo taxonomy nhưng cần chạy lại):

- `test/standards/schema-contracts.test.ts:430` — `commonDomain.enum` `toEqual([...COMMON_DOMAINS])`.
- `test/interpretation/routing.test.ts:15-16` — `COMMON_DOMAINS` khớp `DOMAIN_TAXONOMY`.
- `src/policies/conversation-policy.ts:259` — liệt kê `COMMON_DOMAINS` vào `SERVER_INSTRUCTIONS` (thêm domain làm tăng độ dài, xem trần ở mục 4).
- `src/interpretation/runtime/contracts.ts:263` — `z.enum(COMMON_DOMAINS)`.

Các `toHaveLength(8)` không liên quan domain (Liuyao bát quái, giữ nguyên):

- `test/liuyao/static-tables.test.ts:182`, `:185`, `:186`, `:191`
- `test/liuyao/najia.test.ts:84`

`grep -rn "toHaveLength(8)" test` cho 6 kết quả; chỉ 1 là domain.

## 6. Ngân sách SKILL.md ở tầng generator (Task 3, DONE)

Quyết định của chủ dự án: mục tiêu dư địa nới từ 9.500 lên **<= 9.600 ký tự** cho cả `interpret-ziwei` và `interpret-bazi`; giới hạn cứng 10.000 giữ nguyên.

Thay danh sách id thẻ active ở bước 5 bằng số thẻ + con trỏ `references/method-pack.md` (id đã có ở đó, 11 mục `Method card ID`) chỉ giảm Ziwei 9990 -> 9758. Cắt thêm các câu thừa không phải quy tắc an toàn (gộp câu bước 7, bỏ "for this rendered package", rút vế "the remaining N cards the manifest does not activate...") đưa Ziwei về **9596**, Bát Tự **9168**, Liuyao **6402** (ký tự). Câu "Retain both returned digests." ở bước 6 được giữ lại vì test forward ghim nó. Không đổi `standards/` hay `src/policies`; I1/I2 và mọi quy tắc an toàn nguyên văn. Test `instruction-accuracy` và `skills-forward` chuyển sang hợp đồng mới: SKILL.md có số thẻ + con trỏ, còn id nằm trong method-pack.
