# Career Attribution Layer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Báo cáo sự nghiệp Bát Tự và Tử Vi có luận điểm thật, mỗi luận điểm truy vết tới văn bản cổ điển đã ghim revision, qua một registry attribution được matcher deterministic và validator kiểm tra.

**Architecture:** Registry YAML (`standards/registry/attributions/`) → generator sinh module TS (Worker không đọc file) → `matchAttributions` thuần chạy trong `prepareInterpretation` → kết quả vào `InterpretationContextV1.attributionMatches` và `preparedContextDigest` → `validateAttributionClaims` tính lại mọi thứ từ catalog đã generate. Evidence của attribution tái sử dụng chuỗi `evidenceId → factPath → canonicalIds` hiện có; chỉ thêm trường optional `attributionId` vào `EvidenceRefV2`.

**Tech Stack:** TypeScript (ESM), vitest, zod, ajv 2020, yaml, tsx; `opencc-js` (devDependency, chỉ dùng ở script/test để chuẩn hóa giản/phồn). Không thêm dependency vào đường chạy của Worker.

**Spec:** `docs/superpowers/specs/2026-10-06-career-attribution-design.md`

## Global Constraints

- `claimType` của claim rule attribution là `"domain-reflection"` (đã có trong `src/standards/types.ts`); **không thêm claim type mới**.
- Hợp đồng báo cáo: thêm trường **optional** `attributionId` vào `EvidenceRefV2`; **không** tạo report v3.
- Registry nằm ở `standards/registry/attributions/{bazi,ziwei}-career.yaml`; nguồn vendored ở `standards/vendor/classics/<văn-bản>/<revid>/`; module sinh ra ở `src/standards/generated/attribution-catalog.ts`.
- Một bản ghi `agree` cần ≥2 nguồn thuộc `lineageGroup` khác nhau; nguồn chưa xác minh dòng truyền thừa không được tính độc lập.
- `quote` Hán phải là substring chính xác của file đã ghim sau chuẩn hóa giản/phồn.
- Chỉ `concordance: "agree"` được đưa vào báo cáo như attribution; `partial`/`conflict` chỉ ở mục "các nguồn khác nhau ở điểm này".
- Nhãn review AI giữ nguyên: `reviewer: "ai-automated-review-no-human-expert"`.
- `reportScaffold.limitations` luôn chứa đúng chuỗi `ATTRIBUTION_REVIEW_LIMITATION` = `"Mapping được trích từ văn bản cổ, đối chiếu và review bằng AI, chưa có chuyên gia con người thẩm định."` khi context có ít nhất một card attribution active.
- `protectedClaims` và các cấm hiện có (điểm số, phần trăm, ngày cụ thể, y tế, pháp lý, tài chính, tử vong, giam giữ, tự hại, tai nạn) giữ nguyên.
- Worker không đọc file hệ thống và không gọi mạng lúc chạy; mọi test không gọi mạng (chỉ script ghim nguồn của Task 2 dùng mạng).
- Fixture lá số: nam, sinh 1991-09-01 21:15 Hà Nội; **không có họ tên**.
- Vòng 1 chỉ chủ đề `career`.

## Decisions made in this plan (beyond the spec; flagged for review)

- **D1. Ziwei dùng card mới, không sửa card cũ.** Spec §4.4 nói "sửa `REQUESTED_DOMAIN_MAPPING` của `ziwei.method.domain-analysis.v1`". Card đó có claim rule đã được review và approved; sửa nó buộc review lại. Plan thay bằng card mới `ziwei.method.career-attribution.v1` với claim rule riêng; `domain-analysis` giữ nguyên.
- **D2. Chọn school Bát Tự cho câu hỏi nghề nghiệp.** Card Bazi attribution thuộc `bazi.school.ziping-structure.v1`, trong khi mặc định hiện là `bazi.school.strength-balancing.v1`. Plan thêm quy tắc vào `interpret-bazi`: khi người dùng không chỉ định school và `readingContract.domains` có `career`, chọn `ziping-structure`; các trường hợp khác giữ mặc định cũ.
- **D3. Role nguồn mới `classical-text`.** Role `method-authority` đòi private owner attestation, không áp dụng được cho sách cổ không có chủ. Plan thêm role `classical-text` (cần pin revision và SHA-256, không cần attestation) và chỉ cho claim rule thuộc card khai báo `attributionCatalog` dùng nó. License nguồn ngoài scope theo quyết định của người dùng.
- **D4. Sửa `ziping-structure` bằng cách thu hẹp `requires`** về chỉ `bazi.school.ziping-structure.v1` (một trong hai hướng mà comment trong `method-activation.yaml` nêu). Từ vựng Thập Thần/ngũ hành không phải prerequisite theo từng lá số.

## Review Focus

Các đầu vào mà spec ngụ ý nhưng không task nào khác kiểm; mỗi dòng có test ở task nêu trong ngoặc.

