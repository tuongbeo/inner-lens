# Spike tương thích enum `CommonDomain` giá trị thứ 9 (S12), 2026-11

Phạm vi: chỉ đọc. Câu hỏi: thêm `inner_life_leisure` vào `CommonDomain` (spec `docs/superpowers/specs/2026-11-25-domain-framework-phase2-design.md` mục 7.3, dòng 130-131) có an toàn như một bản MINOR (giả định 1.5.0) không.

Phương pháp: HEAD `ce76d95`, cây sạch. Tôi sửa **tạm** trong cây làm việc 4 file (thêm giá trị vào type `CommonDomain` và entry taxonomy ở `src/interpretation/domain-taxonomy.ts`, thêm `inner_life_leisure: "structure-only"` vào `DOMAIN_TIER` ở `src/interpretation/routing.ts`, thêm giá trị vào enum ở `standards/schemas/interpretation-context.schema.json` và `standards/schemas/interpretation-report-v2.schema.json`), chạy `npx tsc -p tsconfig.json --noEmit` (sạch), các lệnh `check:*`, các lệnh `generate:*` và vitest tập trung; rồi `git checkout -- .` (kết thúc `git status --short` rỗng). Không có thay đổi code nào được commit. Thử nghiệm dùng `methodDomains: {}` cho entry mới và `structure-only` cho tier (đúng D4 của spec, dòng 58); nội dung thật của 2b có thể đổi vài chi tiết nhỏ, nhưng không đổi kết luận về hợp đồng enum.

## Quy tắc MINOR/MAJOR trong `src/version.ts`

`src/version.ts` **không** định nghĩa quy tắc phân loại. Nó chỉ là chú thích từng bản và hằng `WORKER_RELEASE_VERSION = "1.4.0"` (dòng 49). Những gì nó cho thấy:

- Dòng 11-14: ngoại lệ 1.0.0 (chọn 1.0.0 thay vì 0.4.0 vì là bản đầu có nội dung diễn giải thật).
- Dòng 15, 20, 29, 36: 1.1.0, 1.2.0, 1.3.0, 1.4.0 đều gắn nhãn "MINOR, additive".
- Dòng 20-22 (1.2.0): "the contract digests of `interpretation-context-schema` and `prepare-interpretation-output` changed" mà vẫn MINOR; chú thích test `test/plugin/conversation-policy.test.ts:50` ghi bản 1.2.0 thêm "one enum member" vào `attributionMatches[].concordance` của output schema.
- Dòng 29-31 (1.3.0): digest `validate-interpretation-output` đổi, concordance trong output bị thu hẹp thành `agree|single-source`, vẫn MINOR.
- Dòng 36-38 (1.4.0): `REPORT_SCHEMA_SHA256` và 4 digest đổi, "every schema change is an optional field, nothing became required", MINOR.

Không có chỗ nào trong repo (đã grep `semver|breaking|MAJOR` trong `docs`, `standards`, `compatibility`, `scripts`, `src/release`) mô tả tiêu chí MAJOR. Cũng không có script hay test nào tự phân loại một thay đổi là MINOR hay MAJOR. Vậy "MINOR" ở đây chỉ là **tiền lệ do con người đặt nhãn**, không phải một cổng máy kiểm tra. Spec dòng 131 cũng nói đúng như vậy ("tiền lệ ... là MINOR"; "Giả định").

## Cách 1.4.0 ghi nhận `commonDomain` (PR #93)

Commit `a485209` (`feat(contract): optional route and commonDomain on the reading contract`, `git show a485209 --stat`, 17 file) và `e076111` (bump 1.4.0, `git show e076111`):

- `compatibility/inner-lens-compatibility.yaml`: sửa tay 4 digest trong `contractDigests` (`interpretation-context-schema`, `prepare-interpretation-input`, `prepare-interpretation-output`, `validate-interpretation-input`); `validate-interpretation-output` giữ nguyên.
- `src/standards/generated/compatibility-manifest.ts`: sinh lại; `REPORT_SCHEMA_SHA256` đổi từ `sha256:67b8c67b...` sang `sha256:01661fae...`.
- Cập nhật hash pin trong `test/plugin/conversation-policy.test.ts` (kèm chú thích dòng 52-53, 56 về Phase 1a), `test/mcp-tool-schema.test.ts`, `test/standards/schema-contracts.test.ts`; sinh lại `references/report-contract.md` và `src/presentation/generated/report-browser-contract.ts`.
- `e076111` đổi `worker.version`, `plugin.version`, 4 `skills.*.version` sang 1.4.0, kèm `package.json`, `.codex-plugin/plugin.json`, `wrangler.jsonc`, `test/plugin/manifest.test.ts`.

