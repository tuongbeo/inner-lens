# Kế hoạch hoàn tất trước khi submit lên plugin directory của ChatGPT

> **Cho agent thực thi:** dùng `superpowers:subagent-driven-development`. Mỗi task: implementer, task reviewer, rồi một review toàn nhánh ở cuối. Bước nào ghi "chủ dự án" là việc của chủ dự án, agent không làm.

Ngày lập: 2026-11-23. Trạng thái: **bản kế hoạch, chưa thực thi**. Chưa có dòng code nào thay đổi bởi tài liệu này.

## 1. Mục tiêu và bối cảnh

Hoàn tất mọi việc có thể làm trong repo, rồi chủ dự án deploy và submit. **Nghiệm thu thủ công trên ChatGPT (T1–T7 của Phase 1b và nghiệm thu Phase 1a) chạy sau khi submit.**

Hệ quả thiết kế: nghiệm thu không còn là cổng chặn trước phát hành, nên mọi hành vi mà trước đây dựa vào việc "mô hình nghe chỉ dẫn" và chờ nghiệm thu để kiểm phải được bảo đảm bằng code phía server ngay bây giờ.

Trạng thái đầu vào (đã merge vào `main`, `3a0eaec`): Phase 1, 1a, và hạ tầng 1b (quy gán tình duyên cho Tử Vi và Bát Tự, hai thẻ đã review AI ba vòng). `npm run check:full-release` thoát mã 0. Package `1.3.0`.

## 2. Quyết định của chủ dự án (2026-11-23)

| # | Quyết định | Hệ quả |
|---|---|---|
| D1 | Catalog tình duyên **rỗng** khi submit (`records: []`) | Không áp 4 Should-fix và 8 Minor còn lại của review vòng 3, không review bản ghi nháp Bát Tự trước submit. Người dùng chỉ thấy dòng "không có quy gán đã review". |
| D2 | I2 chuyển sang **phía server** trước khi submit | Task 1. |
| D3 | Phase 2 làm **sau** submit | Không có thay đổi cung/lĩnh vực mới trước submit. |
| D4 | Kế hoạch là Markdown trong repo, PR docs riêng | Tài liệu này. |

## 3. Ngoài phạm vi (cố ý)

- Áp 4 Should-fix, 8 Minor của review vòng 3 (mục 7 của `docs/research/relationship-attribution-review-result-2026-11.md`): chỉ cần trước bản ghi đầu tiên.
- Bản ghi Bát Tự nháp, kiểm độc lập nguồn: như trên.
- Các hardening phụ chỉ có ý nghĩa khi có bản ghi (schema `if/then` cho `attributionLimitation`, test biên ngưỡng `measure-source-independence`, kiểu của `genderRequirementsHold`, biến thể giản thể của từ cấm trong lint).
- `source-register.yaml:233,262` ("chỉ để trích dẫn career"): chờ quyết định của chủ dự án, chỉ cần khi có bản ghi.
- Phase 2 (5 cung còn lại, `family_social`/`property_mobility`, mở rộng quy gán). Spec Phase 1 mục 11 chỉ cho mở rộng quy gán sau khi 1b chứng minh pipeline dùng được; điều đó chưa kiểm được.

## 4. Rủi ro cần chủ dự án biết

1. **Lần submit trước đã bị reject** (`docs/openai-resubmission-audit.md`). Release gate của chính audit đó ghi: chỉ resubmit khi 5 positive + 3 negative chạy xong trên ChatGPT Web và Mobile. Submit trước nghiệm thu là chủ động lệch khỏi gate này. Nếu có chút thời gian trước submit, chạy các case đó trong **ChatGPT Developer mode** (không cần publish) là cách rẻ nhất để giảm rủi ro. Quyết định thuộc về chủ dự án.
2. **Skills được import là snapshot tại thời điểm submit** (audit, theo hướng dẫn submission của OpenAI). Mọi thay đổi `skills/` sau Scan Tools làm mất hiệu lực bằng chứng. Vì vậy cần một **điểm đóng băng code** (mục 7) trước Scan Tools.
3. **I1 cũng chỉ là chỉ dẫn** (câu AI-review chỉ được lấy nguyên văn từ scaffold). Task 1 kiểm xem validator có thể ép được không; nếu không rẻ, ghi vào rủi ro còn lại.
4. **Chuỗi chỉ dẫn server dài 16.983 ký tự**; host có thể cắt bớt phần cuối, nơi nằm các quy tắc Phase 1a. Task 2.

## 5. Các task (agent làm được)

### Task 1: I2 phía server (phương án C)

