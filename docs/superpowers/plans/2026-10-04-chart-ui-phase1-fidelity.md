# Chart UI Pha 1 (đúng chuẩn hình ảnh) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Widget nhúng hiển thị lá số Tử Vi, Bát Tự và quẻ Lục Hào đủ thành phần hình ảnh mà người quen xem lá số thật nhận ra ngay (render tĩnh, chưa có tương tác), chạy được trong ChatGPT mà không phá ràng buộc read-only, CSP rỗng, không tính lại ở client.

**Architecture:** Tách renderer thành module TypeScript trong `src/ui/` (DOM thuần, không framework), bundle bằng esbuild thành một HTML iife self-contained, sinh vào `src/presentation/generated/chart-app-html.ts` (mẫu `generate`/`check` giống các script có sẵn). Dữ liệu chỉ để vẽ mới đi qua `_meta.chartPresentation` (widget đọc `window.openai.toolResponseMetadata`, fallback `toolOutput`); `viewModel` hiện có giữ nguyên. Task 1 chuyển mã cũ sang module mà không đổi hành vi, để bộ test hiện có (`test/chart-app.test.ts`) làm lưới an toàn trước khi thay đổi hình ảnh.

**Tech Stack:** TypeScript, esbuild 0.28.2, vitest + jsdom (đã có), Playwright + `@axe-core/playwright` (đã có), zod/MCP SDK (đã có).

**Spec:** `docs/superpowers/specs/2026-10-04-chart-ui-fidelity-design.md` (mục 4, 5, 9, 10, 11). Kết quả Pha 0: `docs/research/chart-ui-compat-note.md`.

## Global Constraints

- Resource giữ nguyên: URI `ui://widget/inner-lens-chart.html`, MIME `text/html+skybridge`, `openai/widgetCSP` = `{ connect_domains: [], resource_domains: [] }`, tool descriptor `_meta` không đổi.
- Widget là một HTML self-contained: bundle `iife`, không `eval`, không `new Function`, không `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`, không `<script src>`/`<link>`/`@import`/`url(`, không request mạng, không font ngoài; mọi chữ người dùng đi qua `textContent`.
- Font hệ thống; chữ Hán dùng ngăn xếp CJK riêng (`"Noto Serif CJK SC","Songti SC","SimSun",serif`), không phụ thuộc Georgia.
- **Không bố cục theo `maxHeight`, `innerHeight` hay `100vh`** (Pha 0: `maxHeight` là `undefined`; `innerHeight` đo được 21962, 638, 480 px).
- Theme: ưu tiên `window.openai.theme` (`"light"`/`"dark"`), fallback `prefers-color-scheme`; tương phản chữ >= 4.5:1 so với nền ô ở cả hai theme.
- Mọi ký hiệu có text tương đương; **màu không bao giờ là cách duy nhất** truyền thông tin (tứ hóa là badge có chữ; ngũ hành kèm chữ; hào động kèm ký hiệu và chữ "động" cho screen reader); màu chỉ là nhãn phân loại, không dùng nghĩa "tốt/xấu"; tôn trọng `prefers-reduced-motion`.
- Bát Tự: thứ tự trụ **Năm → Tháng → Ngày → Giờ, trái sang phải**.
- Dữ liệu mới chỉ để vẽ đi vào `_meta` (khóa `chartPresentation`), tối đa **256 KB** (byte UTF-8 của `JSON.stringify`) mỗi kênh; Pha 1 **không thêm gì** vào `structuredContent` hay `content` trừ trường hợp nêu rõ ở Task 4 (dịch tên cho `yearlyMutagens`).
- Không đổi thuật toán calculator. Trường thiếu hiện "không có" (hoặc ẩn), không suy diễn, không bịa ngày giờ.
- Tên hiển thị tiếng Việt Hán-Việt; không để lộ chữ Hán trong văn bản hiển thị (trừ dòng mẫu chữ Hán không có trong widget thật).
- Dữ liệu fixture hoàn toàn hư cấu.
- Nhánh: `claude/zen-gauss-7hpy2e` dựng lại từ `main` mới nhất (các PR trước đã merge). **Không merge vào `main` trước khi chủ dự án chạy nghiệm thu thật trên bản preview (Task 8)**, vì merge sẽ tự deploy lên Worker production và thay widget của mọi người dùng.
- CI GitHub Actions hiện không nhận được runner; chạy kiểm tra cục bộ bằng các lệnh nêu trong từng task.
- Mọi commit kết thúc bằng hai dòng `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` và `Claude-Session: https://claude.ai/code/session_01F3mTdtNWEQUL1BUg6PFu81`.
- Sau mỗi thay đổi trong `src/ui/`, chạy `npm run generate:chart-app` (test "generated widget is current" ở Task 1 sẽ đỏ nếu quên).

## Quyết định lệch so với spec (cần chủ dự án biết)

1. **`palace.relations` (đối cung, tam hợp) dời sang kế hoạch Pha 2.** Spec mục 4 liệt kê nó trong dữ liệu Pha 1, nhưng không có hình ảnh Pha 1 nào dùng nó (nó chỉ phục vụ đường tam phương tứ chính ở Pha 2). Làm sớm là dữ liệu không có người dùng và không kiểm chứng được qua giao diện. Task 3 cập nhật spec cho khớp.
2. **Không Vong theo trụ của Bát Tự chỉ dựa trên dữ liệu đã có.** Calculator chỉ trả `voidBranches` của trụ ngày (`getDayXunKong`). Pha 1 đánh dấu trụ nào có chi nằm trong cặp Không Vong của trụ ngày (suy từ dữ liệu hiện có, không tính mới). Không Vong riêng của từng trụ năm/tháng/giờ cần mở rộng calculator (Pha 1b, ngoài kế hoạch này).
3. **Phát hiện kèm theo, ngoài phạm vi:** `structuredContent` của `generate_personal_profile` cho Tử Vi hiện ước tính khoảng 70–80 KB (kết quả 25 KB + bản sao `canonicalResult` 25 KB + `viewModel` 22 KB + `overview`), vượt ngưỡng 64 KB mà chat bắt đầu cắt hiển thị ở Pha 0. Kế hoạch này không làm nó lớn thêm; việc cắt bớt bản sao là quyết định riêng.