Điểm khác biệt quan trọng: 1.4.0 thêm **trường tùy chọn** mới vào `readingContract` (schema `additionalProperties: false`). Giá trị thứ 9 thì **mở rộng enum của một trường đã tồn tại**. Về mặt hình thức đây là hai loại thay đổi khác nhau; tiền lệ 1.2.0 (thêm một enum member vào output `concordance`) gần hơn, nhưng đó là enum ở **đầu ra**, còn đây nằm ở **đầu vào** do model gửi (xem (c)).

## (a) Digest nào đổi

Đo trực tiếp (script gọi `currentPreparedRuntimeContractDigests`, `scripts/generate-compatibility-manifest.ts:547-556`, và `sha256` của file report schema, dòng 559-563):

| Digest | Trước (yaml, dòng 49-65) | Sau thử nghiệm | Đổi? |
|---|---|---|---|
| `interpretation-context-schema` | `7fcf2d66...c246fb` | `6e261b5d...1a77c` | Có (hash byte của file JSON, nguồn là edit JSON) |
| `prepare-interpretation-input` | `2b607a07...e8748` | `1c01ae47...49f0` | Có |
| `prepare-interpretation-output` | `ad7df2bb...64ecf` | `ddd3fde8...de0b` | Có (output nhúng `readingContract`, `contracts.ts:411,431`) |
| `validate-interpretation-input` | `5786ee27...c1c2c` | `f52f8fbc...739a5d` | Có |
| `validate-interpretation-output` | `611c4ba4...51665` | `611c4ba4...51665` | Không |
| `REPORT_SCHEMA_SHA256` (`src/standards/generated/compatibility-manifest.ts:21`) | `01661fae...f655` | `93be05ea...bac6` | Có |

Nguyên nhân: `COMMON_DOMAINS` suy ra từ `DOMAIN_TAXONOMY` (`src/interpretation/routing.ts:9`), đi vào `readingContractSchema` bằng `z.enum(COMMON_DOMAINS)` (`src/interpretation/runtime/contracts.ts:263`); schema này dùng ở input của `prepare_interpretation` (`src/tools/prepare-interpretation.ts:21`) và `validate_interpretation_report` (`src/tools/validate-interpretation-report.ts:123`), và ở hai output schema (`contracts.ts:411,431`).

Không đổi: `report.version` (`inner-lens.interpretation-report.v2`, đọc từ `generate-compatibility-manifest.ts:399`), `runtimeManifest`, widget, calculator, school, method. `get_service_capabilities` và `get_cross_method_overlap` không đổi hash công khai vì `commonDomain` ở đó là `z.string()` (`src/server/create-server.ts:79-82`, `src/tools/cross-method-overlap.ts:31`).

Việc phải làm tay để mọi check xanh lại: sửa 4 digest trong yaml (generator chỉ **kiểm**, không tự ghi digest; `npm run generate:compatibility` chạy trước khi sửa yaml báo `Compatibility mismatch: prepared runtime contract interpretation-context-schema is not pinned to its checked-in artifact`); sau đó `generate:compatibility`, `generate:report-browser-contract`, `generate:skills` sinh lại phần còn lại. Sau các bước đó `check:compatibility` và `check:plugin` ("Plugin package conformance passed.") xanh.

## (b) Test/check nào fail

Trước khi sinh lại gì (chỉ sửa 4 file): `npm run check:compatibility` fail (`Compatibility mismatch: ... interpretation-context-schema is not pinned ...`); `check:report-browser-contract` fail (`Report browser contract is stale`); `check:skills` và `check:plugin` fail (`Generated Plugin Skills are stale: references/report-contract.md`). `check:runtime-manifest` và `check:omds` không đổi (xanh).