1. Lá số không khớp attribution nào: báo cáo vẫn hợp lệ, chỉ có limitation, không lỗi (Task 6, Task 8).
2. Cùng một Thập Thần xuất hiện ở hai trụ: mỗi occurrence là match riêng, không đếm đôi (Task 5, Task 8).
3. Quote chứa chữ phồn thể trong khi file ghim là giản thể (và ngược lại): kiểm tra vẫn đúng; quote bịa vẫn bị từ chối (Task 3).
4. Bản ghi `partial`/`conflict` bị báo cáo khẳng định như `agree` (Task 8).
5. Script ghim nguồn bị rate-limit hoặc đứt giữa chừng: không để lại file ghim dở dang, retry có backoff (Task 1).

---

### Task 1: Công cụ ghim nguồn cổ điển và role `classical-text`

**Files:**
- Create: `scripts/pin-classic.ts`, `src/standards/classical-source-pin.ts`
- Modify: `src/standards/method-activation.ts` (type `SourceRole`, hàm `loadMethodActivationRegistry`), `standards/schemas/source-register.schema.json`, `package.json` (script `pin:classic`)
- Test: `test/standards/classical-source-pin.test.ts`, mở rộng `test/standards/source-register.test.ts`

**Interfaces:**
- Produces:
  - `type FetchLike = (url: string) => Promise<{ status: number; text(): Promise<string> }>`
  - `pinClassicPage(opts: { title: string; slug: string; outDir: string; fetch: FetchLike; sleep: (ms: number) => Promise<void>; maxRetries?: number }): Promise<{ revid: number; sha256: string; path: string }>`: lấy revision hiện tại của trang Wikisource qua API (`action=query&prop=revisions&rvprop=ids|content&rvslots=main`), ghi `<outDir>/<slug>/<revid>/<title-sanitized>.txt` và `manifest.json`.
  - `verifyPinnedSource(rootDir: string, record: { pinnedFiles: { path: string; sha256: string }[] }): void`: ném lỗi nếu file thiếu hoặc hash lệch.
  - `SourceRole` thêm giá trị `"classical-text"`; trường source-register mới (bắt buộc với role này): `author`, `era`, `lineageGroup`, `edition`, `citeAs: string[]` (tên dùng để trích dẫn, gồm Hán và Việt), `pinnedFiles[]`.

- [ ] **Step 1: Viết test thất bại** trong `classical-source-pin.test.ts`: (a) `fetch` giả trả 429 hai lần rồi 200 → `pinClassicPage` thành công, `sleep` được gọi hai lần với giá trị tăng dần; (b) `fetch` giả luôn trả 429 → ném lỗi và `outDir/<slug>` **không tồn tại** (không ghi dở); (c) `verifyPinnedSource` ném lỗi với hash sai và với file thiếu. Trong `source-register.test.ts`: record role `classical-text` thiếu `lineageGroup` bị schema từ chối; record có đủ trường và `reviewStatus: "source-checked"` được chấp nhận mà **không** cần attestation.
- [ ] **Step 2: Chạy** `npx vitest run test/standards/classical-source-pin.test.ts test/standards/source-register.test.ts` — kỳ vọng FAIL.
- [ ] **Step 3: Cài `opencc-js`** (`npm i -D opencc-js`) và implement các chữ ký trên. Ghi file chỉ sau khi đã nhận đủ nội dung và tính xong hash (ghi vào thư mục tạm rồi rename). Backoff: `min(2^attempt * 1000, 30000)` ms; mặc định 5 lần.
- [ ] **Step 4: Chạy lại hai test file** — kỳ vọng PASS; chạy `npm run check:omds` — kỳ vọng không đổi.
- [ ] **Step 5: Commit** `feat(standards): classical-text source role and pinning tool`.

### Task 2: Ghim và đăng ký nguồn (task dữ liệu, cần mạng)

**Files:**
- Create: `standards/vendor/classics/**` (do `pin-classic.ts` sinh), `docs/research/classics-survey-2026-10.md`
- Modify: `standards/sources/source-register.yaml`

**Interfaces:**
- Consumes: `pinClassicPage`, `verifyPinnedSource` (Task 1).
- Produces: các `sourceId` dùng ở Task 10–12, dạng `classic.<slug>` (ví dụ `classic.ziwei-doushu-quanshu`, `classic.ditiansui`, `classic.qiongtong-baojian`, `classic.sanming-tonghui`, và nguồn thay thế cho 《子平真詮》 nếu tìm được), mỗi nguồn có `lineageGroup`, `author`, `era`, `edition`, `pinnedFiles`.

