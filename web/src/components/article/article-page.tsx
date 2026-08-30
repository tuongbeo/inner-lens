import { ArticleSection } from "@/components/article/article-section";
import { PageShell } from "@/components/site/page-shell";
import type {
  ArticleContent,
  Locale,
  PageKey,
  SiteCopy,
} from "@/content/types";

interface ArticlePageProps {
  locale: Locale;
  pageKey: PageKey;
  content: ArticleContent;
  siteCopy: SiteCopy;
}

export function ArticlePage({
  locale,
  pageKey,
  content,
  siteCopy,
}: ArticlePageProps) {
  return (
    <PageShell locale={locale} pageKey={pageKey} copy={siteCopy}>
      <article>
        <header className="border-b bg-muted/40">
          <div className="site-container flex flex-col gap-6 py-16 md:py-24">
            {content.eyebrow ? <p className="eyebrow">{content.eyebrow}</p> : null}
            <h1 className="reading-measure font-display text-[clamp(2.75rem,7vw,5rem)] leading-[1.08] tracking-tight">
              {content.heading}
            </h1>
            {content.updated ? (
              <p className="text-sm font-medium text-muted-foreground">
                {content.updated}
              </p>
            ) : null}
            {content.intro?.map((paragraph) => (
              <p
                key={paragraph}
                className="reading-measure text-lg leading-8 text-muted-foreground"
              >
                {paragraph}
              </p>
            ))}
          </div>
        </header>
        <div className="site-container flex flex-col gap-14 py-16 md:gap-20 md:py-24">
          {content.sections.map((section) => (
            <ArticleSection key={section.id} section={section} />
          ))}
        </div>
      </article>
    </PageShell>
  );
}
