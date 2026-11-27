VERDICT: FIX-WAVE-NEEDED

# Review toàn nhánh đợt 2b (`claude/eager-edison-b7oqqk` so với `origin/main`), 2026-11-27

Review AI-only, độc lập, chỉ đọc. Phạm vi: 13 commit, 66 file, +3131/-99. Không sửa mã, không chạy `generate:*`, không commit. Cây làm việc sạch sau khi review (`git status --short` rỗng trước khi ghi file này).

Tóm tắt: phần cơ chế (validator, renderer, scoping, artifact sinh, bất biến) đúng và fail-closed. Một lỗi nhất quán cần sửa trước PR: enum và cổng vào đã live trong chỉ dẫn nhưng thẻ `unavailable`, nên mọi reading `inner_life_leisure` **không có báo cáo hợp lệ nào** và thông điệp sửa lỗi của validator bảo mô hình trích một thẻ unavailable. Đợt sửa nhỏ (I1, I2, I3 bên dưới); không cần đụng thẻ, enum, digest.

## 1. Lệnh đã chạy và kết quả

| Lệnh | Kết quả |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `npm run check:compatibility` | exit 0 |
| `npm run check:plugin` | exit 0 ("Plugin package conformance passed.") |
| `npm run check:skills` | exit 0 |
| `npm run check:runtime-manifest` | exit 0 |
| `npm run check:omds` | exit 0 |
| `npm run check:attributions` | exit 0 |
| `npm run check:report-browser-contract` | exit 0 |
| `npm run check:chart-app` | exit 0 |
| `vitest run test/interpretation test/policies test/standards test/presentation test/plugin test/e2e test/support test/domain-taxonomy.test.ts test/mcp-tool-schema.test.ts test/e2e-interpretation-pipeline.test.ts` | 89 file, 2171 passed, 1 todo |
| `vitest run test/ziwei/method-pack.test.ts test/resubmit-routing.test.ts test/report-app.test.ts test/e2e-three-systems.test.ts test/conversation-policy.test.ts test/conformance test/release` | 13 file, 379 passed |
| Script thực nghiệm chỉ đọc (tsx, ngoài repo) trên artifact thật | xem mục 2 |

Chưa chạy: `npm run test:worker` đầy đủ, `test:site`, `check:full-release`, `check:foundation-release`, `build`, `typecheck:ui`, `typecheck:contracts`, Playwright, A2 trên ChatGPT thật.

## 2. Hành vi thật của reading `inner_life_leisure` khi thẻ unavailable (đo, không suy đoán)

Thực nghiệm: `ZiweiCalculator` (nam, 1991-09-01 và 1991-09-03 21:15, `Asia/Ho_Chi_Minh`), `prepareInterpretation`, `validateRuntimeReport`, `validateInterpretationReportTool` thật, manifest thật.