- [ ] **Step 1: Throttle:** chạy script mỗi lần một trang, cách ≥45 giây (Wikisource đang rate-limit proxy dùng chung). Ghim các trang đã khảo sát: 《紫微斗數全書》 (卷一, 卷二, 卷三, 全覽), 《滴天髓》 (các chương), 《穷通宝鉴》, 《三命通會》 (các 卷 liên quan đến quan, sát, tài, thực thần, thương quan, ấn).
- [ ] **Step 2: Tìm 《子平真詮》** thử các tiêu đề `子平真诠`, `子平真詮評註`, tìm theo nội dung; nếu không có bản số hóa dùng được, ghi vào survey và chọn nguồn thay thế độc lập, hoặc ghi rõ Bát Tự chưa đạt concordance (khi đó Task 10 chỉ được phép tạo bản ghi `partial`/`conflict`, không `agree`).
- [ ] **Step 3: Với mỗi nguồn quyết định `lineageGroup`** và ghi lập luận trong survey: sách tổng hợp chép lại tác phẩm trước nó dùng chung `lineageGroup` với tác phẩm gốc; nguồn không xác minh được dòng truyền thừa ghi `lineageGroup: "unverified"` (không được tính độc lập ở Task 3).
- [ ] **Step 4: Đăng ký vào `source-register.yaml`** với role `classical-text`, `reviewStatus: "source-checked"`, `pinnedFiles` kèm SHA-256.
- [ ] **Step 5: Chạy** `npm run check:omds && npx vitest run test/standards/source-register.test.ts` — kỳ vọng PASS (gồm `verifyPinnedSource` trên mọi nguồn mới).
- [ ] **Step 6: Commit** `data(sources): pin classical texts from Wikisource`.

### Task 3: Schema, loader và kiểm tra bản ghi attribution

**Files:**
- Create: `standards/schemas/attribution.schema.json`, `src/standards/attribution-catalog.ts`, `src/standards/attribution-lint.ts`, `standards/registry/attributions/.gitkeep`
- Modify: `src/standards/types.ts`
- Test: `test/standards/attribution-catalog.test.ts`, `test/standards/attribution-lint.test.ts`

**Interfaces:**
- Produces (trong `types.ts`):
  - `type AttributionSubject = { kind: "ten-god-exposed"; tenGodId: CanonicalId; pillar?: "year" | "month" | "day" | "hour"; visibility: "stem" | "hidden" } | { kind: "ziwei-palace-stars"; palaceId: CanonicalId; starIds: CanonicalId[] } | { kind: "ziwei-annual-transformation"; transformationId: CanonicalId; palaceId: CanonicalId }`
  - `interface AttributionSourceRef { sourceId: string; locator: string; quote: string }`
  - `interface AttributionRecord { id: CanonicalId; topic: "career"; schoolProfileId: CanonicalId; methodCardId: CanonicalId; claimRuleId: CanonicalId; subject: AttributionSubject; attributionText: string; sources: AttributionSourceRef[]; concordance: "agree" | "partial" | "conflict"; counterChecks: string[]; reviews: ReviewRecord[] }`
- Produces (`attribution-catalog.ts`): `loadAttributionCatalog(rootDir: string): AttributionRecord[]` (validate bằng ajv schema); `assertAttributionCatalog(records: readonly AttributionRecord[], rootDir: string): void` ném lỗi tổng hợp với id bản ghi sai.
- Produces (`attribution-lint.ts`): `lintAttributionText(text: string): string[]` trả danh sách vi phạm (rỗng = sạch).

- [ ] **Step 1: Viết test thất bại** `attribution-catalog.test.ts` (dùng nguồn giả đặt trong thư mục tạm, không đụng vendor thật): (a) quote đúng nguyên văn → qua; (b) quote bịa → lỗi nêu id; (c) **Review Focus 3**: nguồn ghim bằng chữ giản thể, quote viết phồn thể (và ngược lại) → qua; (d) `agree` với hai nguồn cùng `lineageGroup` → lỗi; (e) `agree` với một nguồn `lineageGroup: "unverified"` → lỗi; (f) `partial`/`conflict` cho phép một nguồn; (g) `reviews` thiếu hoặc không có `ai-automated-review-no-human-expert` → lỗi. `attribution-lint.test.ts`: chuỗi `"Theo 《子平真詮》, Chính Quan lộ can tháng thường được gán với …"` → `[]`; `"Bạn chắc chắn sẽ thăng chức"` → có vi phạm; chứa `"85%"` → vi phạm; không bắt đầu bằng `"Theo 《"` → vi phạm; chứa từ khóa protected-claim (`"bệnh"`, `"kiện tụng"`) → vi phạm.
- [ ] **Step 2: Chạy** hai file test — kỳ vọng FAIL.
- [ ] **Step 3: Implement** schema JSON (discriminated `subject` bằng `oneOf`), loader dùng `yaml` + `Ajv2020` như `claim-rule-review.ts`, và `assertAttributionCatalog`: chuẩn hóa giản→phồn bằng `opencc-js` (`Converter({ from: "cn", to: "tw" })`) cho cả file ghim và quote trước khi so substring; đọc file ghim qua `pinnedFiles` của source trong register. Linter: danh sách regex cố định (mẫu "Theo 《…》", cấm `%`, số điểm, các cụm khẳng định chắc chắn, các từ khóa protected-claims).
- [ ] **Step 4: Chạy lại** hai file test — kỳ vọng PASS.
- [ ] **Step 5: Commit** `feat(standards): attribution catalog schema, loader and source checks`.

### Task 4: Generator, module sinh ra và wiring CI

**Files:**
- Create: `scripts/generate-attribution-catalog.ts`, `src/standards/generated/attribution-catalog.ts`
- Modify: `package.json` (scripts `generate:attributions`, `check:attributions`; thêm `npm run check:attributions` vào `check:conformance`)
- Test: `test/standards/attribution-generator.test.ts`

