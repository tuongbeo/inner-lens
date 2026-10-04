# Chart UI Pha 0 (xác thực nền tảng ChatGPT) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chứng minh bằng quan sát thật trong ChatGPT các giả định nền tảng của spec chart UI (`_meta` tới widget, `widgetState`, `requestDisplayMode`, `theme`, giới hạn payload, CSP, đường ống esbuild→HTML inline), rồi ghi kết quả vào compat note và dọn probe.

**Architecture:** Một Worker thăm dò **độc lập** đặt trong `probe/chart-ui/` (ngoài `src/` và `test/`, deploy thành Worker riêng `inner-lens-chart-probe`, không đụng Worker production hay các test conformance). Widget thăm dò được bundle bằng esbuild thành một HTML iife self-contained, chính là đường ống mà Pha 1 sẽ dùng. Logic thu thập là hàm thuần để test bằng vitest; phần DOM chỉ là lớp nối mỏng.

**Tech Stack:** TypeScript, `@modelcontextprotocol/sdk` 1.30 (`McpServer`, `WebStandardStreamableHTTPServerTransport`), zod, esbuild 0.28.2, vitest, wrangler.

**Spec:** `docs/superpowers/specs/2026-10-04-chart-ui-fidelity-design.md` (mục 3 và mục 8). Kế hoạch nền: `docs/research/embedded-chart-ui-plan.md`.

## Global Constraints