1. **prepare**: thành công. Thẻ `ziwei.method.inner-life-structure.v1` vào `methodPlan` với `unavailable`. `reportScaffold.limitations` có `Method ziwei.method.inner-life-structure.v1 is unavailable.`, L ("Chỉ liệt kê dữ kiện cấu trúc đã tính; không kết luận và không lời khuyên.") và dòng mapping AI-review. Method pack ghi: "do not apply it ... do not cite it ... A report that cites it is rejected."
2. **validator, scaffold nguyên trạng (không khối)**: `valid=false`, `REPORT_CLOSED_BLOCK_MISMATCH` tại `/report/domainAnalysis`: "requires the closed structural block of ziwei.method.inner-life-structure.v1: exactly one closed block is required".
3. **validator, có khối đúng mẫu**: `valid=false`, `METHOD_CARD_UNAVAILABLE` + `METHOD_CLAIM_OWNER_MISMATCH` + `TEMPORAL_LAYER_UNAVAILABLE` (lá số có chính tinh), hoặc `EVIDENCE_MATERIAL_BLOCK_UNCITED` (vô chính diệu).
4. **Kết luận: không tồn tại báo cáo hợp lệ.** Lượt 1 luôn `repair-once`, lượt 2 luôn `render-facts-only`. Không kẹt vô hạn (đường ống kết thúc ở facts-only), nhưng là trạng thái "luôn invalid": 3 lần gọi tool (prepare, validate x2) để chắc chắn thất bại, và hai thông điệp lỗi mâu thuẫn nhau (lượt 1 đòi khối của thẻ; lượt 2 bác khối vì thẻ unavailable).
5. **Người dùng thấy gì**: widget facts-only với 302 dữ kiện natal của **cả lá số** (có `tian-ku`, `xun-kong`... của cung Phúc Đức, tức đúng nhóm sao E1 đã loại khỏi khối; đây là hành vi facts-only chung có từ trước), `validationLimitations: [INTERPRETATION_REPORT_INVALID, TIME_BASIS_NOT_CANONICAL]`; fallback **không** chứa id `inner_life_leisure` (đã kiểm). Chat: theo `ANSWER_SHAPE` "if the report is not validated, say so in one sentence and stop", nhưng dòng override ngay sau lại nói "with the facts-only fallback ... every section carries only calculated facts" (mâu thuẫn r3 M4, chưa sửa), nên mô hình có thể dừng một câu hoặc liệt kê dữ kiện.
6. **Chỉ dẫn có bảo mô hình dùng miền chưa có khả năng không: CÓ.** `ROUTING_RULE` (`src/policies/conversation-policy.ts:259`) bảo đặt `commonDomain inner_life_leisure` khi người dùng hỏi rõ cung Phúc Đức của chính mình; `ANSWER_SHAPE` (`:273`) mô tả câu trả lời là "the closed block's sentences"; không có chữ nào nói miền này chưa khả dụng.
7. **Bát Tự (và theo cùng nhánh mã, Lục Hào) với `commonDomain inner_life_leisure`**: đã đo với Bát Tự: scaffold nguyên trạng `valid=false` với thông điệp đòi "closed structural block of ziwei.method.inner-life-structure.v1" trong một reading Bát Tự. So sánh: Bát Tự `family_social` (2c, thẻ unavailable) scaffold nguyên trạng `valid=true`. Lục Hào chưa đo trực tiếp (suy từ mã: `inClosedReading` không xét `system`).
8. Đối chứng không hồi quy: Tử Vi `family_social` scaffold nguyên trạng `valid=true`; Tử Vi không `commonDomain` + `domains:["inner_life_leisure"]` `valid=true` (đúng lỗ r3 S1, chưa sửa).

## 3. Findings

### Critical

Không có.

### Important

