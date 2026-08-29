import { renderAboutPage } from "./content/about.js";
import { renderBaziPage } from "./content/bazi.js";
import { renderHomePage } from "./content/home.js";
import { renderHowItWorksPage } from "./content/how-it-works.js";
import { renderLiuyaoPage } from "./content/liuyao.js";
import { renderMethodologyPage } from "./content/methodology.js";
import { renderPrivacyPage } from "./content/privacy.js";
import { renderSupportPage } from "./content/support.js";
import { renderTermsPage } from "./content/terms.js";
import { renderZiweiPage } from "./content/ziwei.js";

const pages: Record<string, string> = {
  "/": renderHomePage("vi"),
  "/privacy": renderPrivacyPage("vi"),
  "/terms": renderTermsPage("vi"),
  "/support": renderSupportPage("vi"),
  "/about": renderAboutPage("vi"),
  "/bazi": renderBaziPage("vi"),
  "/ziwei": renderZiweiPage("vi"),
  "/liuyao": renderLiuyaoPage("vi"),
  "/how-it-works": renderHowItWorksPage("vi"),
  "/methodology": renderMethodologyPage("vi"),
  "/en": renderHomePage("en"),
  "/en/privacy": renderPrivacyPage("en"),
  "/en/terms": renderTermsPage("en"),
  "/en/support": renderSupportPage("en"),
  "/en/about": renderAboutPage("en"),
  "/en/bazi": renderBaziPage("en"),
  "/en/ziwei": renderZiweiPage("en"),
  "/en/liuyao": renderLiuyaoPage("en"),
  "/en/how-it-works": renderHowItWorksPage("en"),
  "/en/methodology": renderMethodologyPage("en"),
};

export function publicSiteResponse(pathname: string): Response | undefined {
  const normalized = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  const body = pages[normalized];
  if (!body) return undefined;
  return new Response(body, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=300",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
    },
  });
}
