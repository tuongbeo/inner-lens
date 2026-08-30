import { LandingPage } from "@/components/landing/landing-page";
import { EN_HOME_CONTENT } from "@/content/en/home";
import { EN_SITE_COPY } from "@/content/en/site";
import type { Locale, PageKey } from "@/content/types";
import { VI_HOME_CONTENT } from "@/content/vi/home";
import { VI_SITE_COPY } from "@/content/vi/site";

interface PageAppProps {
  pageKey: PageKey;
  locale: Locale;
}

export function PageApp({ pageKey, locale }: PageAppProps) {
  if (pageKey !== "home") {
    throw new Error(`Page content not migrated: ${pageKey}`);
  }

  const content = locale === "vi" ? VI_HOME_CONTENT : EN_HOME_CONTENT;
  const siteCopy = locale === "vi" ? VI_SITE_COPY : EN_SITE_COPY;

  return (
    <LandingPage locale={locale} content={content} siteCopy={siteCopy} />
  );
}