**Interfaces:**
- Consumes: `loadAttributionCatalog`, `assertAttributionCatalog` (Task 3).
- Produces: `export const attributionCatalogData: { version: 1; records: readonly AttributionRecord[]; sources: Record<string, { title: string; citeAs: string[]; lineageGroup: string }> }` và `export type AttributionCatalogData = typeof attributionCatalogData`.

- [ ] **Step 1: Viết test thất bại:** `generateAttributionCatalogModule(rootDir)` trả chuỗi TS có chứa `export const attributionCatalogData`; chạy hai lần cho cùng đầu vào cho kết quả byte-identical; `--check` ném lỗi khi file sinh ra lệch với YAML.
- [ ] **Step 2: Chạy test** — kỳ vọng FAIL.
- [ ] **Step 3: Implement** theo mẫu `scripts/generate-omds.ts` (`--write`/`--check`, sắp xếp key ổn định). `sources[*].citeAs` lấy từ register (ví dụ `["《紫微斗數全書》", "Tử Vi Đẩu Số Toàn Thư"]`); thêm trường `citeAs: string[]` vào schema register ở Task 1 nếu chưa có.
- [ ] **Step 4: Chạy** `npm run generate:attributions && npm run check:attributions && npx vitest run test/standards/attribution-generator.test.ts` — kỳ vọng PASS (catalog rỗng hợp lệ).
- [ ] **Step 5: Commit** `feat(standards): generate attribution catalog module`.

### Task 5: Matcher cho subject natal

**Files:**
- Create: `src/interpretation/runtime/attribution-matcher.ts`, `test/support/career-fixture.ts`
- Test: `test/interpretation/attribution-matcher.test.ts`

**Interfaces:**
- Consumes: `EvidenceIndexEntry` (`contracts.ts`), `AttributionRecord` (Task 3), `attributionCatalogData` (Task 4).
- Produces:
  - `interface AttributionMatch { attributionId: CanonicalId; methodCardId: CanonicalId; claimRuleId: CanonicalId; concordance: "agree" | "partial" | "conflict"; temporalLayer: TemporalLayerV2; evidenceIds: string[]; sourceIds: string[] }`
  - `matchAttributions(input: { system: InsightSystem; canonical: unknown; evidenceIndex: readonly EvidenceIndexEntry[]; records: readonly AttributionRecord[] }): AttributionMatch[]` (thuần, sắp xếp theo `attributionId` rồi `evidenceIds[0]`).
  - `test/support/career-fixture.ts`: `buildCareerFixtures(): Promise<{ bazi: BaziProfile; ziwei: ZiweiProfile }>` (tạo bằng `BaziCalculator`/`ZiweiCalculator` với nam, 1991-09-01 21:15, Hà Nội; mô phỏng helper `baziFixture` trong `test/standards/method-prerequisite-satisfiability.test.ts`).

- [ ] **Step 1: Viết test thất bại** với `records` tự dựng trong test (không phụ thuộc catalog thật): (a) subject `ten-god-exposed` {Chính Quan, pillar `month`, `stem`} khớp đúng một lần trên fixture khi trụ tháng có Chính Quan ở can (khẳng định bằng `evidenceIds` trỏ tới `pillars[1].tenGodIds[0]`); (b) **Review Focus 2**: Thập Thần xuất hiện ở hai trụ khi subject không chỉ `pillar` → hai match riêng, `evidenceIds` phân biệt; (c) `visibility: "hidden"` dùng alignment của card ziping (trụ ngày: `tenGodIds[i]` ẩn; các trụ khác: `tenGodIds[i+1]`); (d) subject `ziwei-palace-stars` {Quan Lộc, [Thái Dương, Thái Âm]} khớp trên fixture Tử Vi với `evidenceIds` gồm entry của `palaces[i].palaceId` và từng `stars[j].starId`; thiếu một sao → không khớp; (e) **Review Focus 1**: `records` rỗng hoặc không khớp → trả `[]`; (f) kết quả giống hệt khi gọi hai lần.
- [ ] **Step 2: Chạy** `npx vitest run test/interpretation/attribution-matcher.test.ts` — kỳ vọng FAIL.
- [ ] **Step 3: Implement** `matchAttributions`: duyệt `canonical` (đã được `buildEvidenceIndex` kiểm shape) theo `factPath` để tìm entry khớp trong `evidenceIndex` thay vì tự tạo evidenceId; mọi `evidenceId` trả về phải tồn tại trong `evidenceIndex`. Subject kind `ziwei-annual-transformation` ném `Error("unsupported subject kind")` cho tới Task 12.
- [ ] **Step 4: Chạy lại test** — kỳ vọng PASS.
- [ ] **Step 5: Commit** `feat(interpretation): attribution matcher for natal subjects`.

### Task 6: Tích hợp vào context đã chuẩn bị

**Files:**
- Modify: `src/interpretation/runtime/contracts.ts` (`InterpretationContextV1.attributionMatches`, zod schema), `src/interpretation/runtime/prepare-interpretation.ts`, `src/interpretation/runtime/report-scaffold.ts`, `standards/schemas/interpretation-context.schema.json`
- Test: `test/interpretation/prepare-interpretation.test.ts` (mở rộng), `test/interpretation/prepared-context-digest.test.ts` (mở rộng)

