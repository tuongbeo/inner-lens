import { Separator } from "@/components/ui/separator";
import type { LandingContent } from "@/content/types";

type BoundariesProps = Pick<
  LandingContent,
  "boundariesHeading" | "boundaries" | "privacyStatement"
>;

export function Boundaries({
  boundariesHeading,
  boundaries,
  privacyStatement,
}: BoundariesProps) {
  return (
    <section
      className="section-block bg-primary text-primary-foreground"
      aria-labelledby="boundaries-heading"
    >
      <div className="site-container flex flex-col gap-12">
        <h2
          id="boundaries-heading"
          className="reading-measure font-display text-[clamp(2rem,4vw,3rem)] leading-[1.2] tracking-tight"
        >
          {boundariesHeading}
        </h2>
        <div className="grid gap-8 lg:grid-cols-3">
          {boundaries.map((boundary) => (
            <article key={boundary.title} className="flex flex-col gap-5">
              <Separator className="bg-editorial-accent" />
              <h3 className="text-2xl leading-tight">{boundary.title}</h3>
              <p className="leading-7 text-primary-foreground/80">
                {boundary.body}
              </p>
            </article>
          ))}
        </div>
        <Separator className="bg-primary-foreground/25" />
        <p className="reading-measure text-base leading-7 text-primary-foreground/85">
          {privacyStatement}
        </p>
      </div>
    </section>
  );
}