Vitest trên `test/mcp-tool-schema.test.ts test/standards test/prepare-interpretation-tool.test.ts test/plugin test/interpretation test/http.test.ts test/e2e/domain-framework-flow.test.ts`: 13 fail / 1499 pass (1512), trong 6 file. Phần lớn là hệ quả của artifact chưa sinh lại (`compatibility-manifest.test.ts`, `package-check.test.ts` x6, `skills.test.ts` x2, `composed-gate-adversarial.test.ts` x2).

Sau khi sửa yaml và sinh lại, còn **2 fail** trong nhóm đó (2/1512), là các pin cố ý, phải sửa tay trong 2b:

1. `test/mcp-tool-schema.test.ts:90`: `expect(contract.properties.commonDomain.enum).toHaveLength(8)` (nhận 9).
2. `test/plugin/conversation-policy.test.ts:54` và `:57`: hash pin của `prepare_interpretation` và `validate_interpretation_report` (so sánh tại dòng 280-281). Tôi xác nhận bằng cách ghi tên tool lệch hash ra file: đúng hai tool này lệch, các tool khác (kể cả `get_service_capabilities`, `get_cross_method_overlap`) không lệch.

Chạy thêm `test/policies test/server test/reports test/presentation` (7 file) sau khi sinh lại: 1 fail, và là phát hiện mới so với nhận định trong spec:

3. `test/policies/instruction-budget.test.ts:55`: `expected 17407 to be less than or equal to 17400` (`MAX_LENGTH = 17_400`, dòng 15). Lý do: `ROUTING_RULE` nội suy `COMMON_DOMAINS.join(", ")` (`src/policies/conversation-policy.ts:259`), nên tên giá trị mới (+20 ký tự, 17.387 -> 17.407) vào thẳng `SERVER_INSTRUCTIONS`. Spec C8 (dòng 74) ước còn dư khoảng 13 ký tự, nên không đủ chỗ; 2b phải cắt chữ ở chỗ khác trong instructions, hoặc tăng ngân sách có chủ đích, hoặc bỏ giá trị này khỏi chuỗi liệt kê (nhưng khi đó model không biết giá trị hợp lệ, trừ khi nó đọc `inputSchema`).

Phạm vi chưa chạy: không chạy toàn bộ `npm test` (worker + site), không chạy e2e Playwright. Có thể còn test đếm 8 domain hoặc pin khác ngoài các thư mục trên; grep `commonDomain`/`toHaveLength(8)` trong `test/` chỉ thấy test ở mục 1. Cũng chưa chạy `check:foundation-release`.

Tóm lại: không test nào fail **vì lý do tương thích ngữ nghĩa** (không có test nào mô phỏng client cũ). Mọi fail đều là pin hash, đếm số, hoặc artifact sinh ra, sửa được cơ học, cộng với ngân sách instructions.

## (c) Client cũ nhận giá trị mới ở đâu

Giá trị đi qua cả đầu vào lẫn đầu ra, theo bốn đường:

1. **Đầu vào do model gửi (đường chính)**: `readingContract.commonDomain` trong `prepare_interpretation` và `validate_interpretation_report` (các dòng ở (a)). Model chọn giá trị theo `inputSchema.enum` công khai và theo danh sách chữ trong `SERVER_INSTRUCTIONS` (`conversation-policy.ts:259`) và Skill được sinh.
2. **Đầu ra là bản echo của đầu vào**: `readingContract` trong `prepare_interpretation` output và trong `reportScaffold`/report header (`contracts.ts:411,431`; `src/interpretation/runtime/report-scaffold.ts:122`). Server chỉ trả `inner_life_leisure` ở đây nếu model đã gửi nó, nên client chỉ nhận lại giá trị chính nó đã đưa vào.
3. **Đầu ra do server chủ động phát, không cần model gửi**: `get_service_capabilities.domainTaxonomy` (`create-server.ts:306`, `DOMAIN_TAXONOMY` trả nguyên) và các entry của `get_cross_method_overlap` (`src/interpretation/cross-method-overlap.ts:17-31`). Hai chỗ này khai báo `z.string()`, nên schema công khai không đổi và client không thể dùng enum cũ để từ chối chúng ở tầng schema; nhưng dữ liệu của chúng có phần tử mới mà client cũ chưa từng thấy.
4. **Văn bản chỉ dẫn model**: danh sách enum trong server instructions và `references/report-contract.md`/`skills/` (sinh ra).

