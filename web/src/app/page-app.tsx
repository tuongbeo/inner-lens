import { ArticlePage } from "@/components/article/article-page";
import { LandingPage } from "@/components/landing/landing-page";
import { getPageContent } from "@/content";
import { EN_SITE_COPY } from "@/content/en/site";
import type { Locale, PageKey } from "@/content/types";
import { VI_SITE_COPY } from "@/content/vi/site";

interface PageAppProps {
  pageKey: PageKey;
  locale: Locale;
}

export function PageApp({ pageKey, locale }: PageAppProps) {
  const content = getPageContent(locale, pageKey);
  const siteCopy = locale === "vi" ? VI_SITE_COPY : EN_SITE_COPY;

  return content.kind === "landing" ? (
    <LandingPage locale={locale} content={content} siteCopy={siteCopy} />
  ) : (
    <ArticlePage
      locale={locale}
      pageKey={pageKey}
      content={content}
      siteCopy={siteCopy}
    />
  );
}