**Interfaces:**
- Consumes: `matchAttributions` (Task 5), `attributionCatalogData` (Task 4).
- Produces:
  - `InterpretationContextV1.attributionMatches: AttributionMatch[]` (luôn có mặt, có thể rỗng).
  - `export const ATTRIBUTION_REVIEW_LIMITATION: string` trong `report-scaffold.ts` (chuỗi trong Global Constraints).
  - `buildReportScaffold(header, methodPlan)` thêm `ATTRIBUTION_REVIEW_LIMITATION` vào `limitations` khi `methodPlan` có card active mà `methodCardId` nằm trong tập `attributionCardIds` (xuất từ catalog: các `methodCardId` của bản ghi).

- [ ] **Step 1: Viết test thất bại:** (a) `prepareInterpretation` trên fixture Bát Tự với catalog test (inject qua tham số tùy chọn `attributionRecords?` của `PrepareInterpretationInputV1`, mặc định `attributionCatalogData.records`) trả `attributionMatches` đúng như matcher; (b) `preparedContextDigest` **đổi** khi `attributionMatches` đổi; (c) `limitations` chứa `ATTRIBUTION_REVIEW_LIMITATION` khi có card attribution active và **không** chứa khi không có; (d) **Review Focus 1**: `attributionMatches: []` vẫn parse được bởi `interpretationContextSchema`.
- [ ] **Step 2: Chạy** hai file test — kỳ vọng FAIL.
- [ ] **Step 3: Implement:** gọi matcher sau `buildEvidenceIndex`, thêm vào object đưa vào `preparedContextDigest({ ... attributionMatches })` và vào `context`; cập nhật zod schema và JSON schema.
- [ ] **Step 4: Chạy lại** hai file test và `npx vitest run test/interpretation test/prepare-interpretation-tool.test.ts` — kỳ vọng PASS.
- [ ] **Step 5: Commit** `feat(interpretation): carry attribution matches in prepared context`.

### Task 7: Hợp đồng báo cáo — `attributionId` optional

**Files:**
- Modify: `src/reports/v2-types.ts`, `standards/schemas/interpretation-report-v2.schema.json`, `src/interpretation/runtime/facts-only-fallback.ts` (chỉ khi type yêu cầu), các nơi parse `EvidenceRefV2` bằng zod (`grep -rn "provenanceRef" src/reports src/interpretation`)
- Test: `test/standards/schema-contracts.test.ts` (mở rộng), `test/interpretation/runtime-contracts.test.ts` (mở rộng)

**Interfaces:**
- Produces: `EvidenceRefV2.attributionId?: CanonicalId`.

- [ ] **Step 1: Viết test thất bại:** evidence có `attributionId` hợp lệ qua schema; `attributionId` không phải canonical id bị từ chối; báo cáo cũ không có trường vẫn qua (**tương thích ngược**); `additionalProperties` của evidence vẫn cấm trường lạ.
- [ ] **Step 2: Chạy** hai file test — kỳ vọng FAIL.
- [ ] **Step 3: Implement** thay đổi additive ở type, JSON schema và mọi zod parser của `EvidenceRefV2`.
- [ ] **Step 4: Chạy lại** hai file test và `npm run check:report-browser-contract` (regenerate bằng `npm run generate:report-browser-contract` nếu lệch) — kỳ vọng PASS.
- [ ] **Step 5: Commit** `feat(reports): optional attributionId on evidence refs`.

### Task 8: Validator và test adversarial

**Files:**
- Modify: `src/interpretation/runtime/validate-runtime-report.ts` (thêm `validateAttributionClaims` vào luồng validate; thêm error codes), `src/interpretation/runtime/contracts.ts` (nếu mã lỗi nằm trong union)
- Test: `test/interpretation/runtime-report-validation.test.ts` (mở rộng), `test/plugin/composed-gate-adversarial.test.ts` (mở rộng)

**Interfaces:**
- Consumes: `InterpretationContextV1.attributionMatches` (Task 6), `EvidenceRefV2.attributionId` (Task 7), `attributionCatalogData.sources[*].citeAs` (Task 4).
- Produces: mã lỗi `ATTRIBUTION_UNRESOLVED`, `ATTRIBUTION_EVIDENCE_MISMATCH`, `ATTRIBUTION_NOT_AGREED`, `ATTRIBUTION_SOURCE_NOT_NAMED`, `ATTRIBUTION_LINEAGE_DEPENDENT`.

