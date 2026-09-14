# Inner Lens MCP — audit sau rejection, 2026-09-14

## Kết luận và phạm vi

**NO-GO cho resubmit tại thời điểm audit.** Đã sửa các lỗi có thể tái hiện và thêm regression ở tool layer. Chưa deploy, Scan Tools, kiểm chứng ChatGPT Web/Mobile hoặc xác nhận đầy đủ interpretation của năm 2027. Không đánh đồng test calculator với end-to-end model acceptance.

Source được kiểm tra: `tuongbeo/inner-lens`, main commit `bed96f8df941a8e6f758c13f22cee4f0df3c9d62`. Đọc source qua GitHub connector vì clone trực tiếp thiếu credential. Chỉ dùng fixture người dùng cung cấp trong yêu cầu audit; không dùng external memory để dựng chart.

## Root cause và bản sửa

| Flow | Bằng chứng | Nguyên nhân / bản sửa | Giới hạn kết luận |
|---|---|---|---|
| Manual Liuyao | Production connector trả `LIUYAO_CALCULATION_FAILED` với `[7,8,9,7,8,6]`, confirmed question, không cast time. Calculator main pass trong Node; fail trong VM cấm string code generation, stack trỏ `Ajv2020.compileSchema`. | `buildLiuyaoTemporalContext` lazy-compile JSON Schema trong request đầu tiên, kể cả timeless cast. Chuyển sang AJV standalone validator sinh tại build time; giữ nguyên schema và validation. Thêm generator + drift check vào conformance. | Đã chứng minh defect trên audited source và tái hiện production symptom; chưa có production stack trace hoặc deployment SHA để gắn hai bản một cách tuyệt đối. |
| Birth/casting confirmation | Runtime có summary trong `content[0].text`, nhưng không có trong `structuredContent` hay output schema. | Contract không bảo đảm summary tồn tại trên bề mặt model được hướng dẫn dùng. Thêm `structuredContent.confirmationSummary`, schema và description tương ứng, cùng một chuỗi với content. | Không kết luận summary hoàn toàn không được trả: audit trực tiếp nhìn thấy nó trong content. UI/model relay vẫn cần Web/Mobile test. |
| Địa danh của Positive 2 | Production và local không nhận `Ho Chi Minh City, Vietnam`; alias không kèm country hoạt động. | Lookup alias trước đó đòi khớp cả chuỗi. Bỏ suffix country được nhận diện chỉ khi lookup alias; giữ phân loại partial/exact và không chấp nhận suffix Canada. | Không mở rộng thành geocoder; giữ bảng địa danh hiện hành. |
| Question horizon | `next three months` cho `unspecified`, dù `3 months` được nhận. | Bổ sung nhận diện cụm “three months”; không dựng ngày tương lai. | Classification vẫn optional; không có classification thì không đoán từ clock. |
| Service capabilities | `monthDayStrength` và `voidBranches` khai báo `not-yet-calculated` trong khi timed calculator đã có các trường đó. | Đồng bộ capability labels thành `calculated-when-casting-time-supplied`. Giữ Liuyao trong production scope. | Không biến time-dependent facts thành có sẵn ở timeless cast. |
| Negative routing | Instructions/tool guidance thiếu loại trừ rõ ba hệ ngoài scope. | Thêm rule không gọi Inner Lens cho Western astrology, Tarot, Numerology; không tự thay bằng ba hệ được hỗ trợ. | Metadata tests không phải model-routing eval. Ba prompt vẫn cần zero-call trace trên Web và Mobile. |