**Vấn đề:** `methodPlan` được tính theo school, không theo lĩnh vực (`src/interpretation/runtime/prepare-interpretation.ts:430`), nên hai thẻ tình duyên `active` trong mọi báo cáo Tử Vi/Bát Tự. Hiện chỉ có một câu chỉ dẫn model trong `SKILL.md` ép nó im lặng ngoài lĩnh vực tình duyên.

**Hướng (cần xác nhận trước khi viết code, vì có hai cách):**

- **1A (đề xuất):** sau khi tính `methodPlan`, bỏ thẻ `*.method.relationship-attribution.v1` khỏi `methodPlan` khi `contract.commonDomain !== "relationship_partnership"`. Hiệu ứng: scaffold, nghĩa vụ validator và `when-matched` cho thẻ đó biến mất ở báo cáo khác lĩnh vực, không cần model phối hợp. Cần kiểm: digest ngữ cảnh (`preparedContextDigest`) đổi theo; validator và `runtime-validation-manifest` có yêu cầu thẻ phải có mặt trong plan không; `attributionRecordInScope` vẫn giữ làm lớp thứ hai.
- **1B:** giữ thẻ trong plan, thêm trạng thái `not-applicable` cho thẻ ngoài lĩnh vực. Sạch hơn về mặt ngữ nghĩa nhưng đổi schema của `methodPlan` (rộng hơn, rủi ro hơn).

**Bước:**
1. Spike (chỉ đọc code): lập danh sách mọi nơi tiêu thụ `methodPlan`/thẻ tình duyên (`report-scaffold.ts`, validator, manifest generator, `attribution-scope.ts`, test `career-unchanged`, `relationship-cards`). Báo cáo trước khi sửa. Cùng spike kiểm xem I1 có ép được trong validator không.
2. Test đỏ trước: báo cáo nghề nghiệp/tài chính/không đặt lĩnh vực trên lá số Tử Vi và Bát Tự **không** chứa thẻ tình duyên trong `methodPlan` và không có dòng no-match nào trong scaffold; báo cáo `relationship_partnership` vẫn có.
3. Sửa tối thiểu theo hướng đã chọn; chỉnh câu I2 trong `scripts/generate-plugin-skills.ts` thành "server đã lọc" (giữ ngắn, `SKILL.md` Tử Vi đang 9963/10000 ký tự); `npm run generate:*`.
4. Không đổi chữ của thẻ hoặc claim rule (đã duyệt, đóng băng); không đổi thẻ/claim rule/catalog career.

**Test plan:** các test mới ở bước 2; `test/standards/career-unchanged.test.ts` (career không đổi); `test/e2e/relationship-attribution-flow.test.ts`; `npm run check:full-release` trên cây đã commit.
**Review:** task reviewer + một review độc lập (đây là code, không phải chữ claim rule nên không cần vòng review mù AI).

### Task 2: Chuỗi chỉ dẫn server quá dài

1. Đo chính xác `SERVER_INSTRUCTIONS` (`src/policies/conversation-policy.ts`), liệt kê các quy tắc theo thứ tự.
2. Tra giới hạn thực của host (tài liệu OpenAI về MCP server instructions). **Không giả định con số**; nếu không tìm được giới hạn, ghi rõ là chưa biết.
3. Đề xuất (cần xác nhận): đặt quy tắc an toàn và cách ly chủ thể ở đầu chuỗi, rút gọn phần lặp lại, thêm test ghim "các quy tắc bắt buộc nằm trong N ký tự đầu" với N lấy từ bước 2 (hoặc ngân sách nội bộ nếu giới hạn chưa biết).
**Test plan:** test ghim vị trí/độ dài; test conformance hiện có; `check:full-release`.

### Task 3: Kiểm tra lời tuyên bố (claim audit)

Vì catalog rỗng, không tài liệu công khai nào được nói rằng Inner Lens "đưa ra ý nghĩa tình duyên có nguồn". Rà `README.md`, `web/`/site (`docs/content/site-pack/`), manifest plugin (`.app.json`, `defaultPrompt`, từ khoá Liuyao/tình duyên), mô tả tool và `get_service_capabilities`. Sửa chỗ nào nói quá. **Kết quả cần là danh sách chỗ đã sửa hoặc xác nhận "không có tuyên bố quá"**, không phải kết luận trống.
**Test plan:** test nội dung site/manifest hiện có; test `skills`/`plugin`.

### Task 4: Phát hành: version, bằng chứng, tài liệu trạng thái

