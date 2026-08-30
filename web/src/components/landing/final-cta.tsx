import type { LandingContent } from "@/content/types";

type FinalCtaProps = Pick<
  LandingContent,
  "finalHeading" | "examples" | "sharingNote"
>;

export function FinalCTA({
  finalHeading,
  examples,
  sharingNote,
}: FinalCtaProps) {
  return (
    <section
      className="section-block bg-muted/40"
      aria-labelledby="final-cta-heading"
    >
      <div className="site-container">
        <div className="flex flex-col gap-8 rounded-xl bg-secondary p-6 md:p-12">
          <h2
            id="final-cta-heading"
            className="reading-measure font-display text-[clamp(2rem,4vw,3rem)] leading-[1.2] tracking-tight"
          >
            {finalHeading}
          </h2>
          <ul className="grid gap-4 md:grid-cols-2">
            {examples.map((example) => (
              <li key={example} className="rounded-xl bg-background p-6 leading-7">
                <blockquote>
                  <p>{example}</p>
                </blockquote>
              </li>
            ))}
          </ul>
          <p className="reading-measure text-sm leading-6 text-muted-foreground">
            {sharingNote}
          </p>
        </div>
      </div>
    </section>
  );
}