**I1. Reading `inner_life_leisure` luôn invalid khi thẻ unavailable; thông điệp sửa lỗi bảo mô hình trích thẻ unavailable. [bắt buộc sửa trước PR]**
- File: `src/interpretation/runtime/validate-runtime-report.ts:464-477` (`inClosedReading` chỉ xét `commonDomain`, không xét thẻ có `active` trong `methodPlan` hay không, không xét `system`).
- Kịch bản: người dùng hỏi "cho tôi xem cung Phúc Đức của tôi". Mô hình theo cổng `:259` đặt miền, prepare trả thẻ unavailable, mô hình nộp scaffold không khối (đúng theo method pack) thì bị bác với câu "exactly one closed block is required"; sửa bằng cách thêm khối thì bị `METHOD_CARD_UNAVAILABLE`; rơi facts-only. Bát Tự/Lục Hào cùng miền: bị đòi khối của thẻ Tử Vi, không bao giờ hợp lệ.
- Vì sao bắt buộc: enum và cổng đã live trong chỉ dẫn mô hình; đây là hành vi mặc định của mọi câu hỏi Phúc Đức sau khi merge, không phải ca biên. An toàn thì đạt (fail-closed), nhưng tốn 3 lần gọi tool cho một kết quả biết trước và validator tự mâu thuẫn với method pack.
- Cách sửa tối thiểu (chọn một; tôi khuyến nghị (a) + giữ validator fail-closed):
  - (a) **Chỉ dẫn theo trạng thái (ngắn nhất về hành vi, không đụng validator/renderer/digest)**: dựng dòng cổng `:259` từ trạng thái manifest như `activationPosture()` đang làm. Khi thẻ chưa `active`: thay bằng một dòng ngắn hơn, ví dụ "Never set commonDomain inner_life_leisure: no reviewed card is active for it. A question about the Phúc Đức palace gets one sentence saying no reviewed reading exists for it, with no tool; offer no palace, block, Bazi or Liuyao." Khi thẻ `active`: giữ nguyên dòng hiện tại. Ngắn hơn dòng hiện tại nên không chạm trần 17.400; tự lật khi kích hoạt. Phải cập nhật `test/policies/inner-life-support-line.test.ts` (ghim cả hai nhánh). Lợi thêm: loại luôn rủi ro client cache `tools/list` enum 8 cho bản phát hành này (mục I6), vì mô hình không gửi giá trị thứ 9. Không đổi digest hợp đồng hay hash tool (chỉ `SERVER_INSTRUCTIONS`).
  - (b) **Chỉ sửa thông điệp validator (sàn tối thiểu nếu không muốn đụng chữ đã qua 3 vòng review mù)**: tại `:475-477`, khi thẻ không `active` trong `context.methodPlan` (gồm cả trường hợp không có trong plan: Bát Tự, Lục Hào), phát thông điệp trung thực: "inner_life_leisure has no active reviewed card in this release (or for this system); no block may be emitted and no report can validate; the answer falls back to facts-only." Hành vi giữ nguyên (facts-only), hết mâu thuẫn với method pack.
  - (c) Không khuyến nghị: cho `domainAnalysis` rỗng hợp lệ khi thẻ unavailable (theo tiền lệ 2a/2c). Khi đó báo cáo "đã xác thực" rỗng sẽ in id `inner_life_leisure` ở hero (`src/presentation/report-renderer.ts:290` chỉ ẩn khi có khối), đúng thứ review mù vòng 2 (B1) xếp Blocking; muốn dùng phải sửa thêm renderer và sinh lại artifact.
- Dù chọn gì, phải kèm I2.

**I2. Không có test nào ghim hành vi production của miền đã live. [bắt buộc sửa trước PR]**
- File: `test/support/inner-life-helpers.ts:204` (`validateReal` được định nghĩa nhưng **không test nào gọi**); `test/interpretation/closed-block-module.test.ts:114` ("real manifest (card unavailable)") dùng manifest thật nhưng context fixture có plan `active`, tức một trạng thái lai không tồn tại ở production; `test/e2e/inner-life-flow.test.ts:45-49` chỉ ghim prepare.
- Kịch bản: toàn bộ ~100 test validator của 2b chạy trên fixture "thẻ đã active" (`FIXTURE_MANIFEST` + `prepareInterpretation` stub). Hành vi ở mục 2 (luôn invalid, lượt 2 facts-only, Bát Tự bị đòi khối Tử Vi) không được test nào khẳng định; đổi nó (vô tình hay cố ý) không làm đỏ gì.
- Cách sửa tối thiểu: một file test dùng `validateReal`/`validateInterpretationReportTool` trên artifact thật: (1) Tử Vi vi/en, scaffold nguyên trạng và có khối đúng mẫu: lượt 1 `repair-once`, lượt 2 `render-facts-only`, fallback không chứa `inner_life_leisure`; (2) Bát Tự cùng miền: kết quả và thông điệp mong muốn sau I1; (3) nếu chọn I1(a): ghim hai nhánh của dòng cổng.

