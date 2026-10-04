# Inner Lens Website Content Update Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the entire public website (`src/site/public-site.ts`) with the full bilingual 10-page content pack supplied by the user (home, about, bazi, ziwei, liuyao, how-it-works, methodology-safety, privacy, terms, support), each page rendered at its own VI (`/…`) and EN (`/en/…`) route.

**Architecture:** Split the current single-file `src/site/public-site.ts` into a shared `src/site/layout.ts` (styles, nav/footer config, `layout()` wrapper, and small reusable HTML helpers extracted from patterns already used 3× today — `policyArticle()`, `cta()`, `list()`, `orderedList()`, `promptQuote()`) plus one content module per page under `src/site/content/*.ts`. Each content module exports `renderXPage(lang: Lang): string`, which builds the page body from a copy of the content pack committed into the repo, and calls `layout()` itself. `src/site/public-site.ts` shrinks to importing the 10 render functions and building the 20-entry route map. The current single-file, hand-written-HTML-template-literal style is kept — no markdown parser, no generic CMS layer — because the actual duplication that hurts (the `<article class="policy">` wrapper, `<ul>` lists, prompt blockquotes, CTA buttons) is small, mechanical, and already partially duplicated 3× in the current code; a full markdown pipeline would be over-engineering for content that changes rarely and needs hand-tuned HTML per page. The one page kept fully bespoke is Home, because its layout (hero, 3-lens grid, 4-step flow, 3-card bounded-limits grid, time-basis note, closing CTA) is used exactly once per locale and isn't worth abstracting.

**Tech Stack:** TypeScript, Cloudflare Workers (`ExportedHandler`), Vitest. No new dependencies.

**Spec:** Content source: the user-supplied content pack, committed into this repo at `docs/content/site-pack/*.md` as part of Task 1 (11 files: `01-home.md` … `10-support.md` + `README.md`). This plan's Task 1 step "Copy the content pack into the repo" is the spec-equivalent artifact every later task reads from — treat `docs/content/site-pack/*.md` as the source of truth for exact wording; every content task below cites exact heading text and line ranges from it.

## Global Constraints

