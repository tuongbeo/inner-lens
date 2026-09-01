import { Boundaries } from "@/components/landing/boundaries";
import { FinalCTA } from "@/components/landing/final-cta";
import { Hero } from "@/components/landing/hero";
import { MethodGrid } from "@/components/landing/method-grid";
import { TimePrecision } from "@/components/landing/time-precision";
import { Workflow } from "@/components/landing/workflow";
import { PageShell } from "@/components/site/page-shell";
import type { LandingContent, Locale, SiteCopy } from "@/content/types";
import { pathFor } from "@/lib/locale";

interface LandingPageProps {
  locale: Locale;
  content: LandingContent;
  siteCopy: SiteCopy;
}

export function LandingPage({
  locale,
  content,
  siteCopy,
}: LandingPageProps) {
  const methods = content.methods.map((method) => ({
    ...method,
    href: pathFor(method.pageKey, locale),
  }));

  return (
    <PageShell locale={locale} pageKey="home" copy={siteCopy}>
      <Hero
        eyebrow={content.eyebrow}
        heading={content.heading}
        intro={content.intro}
        primaryCta={content.primaryCta}
        secondaryCta={content.secondaryCta}
      />
      <MethodGrid heading={content.methodsHeading} methods={methods} />
      <Workflow
        workflowHeading={content.workflowHeading}
        workflow={content.workflow}
      />
      <Boundaries
        boundariesHeading={content.boundariesHeading}
        boundaries={content.boundaries}
        privacyStatement={content.privacyStatement}
      />
      <TimePrecision
        timeHeading={content.timeHeading}
        timeIntro={content.timeIntro}
        timeBases={content.timeBases}
        timeBoundary={content.timeBoundary}
      />
      <FinalCTA
        finalHeading={content.finalHeading}
        examples={content.examples}
        sharingNote={content.sharingNote}
      />
    </PageShell>
  );
}