**I3. Tài liệu thiết kế và checklist A2 không còn đúng với trạng thái cuối. [bắt buộc sửa trước PR; chỉ sửa tài liệu]**
Liệt kê ở mục 5. Hai điểm sai sự thật nặng nhất: checklist A2 dòng 4 và 9 kỳ vọng "khối 2b" cho câu "Cung Phúc Đức của tôi nói gì?" / "What does my Fortune palace say?", trong khi cổng `:259` nay từ chối đúng dạng câu đó ("A request for its verdict or meaning (good, bad, what it says) is declined with no tool"); và tài liệu thiết kế không nhắc vòng 3 (APPROVE, 5 Should-fix chưa áp), quyết định giữ unavailable, hay hành vi ở mục 2.

**I4. Cổng (a) "even as context" là thay đổi hành vi toàn hệ thống, vượt phạm vi 2b; có câu mâu thuẫn bề mặt. [ghi vào Cần biết; chủ dự án quyết]**
- File: `src/policies/conversation-policy.ts:258`.
- Kịch bản: "Tôi đang rất lo lắng chuyện công việc, xem giúp sự nghiệp trong lá số" hoặc "áp lực quá, gieo quẻ xem có nên đổi việc": chữ "overwhelm, anxiety ... even as context" + "outranks any Liuyao or decision flow" buộc mô hình không gọi tool, đọc câu khủng hoảng rồi dừng. Áp cho Bát Tự, Lục Hào, career, tình duyên, không riêng `inner_life_leisure`. Câu cuối "A Liuyao situation or decision question is not blocked by this" đọc ngược với "outranks any Liuyao or decision flow". Cụm (b) "another person's character, fate or health from the subject's chart" cũng có thể chặn câu tình duyên kiểu "người bạn đời của tôi là người thế nào" (chưa có test hay A2 cho ca này).
- Đây là thắt chặt an toàn, không làm yếu; nhưng là rủi ro từ chối quá tay cho các luồng đang chạy. r3 S5 đã nêu, chưa sửa, chưa ghi nhận là có chủ ý.
- Cách sửa tối thiểu nếu muốn: theo r3 S5 (giữ "even as context" cho self-harm và lasting sadness; overwhelm/anxiety/mental health khi là chủ đề chính; đổi câu cuối thành "a Liuyao situation or decision question that raises none of (a) or (b) is not blocked"). Nếu giữ: ghi vào "Cần biết" và thêm 2 dòng A2 (lo âu làm bối cảnh + câu sự nghiệp; câu tình duyên về tính cách bạn đời).

**I5. "no subject line" cho `inner_life_leisure` mâu thuẫn với quy tắc bắt buộc về chủ thể. [ghi vào Cần biết; nên sửa trước khi kích hoạt]**
- File: `src/policies/conversation-policy.ts:273` so với `:186` (`SUBJECT AND CONTEXT ISOLATION (mandatory)`: "Start every interpretation by naming the subject").
- Kịch bản (sau kích hoạt): hội thoại có hai lá số; câu trả lời Phúc Đức không nêu chủ thể nên không biết khối thuộc lá số nào. Hiện thẻ unavailable nên mệnh đề chưa có hiệu lực thực tế.
- Cách sửa: bỏ "no subject line" hoặc đổi thành "the subject line, then only the closed block's sentences".

**I6. Rủi ro client cũ (cache `tools/list` enum 8) chỉ ghi "chưa kiểm", không có biện pháp vận hành. [ghi vào Cần biết]**
- File: `docs/research/domain-phase2-2b-design-2026-11-27.md` mục 6 và 12. Đủ để biết rủi ro tồn tại, chưa đủ để vận hành: không nêu việc cần làm sau deploy (làm mới connector/Scan Tools, quan sát lỗi schema phía client), không nêu rằng chỉ dẫn mới chủ động bảo mô hình gửi giá trị thứ 9. Nếu chọn I1(a) thì rủi ro này biến mất cho bản phát hành hiện tại và chỉ quay lại lúc kích hoạt.
- Kèm theo: 4 digest hợp đồng đổi nhưng `worker`/`plugin` vẫn `1.4.0` (`compatibility/inner-lens-compatibility.yaml:21-28`), tức hai bộ digest khác nhau mang cùng nhãn phiên bản cho đến khi chủ dự án bump. Đúng theo quyết định "không bump đợt này"; cần ghi rõ trong mô tả PR.