- Nhánh làm việc duy nhất: `claude/zen-gauss-7hpy2e` (PR tuongbeo/inner-lens#59). Không tạo nhánh khác.
- Probe không đổi `src/`, `test/`, `package.json`, `wrangler.jsonc` gốc, hay bất kỳ manifest conformance nào.
- Resource: URI `ui://widget/inner-lens-probe.html`, MIME `text/html+skybridge`, `_meta["openai/widgetCSP"]` = `{ connect_domains: [], resource_domains: [] }` (giữ CSP rỗng như widget thật).
- Widget: một HTML self-contained; bundle `iife`; không `eval`, không `new Function`, không `innerHTML`, không `<script src>`/`<link>`/`@import`/`url(`; chỉ dùng `textContent`.
- Ngoại lệ mạng duy nhất: một request thăm dò CSP tới `https://example.com/inner-lens-probe` chỉ để ghi nhận bị chặn hay không; không gửi dữ liệu nào.
- Dữ liệu trong probe hoàn toàn hư cấu; không có dữ liệu sinh, câu hỏi hay thông tin người dùng.
- Tool probe: `readOnlyHint: true`, `openWorldHint: false`, `destructiveHint: false`; `kb` là số nguyên 0..512.
- Quy tắc kết luận: khi thực tế ChatGPT khác tài liệu, thực tế thắng và spec được sửa theo.
- Mọi commit kết thúc bằng hai dòng `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` và `Claude-Session: https://claude.ai/code/session_01F3mTdtNWEQUL1BUg6PFu81`.

## Review Focus

1. `window.openai` vắng (mở trong trình duyệt thường): báo cáo phải nói "absent", không ném lỗi. Test ở Task 2.
2. `toolOutput` hoặc `toolResponseMetadata` có tham chiếu vòng hay quá lớn làm `JSON.stringify` ném: báo cáo ghi độ dài `-1`, không sập. Test ở Task 2.
3. `setWidgetState` trả `Promise`, đồng bộ, ném lỗi, hoặc không tồn tại: cả bốn đều ra kết quả đọc được. Test ở Task 2.
4. Chuỗi độc hại trong payload (ví dụ `<img onerror=...>`) phải chỉ hiển thị như chữ. Test tĩnh ở Task 3 (cấm `innerHTML`/`eval`).
5. `kb` ngoài khoảng (âm, 513, không nguyên): tool phải từ chối, không sinh payload khổng lồ. Test ở Task 1.

---

## File Structure

| File | Trách nhiệm |
|---|---|
| `probe/chart-ui/protocol.ts` | Hằng số dùng chung: URI, tên tool, `MAX_PROBE_KB`, URL thăm dò mạng |
| `probe/chart-ui/server.ts` | `createProbeServer()` và `buildProbeResult()` |
| `probe/chart-ui/worker.ts` | Worker entry: `/mcp`, `/health` |
| `probe/chart-ui/client.ts` | Hàm thuần: `buildReport`, `runWidgetStateProbe`, `runDisplayModeProbe`, `runNetworkProbe`, `formatReport` |
| `probe/chart-ui/client-main.ts` | Lớp nối DOM (entry của esbuild) |
| `probe/chart-ui/html-template.ts` | `renderProbeHtml(script)` |
| `probe/chart-ui/build.ts` | `buildProbeHtml()` và ghi `generated/widget-html.ts` |
| `probe/chart-ui/generated/widget-html.ts` | `PROBE_WIDGET_HTML` (đã build, commit) |
| `probe/chart-ui/wrangler.jsonc`, `tsconfig.json`, `vitest.config.ts` | Cấu hình riêng của probe |
| `probe/chart-ui/*.test.ts` | Test của probe |
| `docs/research/chart-ui-compat-note.md` | Kết quả Pha 0 (giữ lại sau khi dọn probe) |
| `docs/research/chart-ui-phase0-runbook.md` | Hướng dẫn deploy và chạy probe (giữ lại) |

---

### Task 1: Khung probe Worker và MCP server

**Files:**
- Create: `probe/chart-ui/protocol.ts`, `probe/chart-ui/server.ts`, `probe/chart-ui/worker.ts`, `probe/chart-ui/wrangler.jsonc`, `probe/chart-ui/tsconfig.json`, `probe/chart-ui/vitest.config.ts`
- Test: `probe/chart-ui/server.test.ts`

**Interfaces:**
- Consumes: không.
- Produces:
  - `protocol.ts`: `PROBE_WIDGET_URI = "ui://widget/inner-lens-probe.html"`, `PROBE_TOOL_NAME = "probe_chart_ui"`, `MAX_PROBE_KB = 512`, `PROBE_NETWORK_URL = "https://example.com/inner-lens-probe"`.
  - `server.ts`: `buildProbeResult(kb: number, nonce: string): { content: Array<{ type: "text"; text: string }>; structuredContent: { marker: string; filler: string }; _meta: { marker: string; filler: string } }`; `createProbeServer(): McpServer`; hàm này nhận HTML qua `import { PROBE_WIDGET_HTML } from "./generated/widget-html.js"` (Task 3 tạo file này; ở Task 1 dùng stub `export const PROBE_WIDGET_HTML = '<div id="probe-root"></div>'` trong chính file generated và Task 3 ghi đè).
  - `worker.ts`: `export default { fetch(request: Request): Promise<Response> }`, trả `ok` cho `GET /health`, xử lý `/mcp` bằng `WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined })` như `src/index.ts:23-27`.

- [ ] **Step 1: Write the failing tests** trong `probe/chart-ui/server.test.ts`, dùng helper `mcpRequest(method, params, id)` giống `test/mcp-tool-schema.test.ts:5-14` nhưng gọi `worker.fetch` của probe:
  - `publishes the probe widget as skybridge with an empty CSP`: `resources/list` chứa `PROBE_WIDGET_URI` với `mimeType === "text/html+skybridge"` và `_meta["openai/widgetCSP"]` bằng `{ connect_domains: [], resource_domains: [] }`; `resources/read` trả text chứa `probe-root`.
  - `links only probe_chart_ui to the widget and marks it read-only`: tên tool từ `tools/list` bằng `["probe_chart_ui"]`; `_meta["openai/outputTemplate"] === PROBE_WIDGET_URI`; `annotations` bằng `{ readOnlyHint: true, openWorldHint: false, destructiveHint: false }`.
  - `returns distinguishable structuredContent and _meta`: gọi `kb: 0`; `structuredContent.marker` bắt đầu bằng `S-`, `result._meta.marker` bắt đầu bằng `M-`, phần sau tiền tố giống nhau; hai lần gọi cho phần nonce khác nhau; chuỗi `M-` không xuất hiện trong `JSON.stringify(structuredContent)`.
  - `pads each channel by kb kilobytes`: `kb: 4` thì cả `JSON.stringify(structuredContent).length` và `JSON.stringify(_meta).length` >= 4096; `kb: 0` thì cả hai < 1024.
  - `rejects kb outside 0..512 or non-integer`: các giá trị `-1`, `513`, `1.5` trả JSON-RPC error hoặc `isError: true`; không có `structuredContent`.
  - `GET /health returns ok`: status 200, body `ok`.

- [ ] **Step 2: Run to verify fail**

Trước tiên chạy `npm ci` nếu chưa có `node_modules` (môi trường mới chưa cài dependency).

Run: `npx vitest run --config probe/chart-ui/vitest.config.ts probe/chart-ui/server.test.ts`
Expected: FAIL (module chưa tồn tại).

- [ ] **Step 3: Implement** các file trên. `vitest.config.ts` đặt `include: ["probe/chart-ui/**/*.test.ts"]`. `tsconfig.json` mở rộng ý tưởng của `tsconfig.json` gốc (`ES2022`, `NodeNext`, `strict`, `types: ["@cloudflare/workers-types"]`) với `include: ["./**/*.ts"]`, `rootDir: "."`, `noEmit: true`. `wrangler.jsonc`: `name: "inner-lens-chart-probe"`, `main: "worker.ts"`, `compatibility_date: "2026-05-03"`, `workers_dev: true`, không `routes`, không `assets`, không `vars`. Tool dùng zod `z.number().int().min(0).max(MAX_PROBE_KB).default(0)` cho `kb`; `filler` là `"x".repeat(kb * 1024)`; `nonce` từ `crypto.randomUUID()`; `_meta` của tool descriptor chứa `"openai/outputTemplate": PROBE_WIDGET_URI`, `"openai/toolInvocation/invoking"` và `"openai/toolInvocation/invoked"` bằng chữ ngắn tiếng Việt. Resource `_meta` theo Global Constraints, kèm `"openai/widgetPrefersBorder": true`.

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run --config probe/chart-ui/vitest.config.ts probe/chart-ui/server.test.ts`
Expected: PASS (6 tests).

- [ ] **Step 5: Verify isolation**

Run: `npx tsc -p tsconfig.json --noEmit && npx tsc -p probe/chart-ui/tsconfig.json`
Expected: cả hai thoát với mã 0 (probe không lọt vào build gốc, tự biên dịch được).

- [ ] **Step 6: Commit**

```bash
git add probe/chart-ui
git commit -m "feat(probe): isolated MCP probe worker for ChatGPT widget verification"
```

---

### Task 2: Logic thu thập báo cáo (hàm thuần)

**Files:**
- Create: `probe/chart-ui/client.ts`
- Test: `probe/chart-ui/client.test.ts`

**Interfaces:**
- Consumes: `PROBE_NETWORK_URL` từ `protocol.ts` (chỉ làm tham số mặc định ở `client-main.ts`, không import vào `client.ts`).
- Produces (tất cả export từ `client.ts`):
  - `type ProbeEnv = { innerWidth: number; innerHeight: number; devicePixelRatio: number; prefersDark: boolean | null; userAgent: string }`
  - `type ChannelReport = { present: boolean; serializedLength: number; marker?: string; topKeys: string[] }` (`serializedLength` = `-1` khi không serialize được)
  - `type ProbeReport = { openaiPresent: boolean; apiSurface: Record<string, string>; toolOutput: ChannelReport; metadata: ChannelReport; widgetState: { present: boolean; serializedLength: number }; globals: { theme: unknown; displayMode: unknown; maxHeight: unknown; safeArea: unknown; locale: unknown }; env: ProbeEnv }`
  - `buildReport(openai: unknown, env: ProbeEnv): ProbeReport`
  - `runWidgetStateProbe(openai: unknown, nonce: string): Promise<{ ok: boolean; sync: boolean; readBack: unknown; error?: string }>`
  - `runDisplayModeProbe(openai: unknown, mode: "fullscreen" | "inline"): Promise<{ ok: boolean; granted?: string; error?: string }>`
  - `runNetworkProbe(fetchImpl: typeof fetch, url: string): Promise<{ blocked: boolean; detail: string }>`
  - `formatReport(report: ProbeReport): string`

- [ ] **Step 1: Write the failing tests** trong `client.test.ts`:
  - `buildReport tolerates a missing window.openai`: `buildReport(undefined, env)` có `openaiPresent === false`, `apiSurface` rỗng, không ném.
  - `buildReport records the API surface and both channels`: với `openai` giả `{ toolOutput: { marker: "S-1", filler: "x".repeat(100) }, toolResponseMetadata: { marker: "M-1" }, widgetState: null, theme: "dark", displayMode: "inline", maxHeight: 480, safeArea: { insets: { top: 0 } }, locale: "vi-VN", callTool() {}, setWidgetState() {} }` thì `apiSurface.callTool === "function"`, `apiSurface.theme === "string"`, `toolOutput.marker === "S-1"`, `metadata.marker === "M-1"`, `globals.theme === "dark"`, `toolOutput.serializedLength > 100`.
  - `buildReport reports an absent metadata channel`: không có `toolResponseMetadata` thì `metadata.present === false`.
  - `buildReport survives circular and throwing payloads`: `toolOutput` tham chiếu vòng cho `serializedLength === -1` và không ném; `topKeys` vẫn liệt kê được.
  - `runWidgetStateProbe handles sync, promise, throwing, and missing setters`: setter đồng bộ lưu giá trị thì `{ ok: true, sync: true }` và `readBack` chứa `nonce`; setter trả `Promise` thì `{ ok: true, sync: false }`; setter ném `Error("boom")` thì `{ ok: false, error: "boom" }`; không có setter thì `{ ok: false, error: "setWidgetState unavailable" }`.
  - `runDisplayModeProbe handles granted, rejected, and missing`: resolve `{ mode: "fullscreen" }` thì `{ ok: true, granted: "fullscreen" }`; reject thì `{ ok: false }` kèm `error`; không có hàm thì `{ ok: false, error: "requestDisplayMode unavailable" }`.
  - `runNetworkProbe distinguishes blocked from reachable`: `fetch` reject `TypeError` thì `{ blocked: true }`; `fetch` resolve `{ status: 200 }` thì `{ blocked: false }` và `detail` chứa `200`.
  - `formatReport is stable and mentions absence`: với báo cáo của `undefined` thì chuỗi chứa dòng `window.openai: absent`; với báo cáo đầy đủ chứa `toolOutput.marker: S-1` và `metadata.marker: M-1`.

- [ ] **Step 2: Run to verify fail**

Run: `npx vitest run --config probe/chart-ui/vitest.config.ts probe/chart-ui/client.test.ts`
Expected: FAIL (`client.ts` chưa tồn tại).

- [ ] **Step 3: Implement** `client.ts`. Quy ước: `apiSurface` ánh xạ từng khóa của `openai` sang `typeof` giá trị; `serialize` bọc `JSON.stringify` trong try/catch trả `-1` khi lỗi; `marker` đọc từ thuộc tính `marker` kiểu chuỗi của đối tượng; `runWidgetStateProbe` đặt `{ nonce, at: <ISO> }` rồi đọc lại `openai.widgetState`, `sync` là `true` khi giá trị trả về không phải thenable; không dùng `innerHTML`, `eval`, `new Function`; module không chạm `window` hay `document`.

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run --config probe/chart-ui/vitest.config.ts probe/chart-ui/client.test.ts`
Expected: PASS (8 tests).

- [ ] **Step 5: Commit**

```bash
git add probe/chart-ui/client.ts probe/chart-ui/client.test.ts
git commit -m "feat(probe): pure report collectors for window.openai surface"
```

---

### Task 3: Widget HTML và đường ống build esbuild

**Files:**
- Create: `probe/chart-ui/client-main.ts`, `probe/chart-ui/html-template.ts`, `probe/chart-ui/build.ts`
- Modify: `probe/chart-ui/generated/widget-html.ts` (thay stub ở Task 1)
- Test: `probe/chart-ui/widget.test.ts`

**Interfaces:**
- Consumes: mọi export của `client.ts`; `PROBE_NETWORK_URL` từ `protocol.ts`.
- Produces:
  - `html-template.ts`: `renderProbeHtml(script: string): string`, trả HTML đầy đủ với `<meta viewport>`, `<div id="probe-root">`, `<pre id="probe-report">`, các nút có `id`: `btn-state`, `btn-fullscreen`, `btn-inline`, `btn-network`, `btn-refresh`, một dòng mẫu chữ Hán `甲子 乙丑 丙寅 丁卯` và một dòng tiếng Việt có dấu, hai ô màu mẫu để chụp sáng/tối, và CSS inline dùng biến màu theo `data-theme`.
  - `build.ts`: `buildProbeHtml(): Promise<string>` (esbuild `build` với `entryPoints: ["probe/chart-ui/client-main.ts"]`, `bundle: true`, `format: "iife"`, `target: "es2020"`, `write: false`) và khi chạy trực tiếp ghi `generated/widget-html.ts` dạng `export const PROBE_WIDGET_HTML = <JSON string>;`.
  - `client-main.ts`: chỉ chạy khi `typeof document !== "undefined"`; đọc `window.openai`, hiển thị `formatReport(...)` vào `#probe-report` qua `textContent`; render lại khi có sự kiện `openai:set_globals`; áp `data-theme` từ `openai.theme`, nếu vắng thì từ `prefers-color-scheme`; gắn các nút vào bốn hàm `run*Probe`, kết quả nối vào báo cáo.

- [ ] **Step 1: Write the failing tests** trong `widget.test.ts`:
  - `generated widget is current`: `await buildProbeHtml()` bằng đúng `PROBE_WIDGET_HTML`.
  - `widget has the probe controls and samples`: HTML chứa `id="probe-root"`, `id="probe-report"`, mỗi `id` nút ở trên, chuỗi `甲子 乙丑 丙寅 丁卯`.
  - `widget is self-contained`: HTML không khớp `/<script[^>]*\bsrc=/i`, `/<link\b/i`, `/@import/`, `/url\(/`; mọi chuỗi `https://` trong HTML chỉ là `PROBE_NETWORK_URL`.
  - `widget source never uses unsafe sinks`: nội dung `client.ts`, `client-main.ts` và HTML đã build không chứa `innerHTML`, `eval(`, `new Function`, `document.write`.
  - `bundle is a plain iife`: phần `<script>` trong HTML không chứa `import ` hay `export ` ở đầu dòng.

- [ ] **Step 2: Run to verify fail**

Run: `npx vitest run --config probe/chart-ui/vitest.config.ts probe/chart-ui/widget.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement** ba file và chạy build:

Run: `npx tsx probe/chart-ui/build.ts`
Expected: ghi `probe/chart-ui/generated/widget-html.ts`, thoát mã 0.

Lưu ý: thêm chuỗi `</script` vào script sẽ phá HTML; `build.ts` phải thay mọi `</script` trong bundle bằng `<\/script` trước khi nhúng.

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run --config probe/chart-ui/vitest.config.ts && npx tsc -p probe/chart-ui/tsconfig.json`
Expected: toàn bộ test probe PASS (Task 1–3), `tsc` thoát mã 0.

- [ ] **Step 5: Verify main repo untouched**

Run: `git status --short | grep -v '^.. probe/chart-ui' ; npm run check:plugin`
Expected: dòng đầu không in gì ngoài `probe/chart-ui`; `check:plugin` thoát mã 0 (nếu cần `npm ci` trước thì chạy `npm ci` rồi lặp lại).

- [ ] **Step 6: Commit**

```bash
git add probe/chart-ui
git commit -m "feat(probe): esbuild-inlined probe widget with report controls"
```

---

### Task 4: Runbook, compat note, và đẩy nhánh

**Files:**
- Create: `docs/research/chart-ui-phase0-runbook.md`, `docs/research/chart-ui-compat-note.md`

**Interfaces:**
- Consumes: tên tool, URI, nút và trường báo cáo từ Task 1–3.
- Produces: tài liệu mà chủ dự án làm theo ở bước thủ công; cấu trúc bảng của compat note mà Task 5 điền.

- [ ] **Step 1: Write the runbook** (`chart-ui-phase0-runbook.md`) gồm:
  1. **0a, đối chiếu tài liệu:** đọc trực tiếp `apps-sdk/reference`, `build/custom-ux`, `build/state-management`, `build/mcp-server`; với từng dòng bảng mục 3 của spec ghi "đã xác thực" hoặc "khác tài liệu" cùng URL và ngày truy cập vào compat note.
  2. **0b, deploy probe:** `npx wrangler deploy --config probe/chart-ui/wrangler.jsonc` (cần đăng nhập Cloudflare của chủ dự án; không đưa token vào GitHub), lấy URL `https://inner-lens-chart-probe.<subdomain>.workers.dev`, kiểm `curl <url>/health` trả `ok`.
  3. **Kết nối:** thêm `<url>/mcp` làm connector trong chế độ developer của ChatGPT theo hướng dẫn hiện hành của OpenAI (tên menu có thể đổi; ghi lại tên menu thực tế vào note).
  4. **Kịch bản S1–S8**, mỗi kịch bản ghi kết quả vào bảng của compat note:
     - S1: gọi `probe_chart_ui` với `kb: 0`; chụp ảnh và chép văn bản `probe-report`: `openaiPresent`, `apiSurface`, `toolOutput.marker`, `metadata.marker`.
     - S2: bấm `btn-state`, sau đó tải lại cuộc trò chuyện (đóng và mở lại) và bấm `btn-refresh`; ghi `widgetState` còn hay mất.
     - S3: bấm `btn-fullscreen` rồi `btn-inline`; ghi `granted` hoặc lỗi và `displayMode` sau đó.
     - S4: chạy lại với giao diện sáng, rồi tối; chụp hai ảnh; ghi `theme` báo cáo so với màu thật.
     - S5: chạy `kb: 16`, `kb: 64`, `kb: 256`, `kb: 512`; với từng giá trị ghi `toolOutput.serializedLength` và `metadata.serializedLength` so với kỳ vọng (`>= kb*1024`); giá trị lớn nhất mà cả hai còn nguyên là ngưỡng đã xác nhận.
     - S6: bấm `btn-network`; ghi `blocked` đúng hay sai (kỳ vọng `true`).
     - S7: mở trên điện thoại hoặc cửa sổ hẹp; chụp; ghi `innerWidth`, `maxHeight`, `safeArea`.
     - S8: chụp dòng chữ Hán và tiếng Việt để kiểm font; ghi có ô vuông thiếu glyph hay không.
  5. **Dọn dẹp:** `npx wrangler delete --config probe/chart-ui/wrangler.jsonc` sau khi xong.

- [ ] **Step 2: Write the compat note skeleton** (`chart-ui-compat-note.md`): bảng "Xác thực tài liệu" (mỗi dòng mục 3 của spec, cột: ràng buộc, nguồn URL, ngày, kết quả), bảng "Quan sát thực tế" S1–S8 (cột: kịch bản, kỳ vọng, quan sát, ảnh), mục "Quyết định" với hai dòng bắt buộc: (a) dữ liệu mới của spec mục 4 đi `_meta` hay `viewModel`, (b) ngân sách payload. Tất cả ô kết quả để trống kèm chữ "chưa chạy".

- [ ] **Step 3: Verify docs lint**

Run: `grep -c "chưa chạy" docs/research/chart-ui-compat-note.md`
Expected: số lớn hơn 0 (khung còn trống đúng như dự kiến; xóa sau khi điền ở Task 5).

- [ ] **Step 4: Commit and push**

```bash
git add docs/research/chart-ui-phase0-runbook.md docs/research/chart-ui-compat-note.md
git commit -m "docs(research): Phase 0 runbook and compat note skeleton for chart UI"
git push origin claude/zen-gauss-7hpy2e
```

Expected: push thành công; CI trên PR #59 chạy. Probe nằm ngoài `src/` và `test/` nên không được phép làm đỏ CI; nếu đỏ do `probe/`, sửa trong chính task này (không bỏ qua test).

---

### BƯỚC THỦ CÔNG (chủ dự án): chạy runbook

Làm theo `docs/research/chart-ui-phase0-runbook.md` (0a và 0b, S1–S8). Gửi lại văn bản báo cáo và ảnh. Task 5 và 6 chỉ bắt đầu sau khi có kết quả này.

---

### Task 5: Ghi kết quả và chốt quyết định

**Files:**
- Modify: `docs/research/chart-ui-compat-note.md`, `docs/superpowers/specs/2026-10-04-chart-ui-fidelity-design.md` (mục 3, 4, 11 nếu thực tế khác tài liệu)

**Interfaces:**
- Consumes: kết quả S1–S8 của chủ dự án.
- Produces: hai quyết định bắt buộc dùng cho kế hoạch Pha 1: nguồn dữ liệu mới (`_meta` hay `viewModel`) và ngân sách payload.

- [ ] **Step 1: Điền hai bảng** của compat note từ kết quả thật, mỗi ô có URL hoặc ảnh; không để ô "chưa chạy" nào còn lại.
- [ ] **Step 2: Áp quy tắc quyết định** và ghi vào mục "Quyết định":
  - (a) Nếu `metadata.marker` bắt đầu bằng `M-` ở S1 và `metadata.serializedLength` đạt kỳ vọng ở ít nhất `kb: 64`, thì dữ liệu mới đi `_meta`; ngược lại đi `viewModel`.
  - (b) Ngân sách payload = một nửa ngưỡng lớn nhất đã xác nhận ở S5, tính theo KB cho từng kênh.
- [ ] **Step 3: Sửa spec** ở các điểm thực tế khác tài liệu (mục 3), thay "chưa xác thực" bằng kết quả; cập nhật mục 11: đóng câu hỏi 1, điền số cho câu hỏi 2.
- [ ] **Step 4: Verify**

Run: `grep -c "chưa chạy" docs/research/chart-ui-compat-note.md`
Expected: `0`.

- [ ] **Step 5: Commit**

```bash
git add docs/research/chart-ui-compat-note.md docs/superpowers/specs/2026-10-04-chart-ui-fidelity-design.md
git commit -m "docs(research): record Phase 0 ChatGPT verification results and decisions"
```

---

### Task 6: Dọn probe và đóng gate

**Files:**
- Delete: `probe/chart-ui/` (toàn bộ)

**Interfaces:**
- Consumes: Task 5 hoàn tất; chủ dự án đã chạy `wrangler delete` cho Worker probe.
- Produces: nhánh chỉ còn tài liệu, sẵn sàng cho kế hoạch Pha 1.

- [ ] **Step 1: Xác nhận Worker probe đã bị xóa** (chủ dự án chạy `npx wrangler delete --config probe/chart-ui/wrangler.jsonc` hoặc xóa trong dashboard Cloudflare) và `curl <url>/health` không còn trả `ok`.
- [ ] **Step 2: Xóa probe**

Run: `git rm -r probe/chart-ui`
Expected: không còn file nào dưới `probe/`.

- [ ] **Step 3: Verify không còn tham chiếu**

Run: `grep -rn "probe/chart-ui\|inner-lens-probe\|probe_chart_ui" --include='*' -r . --exclude-dir=node_modules --exclude-dir=.git | grep -v "docs/research/chart-ui-\|docs/superpowers/plans/2026-10-04-chart-ui-phase0\|docs/superpowers/specs/2026-10-04-chart-ui-fidelity"`
Expected: không có dòng nào.

- [ ] **Step 4: Verify gate của spec mục 8**: compat note đầy đủ có URL và ngày; quan sát S1–S8 có ảnh; hai quyết định đã ghi; probe đã xóa.
- [ ] **Step 5: Commit and push**

```bash
git commit -m "chore(probe): remove Phase 0 probe after verification"
git push origin claude/zen-gauss-7hpy2e
```

Expected: CI của PR #59 xanh; Pha 1 có thể bắt đầu bằng một kế hoạch mới dựa trên hai quyết định đã chốt.
