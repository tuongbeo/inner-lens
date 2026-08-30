import { EN_CONTENT } from "@/content/en";
import type { Locale, PageContent, PageKey } from "@/content/types";
import { VI_CONTENT } from "@/content/vi";

export function getPageContent(locale: Locale, pageKey: PageKey): PageContent {
  return locale === "vi" ? VI_CONTENT[pageKey] : EN_CONTENT[pageKey];
}
