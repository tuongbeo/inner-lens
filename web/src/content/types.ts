export type Locale = "vi" | "en";

export type PageKey =
  | "home"
  | "about"
  | "bazi"
  | "ziwei"
  | "liuyao"
  | "how-it-works"
  | "methodology"
  | "privacy"
  | "terms"
  | "support";

export type PageKind = "landing" | "method" | "article" | "legal";

export interface PageMetaCopy {
  title: string;
  description: string;
}

export interface LinkCopy {
  label: string;
  href: string;
}

export interface MethodCopy {
  pageKey: "bazi" | "ziwei" | "liuyao";
  title: string;
  body: string;
  boundary?: string;
  linkLabel: string;
}

export interface StepCopy {
  number: string;
  title: string;
  body: string;
}

export interface BoundaryCopy {
  title: string;
  body: string;
}

export interface TimeBasisCopy {
  code: "civil" | "local-mean-solar" | "apparent-solar";
  body: string;
}

export interface LandingContent {
  kind: "landing";
  meta: PageMetaCopy;
  eyebrow: string;
  heading: string;
  intro: string[];
  primaryCta: LinkCopy;
  secondaryCta: LinkCopy;
  methodsHeading: string;
  methods: MethodCopy[];
  workflowHeading: string;
  workflow: StepCopy[];
  boundariesHeading: string;
  boundaries: BoundaryCopy[];
  privacyStatement: string;
  timeHeading: string;
  timeIntro: string;
  timeBases: TimeBasisCopy[];
  timeBoundary: string;
  finalHeading: string;
  examples: string[];
  sharingNote: string;
}

export interface ArticleSection {
  id: string;
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  codeBlock?: string;
  subsections?: ArticleSubsection[];
  quotes?: string[];
  links?: LinkCopy[];
  definitions?: DefinitionItem[];
}

export interface ArticleSubsection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  codeBlock?: string;
  quotes?: string[];
  links?: LinkCopy[];
  definitions?: DefinitionItem[];
}

export interface DefinitionItem {
  term: string;
  description: string;
}

export interface ArticleContent {
  kind: "method" | "article" | "legal";
  meta: PageMetaCopy;
  heading: string;
  eyebrow?: string;
  intro?: string[];
  updated?: string;
  sections: ArticleSection[];
}

export type PageContent = LandingContent | ArticleContent;

export interface SiteCopy {
  skipLabel: string;
  menuLabel: string;
  closeMenuLabel: string;
  languageLabel: string;
  nav: Record<
    Exclude<PageKey, "home" | "privacy" | "terms" | "support" | "methodology">,
    string
  >;
  footer: Record<"methodology" | "privacy" | "terms" | "support", string>;
  footerBoundary: string;
}