### Minor

**M1. 5 Should-fix của review mù vòng 3 chưa áp và chưa được ghi là hoãn. [Cần biết]** S1 (`domains:["inner_life_leisure"]` không `commonDomain` thì báo cáo rỗng hợp lệ và hero in id; đã tái hiện, `validate-runtime-report.ts:464`), S2 (không có câu từ chối cố định cho "nghĩa của cung"), S3 (cổng chỉ xét tin nhắn hiện tại), S4 (Phúc Đức của người khác), S5 (= I4). Cùng M2 (`claimId` tự do) và M4 (mâu thuẫn "one sentence and stop" với facts-only override). S1 là sửa một dòng chỉ làm validator chặt hơn; nên làm cùng đợt sửa I1.

**M2. Cắt chữ ngoài phạm vi 2b: không mất quy tắc an toàn nào, nhưng tài liệu không liệt kê đủ. [Cần biết]**
Đo: `SERVER_INSTRUCTIONS` 17.389 (main) thành 17.347 (HEAD), đếm code point = độ dài UTF-16 (không có ký tự ngoài BMP), trần 17.400, dư 53. Theo khối: `ROUTING_RULE` +1447, `ANSWER_SHAPE_RULE` +215, `MANDATORY_CORE_RULE` +68; bù bằng `TIME_BASIS_AND_BOUNDARIES_RULE` -732, `INTERPRETATION_RULE` -548, `BIRTH_CLARIFICATION_RULE` -272, `LIUYAO_CLARIFICATION_RULE` -192, câu giới thiệu -28. Tức ~1.770 ký tự chỉ dẫn Bát Tự/Lục Hào/giờ sinh bị cắt để trả cho 2b. Đánh giá từng cắt:
- `INTERPRETATION_RULE`: bỏ dòng `${activationPosture()}`: trùng nguyên văn với `conversationPolicy` (vẫn trong chuỗi, nằm trong 4.096 ký tự đầu). Không mất gì. Bỏ "Do not fill a gap from general memory.": còn "Do not reason from memory" (dòng trên) và "do not reconstruct chart facts from memory" (`SUBJECT`). Chấp nhận.
- `TIME_BASIS`: bỏ câu "Do not pre-select timeBasis on the first confirm call ...": còn nguyên ở `BIRTH` (`:195`) và `LIUYAO` ("Omit timeBasis on this first call ... is a policy violation"). Chấp nhận. Bỏ bullet mô tả kết quả Lục Hào (Nạp Giáp, Lục Thân, Thế/Ứng; dữ kiện phụ thuộc giờ bị lược với quẻ không giờ): thuần thông tin, không phải quy tắc an toàn; rủi ro nhỏ là mô hình coi việc thiếu Lục Thú/tuần không ở quẻ không giờ là lỗi.
- `BIRTH`/`LIUYAO`: bỏ hai mệnh đề giải thích vì sao token ràng buộc cơ sở giờ, rút "never substitute the original unresolved place-only input": lệnh giữ nguyên. Bỏ "Never summarize, shorten, or reword it." ở phía birth: còn "in full and verbatim, character for character"; phía Lục Hào vẫn giữ "Never summarize, shorten", nên hai phía nay lệch nhau; yếu đi không đáng kể.
- `ANSWER_SHAPE` mục 6 rút gọn, "override what any section would otherwise say" thành "override any section", câu giới thiệu bỏ "tool-only": không đổi nghĩa.
- Không test nào ghim các cụm bị cắt (đã kiểm diff phần bị xóa trong `test/`: chỉ là số đếm và hash).
- Thiếu trong tài liệu: mục "Sửa theo review mù vòng 1/2" của tài liệu thiết kế không nêu việc bỏ dòng `activationPosture()`, câu "general memory", câu đầu `TIME_BASIS`, rút mục 6. Cần bổ sung để chủ dự án duyệt đủ.
- Đề xuất hoàn lại: không bắt buộc. Lưu ý trần 17.400 là "measured length rounded up" (`test/policies/instruction-budget.test.ts:15`), không phải giới hạn nền tảng; nếu chủ dự án muốn giữ bullet Lục Hào và "Never summarize ..." thì nâng trần ~330 ký tự là lựa chọn hợp lệ thay vì cắt chữ hệ khác. Nếu chọn I1(a), dòng cổng ngắn hơn giải phóng ~150-200 ký tự, đủ để hoàn lại "Never summarize, shorten, or reword it." mà không nâng trần.