## Review Focus

1. `window.openai` có mặt nhưng `toolResponseMetadata` vắng, `null`, hoặc `chartPresentation` sai `schemaVersion`/`system`: widget vẫn render từ `viewModel`, trường thiếu hiện "không có", không ném lỗi. Test ở Task 2, 5, 6.
2. Chuỗi độc hại trong tên đương số, câu hỏi, tên sao (`<img src=x onerror=...>`): chỉ hiển thị thành chữ, không tạo phần tử hay handler. Test jsdom ở Task 2 (helper) và mỗi renderer.
3. Bát Tự thiếu một trụ hoặc Lục Hào chỉ có 5 hào, quẻ biến `null`: không crash, hiện thông báo thay vì bảng sai. Test ở Task 5, 6.
4. Lục Hào không có thời điểm gieo (`ganzhi` là `null`): không có thanh đầu và không bịa ngày giờ. Test ở Task 3 và 6.
5. Cửa sổ 320 px, `maxHeight` `undefined`, `innerHeight` bất thường: không phụ thuộc chúng; không có cuộn ngang ở cấp trang. Test grep ở Task 1 và Playwright ở Task 7.
6. Payload `_meta` vượt ngân sách hoặc rò sang `structuredContent`/`content`. Test ở Task 3.

---

## File Structure

| File | Trách nhiệm |
|---|---|
| `src/ui/host.ts` | Duy nhất chạm `window.openai`: đọc snapshot, theme, lắng nghe `openai:set_globals` |
| `src/ui/payload.ts` | Chọn hệ và dữ liệu từ snapshot, kiểm `chartPresentation` |
| `src/ui/dom.ts` | Helper tạo DOM bằng text node |
| `src/ui/tokens.ts` | Hằng số: lớp màu ngũ hành, huy hiệu tứ hóa, thứ tự cung |
| `src/ui/ziwei.ts`, `bazi.ts`, `liuyao.ts` | Renderer thuần `(doc, viewModel[, presentation]) -> HTMLElement` |
| `src/ui/main.ts` | Nối host với renderer (entry của esbuild) |
| `src/ui/styles.css`, `src/ui/html-template.ts` | CSS và khung HTML |
| `tsconfig.ui.json` | Typecheck riêng có DOM lib; `tsconfig.json` gốc loại `src/ui` |
| `scripts/generate-chart-app.ts` | Build esbuild; `--write`/`--check`; export `buildChartAppHtml()` |
| `src/presentation/generated/chart-app-html.ts` | `CHART_APP_HTML` (sinh ra, commit) |
| `src/presentation/chart-app.ts` | Giữ `CHART_APP_URI`, `CHART_WIDGET_RENDERER_VERSION`, `renderChartAppHtml()` |
| `src/presentation/chart-presentation.ts` | Builder `_meta.chartPresentation` phía server |
| `test/ui/*.test.ts` | Test mới (build, host, payload, tokens, renderer) |
| `e2e/chart-app-fixtures.ts`, `e2e/chart-app.spec.ts` | Playwright: axe, responsive, mạng |
| `docs/research/chart-ui-phase1-acceptance.md` | Danh sách nghiệm thu thật trên ChatGPT |

---

### Task 1: Đường ống build và chuyển mã cũ sang module (không đổi hành vi)

**Files:**
- Create: `src/ui/{host,dom,main,ziwei,bazi,liuyao,html-template}.ts`, `src/ui/styles.css`, `tsconfig.ui.json`, `scripts/generate-chart-app.ts`, `src/presentation/generated/chart-app-html.ts`
- Modify: `src/presentation/chart-app.ts`, `tsconfig.json` (thêm `"exclude": ["src/ui"]`), `package.json` (script `generate:chart-app`, `check:chart-app`, `typecheck:ui`; thêm `check:chart-app` và `typecheck:ui` vào `check:conformance`), `test/mcp-tool-schema.test.ts`
- Test: `test/ui/chart-app-build.test.ts` (mới); chạy lại không sửa `test/chart-app.test.ts`, `test/chart-widget.test.ts`, `test/plugin/widget-contract.test.ts`

**Interfaces:**
- Consumes: mã hiện tại trong `src/presentation/chart-app.ts` (CSS, HTML khung và các hàm `renderBazi/renderZiwei/renderLiuyao` dạng chuỗi).
- Produces:
  - `scripts/generate-chart-app.ts`: `export async function buildChartAppHtml(): Promise<string>`; chạy `tsx scripts/generate-chart-app.ts --write` ghi file sinh, `--check` thoát mã 1 nếu lệch.
  - `src/presentation/generated/chart-app-html.ts`: `export const CHART_APP_HTML: string`.
  - `src/presentation/chart-app.ts`: `CHART_APP_URI`, `CHART_WIDGET_RENDERER_VERSION`, `renderChartAppHtml(): string` (trả `CHART_APP_HTML`) giữ nguyên chữ ký.
  - `src/ui/html-template.ts`: `renderChartAppDocument(script: string, css: string): string`.
  - `src/ui/dom.ts`: `el(doc: Document, tag: string, className?: string, text?: string): HTMLElement`, `add<T extends Node>(parent: Node, child: T): T`.

