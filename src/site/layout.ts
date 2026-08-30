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
:root{color-scheme:dark;--ink:#f7f2e8;--muted:#c9c2b5;--accent:#f0b35b;--line:#ffffff1f;--card:#181c20cc}*{box-sizing:border-box}body{margin:0;background:#0e1215;color:var(--ink);font:16px/1.65 ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}body:before{content:"";position:fixed;inset:0;z-index:-1;background:radial-gradient(circle at 15% 10%,#5f3929 0,transparent 35%),radial-gradient(circle at 85% 15%,#214c4a 0,transparent 32%),linear-gradient(145deg,#11161a,#080a0c)}a{color:var(--accent)}.wrap{width:min(1080px,calc(100% - 40px));margin:auto}nav{display:flex;align-items:center;justify-content:space-between;padding:24px 0;flex-wrap:wrap;gap:12px}.brand{display:flex;align-items:center;gap:12px;color:var(--ink);font-weight:700;text-decoration:none}.mark{display:grid;place-items:center;width:38px;height:38px;border:1px solid #f0b35b88;border-radius:50%;color:var(--accent);font-family:serif;font-size:22px}.links{display:flex;align-items:center;gap:20px;flex-wrap:wrap}.links a{color:var(--muted);text-decoration:none}.links a.lang{color:var(--ink);border:1px solid var(--line);border-radius:999px;padding:3px 10px;font-size:.8rem;font-weight:700}main{padding:70px 0 90px}.hero{max-width:800px}.eyebrow{color:var(--accent);font-size:.78rem;font-weight:800;letter-spacing:.16em;text-transform:uppercase}h1{font:clamp(3rem,8vw,6.6rem)/.95 Georgia,serif;letter-spacing:-.055em;margin:.25em 0}h2{font:2rem/1.2 Georgia,serif;margin:0 0 14px}p{color:var(--muted)}.lead{font-size:clamp(1.1rem,2.2vw,1.4rem);max-width:680px}.cta{display:inline-block;margin-top:18px;padding:13px 20px;border-radius:999px;background:var(--accent);color:#21170e;text-decoration:none;font-weight:800}.cta.secondary{background:transparent;border:1px solid var(--accent);color:var(--accent);margin-left:12px}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:72px}.stack{display:grid;gap:18px;margin-top:72px}.card{padding:28px;border:1px solid var(--line);border-radius:20px;background:var(--card);backdrop-filter:blur(12px)}.card b{color:var(--accent)}.note{margin-top:56px;padding:24px 28px;border-left:3px solid var(--accent);background:#ffffff0a}footer{padding:30px 0;border-top:1px solid var(--line);color:var(--muted);font-size:.9rem}.foot-links{display:flex;gap:18px;flex-wrap:wrap;margin-bottom:14px}.foot-links a{color:var(--muted);text-decoration:none}.policy{max-width:760px}.policy h1{font-size:clamp(2.7rem,7vw,4.8rem)}.policy h2{margin-top:42px}.policy h3{margin-top:28px;font:1.3rem/1.3 Georgia,serif;color:var(--ink)}.policy li{color:var(--muted);margin:.45em 0}.policy pre{background:#00000040;border:1px solid var(--line);border-radius:12px;padding:16px;overflow-x:auto;font:.85rem/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre}.policy code{background:#ffffff14;padding:2px 6px;border-radius:6px;font:.85em ui-monospace,SFMono-Regular,Menlo,monospace}.policy blockquote.prompt{margin:14px 0;padding:14px 18px;border-left:3px solid var(--accent);background:#ffffff08;color:var(--muted);font-style:italic}@media(max-width:760px){.grid{grid-template-columns:1fr}.links{gap:12px;font-size:.9rem}main{padding-top:40px}}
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