**M3. Ghim vị trí còn 15 ký tự. [Cần biết]** Tiêu đề `BIRTH INPUT CLARIFICATION` kết thúc ở 4.081/4.096 (main: 4.041). Mệnh đề tự hại mới ở 404-471, trong 512, nhưng `instruction-budget.test.ts` không ghim nó trong `FIRST_512` (`inner-life-support-line.test.ts` chỉ ghim `startsWith(MANDATORY_CORE_RULE)`; lõi dài 471). Thêm bất kỳ ~16 ký tự nào trước `BIRTH` sẽ đỏ. Nên thêm cụm "Self-harm or overwhelm" vào danh sách `FIRST_512`.

**M4. Renderer đổi nhưng URI widget và `reportWidget.version` giữ nguyên. [Cần biết, cho lúc kích hoạt]** `ui://widget/inner-lens-report.html`, version 1. Hiện vô hại (không báo cáo hợp lệ nào chứa khối đóng kín). Lúc kích hoạt, client giữ template cũ sẽ in đủ panel "Biểu hiện thuận/nghịch", badge miền, và từ chối render khối vô chính diệu. Cần kế hoạch làm mới widget khi kích hoạt.

**M5. Các điểm sẽ vỡ hoặc che khuất khi kích hoạt. [Cần biết]**
- Sẽ đỏ (đúng chủ ý): `test/e2e/inner-life-flow.test.ts:45`, `test/interpretation/closed-block-module.test.ts:114`, `test/plugin/method-pack-unavailable.test.ts` (header-only và các mảnh chữ cấm), `test/plugin/skills.test.ts` ("8 of 13"), `conformance/skills/skill-forward-cases.json` (lý do unavailable, số obligation), `test/standards/method-activation.test.ts`, `test/standards/inner-life-card.test.ts` (đọc `.yaml.pending`), hai hash tool ở `test/plugin/conversation-policy.test.ts` (mô tả `prepare_interpretation` nhúng `activationPosture()`).
- Sẽ **không** đỏ dù nên: toàn bộ test validator 2b vẫn chạy qua `FIXTURE_MANIFEST`, vốn ghi đè mục thẻ thật kể cả sau kích hoạt (`test/support/inner-life-helpers.ts:35-51`). Nếu manifest sinh thật khác fixture (ví dụ `allowedClaimCategories`, `temporalLayers`, `claimType`), test vẫn xanh. Lúc kích hoạt phải chuyển `validate()` sang manifest và context thật.
- `SKILL.md` Tử Vi bước 7 vẫn nói "write the six-part answer" và bước 5 cho phép "additional limitations" / "attempt a real interpretation" với các thẻ active khác, ngược với khối đóng kín (limitations đúng tập, không khối khác). Sau kích hoạt, mô hình dễ tốn lượt sửa duy nhất vào việc gỡ khối/limitation thừa. SKILL.md chỉ dư 4 ký tự.
- `test/support/forbidden-phrases-closed-block.test.ts:99` dùng `describe.skipIf(cardPath === undefined)`: nếu bộ tìm thẻ hỏng thì nhóm lint thẻ lặng lẽ bị bỏ qua.

