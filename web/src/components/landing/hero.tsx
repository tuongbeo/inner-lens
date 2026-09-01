import { Button } from "@/components/ui/button";
import type { LandingContent } from "@/content/types";

type HeroProps = Pick<
  LandingContent,
  "eyebrow" | "heading" | "intro" | "primaryCta" | "secondaryCta"
>;

export function Hero({
  eyebrow,
  heading,
  intro,
  primaryCta,
  secondaryCta,
}: HeroProps) {
  return (
    <section className="site-container flex flex-col gap-8 pb-20 pt-16 md:pb-32 md:pt-24">
      <div className="reading-measure flex flex-col gap-6">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display-heading">{heading}</h1>
        <div className="flex flex-col gap-4 text-lg leading-8 text-muted-foreground">
          {intro.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3 min-[30rem]:flex-row">
        <Button
          asChild
          size="lg"
          className="min-h-11 w-full rounded-full min-[30rem]:w-auto"
        >
          <a href={primaryCta.href}>{primaryCta.label}</a>
        </Button>
        <Button
          asChild
          size="lg"
          variant="outline"
          className="min-h-11 w-full rounded-full min-[30rem]:w-auto"
        >
          <a href={secondaryCta.href}>{secondaryCta.label}</a>
        </Button>
      </div>
    </section>
  );
}