- [ ] **Step 1: Viết test thất bại**, mỗi trường hợp phải bị từ chối với đúng mã: (a) `attributionId` không có trong `attributionMatches` → `ATTRIBUTION_UNRESOLVED`; (b) evidence cite `evidenceId` không thuộc `evidenceIds` của match → `ATTRIBUTION_EVIDENCE_MISMATCH`; (c) **Review Focus 4**: block khẳng định attribution `partial`/`conflict` ở `domainAnalysis` → `ATTRIBUTION_NOT_AGREED`; (d) `centralFinding` + `mechanism` của block không chứa chuỗi nào trong `citeAs` của các nguồn của attribution → `ATTRIBUTION_SOURCE_NOT_NAMED`; (e) hai nguồn cùng `lineageGroup` (catalog giả inject vào context) → `ATTRIBUTION_LINEAGE_DEPENDENT`; (f) block hợp lệ: nêu tên nguồn, `agree`, evidence đúng → `valid: true`; (g) **Review Focus 2**: cùng occurrence cite hai lần → `EVIDENCE_OCCURRENCE_DUPLICATE` hiện có vẫn bắn; (h) văn bản vượt `protectedClaims` trong block attribution vẫn bị chặn bởi kiểm tra cũ.
- [ ] **Step 2: Chạy** hai file test — kỳ vọng FAIL.
- [ ] **Step 3: Implement** `validateAttributionClaims(state, manifest)`: với mỗi `ReportEvidenceReference` có `attributionId`, tra match trong `state.context.attributionMatches`; lineage tính lại từ `attributionCatalogData` (không tin dữ liệu trong báo cáo); kiểm tên nguồn bằng so khớp chuỗi `includes` (không phán đoán ngữ nghĩa, theo tinh thần `BOUNDED_COUNTERCHECK_LIMITATION`).
- [ ] **Step 4: Chạy lại** hai file test — kỳ vọng PASS.
- [ ] **Step 5: Commit** `feat(validator): validate attribution claims`.

### Task 9: Kích hoạt `ziping-structure` (D4)

**Files:**
- Modify: `standards/method-cards/bazi/ziping-structure-v1.yaml` (`requires`), `standards/activation/method-activation.yaml` (record `bazi.method.ziping-structure.v1`), `test/standards/method-prerequisite-satisfiability.test.ts`
- Regenerate: `src/standards/generated/{omds-catalog,runtime-validation-manifest,compatibility-manifest}.ts`
- Test: `test/standards/method-prerequisite-satisfiability.test.ts`, `test/standards/method-activation.test.ts`, `test/conformance/full-release-matrix.test.ts` (cập nhật số card active)

**Interfaces:**
- Consumes: claim rule `bazi.claim.ziping-structure-candidates.v1` đã approved (`standards/reviews/bazi/ziping-domain-claim-rules.yaml`).
- Produces: card `bazi.method.ziping-structure.v1` ở `state: "active"` trong manifest runtime.

- [ ] **Step 1: Viết test thất bại:** trong `method-prerequisite-satisfiability.test.ts` thêm fixture/expect để **mọi** card active (kể cả ziping-structure) có ít nhất một fixture thỏa đồng thời mọi prerequisite; test activation: record ziping-structure `active` phải có `claimRules`, `oracleRefs`, `reviews` approved và `disputeWaivers` cho `bazi.dispute.useful-god-concepts`.
- [ ] **Step 2: Chạy** hai file test — kỳ vọng FAIL.
- [ ] **Step 3: Thu hẹp `requires`** của card về `[bazi.school.ziping-structure.v1]`; kích hoạt record trong `method-activation.yaml` theo mẫu của `strength-balancing` (cùng waiver và `compensatingControls`, `revision` mới `task-career-ziping-waiver.2026-10-06`); chạy `npm run generate:omds && npm run generate:runtime-manifest && npm run generate:compatibility`.
- [ ] **Step 4: Chạy** `npm run check:omds && npm run check:runtime-manifest && npm run check:compatibility && npx vitest run test/standards test/conformance/full-release-matrix.test.ts` — kỳ vọng PASS (cập nhật hằng số "N of 8" ở nơi test nêu).
- [ ] **Step 5: Commit** `feat(standards): activate bazi ziping-structure with narrowed prerequisites`.

### Task 10: Card và catalog Bát Tự nghề nghiệp (Phase 1)

**Files:**
- Create: `standards/method-cards/bazi/career-attribution-v1.yaml`, `standards/reviews/bazi/career-attribution-claim-rules.yaml`, `standards/registry/attributions/bazi-career.yaml`
- Modify: `standards/activation/method-activation.yaml`, `src/standards/method-activation.ts` (D3: cho phép role `classical-text` trong `assertClaimRuleActivationLinkage` chỉ khi card khai báo `attributionCatalog: true`), `standards/schemas/method-card.schema.json` (+ `attributionCatalog?: boolean`)
- Regenerate: manifests và `attribution-catalog.ts`
- Test: `test/standards/method-activation.test.ts` (mở rộng), `test/standards/attribution-catalog.test.ts` (chạy trên catalog thật), `test/interpretation/attribution-matcher.test.ts`

**Interfaces:**
- Consumes: nguồn đã ghim (Task 2), subject `ten-god-exposed` (Task 3/5).
- Produces: `bazi.method.career-attribution.v1` (school `bazi.school.ziping-structure.v1`, `requires: [bazi.school.ziping-structure.v1]`, `attributionCatalog: true`, `requiresCountercheck: true`), claim rule `bazi.claim.career-attribution.v1` (`claimType: "domain-reflection"`, `temporalLayers: ["natal"]`).