- [ ] **Step 1: Write the failing tests** trong `test/ui/chart-app-build.test.ts`:
  - `generated widget is current`: `await buildChartAppHtml()` bằng `CHART_APP_HTML`.
  - `bundle is a plain iife with a single inline script`: HTML có đúng một `<script>`; nội dung không có `import `/`export ` ở đầu dòng; `html.indexOf("<script>") === html.lastIndexOf("<script>")`.
  - `never uses unsafe sinks or viewport-height layout`: các file `src/ui/*.ts` và HTML không chứa `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `eval(`, `new Function`, `document.write`, `innerHeight`, `maxHeight`, `100vh`.
  - `is self-contained`: HTML không khớp `/<script[^>]*\bsrc=/i`, `/<link\b/i`, `/@import/`, `/url\(/`, và không chứa chuỗi `https://`.
  - `keeps the published contract strings`: HTML chứa `Inner Lens · Lá số`, `Lá số Bát Tự`, `Lá số Tử Vi`, `Quẻ Lục Hào`, `toolOutput`, `openai:set_globals`.

- [ ] **Step 2: Run to verify fail**

Run: `npx vitest run test/ui/chart-app-build.test.ts`
Expected: FAIL (script và file sinh chưa tồn tại).

- [ ] **Step 3: Implement** `scripts/generate-chart-app.ts` (esbuild: entry `src/ui/main.ts`, `bundle: true`, `format: "iife"`, `platform: "browser"`, `target: "es2020"`, `write: false`, `minify: false`, `legalComments: "none"`; thay mọi `</script` trong bundle bằng `<\/script`; đọc `src/ui/styles.css` nguyên văn; ghép bằng `renderChartAppDocument`). Chuyển **nguyên văn** CSS cũ sang `styles.css` và chuyển logic JS cũ sang `host.ts`/`ziwei.ts`/`bazi.ts`/`liuyao.ts`/`main.ts` sao cho DOM đầu ra (class, `data-*`, text) y hệt bản cũ; `host.ts` giữ cách đọc `window.openai.toolOutput` và sự kiện `openai:set_globals`. `tsconfig.ui.json`: `lib: ["ES2022","DOM"]`, `strict`, `noEmit`, `types: []`, `include: ["src/ui/**/*.ts"]`. Cập nhật `test/mcp-tool-schema.test.ts` chỗ `toContain("window.openai.toolOutput")` của widget biểu đồ thành `toContain("toolOutput")` (bundle không còn giữ nguyên chuỗi đó; widget báo cáo không đổi).

- [ ] **Step 4: Run to verify pass**

Run: `npm run generate:chart-app && npx vitest run test/ui test/chart-app.test.ts test/chart-widget.test.ts test/plugin/widget-contract.test.ts test/mcp-tool-schema.test.ts`
Expected: tất cả PASS, và `test/chart-app.test.ts` không bị sửa dòng nào (lưới an toàn nguyên vẹn).

- [ ] **Step 5: Verify typecheck and conformance wiring**

Run: `npx tsc -p tsconfig.json --noEmit && npx tsc -p tsconfig.ui.json && npm run check:chart-app`
Expected: cả ba exit 0.

- [ ] **Step 6: Commit**

```bash
git add src/ui scripts/generate-chart-app.ts src/presentation tsconfig.json tsconfig.ui.json package.json test
git commit -m "refactor(ui): bundle the chart widget from src/ui modules without changing behavior"
```

---

### Task 2: Host, payload, theme, token, helper DOM

**Files:**
- Create: `src/ui/payload.ts`, `src/ui/tokens.ts`
- Modify: `src/ui/host.ts`, `src/ui/dom.ts`, `src/ui/main.ts`, `src/ui/styles.css`
- Test: `test/ui/host.test.ts`, `test/ui/payload.test.ts`, `test/ui/dom.test.ts`, `test/ui/contrast.test.ts` (mới)

**Interfaces:**
- Consumes: Task 1 (`el`, `add`, bundle).
- Produces:
  - `host.ts`: `export type HostTheme = "light" | "dark"`; `export interface HostSnapshot { structured: unknown; meta: unknown; theme: HostTheme | null }`; `export function readHostSnapshot(openai: unknown): HostSnapshot` (đọc `toolOutput`, `toolResponseMetadata`, `theme`; không ném với đầu vào lạ); `export function applyTheme(doc: Document, snapshot: HostSnapshot, prefersDark: boolean | null): void` (đặt `data-theme` trên `documentElement`).
  - `payload.ts`: `export interface ChartPayload { system: "ziwei" | "bazi" | "liuyao" | null; viewModel: unknown; presentation: unknown | null }`; `export function resolveChartPayload(snapshot: HostSnapshot): ChartPayload`. `presentation` chỉ khác `null` khi `meta.chartPresentation` là object có `schemaVersion === 1` và `system` khớp hệ của `viewModel`; ngược lại `null`.
  - `dom.ts`: thêm `displayText(value: unknown, fallback?: string): string` (nhận `DisplayValue` hoặc chuỗi, trả `fallback` mặc định `"không có"` khi vắng).
  - `tokens.ts`: `export const ELEMENT_CLASS: Record<"wood"|"fire"|"earth"|"metal"|"water", string>` (`el-wood`…), `export const MUTAGEN_BADGES: Record<"禄"|"权"|"科"|"忌", { key: "loc"|"quyen"|"khoa"|"ky"; label: string; symbol: string }>` với `label` lần lượt `Lộc`, `Quyền`, `Khoa`, `Kỵ`, `symbol` là bốn ký hiệu khác nhau, `export const PALACE_SEQUENCE: readonly string[]` (12 tên cung chữ Hán theo thứ tự `命宫, 兄弟, 夫妻, 子女, 财帛, 疾厄, 迁移, 仆役, 官禄, 田宅, 福德, 父母`).
  - `styles.css`: biến màu `--el-wood/--el-fire/--el-earth/--el-metal/--el-water` và `--mut-loc/--mut-quyen/--mut-khoa/--mut-ky` cho `:root` và `:root[data-theme="dark"]`.

- [ ] **Step 1: Write the failing tests:**
  - `host.test.ts`: `readHostSnapshot(undefined)` trả `{structured: undefined, meta: undefined, theme: null}`; với `{toolOutput:{a:1}, toolResponseMetadata:{b:2}, theme:"dark"}` trả đúng ba trường; `theme:"purple"` cho `theme: null`; đối tượng `Proxy` ném khi đọc thuộc tính không làm hàm ném. `applyTheme`: `theme:"dark"` đặt `data-theme="dark"`; `theme: null` với `prefersDark: true` đặt `"dark"`, với `null` đặt `"light"`.
  - `payload.test.ts`: `resolveChartPayload` với `structured: {viewModel:{kind:"bazi-view-model"}}` và `meta: {chartPresentation:{schemaVersion:1, system:"bazi"}}` cho `system:"bazi"`, `presentation` khác `null`; `meta` thiếu, `null`, `schemaVersion: 2`, hoặc `system` lệch hệ cho `presentation: null` mà `viewModel` vẫn trả về; `structured` không có `viewModel` hợp lệ cho `system: null`.
  - `dom.test.ts` (jsdom): `el(doc, "p", "x", "<img src=x onerror=alert(1)>")` tạo đúng 1 `<p>`, `children.length === 0`, `textContent` bằng chuỗi gốc; `displayText({source:"甲", translated:"Giáp", isTranslated:true})` là `"Giáp"`; `displayText(undefined)` là `"không có"`.
  - `contrast.test.ts`: phân tích `src/ui/styles.css`, với mỗi theme tính tỷ lệ tương phản (công thức WCAG) của từng biến `--el-*` và `--mut-*` với `--panel` và `--bg` và `--ink` với `--panel`; tất cả >= 4.5; bốn `symbol` của `MUTAGEN_BADGES` đôi một khác nhau.

- [ ] **Step 2: Run to verify fail**

Run: `npx vitest run test/ui/host.test.ts test/ui/payload.test.ts test/ui/dom.test.ts test/ui/contrast.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement** các hàm theo chữ ký trên; `main.ts` gọi `readHostSnapshot` rồi `resolveChartPayload`, áp theme, render lại khi có `openai:set_globals`. Chọn giá trị màu trong `styles.css` sao cho `contrast.test.ts` qua; màu chỉ là nhãn phân loại.

- [ ] **Step 4: Run to verify pass**

Run: `npm run generate:chart-app && npx vitest run test/ui test/chart-app.test.ts`
Expected: PASS (bộ test cũ vẫn xanh).

- [ ] **Step 5: Commit**

```bash
git add src/ui test/ui src/presentation/generated
git commit -m "feat(ui): host adapter, payload resolution, theme and color tokens for the chart widget"
```

---

### Task 3: Dữ liệu `_meta.chartPresentation` phía server

**Files:**
- Create: `src/presentation/chart-presentation.ts`
- Modify: `src/presentation/liuyao-profile.ts` (thêm `ganzhi`, `changedLines`, `hiddenByLine` vào profile; `createLiuyaoViewModel` không đọc chúng), `src/tools/profile.ts` (Bát Tự), `src/tools/liuyao.ts` (`calculateLiuyao` và `castLiuyaoWithRandom`), `docs/superpowers/specs/2026-10-04-chart-ui-fidelity-design.md` (mục 4: chuyển `palace.relations` sang Pha 2; ghi Không Vong theo trụ ngày)
- Test: `test/chart-presentation.test.ts`, bổ sung ở `test/profile.test.ts` và `test/chart-widget.test.ts` hoặc file test tool Liuyao hiện có

**Interfaces:**
- Consumes: `createBaziViewModel` (`BaziViewModel`, `src/presentation/bazi-view-model.ts`), `stemElement`/`branchElement` (`src/calculators/ganzhi-elements.ts`), `fiveElementTranslations` và `translateValue` (`src/presentation/ganzhi-translations.ts`), `LiuyaoReading.ganzhi` và `lines[i].changed` và `lines[i].hiddenLine` (`src/calculators/liuyao/types.ts`).
- Produces (`src/presentation/chart-presentation.ts`):
  - `export const CHART_PRESENTATION_META_KEY = "chartPresentation"`, `export const CHART_PRESENTATION_MAX_BYTES = 262144`.
  - `export type PillarKey = "year" | "month" | "day" | "hour"`; `export interface ElementTag { element: FiveElement; label: string }`.
  - `export interface BaziChartPresentation { schemaVersion: 1; system: "bazi"; pillars: Record<PillarKey, { stem: ElementTag; branch: ElementTag; hiddenStems: ElementTag[] }>; voidPillars: PillarKey[] }`.
  - `export interface LiuyaoChartPresentation { schemaVersion: 1; system: "liuyao"; header: { year: string; month: string; day: string; hour: string; voidBranches: [string, string] } | null; changedLines: Array<{ position: number; polarity: "yin" | "yang"; naJia: { stem: DisplayValue; branch: DisplayValue; fiveElement: DisplayValue }; liuQin: string }>; hiddenByLine: Array<{ position: number; liuQin: string; stem: DisplayValue; branch: DisplayValue }> }`.
  - `export function createBaziChartPresentation(vm: BaziViewModel): BaziChartPresentation` (`voidPillars` là các trụ có chi thuộc `vm.voidBranches.source`, kể cả trụ ngày nếu chi của nó thuộc cặp đó).
  - `export function createLiuyaoChartPresentation(profile: Record<string, unknown>): LiuyaoChartPresentation | null` (trả `null` khi profile không phải bản đọc chuẩn; `header` là `null` khi không có thời điểm gieo).
  - `export function chartPresentationMeta(p: BaziChartPresentation | LiuyaoChartPresentation | null | undefined): { chartPresentation: ... } | undefined` (trả `undefined` khi `p` vắng hoặc `JSON.stringify` vượt `CHART_PRESENTATION_MAX_BYTES` byte UTF-8).
  - Kết quả của tool Bát Tự và Lục Hào có thêm `_meta` bằng giá trị trên; tool Tử Vi **không** có `_meta` trong Pha 1.

- [ ] **Step 1: Write the failing tests:**
  - `test/chart-presentation.test.ts` (dùng đúng fixture Bát Tự của phần Bát Tự trong `test/chart-app.test.ts` và `calculateLiuyao` với `lines: [9,7,7,8,8,6]` kèm `castAtLocal`, và `lines: [7,7,7,7,7,7]` không có quẻ biến):
    - `bazi presentation tags every Can, Chi and hidden stem with its element`: với mỗi trụ, `stem.element` bằng `stemElement(vm.pillars[k].stem.source)`; `hiddenStems.length` bằng số tàng can của view model; `label` là chữ Việt (`Mộc|Hỏa|Thổ|Kim|Thủy`).
    - `bazi presentation marks the pillars whose branch is in the day Không Vong pair`: `voidPillars` đúng bằng tập các trụ có `branch.source` thuộc các ký tự của `vm.voidBranches.source`.
    - `liuyao presentation lists changed lines only for changing lines' positions`: `changedLines.length === 6` khi có quẻ biến (mọi hào đều có dữ kiện biến), mỗi phần tử có `naJia.stem.translated` khác rỗng; với quẻ không biến (`changed: null`) `changedLines` là `[]`.
    - `liuyao presentation header carries month, day, hour pillars and the two void branches in Vietnamese`: chuỗi dạng `Giáp Tý`, `voidBranches` hai phần tử Hán-Việt; không có chữ Hán (`/[一-鿿]/`).
    - `liuyao presentation has a null header without a casting time` (Review Focus 4): quẻ tạo bằng `calculateLiuyao` thiếu `castAtLocal`/`timezone` (nếu tool từ chối, dùng `LiuyaoCalculator` trực tiếp không có `castAt`) cho `header: null`.
    - `hiddenByLine` mang `position` của hào chứa phục thần và khớp số lượng `vm.hiddenSpirits`.
    - `chartPresentationMeta returns undefined above the byte budget`: truyền đối tượng có chuỗi dài 300000 ký tự trả `undefined`; payload thật nhỏ hơn 20000 byte.
  - Tool-level (bổ sung vào test hiện có của `generateProfile` và `calculateLiuyao`): kết quả Bát Tự và Lục Hào có `_meta.chartPresentation.system` đúng; `JSON.stringify(result.structuredContent)` và `result.content[0].text` **không** chứa chuỗi `chartPresentation`; kết quả Tử Vi không có `_meta` (cần token xác nhận như các test hiện có trong `test/profile.test.ts`, dùng lại `tokenFor`).

- [ ] **Step 2: Run to verify fail**

Run: `npx vitest run test/chart-presentation.test.ts`
Expected: FAIL (module chưa tồn tại).

- [ ] **Step 3: Implement** module và các chỗ gắn `_meta`. `createLiuyaoPresentationProfile` thêm `ganzhi` (năm/tháng/ngày/giờ và `voidBranches` dạng chữ Hán nguồn), `changedLines` (từ `lines[i].changed`, nhãn qua cùng bảng `definitionLabel`/`relationLabels`) và `hiddenByLine` (vị trí là `lines[i].position`); `createLiuyaoViewModel` không đọc ba trường này nên `viewModel` không đổi. Trong `src/tools/liuyao.ts` truyền `_meta` qua cả đường `castLiuyaoWithRandom` (hiện trả `structuredContent` sao chép ở khoảng dòng 177). Cập nhật spec mục 4 theo "Quyết định lệch" 1 và 2.

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run test/chart-presentation.test.ts test/profile.test.ts test/chart-widget.test.ts test/liuyao-view-model.test.ts test/bazi-view-model.test.ts test/mcp-tool-schema.test.ts && npx tsc -p tsconfig.json --noEmit`
Expected: PASS và exit 0.

- [ ] **Step 5: Commit**

```bash
git add src/presentation src/tools test docs/superpowers/specs
git commit -m "feat(presentation): emit chartPresentation in _meta for Bazi and Liuyao results"
```

---

### Task 4: Renderer Tử Vi

**Files:**
- Modify: `src/ui/ziwei.ts`, `src/ui/styles.css`, `src/presentation/ziwei-view-model.ts` (chỉ thêm `starName` và `palaceName` dạng `ZiweiDisplayValue` vào từng phần tử `yearlyMutagens`, giữ nguyên `star`, `palace` thô để `ziwei-svg.ts` không đổi), `test/ziwei-view-model.test.ts`
- Test: `test/ui/ziwei.test.ts` (mới); cập nhật có chủ đích `test/chart-app.test.ts` phần Tử Vi (liệt kê ở Step 3)

**Interfaces:**
- Consumes: `ZiweiViewModel` (`src/presentation/ziwei-view-model.ts`), `el`/`add`/`displayText`, `MUTAGEN_BADGES`, `PALACE_SEQUENCE`, `ELEMENT_CLASS` (Task 2).
- Produces: `export function renderZiwei(doc: Document, vm: ZiweiViewModel): HTMLElement`; `ZiweiViewModel.yearlyMutagens[i]` có thêm `starName: ZiweiDisplayValue`, `palaceName: ZiweiDisplayValue`.

- [ ] **Step 1: Write the failing tests** trong `test/ui/ziwei.test.ts` (jsdom, view model từ `canonicalViewModel()` giống `test/chart-app.test.ts`):
  - `shows star brightness as text`: với sao chính có `brightness.source` khác rỗng, thẻ cung chứa phần tử `.star-brightness` có chữ bằng `brightness.translated`; sao không có độ sáng không có phần tử đó.
  - `renders each Tứ Hóa as a labelled badge, not just a color`: mọi sao có `mutagen` có `.mutagen[data-mutagen]` mang đúng khóa `loc|quyen|khoa|ky`, chứa chữ `Lộc|Quyền|Khoa|Kỵ` và `aria-label` bắt đầu `Hóa `; bốn loại có `data-mutagen` khác nhau và ký hiệu khác nhau.
  - `shows Tiểu Hạn ages per palace`: chân ô có `.tieuhan` chứa nhãn `Tiểu Hạn` và các tuổi của `palace.tieuHan` theo thứ tự.
  - `lists adjective stars in a compact row without repeating void marks`: `.adjective-stars` chứa tên mọi sao tạp diệu của cung trừ `Triệt Lộ|Không Vong|Tuần Không` (các sao này chỉ ở `.voidmark`).
  - `shows the birth-year Tứ Hóa strip with translated names`: phần tử `.birth-mutagens` (nhãn `Tứ Hóa năm sinh`) liệt kê đủ bốn mục `yearlyMutagens` dạng `Lộc: <sao> (<cung>)` bằng tiếng Việt, không có chữ Hán; bị ẩn khi `yearlyMutagens` rỗng.
  - `emits palaces in Mệnh-to-Phụ Mẫu order for the narrow list`: thứ tự các `[data-palace-index]` trong DOM khớp thứ tự của `name.source` trong `PALACE_SEQUENCE`; mỗi thẻ có biến `--row` và `--col` (`style.getPropertyValue`) bằng `position.row + 1` và `position.column + 1`.
  - `keeps the center panel facts`: `[data-panel="center"]` vẫn chứa Cục, Mệnh chủ, Thân chủ, Nạp Âm.
  - `renders text-only for hostile subject and star names` (Review Focus 2): đặt `subject.label` và một tên sao thành `<img src=x onerror=alert(1)>`; `root.querySelector("img")` là `null` và `textContent` chứa nguyên chuỗi.
  - Trong `test/ziwei-view-model.test.ts`: `yearlyMutagens` có `starName.translated` và `palaceName.translated` tiếng Việt, và `star`/`palace` thô không đổi.

- [ ] **Step 2: Run to verify fail**

Run: `npx vitest run test/ui/ziwei.test.ts test/ziwei-view-model.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement** renderer và CSS. CSS: lưới 4×4 chỉ khi `@media (min-width: 720px)` bằng `grid-row: var(--row); grid-column: var(--col)`; dưới 720 px là danh sách một cột theo thứ tự DOM, không dùng `min-width` cuộn ngang. Cập nhật có chủ đích ba test cũ trong `test/chart-app.test.ts`: (1) kiểm vị trí lưới đọc `--row`/`--col` thay vì `style.gridRow/gridColumn`; (2) kiểm `[data-panel="center"]` không còn `style.gridRow` mà đọc `--row`/`--col` bằng `2 / span 2`; (3) test CSS "stacks the palace footer row vertically below 420px" chuẩn hóa khoảng trắng trước khi `toContain`. Mọi khẳng định khác của phần Tử Vi giữ nguyên. Thêm vào `ziwei-view-model.ts` các trường dịch bằng `starTranslations` và `palaceTranslations` hiện có.

- [ ] **Step 4: Run to verify pass**

Run: `npm run generate:chart-app && npx vitest run test/ui test/chart-app.test.ts test/ziwei-view-model.test.ts test/ziwei-svg.test.ts test/ziwei-chart.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui src/presentation test
git commit -m "feat(ui): richer Tử Vi chart with brightness, Tứ Hóa badges, Tiểu Hạn and adjective stars"
```

---

### Task 5: Renderer Bát Tự

**Files:**
- Modify: `src/ui/bazi.ts`, `src/ui/styles.css`
- Test: `test/ui/bazi.test.ts` (mới); cập nhật có chủ đích phần Bát Tự của `test/chart-app.test.ts`

**Interfaces:**
- Consumes: `BaziViewModel`, `BaziChartPresentation | null` (Task 3), `ELEMENT_CLASS`.
- Produces: `export function renderBazi(doc: Document, vm: BaziViewModel, presentation: BaziChartPresentation | null): HTMLElement`.

- [ ] **Step 1: Write the failing tests** (`test/ui/bazi.test.ts`, fixture Bát Tự như Task 3):
  - `renders a labelled table with pillars Năm, Tháng, Ngày, Giờ left to right`: `table.bazi-table` có `thead th[scope=col]` đúng `["Trụ", "Năm", "Tháng", "Ngày", "Giờ"]` và mỗi hàng dữ liệu bắt đầu bằng `th[scope=row]`.
  - `has the rows Thập Thần, Can, Chi, Tàng Can, Nạp Âm, Không Vong in that order`: nhãn hàng đúng thứ tự; cột Ngày hiển thị `Nhật Chủ` ở hàng Thập Thần.
  - `colors Can and Chi by element and also prints the element name`: ô Can/Chi có class `el-<element>` đúng với `presentation.pillars[k]` và chứa chữ `Mộc|Hỏa|Thổ|Kim|Thủy`; tàng can cũng có class và thập thần.
  - `marks the pillars in the day Không Vong pair`: ô Không Vong của trụ nằm trong `voidPillars` có chữ `Không Vong`, các trụ khác chứa `—`; nhãn hàng ghi rõ `theo trụ ngày`.
  - `keeps Nhật Chủ / Tuần Không / Mốc Đại Vận facts and the five-element tally`: `.facts` như test cũ; đúng 5 `.element-chip`, mỗi cái có chữ ngũ hành và số, và biến `--w` cho độ rộng thanh.
  - `keeps the Đại Vận strip and never marks a current step by the wall clock`.
  - `works without presentation (missing _meta)` (Review Focus 1): với `presentation: null` bảng vẫn render, ô màu không có class `el-*`, ô Không Vong hiện `không có`, không ném.
  - `degrades when a pillar is missing` (Review Focus 3): với view model bị xóa trụ giờ (ép kiểu), renderer trả phần tử chứa thông báo `Thiếu dữ liệu trụ Giờ` thay vì bảng sai.
  - `renders text-only for hostile subject name`.

- [ ] **Step 2: Run to verify fail**

Run: `npx vitest run test/ui/bazi.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement** bảng ngữ nghĩa (`<table>`, `<caption class="sr-only">`, `th` có `scope`), thanh ngũ hành dạng danh sách `ul.element-bars > li.element-chip`, bọc bảng trong `div.table-scroll` (`role="region"`, `tabindex="0"`, `aria-label`) để vùng cuộn ngang bàn phím tới được. Cập nhật có chủ đích các khẳng định cũ gắn với `.pillar-col`/`.pillar-table` (nếu có) sang `.bazi-table`; giữ nguyên các khẳng định về văn bản, `.facts`, `.element-chip` (5), `.dayun-step`.

- [ ] **Step 4: Run to verify pass**

Run: `npm run generate:chart-app && npx vitest run test/ui test/chart-app.test.ts test/bazi-view-model.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui test
git commit -m "feat(ui): Bát Tự pillar table with element colors, Không Vong marks and element bars"
```

---

### Task 6: Renderer Lục Hào

**Files:**
- Modify: `src/ui/liuyao.ts`, `src/ui/styles.css`
- Test: `test/ui/liuyao.test.ts` (mới); cập nhật có chủ đích phần Lục Hào của `test/chart-app.test.ts`

**Interfaces:**
- Consumes: `LiuyaoViewModel`, `LiuyaoChartPresentation | null` (Task 3).
- Produces: `export function renderLiuyao(doc: Document, vm: LiuyaoViewModel, presentation: LiuyaoChartPresentation | null): HTMLElement`.

- [ ] **Step 1: Write the failing tests** (fixtures `[9,7,7,8,8,6]` có quẻ biến và `[7,7,7,7,7,7]` không biến):
  - `shows a header with month, day, hour pillars and Tuần Không`: `.casting-header` chứa `Nguyệt`, `Nhật`, `Giờ` kèm giá trị `header` và `Tuần Không`; khi `presentation` null hoặc `header` null thì phần tử này không tồn tại và không có ngày giờ bịa (Review Focus 4).
  - `keeps the Cung line and the casting summary`: `Cung: Càn (Kim)` và `castingSummary` như test cũ.
  - `primary table has the columns Lục Thú, Phục Thần, Vạch Hào, Nạp Giáp, Ngũ Hành, Lục Thân, Trạng thái`: `thead th` đúng thứ tự đó, sáu hàng từ hào 6 xuống hào 1.
  - `aligns each Phục Thần with the line that carries it`: ô Phục Thần của hàng hào `position` chứa `liuQin stem branch` từ `hiddenByLine`; các hàng khác chứa `—`; không còn đoạn văn `Phục Thần:` tách rời khi có `presentation`.
  - `marks changing lines with ○ or × plus a text equivalent`: hào dương động có `.dong-marker` chữ `○`, hào âm động `×`, cả hai `aria-hidden="true"` và hàng có chữ `động` cho screen reader (`.sr-only`); hào tĩnh không có marker.
  - `shows the changed hexagram as a second table beside the primary`: khi có quẻ biến, `table.hex-table.changed` có `thead th` đúng `["Vạch Hào","Nạp Giáp","Ngũ Hành","Lục Thân"]`, sáu hàng khớp `changedLines` theo `position`, và tiêu đề có tên quẻ biến; khi `changed` là null không có bảng này.
  - `lines up Thế and Ứng markers` như test cũ (`.shi-marker`, `.ying-marker` đúng 1).
  - `falls back to the old Phục Thần paragraph and no changed table without presentation` (Review Focus 1).
  - `degrades with five lines` (Review Focus 3): view model chỉ có 5 hào cho thông báo `Thiếu dữ liệu hào` thay vì bảng.
  - `renders text-only for a hostile question`.

- [ ] **Step 2: Run to verify fail**

Run: `npx vitest run test/ui/liuyao.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement** hai bảng đặt cạnh nhau (`display:flex; flex-wrap:wrap`), mỗi bảng trong `div.table-scroll` (`role="region"`, `tabindex="0"`, `aria-label`); khung hẹp tự xếp dọc nhờ `flex-wrap`. Cập nhật có chủ đích khẳng định `headers` trong `test/chart-app.test.ts` thành bảy cột mới, và các khẳng định hàng `td` thêm ô Phục Thần; giữ nguyên các khẳng định văn bản khác (`Thuần Càn`, `Tử Tôn`, `Cung: Càn (Kim)`, `.shi-marker`).

- [ ] **Step 4: Run to verify pass**

Run: `npm run generate:chart-app && npx vitest run test/ui test/chart-app.test.ts test/liuyao-view-model.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui test
git commit -m "feat(ui): Lục Hào header, Phục Thần column and changed-hexagram table"
```

---

### Task 7: Playwright: axe, responsive, mạng

**Files:**
- Create: `e2e/chart-app-fixtures.ts`, `e2e/chart-app.spec.ts`
- Modify: `playwright.config.ts` (thêm project `chart-app` với `testMatch: /chart-app/` và loại khỏi project `chromium` bằng `testIgnore`), `package.json` (script `test:chart-app:e2e`)
- Test: `e2e/chart-app.spec.ts`

**Interfaces:**
- Consumes: widget từ Worker (`resources/read` của `CHART_APP_URI`, mẫu `fetchReportResourceHtml` trong `e2e/report-widget-fixtures.ts`), calculators và builder Task 3 để tạo fixture hư cấu.
- Produces: `export async function loadChartApp(page, output: { toolOutput: unknown; toolResponseMetadata?: unknown; theme?: "light" | "dark" }): Promise<void>` (chèn `<script>window.openai = {...}</script>` trước `<script>` đầu tiên, như `loadReportWidget`); `export async function ziweiFixture()`, `baziFixture()`, `liuyaoFixture()` trả `{ toolOutput, toolResponseMetadata }`.

- [ ] **Step 1: Write the failing tests** `e2e/chart-app.spec.ts`:
  - `axe has no serious or critical violations` cho ba hệ x giao diện sáng/tối (dùng `theme` của host và `emulateMedia`), thẻ `wcag2a|wcag2aa|wcag21a|wcag21aa|wcag22aa`.
  - `has no page-level horizontal scroll at 320, 768 and 1280 px` cho ba hệ: `document.documentElement.scrollWidth <= document.documentElement.clientWidth`; ở 320 px Tử Vi là danh sách một cột (`getComputedStyle` của `.palaces` có `display: block|flex|grid` một cột: đo bằng toạ độ x của hai thẻ cung liên tiếp bằng nhau).
  - `scrollable table regions are keyboard reachable`: mỗi `.table-scroll` có `tabindex="0"` và nhận focus bằng Tab.
  - `makes no network request after load`: `page.on("request")` chỉ thấy tài liệu gốc.
  - `does not depend on viewport height`: đặt viewport cao 4000 px rồi 300 px, `scrollWidth` không đổi và không có phần tử bị cắt (`.palace` vẫn `isVisible`).
  - `renders from toolOutput alone when _meta is absent`: bỏ `toolResponseMetadata`, trang vẫn có `[data-palace-index]`/`.bazi-table`/`.hex-table`.

- [ ] **Step 2: Run to verify fail**

Run: `npx playwright test e2e/chart-app.spec.ts --project=chart-app`
Expected: FAIL (fixture và project chưa có). Cần Worker local: cấu hình `webServer` hiện có chạy `npm run build && wrangler dev`; nếu môi trường không chạy được Worker, đặt `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium` và báo rõ trong báo cáo task.

- [ ] **Step 3: Implement** fixture và project; sửa CSS/renderer ở các task trước nếu axe hoặc cuộn ngang phát hiện lỗi thật (ghi mỗi sửa vào ledger).

- [ ] **Step 4: Run to verify pass**

Run: `npx playwright test e2e/chart-app.spec.ts --project=chart-app`
Expected: PASS; chụp ảnh tham chiếu không bắt buộc ở bước này.

- [ ] **Step 5: Commit**

```bash
git add e2e playwright.config.ts package.json src/ui src/presentation/generated
git commit -m "test(e2e): axe, responsive and no-network checks for the chart widget"
```

---

### Task 8: Nối vào conformance, tài liệu, nghiệm thu thật

**Files:**
- Create: `docs/research/chart-ui-phase1-acceptance.md`
- Modify: `docs/architecture.md` (mục UI nhúng: đường ống `src/ui` → generated, `_meta.chartPresentation`), `docs/research/embedded-chart-ui-plan.md` (ghi trạng thái Pha 1), `package.json` (xác nhận `check:chart-app` và `typecheck:ui` nằm trong `check:conformance`)
- Test: chạy toàn bộ bộ test và kiểm tra cục bộ

**Interfaces:**
- Consumes: mọi task trước.
- Produces: tài liệu nghiệm thu mà chủ dự án chạy trên bản preview Worker trước khi merge.

- [ ] **Step 1: Write the acceptance checklist** `chart-ui-phase1-acceptance.md` (tiếng Việt, dữ liệu hư cấu) gồm: cách lấy bản preview (nhánh không phải `main` được Workers Builds upload thành preview version; cần `npm run check` qua ở bước build; ghi lại URL preview) và thêm vào ChatGPT developer mode; các kịch bản, mỗi cái có ô "kết quả" và "bằng chứng (ảnh hoặc văn bản)": **A1** Tử Vi (độ sáng sao, badge tứ hóa, Tiểu Hạn, dải tứ hóa năm sinh), **A2** Bát Tự (bảng, màu ngũ hành, Không Vong), **A3** Lục Hào có quẻ biến, **A4** Lục Hào không có quẻ biến, **A5** giao diện tối cho cả ba hệ, **A6** khung hẹp hoặc điện thoại, **A7** fullscreen rồi inline, **A8** chữ Hán và tiếng Việt đủ glyph, **A9** kiểm tra model có thấy `_meta` hay không: sau khi tạo một lá số Bát Tự, hỏi ChatGPT "Kết quả công cụ vừa rồi có trường nào tên `chartPresentation` không? Trích nguyên văn nếu có." và ghi câu trả lời (đóng câu hỏi mở 5 của spec), **A10** `structuredContent` Tử Vi lớn (khoảng 70–80 KB): ghi ChatGPT có cắt hiển thị hay không và model còn trả lời đúng Mệnh chủ/Thân chủ không. Ghi rõ: Pha 0 đã chấp nhận S2/S4/S6/S7/S8 bằng lời; nghiệm thu này **phải có báo cáo thô hoặc ảnh** cho các kịch bản tương ứng (A5, A6, A7, A8).

- [ ] **Step 2: Update docs** (`docs/architecture.md`, `docs/research/embedded-chart-ui-plan.md`) mô tả đường ống build, khóa `_meta`, quy tắc `generate:chart-app`, và trạng thái Pha 1.

- [ ] **Step 3: Run the full local verification**

Run: `npm run generate:chart-app && npm run check:chart-app && npx tsc -p tsconfig.json --noEmit && npx tsc -p tsconfig.ui.json && npm run check:plugin && npm run build && npm run test:worker`
Expected: tất cả exit 0; `test:worker` PASS toàn bộ (sau `npm run build`, kể cả `test/site-static-assets.test.ts` và `test/liuyao/runtime-boundary.test.ts`).

- [ ] **Step 4: Run the widget-focused suites once more**

Run: `npm run test:widget && npx vitest run test/ui test/chart-presentation.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit and push**

```bash
git add docs package.json
git commit -m "docs: Phase 1 chart UI architecture notes and real-ChatGPT acceptance checklist"
git push -u origin claude/zen-gauss-7hpy2e
```

Sau khi push, **không merge**: mở PR draft, ghi trong mô tả rằng việc merge chờ nghiệm thu `docs/research/chart-ui-phase1-acceptance.md` do chủ dự án chạy trên bản preview.