Cloudflare cho phép eval trong startup với compatibility date tương ứng, nhưng không phải trong request. Vì vậy lỗi lazy compilation có thể bị Node unit tests bỏ sót; không cần nới runtime permissions. [Cloudflare compatibility flags](https://developers.cloudflare.com/workers/configuration/compatibility-flags/#enable-eval-during-startup). Hướng sửa standalone giữ validation và loại runtime compilation theo [AJV standalone guide](https://ajv.js.org/standalone.html).

## Audit 11 tools

| Tool | Kết quả / điểm cần giữ |
|---|---|
| `confirm_birth_details` | Thêm explicit summary; defaults và token payload vẫn chung nguồn với generation. |
| `generate_personal_profile` | Bazi/Ziwei fixtures pass qua MCP HTTP; lặp input cho cùng canonical facts. Token phải đi cùng resolved timezone/longitude và đúng field set. |
| `confirm_casting_details` | Thêm explicit summary; token/time normalization giữ nguyên. |
| `cast_liuyao` | Vẫn là random three-coin cast có confirmation token, sau đó dùng deterministic calculator. Không gọi cho existing lines; không tuyên bố RNG deterministic. |
| `calculate_liuyao_chart` | Fix lazy AJV; sáu hào, changing lines 3/6, primary 55, changed 21; no-time output không sinh Six Spirits. |
| `get_bazi_life_cycle_context` | 2027 và exact canonical payload pass. Đây là context helper, không tự chứng minh career interpretation hợp lệ. Làm rõ tên nested payload trong schema description. |
| `get_bazi_compatibility_context` | Hai exact Bazi payloads pass, trả structural relationship facts; không tự sinh outcome/percentage. Làm rõ nested payload trong description. |
| `get_cross_method_overlap` | Giữ current-conversation evidence boundary; không thay thế interpretation validation hay tự tạo chart. Chạy regression sẵn có riêng. |
| `export_ziwei_chart` | Existing MCP journey tính Ziwei rồi export exact result đã pass. Export không được dùng thay canonical calculation payload. |
| `export_chart_widget` | Kiểm tra bằng regression sẵn có; Web/Mobile rendering vẫn là gate riêng. |
| `get_service_capabilities` | Sửa stale calendrical labels; không né Liuyao. Tool import snapshot cần đối chiếu lại. |

## Những khác biệt còn ảnh hưởng submission

1. **Imported metadata lệch source main.** Connector được cung cấp trong phiên audit có 11 tools, guidance dùng report v1 và output schema không công bố `canonicalResult`/`temporalContext`. Source main đăng ký 16 tools, dùng report v2 cùng `prepare_interpretation` và `validate_interpretation_report`. Production capabilities cũng liệt kê 16. Chưa xác định do deployment drift, stale Scan Tools hay snapshot của phiên. Phải deploy đúng commit, scan và mở phiên mới để xác minh; không tự khẳng định nguyên nhân duy nhất.
2. **Interpretation acceptance chưa trọn vẹn.** Main policy giữ mọi forecast layer annual/monthly/daily/long-cycle unavailable. Positive 4 tính được 2027, nhưng chưa cho phép annual interpretive claims. Không bật method chưa được phê duyệt để làm test pass. Positive 5 cũng cần kiểm tra comparative narrative qua pipeline hiện hành; structural context không tương đương report validation.
3. **Các temporal tools bổ sung ngoài danh sách 11** cũng có lazy AJV trong `bazi/temporal-types.ts` và `ziwei/temporal-types.ts`. Đã thêm RED/GREEN tests và khởi tạo cached validators tại module startup, được compatibility date hiện hành cho phép. Giữ nguyên JSON Schema, custom keyword và semantic validation. Validator report vốn compile tại startup. Thực nghiệm runtime Cloudflare vẫn pending; không thay compatibility flags.
4. **Token không phải bằng chứng xác thực con người hay session cryptography.** Đây là base64 payload có TTL và so sánh fields; checks hiện có kiểm tra missing/malformed/expired/future/mismatch. Việc user thật sự bấm/xác nhận và provenance của conversation được model/Skill policy kiểm soát. Không tuyên bố token có chữ ký hoặc server cô lập conversation bằng session state.

## Test evidence và giới hạn môi trường

- Lần regression cuối sau toàn bộ sửa đổi: **385/385 tests pass trong 31 files**, bao gồm các temporal contract/calculator/tool tests Bazi và Ziwei. Log: `openai-resubmission-verification.txt`. Đây vẫn là targeted regression, không phải full locked CI.
- `npm run test:resubmit`: **15/15 pass**, gồm đúng 5 positive MCP HTTP journeys, 3 negative metadata/enum checks, 3 confirmation/place regressions và 4 calculator/runtime-restriction checks.
- `npm run check:liuyao-validator`: **pass**, generated artifact khớp schema/generator.
- Exporter/compatibility/cross-method/schema/MCP conformance: **38/38 pass trong 7 files**.
- Bộ regression tập trung trước kiểm tra exporter riêng: **175/175 pass trong 17 files**, gồm confirmation/token/place, Liuyao validation/temporal/ganzhi/provenance và existing three-system MCP journeys. Không có test reconstruction từ memory.
- RED được quan sát trước fix: restricted VM → AJV EvalError; hai summary thiếu; city alias không resolve; spelled-out horizon thành unspecified; capability labels stale; thiếu negative routing rule. Sau fix các tests tương ứng pass.
- Chưa chạy full locked CI: npm registry không truy cập được. Dùng dependencies đã có; Vitest local **3.2.7** khác lock project's requested **4.1.11**. AJV **8.20.0** khớp lock. Temporal polyfill 0.5.1 được build tạm từ tag upstream và JSBI 4.3.0 vì package chưa có. Không commit dependency substitutes.
- Broader run đầu tiên có fail do thiếu YAML, thiếu site build và newline trong source materialization; newline đã phục hồi theo Git blob SHA và các pinned-source hash tests đã pass lại. Không coi lần run đó là full-suite pass. Typecheck cuối vẫn bị thiếu module `yaml`; không thêm stub để giả pass.
- Miniflare attempt bị automatic approval review chặn vì phát hiện kết nối `workers.cloudflare.com`, chưa xác định payload. Không retry hay dùng runtime khác để né rejection. Cloudflare runtime test vẫn pending; VM test chỉ kiểm tra điều kiện cấm string code generation.
- Chưa chạy Web, Mobile, model routing hoặc production sau fix. Chưa deploy, merge, resubmit.
- Tạo GitHub tree cho draft PR bị automatic approval review chặn: ownership chưa được xác minh và chưa có explicit authorization tải code cùng birth-data fixtures lên repo. Không có remote commit/branch/PR được tạo thành công. Gói patch đã được bàn giao để review. Sau đó người dùng xác nhận cho phép tải bản sửa cùng fixtures lên `tuongbeo/inner-lens` và tạo draft PR; bản PR này thực hiện ủy quyền đó. Các nhận định chưa deploy/merge/resubmit vẫn giữ nguyên.

## Release gate

- [x] Reproduce production manual-cast failure và confirmation contract mismatch.
- [x] RED → minimal fix → GREEN cho lỗi trong patch.
- [x] 5 positive tool-layer journeys dùng exact canonical payloads; 3 negative metadata guardrails.
- [x] No-time Liuyao giữ null/absence; deterministic canonical repeat checks.
- [ ] Chạy `npm ci` với đúng lock trong môi trường build đầy đủ.
- [ ] Chạy `npm run check:full-release`, `npm run test:resubmit`, `npm run check:liuyao-validator`; lưu exit status và logs. Không bỏ các failed gates.
- [ ] Kiểm chứng actual Worker runtime, bao gồm temporal validators bổ sung đã sửa, trong môi trường được phép.
- [ ] Giải quyết interpretation acceptance Case 4 và xác minh comparative interpretation Case 5 theo method policy hiện hành.
- [ ] Ghi release version + commit SHA; review patch, deploy bản đã kiểm chứng và lưu deployment ID. Không đồng nhất source main với bản đang live nếu chưa có bằng chứng.
- [ ] Chạy production tool smoke trên deployment đó, gồm existing six-line cast không datetime; so sánh canonical facts với local.
- [ ] **Scan Tools** lại; kiểm tra đủ callable tools, input/output schemas, explicit summaries, canonicalResult, Skills và report version nhất quán. Imported Skills là submission-time snapshot theo [OpenAI submission guide](https://developers.openai.com/plugins/deploy/submission).
- [ ] **ChatGPT Web:** chạy nguyên 5 positive + 3 negative trong các chat mới; lưu transcript/tool trace/model/date/version. Xác nhận summary hiển thị, chờ user, exact payload, không cast lại, và negative zero-call.
- [ ] **ChatGPT Mobile:** cùng wording và tiêu chí; kiểm tra cả plain-text fallback, không cắt summary/chart, và follow-up payload. Dữ liệu canonical phải nhất quán với Web; không đòi văn phong interpretation giống từng chữ.
- [ ] Chạy lại cả 8 cases sau lần deploy/Scan Tools cuối cùng. Mọi sửa đổi tiếp theo làm mất hiệu lực bằng chứng của version trước.
- [ ] Chỉ resubmit khi tất cả gates pass; đính đúng 5 positive + 3 negative từ tài liệu test, không dùng bản candidate còn unresolved gate.

**Residual risk:** deployment/snapshot drift; forecast/compatibility interpretation chưa được chứng minh; Web/Mobile routing ngoài khả năng của unit tests; startup compilation của temporal tools cần actual-runtime verification; full build/test chưa chạy đúng dependency lock. Giữ draft PR và NO-GO thay vì tuyên bố submission-ready.