- [ ] **Step 1: Viết test thất bại:** card active không có nguồn `classical-text` hoặc có card **không** khai báo `attributionCatalog` mà dùng role `classical-text` → `assertClaimRuleActivationLinkage` từ chối (adversarial D3); catalog thật: mỗi subject kind `ten-god-exposed` thuộc 8 Thập Thần (Chính Quan, Thất Sát, Chính Tài, Thiên Tài, Thực Thần, Thương Quan, Chính Ấn, Thiên Ấn) × `visibility` `stem` được phủ bởi **ít nhất một** bản ghi, mỗi bản ghi `agree` hoặc ghi rõ `partial`/`conflict` theo nguồn.
- [ ] **Step 2: Chạy** các test liên quan — kỳ vọng FAIL.
- [ ] **Step 3: Soạn catalog** từ văn bản đã ghim (Task 2): với mỗi cặp (Thập Thần, vị trí) lập bản ghi theo quy trình spec §5 — trích `quote` Hán và locator thật, viết `attributionText` dạng "Theo 《…》, …", ghi `counterChecks`, chạy agent adversarial review tách biệt (ngữ cảnh mới, chỉ nhận quote + attributionText) và ghi `ReviewRecord`. Thập Thần nào không tìm được ≥2 nguồn độc lập thì ghi `partial` hoặc bỏ khỏi catalog, **không** hạ chuẩn `agree`.
- [ ] **Step 4: Viết card, claim rule review, record activation; implement D3**; chạy `npm run generate:attributions && npm run generate:omds && npm run generate:runtime-manifest && npm run generate:compatibility`.
- [ ] **Step 5: Chạy** `npm run check:attributions && npm run check:omds && npm run check:runtime-manifest && npx vitest run test/standards test/interpretation` — kỳ vọng PASS.
- [ ] **Step 6: Commit** `feat(bazi): career attribution card and catalog`.

### Task 11: Card và catalog Tử Vi nghề nghiệp (Phase 2, D1)

**Files:**
- Create: `standards/method-cards/ziwei/career-attribution-v1.yaml`, `standards/reviews/ziwei/career-attribution-claim-rules.yaml`, `standards/registry/attributions/ziwei-career.yaml`
- Modify: `standards/activation/method-activation.yaml`
- Regenerate: manifests, `attribution-catalog.ts`
- Test: `test/ziwei/method-pack.test.ts`, `test/standards/ziwei-claim-review.test.ts`, `test/standards/attribution-catalog.test.ts`

**Interfaces:**
- Consumes: subject `ziwei-palace-stars`; nguồn `classic.ziwei-doushu-quanshu` (Task 2).
- Produces: `ziwei.method.career-attribution.v1` (school `ziwei.school.zhongzhou.v1`, `requires: [ziwei.school.zhongzhou.v1]`, `attributionCatalog: true`, `requiresCountercheck: true`), claim rule `ziwei.claim.career-attribution.v1` (`domain-reflection`, `temporalLayers: ["natal"]`).

- [ ] **Step 1: Viết test thất bại:** catalog thật phủ các cung Quan Lộc, Tài Bạch, Thiên Di với từng chính tinh trong 14 chính tinh (mỗi bản ghi một cặp sao-cung, hoặc ghi rõ không có nguồn); card `domain-analysis` **không đổi** (so hash nội dung YAML với bản trước) để bảo đảm D1.
- [ ] **Step 2: Chạy** các test liên quan — kỳ vọng FAIL.
- [ ] **Step 3: Soạn catalog theo quy trình spec §5** như Task 10 Step 3, nguồn chính 《紫微斗數全書》, nguồn đối chiếu chọn từ danh sách đã ghim (Task 2). Cặp (sao, cung) chỉ có một nguồn → `partial`.
- [ ] **Step 4: Viết card, review và activation; regenerate** như Task 10 Step 4.
- [ ] **Step 5: Chạy** `npm run check:attributions && npm run check:omds && npm run check:runtime-manifest && npx vitest run test/standards test/ziwei test/interpretation` — kỳ vọng PASS.
- [ ] **Step 6: Commit** `feat(ziwei): career attribution card and catalog`.

### Task 12: Tứ Hóa lưu niên tại cung Quan Lộc (Phase 3)

**Files:**
- Modify: `src/interpretation/runtime/attribution-matcher.ts`, `standards/registry/attributions/ziwei-career.yaml`, `standards/method-cards/ziwei/career-attribution-v1.yaml` (thêm `temporalLayers: ["natal", "annual"]` và obligation), `standards/reviews/ziwei/career-attribution-claim-rules.yaml`
- Test: `test/interpretation/attribution-matcher.test.ts`, `test/interpretation/ziwei-annual-pipeline.test.ts` (mở rộng)

**Interfaces:**
- Consumes: entry tạm thời của `buildZiweiTemporalEvidenceIndex` (`temporal.relationFacts[i].transformationId` và `participantIds`, layer `annual`).
- Produces: matcher hỗ trợ subject `ziwei-annual-transformation` (`transformationId`, `palaceId`), `temporalLayer: "annual"`, school Trung Châu duy nhất.