Rủi ro tương thích thực sự (không kiểm được trong repo): client giữ **bản cache `tools/list` cũ** (enum 8 giá trị) nhưng model nhận instructions/Skill mới (có `inner_life_leisure`), hoặc ngược lại. Nếu client (ví dụ connector ChatGPT) kiểm tra đối số tool với schema đã cache trước khi gửi, một lệnh gọi với giá trị thứ 9 có thể bị từ chối ở phía client. Ngược chiều (cache mới, instructions cũ) thì vô hại: giá trị cũ vẫn nằm trong enum mới. Về phía server, server mới nhận mọi giá trị cũ bình thường (mở rộng enum không làm hẹp chấp nhận).

Về phía validator server: report/Skill cũ không gửi `commonDomain` hoặc gửi 8 giá trị cũ vẫn qua (trường tùy chọn, enum chỉ nở). `test/e2e/domain-framework-flow.test.ts` và `test/standards` xanh sau khi sinh lại, nên đường server -> server không gãy.

## (d) Khuyến nghị

**UNSURE** (nghiêng về MINOR về mặt hình thức, nhưng chưa đủ bằng chứng để xác nhận).

Lý do nghiêng MINOR:
- Mở rộng enum là thay đổi cộng thêm phía server: server mới chấp nhận tập giá trị lớn hơn, không giá trị cũ nào bị loại; không trường nào thành bắt buộc; `report.version` (`inner-lens.interpretation-report.v2`) không đổi.
- Tiền lệ trong `src/version.ts:20-22, 29-31`: 1.2.0 và 1.3.0 đổi digest hợp đồng (kể cả thêm một enum member ở output) vẫn là MINOR.
- Không test hay script compat nào fail vì ngữ nghĩa; mọi fail đều cơ học (mục (b)).

Lý do không chốt MINOR:
1. Tiền lệ enum của 1.2.0 là ở **đầu ra** (client phải chịu giá trị lạ), không phải enum **đầu vào** (client có thể giữ schema cũ và bị từ chối). Chưa có tiền lệ cho enum đầu vào.
2. Không có định nghĩa MAJOR/MINOR bằng văn bản hay cổng máy trong repo (đã nêu ở trên), nên "MINOR" là quy ước, không phải kết quả kiểm.
3. Hành vi client với schema cache (ChatGPT connector, Codex plugin) là **ngoài repo và chưa được kiểm**: không có test nào mô phỏng client giữ `tools/list` cũ; tôi không có tài liệu nền tảng hay quan sát thực tế về việc client có làm mới schema khi `version` đổi hay không.
4. Chưa kiểm chính sách của đợt submit/Scan Tools (spec S4, dòng 226): thay đổi tool schema sau Scan Tools có thể làm mất hiệu lực bằng chứng submit cũ, và điều đó độc lập với nhãn MINOR/MAJOR.
5. Vấn đề ngân sách `instruction-budget` (mục (b).3) là một ràng buộc thật của 2b, không phải của việc đặt nhãn phiên bản.

Bằng chứng còn thiếu để chuyển UNSURE thành MINOR: (i) xác nhận từ tài liệu nền tảng hoặc thử thực tế rằng client làm mới `tools/list` khi server đổi, hoặc rằng một tool call với giá trị ngoài enum đã cache không bị chặn phía client; (ii) quyết định của chủ dự án rằng mở rộng enum đầu vào được xếp là MINOR (tiền lệ chỉ là quy ước).

Theo Step 3 của brief: vì (d) là UNSURE, **báo chủ dự án trước khi bắt đầu Wave 2b**; Wave 2a và 2c không bị chặn (S12).

Khối lượng việc cơ học nếu chủ dự án chấp nhận MINOR (để lên kế hoạch 2b): 4 file nguồn (taxonomy, `DOMAIN_TIER`, 2 JSON schema), 4 digest tay trong yaml cộng sinh lại ba artifact, 3 pin test (`mcp-tool-schema.test.ts:90`, hai hash ở `conversation-policy.test.ts:54,57`), và cắt khoảng 20 ký tự khỏi `SERVER_INSTRUCTIONS` hoặc nâng ngân sách có chủ đích.