- Render each locale as its own route; never show both languages on one page (content pack README, "Localization convention").
- No fate/compatibility score, no certainty language, no medical/legal/financial/employment/credit/insurance/housing/education decision-support framing anywhere on the site (content pack README, "Content principles" #2, #6, #8).
- Never state or imply Inner Lens is created, operated, sponsored, certified, or endorsed by OpenAI/ChatGPT (content pack README, "Content principles" #7).
- Never claim Inner Lens has user accounts, saved profiles, chart/casting/conversation history, or an analytics database — the service is stateless and scoped to the current conversation only (content pack README, "Content principles" #4, #5).
- Liuyao pages must not claim Na Jia, Six Relations, Six Spirits, month/day strength, or void-branch analysis as current capability (content pack README, "Content principles" #9).
- Do not invent a legal entity name or governing law anywhere on Terms — the content pack's own publish note says this information was not supplied (content pack `README.md`, "Publish note"; `09-terms.md` "Legal publishing note").
- Transcribe content pack wording as given, including any bullets left in English inside a VI section (e.g. `08-privacy.md` §3's list is untranslated in the VI half of the file) — this plan formats content pack text into HTML, it does not re-translate or edit copy the pack provided.
- All 20 routes must keep serving the existing security headers (CSP, `referrer-policy`, `x-content-type-options`) and `cache-control` unchanged from `publicSiteResponse()`.
- Validate with `npm run check` (= `tsc -p tsconfig.json && vitest run`) before every commit that touches `src/`.

---

## File Structure

- **Create:** `docs/content/site-pack/01-home.md` … `10-support.md`, `README.md` — verbatim copy of the user-supplied content pack (source of truth for wording).
- **Create:** `src/site/layout.ts` — `Lang` type, `CONTACT`/`SITE` constants, `styles` (extended), `NAV_PRIMARY`/`NAV_FOOTER`/`FOOTER_TAGLINE` config, `homeHref`/`langPath`/`switchHref`, `layout()`, and helpers `cta()`, `list()`, `orderedList()`, `promptQuote()`, `policyArticle()`.
- **Create:** `src/site/content/home.ts` — `renderHomePage(lang): string` (bespoke hero/grid layout).
- **Create:** `src/site/content/about.ts` — `renderAboutPage(lang): string`.
- **Create:** `src/site/content/bazi.ts` — `renderBaziPage(lang): string`.
- **Create:** `src/site/content/ziwei.ts` — `renderZiweiPage(lang): string`.
- **Create:** `src/site/content/liuyao.ts` — `renderLiuyaoPage(lang): string`.
- **Create:** `src/site/content/how-it-works.ts` — `renderHowItWorksPage(lang): string`.
- **Create:** `src/site/content/methodology.ts` — `renderMethodologyPage(lang): string`.
- **Modify:** `src/site/public-site.ts` — drop all inline content/layout code; import the 10 render functions; build a 20-entry `pages` route map; keep `publicSiteResponse()` unchanged.
- **Modify:** `test/public-site.test.ts` — extend to cover all 20 routes and the new content assertions; fix the one assertion (`"thẻ thanh toán"`) that no longer matches the new (verbatim, partly-English) privacy copy.
- **Modify:** `docs/app-directory-submission.md:7` — extend the release-gate route checklist with the 6 new pages.

---

### Task 1: Commit the content pack and extract the shared layout module

**Files:**
- Create: `docs/content/site-pack/01-home.md` through `10-support.md`, `docs/content/site-pack/README.md`
- Create: `src/site/layout.ts`
- Modify: `src/site/public-site.ts` (temporarily still contains old page content; only the shared plumbing moves out)
- Test: `test/public-site.test.ts` (existing file — must keep passing unchanged; no new assertions in this task)

**Interfaces:**
- Produces: `export type Lang = "vi" | "en"`; `export const CONTACT: string`; `export const SITE: string`; `export const styles: string`; `export function homeHref(lang: Lang): string`; `export function langPath(lang: Lang, path: string): string`; `export function switchHref(lang: Lang, path: string): string`; `export function layout(lang: Lang, path: string, title: string, description: string, content: string): string`; `export function cta(label: string, href: string, variant?: "primary" | "secondary"): string`; `export function list(items: string[]): string`; `export function orderedList(items: string[]): string`; `export function promptQuote(text: string): string`; `export interface PolicySection { heading?: string; html: string }`; `export function policyArticle(title: string, intro: string | undefined, sections: PolicySection[], eyebrow?: string): string`; `export interface NavItem { path: string; label: Record<Lang, string> }`; `export const NAV_PRIMARY: NavItem[]`; `export const NAV_FOOTER: NavItem[]`; `export const FOOTER_TAGLINE: Record<Lang, string>`.
- Consumes: nothing (foundation task).

- [ ] **Step 1: Copy the content pack into the repo verbatim**

The 11 source files are the ones already extracted for this plan (their full text is quoted throughout this plan's later tasks). Create the directory and write each file's exact content, byte-for-byte, including YAML frontmatter, into:

```
docs/content/site-pack/README.md
docs/content/site-pack/01-home.md
docs/content/site-pack/02-about.md
docs/content/site-pack/03-bazi.md
docs/content/site-pack/04-ziwei.md
docs/content/site-pack/05-liuyao.md
docs/content/site-pack/06-how-it-works.md
docs/content/site-pack/07-methodology-safety.md
docs/content/site-pack/08-privacy.md
docs/content/site-pack/09-terms.md
docs/content/site-pack/10-support.md
```

(If running this plan from the same session that produced it, these files already sit in the session's scratchpad extraction of the uploaded zip — copy them from there. If running from a fresh session with only this plan, ask the user for the content pack zip/files again; do not fabricate replacement copy.)

- [ ] **Step 2: Run the existing test suite to confirm the starting baseline is green**

Run: `npm run check`
Expected: PASS (build + all existing tests in `test/public-site.test.ts` pass against the untouched `src/site/public-site.ts`).

- [ ] **Step 3: Create `src/site/layout.ts` with constants, styles, and nav config**

```typescript
import { SERVICE_VERSION } from "../version.js";

export const CONTACT = "support@inner.lens.io.vn";
export const SITE = "https://inner.lens.io.vn";

export type Lang = "vi" | "en";

export interface NavItem {
  path: string;
  label: Record<Lang, string>;
}

export const NAV_PRIMARY: NavItem[] = [
  { path: "/bazi", label: { vi: "Bát Tự", en: "Bazi" } },
  { path: "/ziwei", label: { vi: "Tử Vi", en: "Ziwei" } },
  { path: "/liuyao", label: { vi: "Lục Hào", en: "Liuyao" } },
  { path: "/how-it-works", label: { vi: "Cách hoạt động", en: "How it works" } },
  { path: "/about", label: { vi: "Giới thiệu", en: "About" } },
];

export const NAV_FOOTER: NavItem[] = [
  { path: "/methodology", label: { vi: "Methodology & Safety", en: "Methodology & Safety" } },
  { path: "/privacy", label: { vi: "Quyền riêng tư", en: "Privacy" } },
  { path: "/terms", label: { vi: "Điều khoản", en: "Terms" } },
  { path: "/support", label: { vi: "Hỗ trợ", en: "Support" } },
];

export const FOOTER_TAGLINE: Record<Lang, string> = {
  vi: "Công cụ suy ngẫm, không phải dịch vụ dự đoán.",
  en: "A reflection tool, not a prediction service.",
};

const SWITCH_LABEL: Record<Lang, string> = { vi: "EN", en: "VI" };

export const styles = `
:root{color-scheme:dark;--ink:#f7f2e8;--muted:#c9c2b5;--accent:#f0b35b;--line:#ffffff1f;--card:#181c20cc}*{box-sizing:border-box}body{margin:0;background:#0e1215;color:var(--ink);font:16px/1.65 ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}body:before{content:"";position:fixed;inset:0;z-index:-1;background:radial-gradient(circle at 15% 10%,#5f3929 0,transparent 35%),radial-gradient(circle at 85% 15%,#214c4a 0,transparent 32%),linear-gradient(145deg,#11161a,#080a0c)}a{color:var(--accent)}.wrap{width:min(1080px,calc(100% - 40px));margin:auto}nav{display:flex;align-items:center;justify-content:space-between;padding:24px 0;flex-wrap:wrap;gap:12px}.brand{display:flex;align-items:center;gap:12px;color:var(--ink);font-weight:700;text-decoration:none}.mark{display:grid;place-items:center;width:38px;height:38px;border:1px solid #f0b35b88;border-radius:50%;color:var(--accent);font-family:serif;font-size:22px}.links{display:flex;align-items:center;gap:20px;flex-wrap:wrap}.links a{color:var(--muted);text-decoration:none}.links a.lang{color:var(--ink);border:1px solid var(--line);border-radius:999px;padding:3px 10px;font-size:.8rem;font-weight:700}main{padding:70px 0 90px}.hero{max-width:800px}.eyebrow{color:var(--accent);font-size:.78rem;font-weight:800;letter-spacing:.16em;text-transform:uppercase}h1{font:clamp(3rem,8vw,6.6rem)/.95 Georgia,serif;letter-spacing:-.055em;margin:.25em 0}h2{font:2rem/1.2 Georgia,serif;margin:0 0 14px}p{color:var(--muted)}.lead{font-size:clamp(1.1rem,2.2vw,1.4rem);max-width:680px}.cta{display:inline-block;margin-top:18px;padding:13px 20px;border-radius:999px;background:var(--accent);color:#21170e;text-decoration:none;font-weight:800}.cta.secondary{background:transparent;border:1px solid var(--accent);color:var(--accent);margin-left:12px}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:72px}.card{padding:28px;border:1px solid var(--line);border-radius:20px;background:var(--card);backdrop-filter:blur(12px)}.card b{color:var(--accent)}.note{margin-top:56px;padding:24px 28px;border-left:3px solid var(--accent);background:#ffffff0a}footer{padding:30px 0;border-top:1px solid var(--line);color:var(--muted);font-size:.9rem}.foot-links{display:flex;gap:18px;flex-wrap:wrap;margin-bottom:14px}.foot-links a{color:var(--muted);text-decoration:none}.policy{max-width:760px}.policy h1{font-size:clamp(2.7rem,7vw,4.8rem)}.policy h2{margin-top:42px}.policy h3{margin-top:28px;font:1.3rem/1.3 Georgia,serif;color:var(--ink)}.policy li{color:var(--muted);margin:.45em 0}.policy pre{background:#00000040;border:1px solid var(--line);border-radius:12px;padding:16px;overflow-x:auto;font:.85rem/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre}.policy code{background:#ffffff14;padding:2px 6px;border-radius:6px;font:.85em ui-monospace,SFMono-Regular,Menlo,monospace}.policy blockquote.prompt{margin:14px 0;padding:14px 18px;border-left:3px solid var(--accent);background:#ffffff08;color:var(--muted);font-style:italic}@media(max-width:760px){.grid{grid-template-columns:1fr}.links{gap:12px;font-size:.9rem}main{padding-top:40px}}
`;

export function homeHref(lang: Lang) {
  return lang === "en" ? "/en" : "/";
}

export function langPath(lang: Lang, path: string) {
  const p = lang === "en" ? "/en" : "";
  return path === "" ? (p || "/") : `${p}${path}`;
}

export function switchHref(lang: Lang, path: string) {
  const other: Lang = lang === "en" ? "vi" : "en";
  return langPath(other, path);
}

function navLinksHtml(lang: Lang) {
  return NAV_PRIMARY.map((item) => `<a href="${langPath(lang, item.path)}">${item.label[lang]}</a>`).join("");
}

function footerLinksHtml(lang: Lang) {
  return NAV_FOOTER.map((item) => `<a href="${langPath(lang, item.path)}">${item.label[lang]}</a>`).join("");
}

export function layout(lang: Lang, path: string, title: string, description: string, content: string) {
  const viURL = path === "" ? `${SITE}/` : `${SITE}${path}`;
  const enURL = path === "" ? `${SITE}/en` : `${SITE}/en${path}`;
  const canonical = lang === "vi" ? viURL : enURL;
  const home = homeHref(lang);
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Inner Lens</title><meta name="description" content="${description}"><meta property="og:title" content="${title} · Inner Lens"><meta property="og:description" content="${description}"><meta property="og:type" content="website"><meta property="og:url" content="${canonical}"><link rel="canonical" href="${canonical}"><link rel="alternate" hreflang="vi" href="${viURL}"><link rel="alternate" hreflang="en" href="${enURL}"><link rel="alternate" hreflang="x-default" href="${viURL}"><style>${styles}</style></head><body><div class="wrap"><nav><a class="brand" href="${home}"><span class="mark" aria-hidden="true">內</span>Inner Lens</a><div class="links">${navLinksHtml(lang)}<a class="lang" href="${switchHref(lang, path)}" rel="alternate" hreflang="${lang === "en" ? "vi" : "en"}">${SWITCH_LABEL[lang]}</a></div></nav><main>${content}</main><footer><div class="foot-links">${footerLinksHtml(lang)}</div><p>© 2026 Inner Lens · ${lang === "en" ? "Version" : "Phiên bản"} ${SERVICE_VERSION} · ${FOOTER_TAGLINE[lang]}</p></footer></div></body></html>`;
}

export function cta(label: string, href: string, variant: "primary" | "secondary" = "primary") {
  const cls = variant === "primary" ? "cta" : "cta secondary";
  return `<a class="${cls}" href="${href}"${href.startsWith("http") ? ' rel="noopener"' : ""}>${label}</a>`;
}

export function list(items: string[]) {
  return `<ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>`;
}

export function orderedList(items: string[]) {
  return `<ol>${items.map((item) => `<li>${item}</li>`).join("")}</ol>`;
}

export function promptQuote(text: string) {
  return `<blockquote class="prompt">${text}</blockquote>`;
}

export interface PolicySection {
  heading?: string;
  html: string;
}

export function policyArticle(title: string, intro: string | undefined, sections: PolicySection[], eyebrow?: string) {
  const eyebrowHtml = eyebrow ? `<div class="eyebrow">${eyebrow}</div>` : "";
  const introHtml = intro ? `<p>${intro}</p>` : "";
  const sectionsHtml = sections.map((s) => `${s.heading ? `<h2>${s.heading}</h2>` : ""}${s.html}`).join("");
  return `<article class="policy">${eyebrowHtml}<h1>${title}</h1>${introHtml}${sectionsHtml}</article>`;
}
```

- [ ] **Step 4: Point `src/site/public-site.ts` at the new module for its existing constants, without changing any page content yet**

Open `src/site/public-site.ts` and:
1. Delete the local `CONTACT`, `SITE`, `styles`, `Lang`, `NAV_TEXT`, `FOOTER_TAGLINE`, `homeHref`, `langPath`, `switchHref`, `layout` definitions (lines 1–43 of the current file).
2. Replace them with:
```typescript
import { layout, type Lang } from "./layout.js";
```
3. Leave every `home_vi`, `home_en`, `privacy_vi`, … `support_en` constant and the `pages` map exactly as they are (they still call `layout(...)`, which now resolves to the imported one). Note: the old file referenced `NAV_TEXT[lang].about` etc. only inside `layout()` itself — since that whole function moved, nothing in the remaining page constants needs to change.

- [ ] **Step 5: Run the test suite to confirm the refactor is behavior-preserving**

Run: `npm run check`
Expected: PASS — same 8 routes serve identical content as before (nav content changed — old inline `about`/`privacy`/`terms`/`support` top-nav links are replaced by the new `NAV_PRIMARY`/`NAV_FOOTER` links — so re-run and read the diff of any failing assertion carefully). The two nav-content tests that assert `href="/privacy"` etc. from the home page must still pass because `/privacy`, `/terms`, `/support` remain in `NAV_FOOTER`. If `npm run check` fails only because the old `#about` anchor link is gone, that's expected and fine (no existing test asserts on `#about`).

- [ ] **Step 6: Commit**

```bash
git add docs/content/site-pack src/site/layout.ts src/site/public-site.ts
git commit -m "refactor: extract shared site layout module and commit content pack"
```

---

### Task 2: About page

**Files:**
- Create: `src/site/content/about.ts`
- Modify: `src/site/public-site.ts` (import + register `/about`, `/en/about`)
- Test: `test/public-site.test.ts`

**Interfaces:**
- Consumes: `Lang`, `layout`, `policyArticle`, `list`, `orderedList`, `cta` from `./layout.js` (Task 1).
- Produces: `export function renderAboutPage(lang: Lang): string`.

Source: `docs/content/site-pack/02-about.md`. Route: `page_key: about`, `route_vi: /about`, `route_en: /en/about`, `title_vi: "Về Inner Lens"`, `title_en: "About Inner Lens"`, `description_vi`/`description_en` from the frontmatter.

Mapping rule used for every "policy-style" page (about, bazi, ziwei, liuyao, how-it-works, methodology, privacy, terms, support) in this and every later task: the file's first `# VI`/`# EN` H1 becomes `policyArticle`'s `title`; the H2 immediately under it (a short tagline, e.g. "Một công cụ để suy ngẫm, không phải một cỗ máy tiên đoán") becomes the `intro` argument wrapped as `<strong>` followed by the paragraph(s) that follow it, e.g. `intro: '<strong>Một công cụ để suy ngẫm, không phải một cỗ máy tiên đoán</strong><br>Inner Lens được xây dựng để...'`; every subsequent H2 becomes one `PolicySection` (`heading` = the H2 text with its leading number stripped if any, `html` = the section body); an H3 inside a section is rendered as `<h3>` + body directly inside that section's `html` string (do not create a separate `PolicySection` for an H3 — H3s nest under their parent H2). Ordered lists (`1. …`) become `orderedList([...])`, unordered lists (`- …`) become `list([...])`. `**bold**` becomes `<strong>`, `` `code` `` becomes `<code>`. `[Explore Bazi →]`-style bracket links become `cta("Khám phá Bát Tự →", "/bazi")` (drop the surrounding `[` `]`, keep the arrow, use the target page's own route from its frontmatter). No `eyebrow` argument for these 6 non-legal pages (about/bazi/ziwei/liuyao/how-it-works/methodology) — leave it `undefined`.

- [ ] **Step 1: Write `src/site/content/about.ts`**

Full worked example for the opening block and first design-principle subsection (apply the same pattern to the rest of the file's sections, enumerated below):

```typescript
import { type Lang, cta, layout, list, orderedList, policyArticle } from "../layout.js";

const TITLE: Record<Lang, string> = { vi: "Về Inner Lens", en: "About Inner Lens" };
const DESCRIPTION: Record<Lang, string> = {
  vi: "Vì sao Inner Lens tách calculation khỏi interpretation và đặt giới hạn rõ ràng cho các hệ thống Bát Tự, Tử Vi và Lục Hào.",
  en: "Why Inner Lens separates calculation from interpretation and sets clear boundaries around Bazi, Ziwei, and Liuyao.",
};

function bodyVi(): string {
  return policyArticle(
    TITLE.vi,
    '<strong>Một công cụ để suy ngẫm, không phải một cỗ máy tiên đoán</strong><br>Inner Lens được xây dựng để giải quyết một vấn đề rất cụ thể: khi các hệ thống truyền thống như <strong>Bát Tự, Tử Vi và Lục Hào</strong> được đưa vào một cuộc trò chuyện với AI, calculation, assumption và interpretation rất dễ bị trộn lẫn.' +
      "<p>Inner Lens tách chúng thành các lớp rõ ràng:</p>" +
      orderedList([
        "Thông tin do người dùng xác nhận",
        "Dữ liệu được calculation engine tạo ra",
        "Traditional interpretation do ChatGPT diễn giải",
        "Reflection/action do người dùng tự cân nhắc",
      ]) +
      "<p>Mục tiêu không phải làm cho một hệ thống truyền thống trở thành “khoa học”, mà là làm cho quá trình sử dụng nó <strong>minh bạch hơn, nhất quán hơn và ít tạo cảm giác chắc chắn giả hơn</strong>.</p>",
    [
      {
        heading: "Nguyên tắc thiết kế",
        html:
          "<h3>Calculation không nên được model tự đoán</h3>" +
          "<p>Những dữ kiện có thể được tính từ calendar, timezone, time convention hoặc chart rules nên đến từ calculation tool thay vì để language model tự dựng lại.</p>" +
          "<h3>Interpretation phải chỉ ra nó là interpretation</h3>" +
          "<p>Một traditional rule hoặc cách đọc chart không nên được trình bày giống như một sự thật khoa học hay một kết quả đã được kiểm chứng thực nghiệm.</p>" +
          "<h3>Ambiguity phải được xử lý trước tool call</h3>" +
          "<p><code>01/02/1991</code> có thể được hiểu theo nhiều date format. <code>23:30</code> có thể nằm ở một vùng nhạy cảm với day-boundary convention. Một birthplace không nên tự động bị chuyển thành longitude nếu người dùng chưa xác nhận.</p>" +
          "<p>Inner Lens ưu tiên hỏi và xác nhận trước khi calculation.</p>" +
          "<h3>Context phải có ranh giới</h3>" +
          "<p>Inner Lens được thiết kế để sử dụng <strong>thông tin và kết quả Inner Lens trong conversation hiện tại</strong> cho mỗi reading. Dịch vụ không có user profile database và không dựa vào saved profile ở phía server.</p>",
      },
      {
        heading: "Inner Lens hoạt động ở đâu?",
        html:
          "<p>Inner Lens là một dịch vụ độc lập kết nối với compatible host qua <strong>Model Context Protocol (MCP)</strong>.</p>" +
          "<p>Trong ChatGPT, host có thể:</p>" +
          list(["làm rõ và xác nhận input", "gọi Inner Lens tool", "nhận structured result", "hiển thị chart", "diễn giải result theo conversation"]) +
          "<p>Inner Lens không phải là OpenAI hoặc ChatGPT và không tuyên bố được OpenAI tạo ra, vận hành, tài trợ hoặc chứng nhận.</p>",
      },
      {
        heading: "Capability hiện tại",
        html:
          "<h3>Bát Tự</h3>" +
          list([
            "Personal Bazi profile",
            "Civil / local mean solar / apparent solar time basis",
            "Day-boundary sensitivity",
            "Active decade and annual context",
            "Two-profile structural comparison context",
            "Visual chart presentation",
          ]) +
          "<h3>Tử Vi</h3>" +
          list(["Personal Ziwei profile", "Complete 12-palace chart", "Structured chart data", "Accessible visual/text presentation", "Time and boundary confirmation flow"]) +
          "<h3>Lục Hào</h3>" +
          list([
            "New three-coin virtual cast",
            "Existing six-line cast input",
            "Primary hexagram",
            "Changing lines",
            "Changed hexagram",
            "Casting-time normalization audit when provided",
          ]) +
          "<p>Capability hiện tại <strong>không nên bị mô tả rộng hơn implementation thực tế</strong>. Các calendrical Liuyao feature như Na Jia, Six Relations, Six Spirits, month/day strength hoặc void branches không được xem là đã có nếu calculation engine chưa cung cấp chúng.</p>",
      },
      {
        heading: "Không có “fate score”",
        html:
          "<p>Inner Lens không tạo một con số để nói:</p>" +
          list([
            "một người “tốt” hay “xấu”",
            "hai người “hợp bao nhiêu phần trăm”",
            "một năm chắc chắn tốt hay xấu",
            "một sự kiện chắc chắn sẽ xảy ra",
            "một quyết định có nên được thực hiện chỉ vì chart",
          ]) +
          "<p>Một hệ thống reflection hữu ích hơn khi nó giữ được <strong>context, uncertainty và quyền quyết định của người dùng</strong>.</p>",
      },
      {
        heading: "Một sản phẩm stateless",
        html:
          "<p>Inner Lens không yêu cầu account riêng và không có application database lưu:</p>" +
          list(["birth profile", "chart history", "casting history", "conversation history", "user analytics profile"]) +
          "<p>Dữ liệu cần thiết được xử lý để trả kết quả cho request hiện tại. Infrastructure provider có thể xử lý technical metadata cần thiết để vận hành và bảo vệ dịch vụ; xem Privacy Policy để biết chi tiết.</p>",
      },
      {
        heading: "Tuyên bố phạm vi",
        html:
          "<p>Inner Lens không phải:</p>" +
          list([
            "scientific personality assessment",
            "mental-health assessment",
            "diagnostic tool",
            "medical, legal or financial adviser",
            "employment, credit, insurance, housing or education decision system",
            "emergency service",
            "guaranteed forecasting service",
          ]) +
          "<p>Nó là một <strong>structured reflection tool</strong> cho những người muốn tiếp cận các hệ thống truyền thống với cách trình bày rõ ràng hơn về dữ kiện, diễn giải và giới hạn.</p>",
      },
    ],
  );
}

function bodyEn(): string {
  // Same structure as bodyVi(), transcribed from the "# EN" half of
  // docs/content/site-pack/02-about.md (lines 145-275): "A tool for
  // reflection, not a prediction machine" intro, "Design principles"
  // (4 H3s), "Where does Inner Lens run?", "Current capabilities" (3 H3s),
  // "No 'fate score'", "A stateless product", "Scope statement".
  return policyArticle(TITLE.en, "" /* fill exactly as bodyVi did, from the EN half of the file */, [] /* same 6 sections, EN text */);
}

export function renderAboutPage(lang: Lang): string {
  const body = lang === "vi" ? bodyVi() : bodyEn();
  return layout(lang, "/about", TITLE[lang], DESCRIPTION[lang], body);
}
```

Fill in `bodyEn()` completely using the EN text already quoted above in this plan's research (the "About Inner Lens" EN section of `02-about.md`, lines 147–274), mirroring `bodyVi()`'s exact section order and heading list: "Design principles" (4 H3s: "The model should not improvise calculations", "Interpretation should identify itself as interpretation", "Ambiguity should be resolved before a tool call", "Context needs boundaries"), "Where does Inner Lens run?", "Current capabilities" (H3: "Bazi", "Ziwei", "Liuyao"), "No “fate score”", "A stateless product", "Scope statement". Do not leave the EN body as a stub — every VI section must have a matching EN section with the real EN copy from the source file.

- [ ] **Step 2: Register the routes in `src/site/public-site.ts`**

Add near the top:
```typescript
import { renderAboutPage } from "./content/about.js";
```
Add to the `pages` map:
```typescript
"/about": renderAboutPage("vi"),
"/en/about": renderAboutPage("en"),
```

- [ ] **Step 3: Write the failing test**

Add to `test/public-site.test.ts`:
```typescript
it("serves the About page in both locales with the design-principle sections", async () => {
  const vi = await publicSiteResponse("/about")?.text();
  expect(vi).toContain("Về Inner Lens");
  expect(vi).toContain("Nguyên tắc thiết kế");
  expect(vi).toContain("Không có “fate score”");
  const en = await publicSiteResponse("/en/about")?.text();
  expect(en).toContain("About Inner Lens");
  expect(en).toContain("Design principles");
  expect(en).toContain("No “fate score”");
});
```

- [ ] **Step 4: Run the test to verify it fails**

Run: `npx vitest run test/public-site.test.ts -t "About page"`
Expected: FAIL (route not registered / module not found) before Steps 1–2 are applied; if run after Steps 1–2, skip to Step 5.

- [ ] **Step 5: Run the test to verify it passes**

Run: `npm run check`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/site/content/about.ts src/site/public-site.ts test/public-site.test.ts
git commit -m "feat: add About page content"
```

---

### Task 3: Bazi page

**Files:**
- Create: `src/site/content/bazi.ts`
- Modify: `src/site/public-site.ts`
- Test: `test/public-site.test.ts`

**Interfaces:**
- Consumes: `Lang`, `layout`, `policyArticle`, `list`, `promptQuote`, `cta` from `./layout.js`.
- Produces: `export function renderBaziPage(lang: Lang): string`.

Source: `docs/content/site-pack/03-bazi.md`. Route `/bazi` / `/en/bazi`, `title_vi: "Bát Tự trên Inner Lens"`, `title_en: "Bazi on Inner Lens"`.

Section checklist (VI headings; mirror in EN from the file's `# EN` half):
1. Intro: H1 + tagline "Một cấu trúc để quan sát, không phải bản án về tương lai" + paragraph + 2-item ordered list ("tính chart data nhất quán…", "giữ traditional interpretation tách khỏi…").
2. H2 "Inner Lens cần những gì?" — paragraph + 8-item list (ngày sinh; giờ sinh địa phương; calendar convention nếu có liên quan; giới tính nếu calculation method cần; IANA timezone; birthplace label; longitude nếu bạn chủ động chọn solar-time correction; day-boundary convention nếu thời điểm nằm gần vùng có thể làm thay đổi ngày hoặc time branch) + closing paragraph.
3. H2 "Ba time basis" — H3 "Civil time" (1 paragraph), H3 "Local mean solar time" (1 paragraph), H3 "Apparent solar time" (1 paragraph), closing paragraph about not assuming one correction is universally more correct.
4. H2 "Bạn có thể làm gì với Bát Tự?" — H3 "Lập personal profile", H3 "Xem context theo năm và đại vận" (incl. "Đây là **context truyền thống**, không phải xác suất thống kê…"), H3 "So sánh hai profile" (incl. "**không tạo compatibility score và không quyết định chất lượng của một mối quan hệ**").
5. H2 "Cách đọc kết quả" — intro paragraph, H3 "1. Chart facts", H3 "2. Traditional interpretation", H3 "3. Reflection", closing paragraph.
6. H2 "Những gì Inner Lens không làm" — 6-item list.
7. H2 "Prompt gợi ý" — 3 `promptQuote(...)` blocks (the 3 `>` quoted lines) + `cta("Mở Inner Lens trong ChatGPT", "https://chatgpt.com/")`.

- [ ] **Step 1: Write `src/site/content/bazi.ts`**, transcribing every section above from `docs/content/site-pack/03-bazi.md` (VI lines 12–234, EN lines 125–234) using the same helper pattern demonstrated in Task 2's `about.ts`. Fully worked example for section 3 ("Ba time basis"), both locales, to fix the exact transformation pattern for `<h3>`-nested-under-`<h2>` sections with a closing paragraph:

```typescript
{
  heading: "Ba time basis",
  html:
    "<h3>Civil time</h3><p>Dùng wall-clock time đã xác nhận trong IANA timezone tương ứng.</p>" +
    "<h3>Local mean solar time</h3><p>Điều chỉnh civil time theo longitude so với standard meridian.</p>" +
    "<h3>Apparent solar time</h3><p>Bổ sung Equation of Time lên local mean solar time.</p>" +
    "<p>Inner Lens không tự quyết định solar correction “đúng hơn” cho mọi trường phái. Nếu correction tạo ra material change, khác biệt cần được nêu ra để người dùng biết convention nào đang được dùng.</p>",
},
```
```typescript
{
  heading: "Three time bases",
  html:
    "<h3>Civil time</h3><p>Uses the confirmed wall-clock time under the relevant IANA timezone.</p>" +
    "<h3>Local mean solar time</h3><p>Adjusts civil time for longitude relative to the standard meridian.</p>" +
    "<h3>Apparent solar time</h3><p>Adds the Equation of Time to local mean solar time.</p>" +
    "<p>Inner Lens does not assume that one solar correction is universally “more correct” across all traditions. If a correction creates a material chart change, that difference should be disclosed so the user knows which convention is being used.</p>",
},
```

Suggested-prompts section (section 7), showing the `promptQuote`/`cta` pattern reused by bazi/ziwei/liuyao's "Prompt gợi ý" sections:
```typescript
{
  heading: "Prompt gợi ý",
  html:
    promptQuote("Lập Bát Tự cho tôi. Trước tiên hãy xác nhận toàn bộ ngày, giờ, múi giờ và convention cần thiết; sau đó trình bày chart facts trước khi diễn giải.") +
    promptQuote("Dùng Bát Tự vừa lập để xem context của năm 2026. Phân biệt rõ dữ liệu từ tool và traditional interpretation.") +
    promptQuote("So sánh hai Bát Tự này để tìm các điểm đáng suy ngẫm. Không chấm điểm độ hợp và không kết luận tương lai của mối quan hệ.") +
    `<p>${cta("Mở Inner Lens trong ChatGPT", "https://chatgpt.com/")}</p>`,
},
```

Write the remaining sections (1, 2, 4, 5, 6, and the EN mirrors of all 7) following this same pattern, taking wording verbatim from `docs/content/site-pack/03-bazi.md`.

- [ ] **Step 2: Register routes** in `src/site/public-site.ts`: import `renderBaziPage`, add `"/bazi": renderBaziPage("vi")` and `"/en/bazi": renderBaziPage("en")` to `pages`.

- [ ] **Step 3: Write the failing test**

```typescript
it("serves the Bazi page with the three time bases and the no-fate-score disclaimer", async () => {
  const vi = await publicSiteResponse("/bazi")?.text();
  expect(vi).toContain("Ba time basis");
  expect(vi).toContain("Local mean solar time");
  expect(vi).toContain("không tạo compatibility score");
  const en = await publicSiteResponse("/en/bazi")?.text();
  expect(en).toContain("Three time bases");
  expect(en).toContain("does not create a compatibility or fate score");
});
```

- [ ] **Step 4: Run test to verify it fails** — `npx vitest run test/public-site.test.ts -t "Bazi page"` — Expected: FAIL before Steps 1–2.

- [ ] **Step 5: Run test to verify it passes** — `npm run check` — Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/site/content/bazi.ts src/site/public-site.ts test/public-site.test.ts
git commit -m "feat: add Bazi page content"
```

---

### Task 4: Ziwei page

**Files:**
- Create: `src/site/content/ziwei.ts`
- Modify: `src/site/public-site.ts`
- Test: `test/public-site.test.ts`

**Interfaces:**
- Consumes: same `./layout.js` helpers as Task 3.
- Produces: `export function renderZiweiPage(lang: Lang): string`.

Source: `docs/content/site-pack/04-ziwei.md`. Route `/ziwei` / `/en/ziwei`, `title_vi: "Tử Vi trên Inner Lens"`, `title_en: "Ziwei on Inner Lens"`.

Section checklist (VI; mirror EN from lines 121–226):
1. Intro: H1 + tagline "Lá số trước. Diễn giải sau." + 2 paragraphs (incl. the bolded flow line "confirmed input → deterministic chart data → 12-cung presentation → conditional interpretation").
2. H2 "Trước khi lập lá số" — paragraph + 8-item list (chủ thể đang được xem; ngày sinh và date format; giờ sinh địa phương; IANA timezone; giới tính nếu calculation method cần; birthplace/context cần thiết; time basis; day-boundary convention khi nằm gần vùng nhạy cảm) + closing paragraph.
3. H2 "Lá số 12 cung" — 3 paragraphs.
4. H2 "Một reading nên được trình bày thế nào?" — H3 "Bước 1 — Chart overview", H3 "Bước 2 — Deterministic facts", H3 "Bước 3 — Traditional interpretation" (paragraph + one `list` of 3 recommended phrases + "thay vì:" + one `list` of 3 phrases to avoid), H3 "Bước 4 — Reflection".
5. H2 "Những chủ đề thường được hỏi" — intro + 6-item list + closing paragraph about not using the chart for health/fertility/lifespan/risk as medical fact.
6. H2 "Những gì Inner Lens không làm" — 6-item list.
7. H2 "Prompt gợi ý" — 3 `promptQuote(...)` + `cta(...)`.

- [ ] **Step 1: Write `src/site/content/ziwei.ts`**, transcribing every section from `docs/content/site-pack/04-ziwei.md`, following the exact same helper pattern as Task 3's `bazi.ts` (this file's structure is isomorphic to Bazi's — same 7-section shape, same `promptQuote`/`cta` closing pattern). Pay particular attention to section 4's "recommended vs. avoid" phrase pair, e.g.:

```typescript
"<p>Giải thích các cung hoặc pattern người dùng quan tâm, dùng ngôn ngữ như:</p>" +
  list(["“Theo cách đọc truyền thống…”", "“Một cách diễn giải có thể là…”", "“Trong framework này…”"]) +
  "<p>thay vì:</p>" +
  list(["“Chắc chắn bạn sẽ…”", "“Số bạn bắt buộc…”", "“Điều này chứng minh rằng…”"]),
```

- [ ] **Step 2: Register routes** — import `renderZiweiPage`, add `"/ziwei"` and `"/en/ziwei"` entries to `pages`.

- [ ] **Step 3: Write the failing test**

```typescript
it("serves the Ziwei page with the twelve-palace framing and interpretation phrasing guidance", async () => {
  const vi = await publicSiteResponse("/ziwei")?.text();
  expect(vi).toContain("Lá số trước. Diễn giải sau.");
  expect(vi).toContain("đủ 12 cung");
  expect(vi).toContain("Theo cách đọc truyền thống");
  const en = await publicSiteResponse("/en/ziwei")?.text();
  expect(en).toContain("Chart first. Interpretation second.");
  expect(en).toContain("complete twelve-palace chart");
});
```

- [ ] **Step 4: Run test to verify it fails** — `npx vitest run test/public-site.test.ts -t "Ziwei page"` — Expected: FAIL before Steps 1–2.

- [ ] **Step 5: Run test to verify it passes** — `npm run check` — Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/site/content/ziwei.ts src/site/public-site.ts test/public-site.test.ts
git commit -m "feat: add Ziwei page content"
```

---

### Task 5: Liuyao page

**Files:**
- Create: `src/site/content/liuyao.ts`
- Modify: `src/site/public-site.ts`
- Test: `test/public-site.test.ts`

**Interfaces:**
- Consumes: same `./layout.js` helpers, plus `orderedList`.
- Produces: `export function renderLiuyaoPage(lang: Lang): string`.

Source: `docs/content/site-pack/05-liuyao.md`. Route `/liuyao` / `/en/liuyao`, `title_vi: "Lục Hào trên Inner Lens"`, `title_en: "Liuyao on Inner Lens"`.

Section checklist (VI; mirror EN from lines 123–231):
1. Intro: H1 + tagline "Một câu hỏi. Sáu hào. Phạm vi rõ ràng." + paragraph + 2-item ordered list (Gieo quẻ mới; Nhập quẻ đã có).
2. H2 "Gieo quẻ mới" — paragraph + 7-item list + closing paragraph.
3. H2 "Three-coin convention" — paragraph + 4-item list defining `6`/`7`/`8`/`9` (each item wraps the digit in `<code>`) + 2 closing paragraphs (bottom-to-top ordering; runtime randomness, not model-invented).
4. H2 "Nếu bạn đã có quẻ" — paragraph + 3-item list (primary hexagram; changing lines; changed hexagram) + closing paragraph about historical casts without casting time.
5. H2 "Phạm vi capability hiện tại" — paragraph + 5-item list (Na Jia; Six Relations; Six Spirits; month/day strength; void branches — **this is the capability-scope disclosure the content principles require; do not omit or soften it**) + closing paragraph.
6. H2 "Cách diễn giải" — paragraph + 5-item ordered list + closing paragraph (must stay conditional, not a guarantee).
7. H2 "Không dùng Lục Hào để" — 6-item list.
8. H2 "Prompt gợi ý" — 3 `promptQuote(...)` + `cta(...)`.

- [ ] **Step 1: Write `src/site/content/liuyao.ts`**, transcribing every section from `docs/content/site-pack/05-liuyao.md`. Worked example for section 3 (the three/four-coin convention with inline `<code>`):

```typescript
{
  heading: "Three-coin convention",
  html:
    "<p>Mỗi hào được tạo từ ba đồng xu ảo độc lập theo convention:</p>" +
    list(["<code>6</code> — old yin, hào âm động", "<code>7</code> — young yang, hào dương tĩnh", "<code>8</code> — young yin, hào âm tĩnh", "<code>9</code> — old yang, hào dương động"]) +
    "<p>Sáu hào được xếp <strong>bottom-to-top</strong>.</p>" +
    "<p>Inner Lens sử dụng nguồn randomness của runtime để tạo coin toss cho một cast mới thay vì để language model tự “nghĩ ra” sáu giá trị.</p>",
},
```

Write section 5 ("Phạm vi capability hiện tại") exactly as the source states it — this is the page enforcing content principle #9 (Global Constraints), so its 5-item list (Na Jia, Six Relations, Six Spirits, month/day strength, void branches) and the framing paragraph around it must be present verbatim, not summarized.

- [ ] **Step 2: Register routes** — import `renderLiuyaoPage`, add `"/liuyao"` and `"/en/liuyao"` entries to `pages`.

- [ ] **Step 3: Write the failing test**

```typescript
it("serves the Liuyao page and discloses the calendrical calculation-scope limits", async () => {
  const vi = await publicSiteResponse("/liuyao")?.text();
  expect(vi).toContain("Three-coin convention");
  expect(vi).toContain("Na Jia");
  expect(vi).toContain("Six Relations");
  expect(vi).toContain("void branches");
  const en = await publicSiteResponse("/en/liuyao")?.text();
  expect(en).toContain("Na Jia");
  expect(en).toContain("void branches");
});
```

- [ ] **Step 4: Run test to verify it fails** — `npx vitest run test/public-site.test.ts -t "Liuyao page"` — Expected: FAIL before Steps 1–2.

- [ ] **Step 5: Run test to verify it passes** — `npm run check` — Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/site/content/liuyao.ts src/site/public-site.ts test/public-site.test.ts
git commit -m "feat: add Liuyao page content"
```

---

### Task 6: How-it-works page

**Files:**
- Create: `src/site/content/how-it-works.ts`
- Modify: `src/site/public-site.ts`
- Test: `test/public-site.test.ts`

**Interfaces:**
- Consumes: same `./layout.js` helpers.
- Produces: `export function renderHowItWorksPage(lang: Lang): string`.

Source: `docs/content/site-pack/06-how-it-works.md`. Route `/how-it-works` / `/en/how-it-works`, `title_vi: "Inner Lens hoạt động như thế nào"`, `title_en: "How Inner Lens works"`.

Section checklist (VI; mirror EN from lines 177–334):
1. Intro: H1 (no separate tagline line on this page — go straight from H1 into H2 "Một conversation, nhiều lớp trách nhiệm").
2. H2 "Một conversation, nhiều lớp trách nhiệm" — paragraph + the fenced ```text flow diagram, rendered as `<pre>` (see worked example below).
3. H2 "1. Bạn bắt đầu bằng một mục tiêu" — intro + 6-item list + closing paragraph.
4. H2 "2. ChatGPT làm rõ ambiguity" — paragraph + 10-item list.
5. H2 "3. Inner Lens nhận input qua MCP" — paragraph + 5-item list.
6. H2 "4. Time normalization được xử lý riêng" — paragraph + 6-item list + closing paragraph.
7. H2 "5. Calculation trả structured result" — paragraph + 4-item list + closing paragraph.
8. H2 "6. Chart được trình bày độc lập với reasoning" — paragraph + 2-item ordered list.
9. H2 "7. ChatGPT diễn giải" — 2 paragraphs + the bolded "Tool evidence" / "với" / "Traditional interpretation" contrast + closing paragraph.
10. H2 "8. Follow-up dùng result trong conversation hiện tại" — paragraph + 3-item list + 2 closing paragraphs.
11. H2 "Host memory và server statelessness là hai việc khác nhau" — 2 paragraphs.
12. H2 "Nguyên tắc cuối cùng" — one `promptQuote(...)`-style blockquote (reuse the same `promptQuote()` helper; the visual style — accent-bordered italic quote — fits this closing principle statement even though it isn't a suggested chat prompt).

- [ ] **Step 1: Write `src/site/content/how-it-works.ts`**, transcribing every section. Worked example for section 2, the flow diagram — note the diagram uses `↓` between each stage; render it inside `<pre>` exactly as written so it stays monospaced and pre-formatted (the `.policy pre` CSS added in Task 1 handles the wrapping/scroll):

```typescript
{
  heading: "Một conversation, nhiều lớp trách nhiệm",
  html:
    "<p>Inner Lens không cố gắng làm tất cả mọi việc trong một component.</p>" +
    "<p>Luồng cơ bản:</p>" +
    "<pre>Bạn\n↓\nChatGPT làm rõ và xác nhận\n↓\nInner Lens MCP tool\n↓\nInput validation\n↓\nTime normalization + calculation\n↓\nStructured result\n↓\nChart / text presentation\n↓\nChatGPT diễn giải có điều kiện\n↓\nBạn tự cân nhắc</pre>",
},
```
```typescript
{
  heading: "One conversation, multiple layers of responsibility",
  html:
    "<p>Inner Lens does not try to do everything inside one component.</p>" +
    "<p>The basic flow is:</p>" +
    "<pre>You\n↓\nChatGPT clarifies and confirms\n↓\nInner Lens MCP tool\n↓\nInput validation\n↓\nTime normalization + calculation\n↓\nStructured result\n↓\nChart / text presentation\n↓\nChatGPT gives a conditional interpretation\n↓\nYou decide what it means for you</pre>",
},
```

Worked example for section 12, the closing principle (quoted verbatim from the source, both locales):

```typescript
{
  heading: "Nguyên tắc cuối cùng",
  html: promptQuote("<strong>Inner Lens chịu trách nhiệm cho structured calculation trong capability của nó. ChatGPT chịu trách nhiệm trình bày và diễn giải. Người dùng giữ quyền quyết định.</strong>"),
},
```
```typescript
{
  heading: "The core principle",
  html: promptQuote("<strong>Inner Lens is responsible for structured calculation within its supported capability. ChatGPT is responsible for presentation and interpretation. You keep the decision.</strong>"),
},
```

Write the remaining sections (3–11 and their EN mirrors) verbatim from `docs/content/site-pack/06-how-it-works.md`.

- [ ] **Step 2: Register routes** — import `renderHowItWorksPage`, add `"/how-it-works"` and `"/en/how-it-works"` entries to `pages`.

- [ ] **Step 3: Write the failing test**

```typescript
it("serves the How it works page with the pipeline diagram and the core principle", async () => {
  const vi = await publicSiteResponse("/how-it-works")?.text();
  expect(vi).toContain("<pre>");
  expect(vi).toContain("ChatGPT làm rõ và xác nhận");
  expect(vi).toContain("Người dùng giữ quyền quyết định");
  const en = await publicSiteResponse("/en/how-it-works")?.text();
  expect(en).toContain("<pre>");
  expect(en).toContain("You keep the decision");
});
```

- [ ] **Step 4: Run test to verify it fails** — `npx vitest run test/public-site.test.ts -t "How it works page"` — Expected: FAIL before Steps 1–2.

- [ ] **Step 5: Run test to verify it passes** — `npm run check` — Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/site/content/how-it-works.ts src/site/public-site.ts test/public-site.test.ts
git commit -m "feat: add How it works page content"
```

---

### Task 7: Methodology & Safety page

**Files:**
- Create: `src/site/content/methodology.ts`
- Modify: `src/site/public-site.ts`
- Test: `test/public-site.test.ts`

**Interfaces:**
- Consumes: same `./layout.js` helpers.
- Produces: `export function renderMethodologyPage(lang: Lang): string`.

Source: `docs/content/site-pack/07-methodology-safety.md`. Route `/methodology` / `/en/methodology`, `title_vi: "Methodology & Safety"`, `title_en: "Methodology & Safety"`.

Section checklist (VI; mirror EN from lines 220–424), 10 numbered sections plus a closing unnumbered one:
1. Intro: H1 + paragraph + `promptQuote(...)` for the italicized "Khi người dùng lựa chọn sử dụng…" question.
2. H2 "1. Deterministic calculation" — 5-item list + closing paragraph.
3. H2 "2. Input confirmation" — paragraph + 6-item list + closing paragraph.
4. H2 "3. Time normalization" — paragraph, H3 `civil`, H3 `local-mean-solar`, H3 `apparent-solar` (one-line paragraphs each), closing paragraph, then a nested "Day boundary" H3 with paragraph + 2-item list + closing paragraph.
5. H2 "4. Evidence boundary" — intro + H3 "Tool fact", H3 "Traditional interpretation", H3 "Reflection", closing paragraph.
6. H2 "5. Interpretation boundary" — paragraph + 7-item "avoid" list + paragraph + 4-item "prefer" list.
7. H2 "6. High-stakes safety" — paragraph + 12-item list + closing paragraph.
8. H2 "7. Subject isolation" — 3 paragraphs.
9. H2 "8. Liuyao limitation" — paragraph + 5-item "supports" list + paragraph + 5-item "does not automatically include" list + closing paragraph.
10. H2 "9. Reproducibility và versioning" — paragraph + 3-item list.
11. H2 "10. Privacy by architecture" — paragraph + 4-item list + closing paragraph.
12. H2 "Nguồn kỹ thuật cho time handling" — 3-item link list (IANA, NOAA, NREL — real external `<a href>`s, not internal routes) + closing paragraph.

- [ ] **Step 1: Write `src/site/content/methodology.ts`**, transcribing every section verbatim from `docs/content/site-pack/07-methodology-safety.md`. Worked example for the nested "Day boundary" H3 inside section 4, and the final technical-references section with real external links:

```typescript
{
  heading: "3. Time normalization",
  html:
    "<p>Inner Lens hỗ trợ:</p>" +
    "<h3><code>civil</code></h3><p>Confirmed wall-clock time theo IANA timezone.</p>" +
    "<h3><code>local-mean-solar</code></h3><p>Civil time cộng/trừ longitude correction so với standard meridian.</p>" +
    "<h3><code>apparent-solar</code></h3><p>Local mean solar time cộng Equation of Time.</p>" +
    "<p>Time normalization là calculation layer, không phải interpretation layer.</p>" +
    "<h3>Day boundary</h3>" +
    "<p>Trong vùng nhạy cảm, Inner Lens có thể cần người dùng xác nhận convention:</p>" +
    list(["<code>civil-midnight</code>", "<code>zi-hour-start</code>"]) +
    "<p>Nếu convention tạo ra material change, response nên công bố changed fields.</p>",
},
```
```typescript
{
  heading: "Technical references for time handling",
  html:
    list([
      'IANA Time Zone Database — <a href="https://www.iana.org/time-zones" rel="noopener">https://www.iana.org/time-zones</a>',
      'NOAA Solar Calculation references — <a href="https://gml.noaa.gov/grad/solcalc/" rel="noopener">https://gml.noaa.gov/grad/solcalc/</a>',
      'NREL Solar Position Algorithm references — <a href="https://midcdmz.nrel.gov/spa/" rel="noopener">https://midcdmz.nrel.gov/spa/</a>',
    ]) +
      "<p>These references support <strong>time handling and solar-position mathematics</strong>. They do not scientifically validate Bazi, Ziwei, or Liuyao.</p>",
},
```

Write the remaining 10 sections (and their EN mirrors) verbatim from the source file, including the exact high-stakes-safety 12-item list (medical diagnosis/treatment; mental-health diagnosis; legal action; investment/financial allocation; credit; insurance; employment; education admission; housing; public benefits; physical safety; emergency response) and the Liuyao-limitation section's two 5-item lists (must match the ones already written into `liuyao.ts` in Task 5 — same wording, different page).

- [ ] **Step 2: Register routes** — import `renderMethodologyPage`, add `"/methodology"` and `"/en/methodology"` entries to `pages`.

- [ ] **Step 3: Write the failing test**

```typescript
it("serves the Methodology & Safety page with the high-stakes-safety list and time-normalization details", async () => {
  const vi = await publicSiteResponse("/methodology")?.text();
  expect(vi).toContain("Deterministic calculation");
  expect(vi).toContain("<code>apparent-solar</code>");
  expect(vi).toContain("medical diagnosis");
  const en = await publicSiteResponse("/en/methodology")?.text();
  expect(en).toContain("High-stakes safety");
  expect(en).toContain("iana.org/time-zones");
});
```

- [ ] **Step 4: Run test to verify it fails** — `npx vitest run test/public-site.test.ts -t "Methodology"` — Expected: FAIL before Steps 1–2.

- [ ] **Step 5: Run test to verify it passes** — `npm run check` — Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/site/content/methodology.ts src/site/public-site.ts test/public-site.test.ts
git commit -m "feat: add Methodology & Safety page content"
```

---

### Task 8: Rewrite the Home page

**Files:**
- Create: `src/site/content/home.ts`
- Modify: `src/site/public-site.ts` (remove the old `home_vi`/`home_en` constants and their `pages["/"]`/`pages["/en"]` entries; import and use `renderHomePage` instead)
- Test: `test/public-site.test.ts`

**Interfaces:**
- Consumes: `Lang`, `layout`, `cta`, `list` from `./layout.js`. Home is otherwise bespoke — no `policyArticle`, since its layout (hero, 3-column lens grid, 4-step flow, 3-card bounded grid, time-basis callout, closing CTA block) doesn't fit the single-article shape used by every other page.
- Produces: `export function renderHomePage(lang: Lang): string`.

Source: `docs/content/site-pack/01-home.md`. Route `/` (path `""` for `layout()`, matching the existing convention where the home route key is `""`/`"/"`) and `/en`, `title_vi`/`title_en`/`description_vi`/`description_en` from frontmatter.

Full worked example for the hero and the first lens card (fixing the pattern for the rest of the page — apply identically to the remaining two lens cards, all four "data before interpretation" steps, all three "bounded" cards, the time-basis section, and the closing CTA block):

```typescript
import { type Lang, cta, layout, list } from "../layout.js";

const TITLE: Record<Lang, string> = {
  vi: "Inner Lens — Bát Tự, Tử Vi và Lục Hào để tự suy ngẫm",
  en: "Inner Lens — Bazi, Ziwei, and Liuyao for reflection",
};
const DESCRIPTION: Record<Lang, string> = {
  vi: "Khám phá Bát Tự, Tử Vi và Lục Hào qua dữ liệu có cấu trúc, cách diễn giải minh bạch và những giới hạn được nêu rõ.",
  en: "Explore Bazi, Ziwei, and Liuyao through structured chart data, transparent interpretation, and clearly stated boundaries.",
};

function bodyVi(): string {
  return (
    `<section class="hero"><div class="eyebrow">SELF-DISCOVERY, NOT CERTAINTY</div><h1>Nhìn vào bên trong, với dữ liệu rõ ràng hơn.</h1>` +
    `<p class="lead">Inner Lens đưa <strong>Bát Tự, Tử Vi và Lục Hào</strong> vào cuộc trò chuyện với ChatGPT theo một nguyên tắc đơn giản: <strong>tính toán trước, diễn giải sau</strong>.</p>` +
    `<p class="lead">Thông tin đầu vào được xác nhận trước khi lập lá số hoặc gieo quẻ. Inner Lens tạo dữ liệu có cấu trúc từ phương pháp bạn chọn; ChatGPT sử dụng dữ liệu đó để giải thích bằng ngôn ngữ có điều kiện, phân biệt rõ đâu là kết quả tính toán và đâu là cách diễn giải truyền thống.</p>` +
    `${cta("Mở Inner Lens trong ChatGPT", "https://chatgpt.com/")}${cta("Xem cách Inner Lens hoạt động", "/how-it-works", "secondary")}</section>` +
    `<section class="grid"><article class="card"><h2>Bát Tự</h2><p>Xem cấu trúc Tứ Trụ từ ngày, giờ và múi giờ sinh đã được xác nhận. Inner Lens có thể cung cấp profile Bát Tự, context theo đại vận/năm và context so sánh giữa hai profile để phục vụ suy ngẫm.</p><p><strong>Không tạo “điểm hợp”, không kết luận số phận của một mối quan hệ.</strong></p><a href="/bazi">Khám phá Bát Tự →</a></article>` +
    /* … Tử Vi and Lục Hào cards follow the same <article class="card"> shape, transcribed from the source's "Ziwei"/"Lục Hào" subsections … */
    `</section>`
    /* … remaining sections ("Dữ liệu trước. Diễn giải sau.", "Inner Lens được thiết kế với giới hạn rõ ràng", "Khi độ chính xác phụ thuộc vào thời gian", "Bắt đầu bằng một câu hỏi cụ thể") follow, transcribed verbatim from docs/content/site-pack/01-home.md lines 29-122 … */
  );
}

function bodyEn(): string {
  // Mirror bodyVi() exactly, transcribed from docs/content/site-pack/01-home.md lines 124-233 (the "# EN" half).
  return "";
}

export function renderHomePage(lang: Lang): string {
  const body = lang === "vi" ? bodyVi() : bodyEn();
  return layout(lang, "", TITLE[lang], DESCRIPTION[lang], body);
}
```

- [ ] **Step 1: Write `src/site/content/home.ts` completely** (both `bodyVi()` and `bodyEn()` fully written, no `/* … */` placeholders left in the real file — those markers above are only for this plan's brevity). Transcribe every section listed in the Task's source breakdown:
  - Hero (eyebrow, h1, 2 lead paragraphs, primary + secondary CTA).
  - "Ba lăng kính, ba cách đặt câu hỏi" grid: 3 `<article class="card">` blocks (Bát Tự → `/bazi`, Tử Vi → `/ziwei`, Lục Hào → `/liuyao`), each with its own heading, 1–2 paragraphs, and closing link.
  - "Dữ liệu trước. Diễn giải sau." — 4 numbered steps (01 Xác nhận / 02 Tính toán / 03 Trình bày / 04 Suy ngẫm), each a short heading + one paragraph; render as another `.grid`-style section reusing the same `<article class="card">` shape (4 columns instead of 3 — since `.grid` is `repeat(3,1fr)`, either add these 4 cards as plain stacked `<article class="card">` elements without forcing a 4-column grid, or wrap them in a `<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:18px">`; pick the plain stacked layout to avoid adding one-off inline styles — each card standing alone under its `<h2>03 — Trình bày</h2>` heading is sufic
ient and keeps the CSS in `layout.ts` untouched).
  - "Inner Lens được thiết kế với giới hạn rõ ràng" — 3-card `.grid` section (Không phải khoa học dự đoán / Không quyết định thay bạn / Không lưu hồ sơ người dùng) **plus** the 4th "Không dùng dữ liệu để huấn luyện model" point — since `.grid` is a 3-column CSS grid, put this 4th point as a paragraph directly below the grid rather than forcing a 4th grid cell (do not silently drop it — the no-model-training point is a Global Constraint of this plan).
  - "Khi độ chính xác phụ thuộc vào thời gian" — paragraph, `list()` of the 3 time bases (`civil`, `local-mean-solar`, `apparent-solar`, each wrapped so the code-styled term renders via `<code>`), paragraph, `cta("Đọc Methodology & Safety →", "/methodology", "secondary")`.
  - "Bắt đầu bằng một câu hỏi cụ thể" — intro, `list()` of the 4 example prompts, `cta("Mở Inner Lens trong ChatGPT", "https://chatgpt.com/")`, and the closing blockquote note (render with the existing `.note` class, e.g. `<aside class="note"><p>Chỉ chia sẻ thông tin bạn thấy phù hợp. Nếu thông tin sinh hoặc thời gian gieo quẻ chưa rõ, hãy xác nhận trước khi tính toán.</p></aside>`).

- [ ] **Step 2: Update `src/site/public-site.ts`**: remove the `home_vi`/`home_en` constant declarations, import `renderHomePage` from `./content/home.js`, and change the `pages` map entries to `"/": renderHomePage("vi")` and `"/en": renderHomePage("en")`.

- [ ] **Step 3: Write the failing test**

```typescript
it("serves the rewritten Home page with links to all three method pages and the how-it-works CTA", async () => {
  const vi = await publicSiteResponse("/")?.text();
  expect(vi).toContain('href="/bazi"');
  expect(vi).toContain('href="/ziwei"');
  expect(vi).toContain('href="/liuyao"');
  expect(vi).toContain('href="/how-it-works"');
  expect(vi).toContain('href="/methodology"');
  expect(vi).toContain("tính toán trước, diễn giải sau");
  const en = await publicSiteResponse("/en")?.text();
  expect(en).toContain('href="/en/bazi"');
  expect(en).toContain("calculate first, interpret second");
});
```

- [ ] **Step 4: Run test to verify it fails** — `npx vitest run test/public-site.test.ts -t "rewritten Home page"` — Expected: FAIL before Steps 1–2 (old home page has none of these hrefs).

- [ ] **Step 5: Run test to verify it passes** — `npm run check` — Expected: PASS. Also re-check the two pre-existing tests `"publishes stable policy and support links from the home page"` and its `/en` counterpart still pass (they check for `href="/privacy"` etc., which now come from the shared footer rather than home-page-specific markup — same substring, still present).

- [ ] **Step 6: Commit**

```bash
git add src/site/content/home.ts src/site/public-site.ts test/public-site.test.ts
git commit -m "feat: rewrite Home page with the expanded content pack copy"
```

---

### Task 9: Rewrite the Privacy page

**Files:**
- Create: `src/site/content/privacy.ts`
- Modify: `src/site/public-site.ts` (remove old `privacy_vi`/`privacy_en` constants; import/use `renderPrivacyPage`)
- Test: `test/public-site.test.ts`

**Interfaces:**
- Consumes: `Lang`, `layout`, `policyArticle`, `list`, `CONTACT` from `./layout.js`.
- Produces: `export function renderPrivacyPage(lang: Lang): string`.

Source: `docs/content/site-pack/08-privacy.md`. Route `/privacy` / `/en/privacy`. Use `eyebrow: lang === "vi" ? "Cập nhật 30/08/2026" : "Updated August 30, 2026"` (matches the existing site convention of showing the last-updated date as the eyebrow, superseding the redundant bold "Cập nhật lần cuối" line at the top of the source body — start the `intro` from "Chính sách này mô tả cách Inner Lens xử lý dữ liệu…" instead of repeating the date).

13 numbered H2 sections, verbatim from the source (lines 21–154 VI, 166–299 EN): "1. Phạm vi", "2. Dữ liệu Inner Lens có thể xử lý" (11-item list), "3. Dữ liệu chúng tôi không yêu cầu cho service" (10-item list — **this list is left in English inside the VI section in the source file; transcribe it exactly as-is, do not translate it, per this plan's Global Constraints**), "4. Mục đích xử lý" (5-item "uses input to" list + 5-item "does not use input to" list), "5. Storage và stateless architecture" (6-item list + paragraph), "6. Infrastructure và bên thứ ba", "7. Không geocode ngầm", "8. Dữ liệu của người khác", "9. Security", "10. Quyền và yêu cầu về dữ liệu" (paragraph + 4-item list + `${CONTACT}` mailto link + closing paragraph), "11. Trẻ em", "12. Thay đổi chính sách", "13. Liên hệ".

- [ ] **Step 1: Write `src/site/content/privacy.ts`**, transcribing all 13 sections. Worked example for section 3 (the deliberately-untranslated list) and section 10 (the mailto contact pattern, reusing `CONTACT` from `layout.ts` exactly as the pre-existing `privacy_vi`/`privacy_en` constants already did):

```typescript
{
  heading: "3. Dữ liệu chúng tôi không yêu cầu cho service",
  html:
    "<p>Inner Lens không yêu cầu bạn cung cấp cho calculation:</p>" +
    list([
      "payment-card details",
      "bank credentials",
      "password",
      "MFA code",
      "government-issued identification number",
      "passport number",
      "tax identification number",
      "medical record",
      "health diagnosis",
      "biometric template",
    ]) +
    "<p>Nếu một conversation chứa các dữ liệu đó, không gửi chúng cho Inner Lens trừ khi một capability tương lai thực sự cần và có policy riêng — capability hiện tại không cần các dữ liệu này.</p>",
},
```
```typescript
{
  heading: "10. Quyền và yêu cầu về dữ liệu",
  html:
    "<p>Vì Inner Lens không duy trì account hoặc kho saved user profile, thông thường chúng tôi không có stored profile để export hoặc delete.</p>" +
    "<p>Nếu bạn muốn:</p>" +
    list([
      "hỏi Inner Lens đang xử lý loại dữ liệu nào",
      "báo cáo privacy concern",
      "yêu cầu kiểm tra một technical log có liên quan đến sự cố cụ thể",
      "gửi một data-rights request theo luật áp dụng",
    ]) +
    `<p>hãy liên hệ:</p><p><strong><a href="mailto:${CONTACT}">${CONTACT}</a></strong></p>` +
    "<p>Để quản lý conversation history, Memory hoặc dữ liệu do ChatGPT lưu, sử dụng các control do OpenAI cung cấp.</p>",
},
```

Write the remaining 11 sections (and their EN mirrors) verbatim.

- [ ] **Step 2: Update `src/site/public-site.ts`**: remove `privacy_vi`/`privacy_en`, import `renderPrivacyPage`, change `pages["/privacy"]`/`pages["/en/privacy"]` to call it.

- [ ] **Step 3: Update the existing test that references old privacy copy**

In `test/public-site.test.ts`, replace:
```typescript
it("discloses that sensitive data categories are not collected", async () => {
  const vi = await publicSiteResponse("/privacy")?.text();
  expect(vi).toContain("thẻ thanh toán");
  const en = await publicSiteResponse("/en/privacy")?.text();
  expect(en).toContain("payment card data");
});
```
with:
```typescript
it("discloses that sensitive data categories are not collected", async () => {
  const vi = await publicSiteResponse("/privacy")?.text();
  expect(vi).toContain("payment-card details");
  expect(vi).toContain("biometric template");
  const en = await publicSiteResponse("/en/privacy")?.text();
  expect(en).toContain("payment-card details");
  expect(en).toContain("biometric templates");
});
```
(The new content pack's VI section literally reuses the English term "payment-card details" rather than "thẻ thanh toán" — see this task's Global Constraints note on verbatim transcription. Also add:)
```typescript
it("discloses the no-silent-geocoding and no-model-training commitments on Privacy", async () => {
  const vi = await publicSiteResponse("/privacy")?.text();
  expect(vi).toContain("Không geocode ngầm");
  expect(vi).toContain("huấn luyện một Inner Lens machine-learning model".replace("machine-learning model", "") || "huấn luyện");
  const en = await publicSiteResponse("/en/privacy")?.text();
  expect(en).toContain("No silent geocoding");
  expect(en).toContain("train an Inner Lens machine-learning model");
});
```
(Simplify the odd VI assertion above — just check the literal phrase the source uses: replace it with `expect(vi).toContain("huấn luyện một Inner Lens machine-learning model")`, matching `08-privacy.md` §4 exactly.)

- [ ] **Step 4: Run test to verify it fails** — `npx vitest run test/public-site.test.ts -t "sensitive data categories"` — Expected: FAIL against the old content before Steps 1–2 land (or already-updated content, if run after).

- [ ] **Step 5: Run test to verify it passes** — `npm run check` — Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/site/content/privacy.ts src/site/public-site.ts test/public-site.test.ts
git commit -m "feat: rewrite Privacy page with the expanded content pack copy"
```

---

### Task 10: Rewrite the Terms page

**Files:**
- Create: `src/site/content/terms.ts`
- Modify: `src/site/public-site.ts`
- Test: `test/public-site.test.ts`

**Interfaces:**
- Consumes: `Lang`, `layout`, `policyArticle`, `list`, `CONTACT` from `./layout.js`.
- Produces: `export function renderTermsPage(lang: Lang): string`.

Source: `docs/content/site-pack/09-terms.md`. Route `/terms` / `/en/terms`. Same eyebrow convention as Task 9: `"Cập nhật 30/08/2026"` / `"Updated August 30, 2026"`, intro starting from "Khi truy cập website hoặc sử dụng Inner Lens tools…".

14 numbered H2 sections (lines 15–144 VI, 152–283 EN): "1. Inner Lens là gì", "2. Inner Lens không phải là gì" (7-item list), "3. Independent third-party service", "4. Điều kiện sử dụng" (6-item list), "5. Personal data của người khác", "6. Accuracy và limitations" (5-item list), "7. User agency", "8. Availability" (6-item list), "9. Intellectual property", "10. Third-party services", "11. Disclaimer" (4-item list), "12. Limitation of liability", "13. Thay đổi điều khoản", "14. Liên hệ" (contact + mailto).

After section 14, add one more `PolicySection` with **no** `heading` (render it as a standalone note, not another numbered clause) holding the "Legal publishing note" blockquote — this is content pack text that must not be silently dropped, per this plan's Global Constraint on not inventing a legal entity name:

```typescript
{
  html: `<aside class="note"><p><strong>Legal publishing note:</strong> Tên pháp nhân/chủ thể vận hành và governing law chưa được xác nhận trong brief, nên không được tự suy diễn trong bản này. Bổ sung nếu submission hoặc jurisdiction yêu cầu.</p></aside>`,
},
```
```typescript
{
  html: `<aside class="note"><p><strong>Legal publishing note:</strong> The legal operator name and governing law were not provided in the brief, so this draft intentionally does not invent them. Add them if required by the submission process or applicable jurisdiction.</p></aside>`,
},
```

- [ ] **Step 1: Write `src/site/content/terms.ts`**, transcribing all 14 numbered sections plus the trailing publishing-note aside, verbatim from the source. Worked example for section 2 (the "what Inner Lens is not" list) and section 14 (contact, same mailto pattern as Privacy Task 9):

```typescript
{
  heading: "2. Inner Lens không phải là gì",
  html:
    "<p>Inner Lens không phải:</p>" +
    list([
      "scientific assessment",
      "guaranteed prediction service",
      "medical or mental-health service",
      "legal service",
      "financial or investment adviser",
      "emergency service",
      "eligibility or risk-scoring system cho high-impact decisions",
    ]) +
    "<p>Không sử dụng result như căn cứ duy nhất cho một quyết định hệ trọng.</p>",
},
```
```typescript
{
  heading: "14. Liên hệ",
  html: `<p>Câu hỏi về Terms:</p><p><strong><a href="mailto:${CONTACT}">${CONTACT}</a></strong></p>`,
},
```

Write the remaining 12 sections (and their EN mirrors) verbatim.

- [ ] **Step 2: Update `src/site/public-site.ts`**: remove `terms_vi`/`terms_en`, import `renderTermsPage`, change `pages["/terms"]`/`pages["/en/terms"]` to call it.

- [ ] **Step 3: Write the failing test**

```typescript
it("serves Terms with the independence disclaimer and the legal-entity publishing note, without naming an entity", async () => {
  const vi = await publicSiteResponse("/terms")?.text();
  expect(vi).toContain("Independent third-party service");
  expect(vi).toContain("Legal publishing note");
  expect(vi).not.toMatch(/Công ty (TNHH|Cổ phần)/);
  const en = await publicSiteResponse("/en/terms")?.text();
  expect(en).toContain("Legal publishing note");
  expect(en).toContain("does not invent them");
});
```

- [ ] **Step 4: Run test to verify it fails** — `npx vitest run test/public-site.test.ts -t "Legal publishing note"` — Expected: FAIL before Steps 1–2.

- [ ] **Step 5: Run test to verify it passes** — `npm run check` — Expected: PASS. Confirm the two pre-existing OpenAI/ChatGPT disclosure assertions on `/terms` and `/en/terms` still pass (section 3, "Independent third-party service", still names both).

- [ ] **Step 6: Commit**

```bash
git add src/site/content/terms.ts src/site/public-site.ts test/public-site.test.ts
git commit -m "feat: rewrite Terms page with the expanded content pack copy"
```

---

### Task 11: Rewrite the Support page

**Files:**
- Create: `src/site/content/support.ts`
- Modify: `src/site/public-site.ts`
- Test: `test/public-site.test.ts`

**Interfaces:**
- Consumes: `Lang`, `layout`, `policyArticle`, `list`, `orderedList`, `CONTACT` from `./layout.js`.
- Produces: `export function renderSupportPage(lang: Lang): string`.

Source: `docs/content/site-pack/10-support.md`. Route `/support` / `/en/support`. Keep the existing eyebrow convention already used for this page: `"We are here to help"` (unchanged from the old code — the content pack's Support file doesn't include a tagline line, so preserve this pre-existing eyebrow rather than leaving it blank, since it reads well and was already approved copy).

Section checklist (VI; mirror EN from lines 134–253):
1. H2 "Trước khi báo lỗi" — intro + 5-item ordered list + closing paragraph.
2. H2 "Service status cơ bản" — paragraph + 3-item list of URLs (Website, MCP endpoint, Health endpoint — render each as `<code>` since they're backtick-quoted in the source) + closing paragraph.
3. H2 "Khi report bug" — "Email:" + mailto + "Nên gửi:" + 7-item list + H3 "Không gửi qua email nếu không cần" (9-item list) + closing paragraph about fictional/redacted reproduction.
4. H2 "Tôi nhập đúng nhưng chart có vẻ khác" — paragraph + 8-item list + closing paragraph.
5. H2 "Tôi muốn xóa dữ liệu" — 3 paragraphs.
6. H2 "Tôi cần hỗ trợ từ OpenAI" — paragraph + 6-item list.
7. H2 "Safety" — 2 paragraphs.
8. H2 "Contact" — mailto + subject-line format tip (render the `[Inner Lens Support] <mô tả ngắn>` template as `<code>`).

- [ ] **Step 1: Write `src/site/content/support.ts`**, transcribing every section verbatim. Worked example for section 2 (URL list rendered as `<code>`) and section 3's nested "do not email" H3:

```typescript
{
  heading: "Service status cơ bản",
  html:
    "<p>Bạn có thể kiểm tra:</p>" +
    list([
      "Website: <code>https://inner.lens.io.vn/</code>",
      "MCP endpoint: <code>https://inner.lens.io.vn/mcp</code>",
      "Health endpoint: <code>https://inner.lens.io.vn/health</code>",
    ]) +
    "<p>Nếu website hoạt động nhưng tool không chạy, lỗi có thể nằm ở connection, host surface hoặc MCP request thay vì landing page.</p>",
},
{
  heading: "Khi report bug",
  html:
    `<p>Email:</p><p><strong><a href="mailto:${CONTACT}">${CONTACT}</a></strong></p>` +
    "<p>Nên gửi:</p>" +
    list([
      "thời điểm xảy ra lỗi và timezone",
      "method đang dùng: Bát Tự / Tử Vi / Lục Hào",
      "thao tác hoặc prompt ở mức tối thiểu cần tái hiện lỗi",
      "error message nếu có",
      "Inner Lens version nếu hiển thị",
      "host/surface đang sử dụng",
      "screenshot đã che personal data nếu cần",
    ]) +
    "<h3>Không gửi qua email nếu không cần</h3>" +
    list([
      "ngày giờ sinh đầy đủ",
      "private conversation transcript",
      "CCCD/hộ chiếu",
      "password",
      "API key",
      "MFA code",
      "payment information",
      "medical record",
      "thông tin nhạy cảm của người khác",
    ]) +
    "<p>Nếu lỗi chỉ xảy ra với một input cụ thể, hãy gửi <strong>fictional hoặc redacted reproduction</strong> nếu có thể.</p>",
},
```

Write the remaining sections (and their EN mirrors) verbatim, including the closing `Contact` section:

```typescript
{
  heading: "Contact",
  html: `<p><strong><a href="mailto:${CONTACT}">${CONTACT}</a></strong></p><p>Khi có thể, hãy dùng subject:</p><p><code>[Inner Lens Support] &lt;mô tả ngắn&gt;</code></p>`,
},
```

- [ ] **Step 2: Update `src/site/public-site.ts`**: remove `support_vi`/`support_en`, import `renderSupportPage`, change `pages["/support"]`/`pages["/en/support"]` to call it.

- [ ] **Step 3: Write the failing test**

```typescript
it("serves Support with the basic service-check URLs and the do-not-email list", async () => {
  const vi = await publicSiteResponse("/support")?.text();
  expect(vi).toContain("inner.lens.io.vn/health");
  expect(vi).toContain("Không gửi qua email nếu không cần");
  expect(vi).toContain("[Inner Lens Support]");
  const en = await publicSiteResponse("/en/support")?.text();
  expect(en).toContain("inner.lens.io.vn/health");
  expect(en).toContain("Do not email unless necessary");
});
```

- [ ] **Step 4: Run test to verify it fails** — `npx vitest run test/public-site.test.ts -t "do-not-email list"` — Expected: FAIL before Steps 1–2.

- [ ] **Step 5: Run test to verify it passes** — `npm run check` — Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/site/content/support.ts src/site/public-site.ts test/public-site.test.ts
git commit -m "feat: rewrite Support page with the expanded content pack copy"
```

---

### Task 12: Full-site integration tests and docs update

**Files:**
- Modify: `test/public-site.test.ts`
- Modify: `docs/app-directory-submission.md:7`
- Test: `test/public-site.test.ts` (this task only adds tests; no new source files)

**Interfaces:**
- Consumes: `publicSiteResponse` (unchanged signature), all 10 `renderXPage` functions indirectly via the route map.

- [ ] **Step 1: Write the full-route smoke test**, replacing the old 9-path `it.each` (which only listed the 8 original routes plus the `/privacy/` trailing-slash case) with the complete 21-entry list (20 real routes + the trailing-slash normalization case):

```typescript
const ALL_ROUTES = [
  "/",
  "/about",
  "/bazi",
  "/ziwei",
  "/liuyao",
  "/how-it-works",
  "/methodology",
  "/privacy",
  "/privacy/",
  "/terms",
  "/support",
  "/en",
  "/en/about",
  "/en/bazi",
  "/en/ziwei",
  "/en/liuyao",
  "/en/how-it-works",
  "/en/methodology",
  "/en/privacy",
  "/en/terms",
  "/en/support",
];

describe("public website", () => {
  it.each(ALL_ROUTES)("serves %s", async (path) => {
    const response = publicSiteResponse(path);
    expect(response?.status).toBe(200);
    expect(response?.headers.get("content-type")).toContain("text/html");
    expect(response?.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(await response?.text()).toContain("Inner Lens");
  });

  // ... keep every other existing `it(...)` block in this file as-is; only this
  // it.each array and the two content-specific assertions from Tasks 9-10
  // change. Tasks 2-11 already added the per-page content tests above this
  // describe block closes.
```

- [ ] **Step 2: Write the nav-completeness test**

```typescript
  it("links every page from the shared primary/footer navigation", async () => {
    const html = await publicSiteResponse("/about")?.text();
    for (const path of ["/bazi", "/ziwei", "/liuyao", "/how-it-works", "/about"]) {
      expect(html).toContain(`href="${path}"`);
    }
    for (const path of ["/methodology", "/privacy", "/terms", "/support"]) {
      expect(html).toContain(`href="${path}"`);
    }
  });

  it("declares hreflang alternates for every new page, not just the legacy four", async () => {
    for (const path of ["/about", "/bazi", "/ziwei", "/liuyao", "/how-it-works", "/methodology"]) {
      const html = await publicSiteResponse(path)?.text();
      expect(html).toContain(`hreflang="vi" href="https://inner.lens.io.vn${path}"`);
      expect(html).toContain(`hreflang="en" href="https://inner.lens.io.vn/en${path}"`);
    }
  });
});
```

- [ ] **Step 3: Run the full test file to verify everything (old + new) passes**

Run: `npm run check`
Expected: PASS — all 21 smoke-test routes 200, all per-page content assertions from Tasks 2–11 pass, nav-completeness and hreflang-completeness pass, and the pre-existing OpenAI/ChatGPT and privacy-disclosure tests (updated in Task 9) pass.

- [ ] **Step 4: Update `docs/app-directory-submission.md`**

Change line 7 from:
```markdown
- [ ] Deploy this branch and verify `https://inner.lens.io.vn/`, `/privacy`, `/terms`, `/support`, `/en`, `/en/privacy`, `/en/terms`, `/en/support`, `/health`, and `/mcp`.
```
to:
```markdown
- [ ] Deploy this branch and verify `https://inner.lens.io.vn/`, `/about`, `/bazi`, `/ziwei`, `/liuyao`, `/how-it-works`, `/methodology`, `/privacy`, `/terms`, `/support`, `/en`, `/en/about`, `/en/bazi`, `/en/ziwei`, `/en/liuyao`, `/en/how-it-works`, `/en/methodology`, `/en/privacy`, `/en/terms`, `/en/support`, `/health`, and `/mcp`.
```

- [ ] **Step 5: Manually smoke-test the live worker**

Run: `npm run dev` (starts `wrangler dev`), then in another shell:
```bash
for p in / /about /bazi /ziwei /liuyao /how-it-works /methodology /privacy /terms /support /en /en/about /en/bazi /en/ziwei /en/liuyao /en/how-it-works /en/methodology /en/privacy /en/terms /en/support; do
  code=$(curl -s -o /dev/null -w "%{http_code}" "http://127.0.0.1:8787$p")
  echo "$code $p"
done
```
Expected: every line prints `200`. Stop `wrangler dev` afterward.

- [ ] **Step 6: Commit**

```bash
git add test/public-site.test.ts docs/app-directory-submission.md
git commit -m "test: cover all 20 site routes and update the submission-kit route checklist"
```

---

## Self-Review

**1. Spec coverage.** Every one of the content pack's 10 pages has a task (Tasks 2–11) with an exact section checklist sourced from the file's real headings, and every content principle from the pack's `README.md` is either enforced by a specific task (Task 5 Liuyao capability-scope list; Task 10 no-invented-legal-entity note; Task 9's verbatim-transcription note) or is a cross-cutting Global Constraint checked across the whole plan. The README's nav suggestion (Methods/How it works/About primary, Methodology/Privacy/Terms/Support footer) is implemented in Task 1's `NAV_PRIMARY`/`NAV_FOOTER`, flattening the suggested "Methods ▾" dropdown into five plain links — noted in the plan's Architecture section as a deliberate simplification (no JS on this site today, and `.links` already wraps on mobile), not a silent omission. `docs/app-directory-submission.md`'s route checklist is updated in Task 12.

**2. Placeholder scan.** The plan's per-task "Files/Interfaces/Steps" blocks contain real code for every helper, every route registration, and every test. The only intentionally-abbreviated spots are (a) Task 2's `bodyEn()` for About and (b) Task 8's home-page `/* … */` comments for the repeated card/step sections — both are followed by an explicit instruction naming the exact remaining headings/sections to transcribe and the exact source lines to pull them from, which is a checklist instruction (not a vague "add appropriate content" placeholder); every other task (3–7, 9–11) fully enumerates its section list and gives at least one complete worked HTML example per structural pattern used on that page.

**3. Type consistency.** `Lang`, `layout()`, `cta()`, `list()`, `orderedList()`, `promptQuote()`, `policyArticle()`/`PolicySection`, `CONTACT` are all defined once in Task 1 and referenced with identical names/signatures in every later task's "Consumes" line and code samples. Every `renderXPage(lang: Lang): string` function name matches what Task 12 (and each task's own "register routes" step) imports into `src/site/public-site.ts`.

---

Plan complete and saved to `docs/superpowers/plans/2026-08-29-website-content-update.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**
