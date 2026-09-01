import { EN_ABOUT_CONTENT } from "@/content/en/about";
import { EN_BAZI_CONTENT } from "@/content/en/bazi";
import { EN_HOME_CONTENT } from "@/content/en/home";
import { EN_HOW_IT_WORKS_CONTENT } from "@/content/en/how-it-works";
import { EN_LIUYAO_CONTENT } from "@/content/en/liuyao";
import { EN_METHODOLOGY_CONTENT } from "@/content/en/methodology";
import { EN_PRIVACY_CONTENT } from "@/content/en/privacy";
import { EN_SUPPORT_CONTENT } from "@/content/en/support";
import { EN_TERMS_CONTENT } from "@/content/en/terms";
import { EN_ZIWEI_CONTENT } from "@/content/en/ziwei";
import type { PageContent, PageKey } from "@/content/types";

export const EN_CONTENT: Record<PageKey, PageContent> = {
  home: EN_HOME_CONTENT,
  about: EN_ABOUT_CONTENT,
  bazi: EN_BAZI_CONTENT,
  ziwei: EN_ZIWEI_CONTENT,
  liuyao: EN_LIUYAO_CONTENT,
  "how-it-works": EN_HOW_IT_WORKS_CONTENT,
  methodology: EN_METHODOLOGY_CONTENT,
  privacy: EN_PRIVACY_CONTENT,
  terms: EN_TERMS_CONTENT,
  support: EN_SUPPORT_CONTENT,
};