- [ ] **Step 1: Viết test thất bại** trên Tử Vi 2026 và 2027 của fixture: 2027 có Thái Âm Hóa Lộc lưu niên tại cung Quan Lộc → match annual với `evidenceIds` trỏ đúng `temporal.relationFacts[...]`; 2026 không có → không match; khi temporal layer `annual` không khả dụng (không bind temporal result) → không match và không ném lỗi.
- [ ] **Step 2: Chạy** các test — kỳ vọng FAIL.
- [ ] **Step 3: Implement** subject mới trong matcher; mở rộng card/claim rule sang `annual`; soạn bản ghi Tứ Hóa (Lộc, Quyền, Khoa, Kỵ) nhập cung Quan Lộc theo quy trình spec §5, chỉ trường phái Trung Châu; bản ghi nào không đạt ≥2 nguồn thì `partial`.
- [ ] **Step 4: Regenerate** (`generate:attributions`, `generate:omds`, `generate:runtime-manifest`) và chạy `npx vitest run test/interpretation test/standards` — kỳ vọng PASS.
- [ ] **Step 5: Commit** `feat(ziwei): annual transformation career attributions`.

### Task 13: Skill, method pack và widget trích dẫn (Phase 4)

**Files:**
- Modify: `scripts/generate-plugin-skills.ts` (nội dung `interpret-bazi`/`interpret-ziwei`: bước 5 nêu cách dùng `attributionMatches`; D2 quy tắc chọn school), `src/presentation/report-view-model.ts` và `src/presentation/report-renderer.ts` (hiện tên nguồn + dòng giới hạn), `src/presentation/report-i18n.ts`
- Regenerate: `skills/**` (`npm run generate:skills`), `src/presentation/generated/report-browser-contract.ts`
- Test: `test/plugin/package-check.test.ts`, `test/skills/` (thêm `career-attribution-skill.test.ts`), `test/presentation/report-widget` liên quan

**Interfaces:**
- Consumes: `attributionMatches`, `attributionId` (Task 6–7).
- Produces: widget hiển thị cho mỗi block có `attributionId` tên nguồn (`citeAs[0]`) và, ở phần giới hạn, `ATTRIBUTION_REVIEW_LIMITATION`.

- [ ] **Step 1: Viết test thất bại:** `skills/interpret-bazi/SKILL.md` sau generate chứa quy tắc D2 (chọn `bazi.school.ziping-structure.v1` khi domains có `career` và không có override) và **không** còn khẳng định "1 of 8"; skill nêu rõ không được tự thêm attribution ngoài `attributionMatches`; widget render một block có `attributionId` kèm tên nguồn và dòng giới hạn, và vẫn render bình thường khi không có `attributionId`.
- [ ] **Step 2: Chạy** các test — kỳ vọng FAIL.
- [ ] **Step 3: Implement** thay đổi generator và widget; chạy `npm run generate:skills && npm run generate:report-browser-contract && npm run generate:chart-app`.
- [ ] **Step 4: Chạy** `npm run check:skills && npm run check:plugin && npm run check:report-browser-contract && npm run typecheck:ui && npm run test:widget` — kỳ vọng PASS.
- [ ] **Step 5: Commit** `feat(plugin): skills and widget for career attribution`.

### Task 14: Nghiệm thu, hồi quy và phát hành

**Files:**
- Create: `test/e2e/career-attribution-flow.test.ts`, `docs/research/career-attribution-acceptance.md`
- Modify: `package.json`, `.codex-plugin/plugin.json`, `src/version.ts` (tăng version minor), `test/conformance/full-release-matrix.test.ts` (nếu cần)

**Interfaces:**
- Consumes: toàn bộ các task trước; `buildCareerFixtures` (Task 5).

- [ ] **Step 1: Viết test e2e thất bại:** trên fixture nam 1991-09-01 21:15 Hà Nội chạy `prepareInterpretation` → soạn báo cáo mẫu cố định cho từng match `agree` → `validateInterpretationReport` trả `valid: true`; báo cáo bịa `attributionId`, báo cáo thiếu tên nguồn, báo cáo cite `partial` đều bị từ chối. Fixture vàng: danh sách `attributionId` khớp được snapshot trong test (deterministic).
- [ ] **Step 2: Chạy** `npx vitest run test/e2e/career-attribution-flow.test.ts` — kỳ vọng FAIL cho tới khi catalog đủ.
- [ ] **Step 3: Hoàn thiện** các điều chỉnh còn thiếu; tăng version ở các nơi đã liệt kê.
- [ ] **Step 4: Chạy** `npm run check:conformance` — kỳ vọng PASS toàn bộ (lưu ý: `Site quality` và `Plugin conformance` trên GitHub đang đỏ trên `main` do nguyên nhân hạ tầng chưa rõ; chạy cục bộ để kiểm chứng).
- [ ] **Step 5: Viết `docs/research/career-attribution-acceptance.md`:** checklist thủ công dán lại đúng câu hỏi sự nghiệp ban đầu vào ChatGPT với plugin bản mới, đối chiếu với phản hồi cũ (mỗi luận điểm phải có tên nguồn và dòng giới hạn AI-reviewed).
- [ ] **Step 6: Commit** `test(e2e): career attribution acceptance and release bump`.