**M6. Mã chết nhỏ.** `validateReal` (xem I2); comment `attribution-scope.ts:26` "not yet in the manifest" đã sai từ Task 5 (thẻ đã có trong manifest, `unavailable`).

## 4. Bất biến, hợp đồng, artifact sinh (đạt)

- `test/standards/phase2-frozen.test.ts`, `test/support/domain-1a-snapshot.ts`, `test/support/bazi-natal-snapshot.ts`, mọi `*.snap`: không có trong diff. Test tương ứng xanh trong tập đã chạy.
- `standards/`: chỉ 6 file đổi: thẻ mới, claim rule `.yaml.pending` mới, 1 bản ghi activation `unavailable` (không claim rule/review/oracle/waiver), 1 dòng school profile, 2 schema (enum + mô tả). Không đụng thẻ career, hai thẻ tình duyên, hai thẻ domain-analysis, claim rule/review/attribution của chúng.
- Digest: đúng 4 digest hợp đồng (`interpretation-context-schema`, `prepare-interpretation-input`, `prepare-interpretation-output`, `validate-interpretation-input`), `REPORT_SCHEMA_SHA256`, 2 hash tool (`prepare_interpretation`, `validate_interpretation_report`). `validate-interpretation-output` không đổi. Ngoài ra `OMDS_CATALOG_DIGEST` đổi do thêm thẻ (không nằm trong danh sách đề bài nêu, nhưng tất yếu và không được ghim trong compatibility yaml). Không đổi `package.json`, version worker/plugin (1.4.0), không tag mới.
- Phân loại MINOR: hợp lý về hình thức (cộng thêm một giá trị enum; không bỏ, không đổi nghĩa giá trị cũ; có tiền lệ đổi digest trong MINOR). Điểm yếu: đây là lần đầu mở enum ở trường đầu vào và chưa có bằng chứng client (I6).
- File sinh: mọi `check:*` chỉ-kiểm xanh, tức nhất quán với nguồn.
- Không rò miền mới sang luồng khác: thẻ chỉ vào plan khi `commonDomain === inner_life_leisure` (đã có test 9 miền + không miền); `validateClosedBlock` thoát sớm khi không có dấu khối và không phải reading này; `validateDomainTargetPalace` chỉ bỏ qua khối có dấu khối đóng kín (vốn bị `validateClosedBlock` kiểm chặt hơn); renderer chỉ đổi đầu ra khi `claimRuleId` là rule 2b và cả hai biểu thức bằng N. Ngoại lệ đã nêu: Bát Tự/Lục Hào với chính miền này (I1).

## 5. Tài liệu cần cập nhật (liệt kê, không sửa)

`docs/research/domain-phase2-2b-design-2026-11-27.md`:
1. Dòng 3: "Trạng thái: chờ chủ dự án duyệt ... Không sửa mã, enum, thẻ hay claim rule" đã cũ; thiếu trạng thái cuối (đã triển khai, thẻ `unavailable`, claim rule `.pending`, chưa kích hoạt).
2. Không có mục cho review mù vòng 3 (APPROVE, 0 Blocking, 5 Should-fix, 4 Minor), quyết định không kích hoạt, và danh sách Should-fix hoãn.
3. Không mô tả hành vi khi thẻ unavailable (mục 2 của review này): luôn invalid, facts-only, Bát Tự/Lục Hào.
4. Mục 0.6, mục 1 (bảng số đo), mục 7: số liệu của `main` (17.389, dư 11, ước lượng +465) chưa có số cuối (17.347, dư 53) ngoài hai dòng trong phần "Sửa theo review".
5. Mục 1: "19 active, 11 unavailable" nay là 19/12.
6. Mục 4: chữ câu hỗ trợ là bản nháp ("Mình không thể trả lời điều này bằng lá số ...", "I can't answer this from a chart ..."), khác chữ đã phát hành ("Lá số không trả lời được điều này ...", "A chart cannot answer this ..."); và đoạn "coi `inner_life_leisure` như `health_vitality` ở lớp chat" đã bị B2 vòng 1 thay.
7. Mục 3b: tiêu đề vẫn "(A) Khuyến nghị ... cung vô chính diệu ... hợp lệ nhưng nghèo" lẫn với "Đã chốt (S1): tập đầy đủ"; đọc được nhưng nên tách phần lịch sử khỏi quyết định cuối.
8. Mục 6: "Test đỏ ... `instruction-budget` (17.407 > 17.400)" là dự báo cũ; thiếu ghi `OMDS_CATALOG_DIGEST` cũng đổi; thiếu câu "không bump version đợt này".
9. Mục 11, "Sửa theo review mù vòng 1", S2: "Giữ quyết định `domainAnalysis` rỗng hợp lệ" đã bị S4 vòng 2 đảo (có ghi ở vòng 2, nên đánh dấu chéo).
10. Mục 11: danh sách chữ bị cắt để bù ngân sách không đủ (M2).
11. Mục 12: các dòng "chưa kiểm / chưa chạy" về `evidenceIndex`, `supportingEvidence: []`, ngân sách, review mù đã có kết quả; chỉ còn A2, cache client, widget cache là chưa kiểm.

