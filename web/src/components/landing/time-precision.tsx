import type { LandingContent } from "@/content/types";

type TimePrecisionProps = Pick<
  LandingContent,
  "timeHeading" | "timeIntro" | "timeBases" | "timeBoundary"
>;

export function TimePrecision({
  timeHeading,
  timeIntro,
  timeBases,
  timeBoundary,
}: TimePrecisionProps) {
  return (
    <section className="section-block" aria-labelledby="time-heading">
      <div className="site-container flex flex-col gap-12">
        <div className="reading-measure flex flex-col gap-5">
          <h2
            id="time-heading"
            className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.2] tracking-tight"
          >
            {timeHeading}
          </h2>
          <p className="text-lg leading-8 text-muted-foreground">{timeIntro}</p>
        </div>

        <dl className="grid gap-4 md:gap-6 lg:grid-cols-3">
          {timeBases.map((basis) => (
            <div
              key={basis.code}
              className="flex flex-col gap-4 rounded-xl border bg-card p-6"
            >
              <dt>
                <code className="rounded-md bg-secondary px-2 py-1 text-sm font-semibold text-secondary-foreground">
                  {basis.code}
                </code>
              </dt>
              <dd className="leading-7 text-muted-foreground">{basis.body}</dd>
            </div>
          ))}
        </dl>

        <p className="reading-measure border-l-2 border-accent pl-4 leading-7">
          {timeBoundary}
        </p>
      </div>
    </section>
  );
}
