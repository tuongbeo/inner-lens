import { DefinitionList } from "@/components/article/definition-list";
import { PromptQuote } from "@/components/article/prompt-quote";
import type {
  ArticleSection as ArticleSectionCopy,
  ArticleSubsection,
} from "@/content/types";

type ContentBlock = Omit<ArticleSubsection, "heading">;

function ContentBlocks({
  paragraphs,
  bullets,
  codeBlock,
  quotes,
  links,
  definitions,
}: ContentBlock) {
  return (
    <div className="flex flex-col gap-5">
      {paragraphs?.map((paragraph) => (
        <p key={paragraph} className="text-base leading-8 text-muted-foreground">
          {paragraph}
        </p>
      ))}
      {bullets ? (
        <ul className="flex list-disc flex-col gap-2 pl-6 text-base leading-7 text-muted-foreground">
          {bullets.map((bullet) => (
            <li key={bullet}>{bullet}</li>
          ))}
        </ul>
      ) : null}
      {definitions ? <DefinitionList items={definitions} /> : null}
      {codeBlock ? (
        <pre className="overflow-x-auto rounded-lg border bg-muted p-5 text-sm leading-7 text-foreground">
          <code>{codeBlock}</code>
        </pre>
      ) : null}
      {quotes?.map((quote) => (
        <PromptQuote key={quote}>{quote}</PromptQuote>
      ))}
      {links ? (
        <div className="flex flex-wrap gap-3">
          {links.map((link) => (
            <a
              key={`${link.href}:${link.label}`}
              href={link.href}
              rel={link.href.startsWith("http") ? "noopener" : undefined}
              className="inline-flex min-h-11 items-center rounded-md border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
            >
              {link.label}
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
}

interface ArticleSectionProps {
  section: ArticleSectionCopy;
}

export function ArticleSection({ section }: ArticleSectionProps) {
  return (
    <section id={section.id} className="scroll-mt-24">
      <div className="reading-measure flex flex-col gap-6">
        <h2 className="text-[clamp(2rem,4vw,3rem)] leading-tight tracking-tight">
          {section.heading}
        </h2>
        <ContentBlocks {...section} />
        {section.subsections?.map((subsection) => (
          <div key={subsection.heading} className="flex flex-col gap-4 pt-2">
            <h3 className="text-2xl leading-tight tracking-tight">
              {subsection.heading}
            </h3>
            <ContentBlocks {...subsection} />
          </div>
        ))}
      </div>
    </section>
  );
}