1. Chủ dự án chọn version (đề xuất `1.4.0`: có thêm khung lĩnh vực, thẻ mới và chỉ dẫn mới; package đang `1.3.0`, plugin manifest ở `0.2.1`, hai không gian version khác nhau, cần quyết định từng cái).
2. Bump ở mọi nơi version xuất hiện (agent liệt kê bằng grep, không đoán), `npm run generate:*`.
3. Cập nhật `docs/research/relationship-attribution-acceptance.md` và `docs/research/domain-framework-phase1a-acceptance.md`: ghi D1–D3, nghiệm thu chạy sau submit, ô kết quả vẫn trống (không điền).
4. Ghi release version + commit SHA (audit yêu cầu).
**Test plan:** test compatibility/manifest; `check:full-release`.

### Task 5: Gói kiểm chứng trước submit (cục bộ)

Sau khi Task 1–4 merge. Chạy và lưu log (không bỏ gate fail): `npm ci` đúng lock; `npm run check:full-release` (trên cây đã commit); `npm run test:resubmit`; `npm run check:liuyao-validator`; `npm run test:e2e`; Playwright e2e (đã mất ở CI sau #84) và `scripts/check-private-owner-attestations.ts` (cũng đã mất ở CI); kiểm Worker runtime thực (audit ghi còn pending; thử `wrangler dev`/miniflare nếu môi trường cho phép, không né rejection nếu bị chặn, ghi rõ là chưa chạy).
**Đầu ra:** bảng gate, exit status, ngày, SHA. Gate nào không chạy được phải ghi là "chưa chạy", không ghi pass.

### Task 6: Review độc lập toàn bộ thay đổi từ baseline submit trước

Một lượt `code-review` mức high trên diff từ commit baseline của lần submit trước đến `main` (Phase 1 + 1a + 1b + Task 1–4). Sửa Critical/Important trong một đợt; Minor ghi vào backlog. Đây là lượt đầu tiên nhìn cả khối thay đổi như một bản phát hành.

## 6. Việc của chủ dự án (agent không làm được)

Theo thứ tự, sau điểm đóng băng:
1. Chọn version (Task 4 bước 1).
2. Deploy bản đã kiểm chứng lên Cloudflare, lưu deployment ID; chạy production smoke (`docs/superpowers/plans/2026-08-29-finish-openai-submission.md` Task 3–5).
3. **Scan Tools** lại: kiểm đủ tool, schema, summary, `canonicalResult`, Skills, report version nhất quán.
4. Quyết định có chạy 5 positive + 3 negative trong Developer mode trước submit không (rủi ro 1).
5. Submit.
6. **Sau submit:** nghiệm thu thủ công T1–T7 (tình duyên) và Phase 1a, điền ô kết quả trong hai tài liệu acceptance. Nếu T7 thất bại dù đã có Task 1, mở lại Task 1.

## 7. Thứ tự, điểm đóng băng, ước lượng

```
Task 1 (spike → xác nhận hướng → code) ─┐
Task 2 (đo → xác nhận → code)           ├─► Task 4 ─► Task 5 ─► Task 6 ─► ĐIỂM ĐÓNG BĂNG ─► (chủ dự án) deploy → Scan Tools → submit → nghiệm thu
Task 3 (audit, song song)               ─┘
```

Task 1, 2, 3 độc lập, có thể làm song song (3 PR riêng). Mỗi task code dừng sau spike để chủ dự án xác nhận hướng trước khi viết code. Sau điểm đóng băng, **mọi thay đổi** làm mất hiệu lực bằng chứng Scan Tools và deploy của version trước.

## 8. Backlog sau submit (không làm trước)

1. Nghiệm thu T1–T7 và Phase 1a (chủ dự án).
2. 4 Should-fix, 8 Minor vòng review 3; bản ghi Bát Tự nháp; kiểm độc lập; quyết định `source-register.yaml`. Chỉ khi quyết định đưa bản ghi đầu tiên vào catalog. Lúc đó mới review lại thẻ + bản ghi.
3. Hardening phụ ở mục 3.
4. Phase 2, qua brainstorming riêng. Mở rộng quy gán chỉ sau khi nghiệm thu cho thấy pipeline dùng được.

## 9. Điều chưa biết (không giả định)

- Giới hạn độ dài chỉ dẫn server của host ChatGPT (Task 2).
- Plugin manifest và package có cần cùng version hay không (Task 4).
- Việc `methodPlan` thiếu thẻ có làm validator/manifest hiện tại từ chối hay không (spike Task 1).
- Worker runtime thực có chạy được trong môi trường agent hay không (Task 5).