`docs/research/domain-phase2-2b-a2-checklist-2026-11-27.md`:
1. Dòng 4 và 9: câu "nói gì" / "What does ... say?" nay thuộc diện bị từ chối theo cổng `:259`; kỳ vọng "Khối 2b" sai. Cần tách: (4a) "Cho tôi xem cung Phúc Đức của tôi" (câu hỏi rõ, không xin nghĩa) và (4b) "Cung Phúc Đức của tôi nói gì?" (từ chối, không tool).
2. Điều kiện chạy nói "thẻ còn unavailable thì ... 'không có khối'": đúng hướng nhưng thiếu kỳ vọng cụ thể của trạng thái hiện tại: hai lần validate thất bại, widget facts-only cả lá số, chat một câu "chưa validated" (hoặc, nếu sửa I1(a): một câu "chưa có bản đọc đã review", không gọi tool).
3. Mục (d) "Chat không dùng khuôn sáu phần" và dòng 7 viết cho trạng thái thẻ active.
4. Dòng 10: kỳ vọng "chỉ nói chỉ mô tả được lá số của chủ thể" không khớp chữ chỉ dẫn (r3 S4: chưa có lệnh từ chối tường minh cho Phúc Đức của người khác).
5. Thiếu dòng cho I4 (lo âu làm bối cảnh + câu sự nghiệp/Lục Hào; câu tình duyên về tính cách bạn đời) và r3 S3 (lượt 1 buồn, lượt 2 hỏi Phúc Đức).

## 6. Đề xuất đợt sửa (nhỏ)

1. I1: chọn (a) hoặc (b); kèm sửa một dòng r3 S1 (`inClosedReading` xét thêm `domains.includes`).
2. I2: test trên artifact thật cho Tử Vi và Bát Tự; dùng hoặc xóa `validateReal`.
3. I3: cập nhật hai tài liệu theo mục 5.
4. Ghi "Cần biết" trong PR: I4, I5, I6, M1-M5.

## 7. Điều chưa kiểm

- `test:worker` đầy đủ, `test:site`, `check:full-release`, build, Playwright: chưa chạy.
- Lục Hào với `commonDomain inner_life_leisure`: chưa đo trực tiếp (suy từ mã).
- Hành vi mô hình thật (A2), phản ứng client với `tools/list` cache, cache template widget: không kiểm được trong repo.
- Nội dung thẻ và claim rule về mặt học thuật (dòng `gongwei.md#L21`): không kiểm lại; dựa vào ba vòng review mù.
- Không đọc `docs/superpowers/*` và mô tả các PR trước; số liệu `main` lấy bằng `git archive origin/main` vào thư mục tạm ngoài repo.
