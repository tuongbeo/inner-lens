import { VI_ABOUT_CONTENT } from "@/content/vi/about";
import { VI_BAZI_CONTENT } from "@/content/vi/bazi";
import { VI_HOME_CONTENT } from "@/content/vi/home";
import { VI_HOW_IT_WORKS_CONTENT } from "@/content/vi/how-it-works";
import { VI_LIUYAO_CONTENT } from "@/content/vi/liuyao";
import { VI_METHODOLOGY_CONTENT } from "@/content/vi/methodology";
import { VI_PRIVACY_CONTENT } from "@/content/vi/privacy";
import { VI_SUPPORT_CONTENT } from "@/content/vi/support";
import { VI_TERMS_CONTENT } from "@/content/vi/terms";
import { VI_ZIWEI_CONTENT } from "@/content/vi/ziwei";
import type { PageContent, PageKey } from "@/content/types";

export const VI_CONTENT: Record<PageKey, PageContent> = {
  home: VI_HOME_CONTENT,
  about: VI_ABOUT_CONTENT,
  bazi: VI_BAZI_CONTENT,
  ziwei: VI_ZIWEI_CONTENT,
  liuyao: VI_LIUYAO_CONTENT,
  "how-it-works": VI_HOW_IT_WORKS_CONTENT,
  methodology: VI_METHODOLOGY_CONTENT,
  privacy: VI_PRIVACY_CONTENT,
  terms: VI_TERMS_CONTENT,
  support: VI_SUPPORT_CONTENT,
};
