import { Separator } from "@/components/ui/separator";
import type { Locale, SiteCopy } from "@/content/types";
import { pathFor } from "@/lib/locale";
import { SERVICE_VERSION } from "../../../../src/version";

const FOOTER_KEYS = ["methodology", "privacy", "terms", "support"] as const;

interface SiteFooterProps {
  locale: Locale;
  copy: SiteCopy;
}

export function SiteFooter({ locale, copy }: SiteFooterProps) {
  return (
    <footer className="border-t bg-muted/40">
      <div className="site-container flex flex-col gap-8 py-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <a
            href={pathFor("home", locale)}
            className="inline-flex min-h-11 w-fit items-center rounded-sm focus-visible:outline-none"
          >
            <img
              src="/brand/master/inner-lens-horizontal-no-tagline.svg"
              width="144"
              height="40"
              alt="Inner Lens"
            />
          </a>
          <p className="text-sm font-medium text-muted-foreground">
            v{SERVICE_VERSION}
          </p>
        </div>

        <Separator />

        <p id="footer-navigation-label" className="sr-only">
          Inner Lens
        </p>
        <nav
          aria-labelledby="footer-navigation-label"
          className="flex flex-wrap gap-x-6 gap-y-3"
        >
          {FOOTER_KEYS.map((key) => (
            <a
              key={key}
              href={pathFor(key, locale)}
              className="inline-flex min-h-11 items-center text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {copy.footer[key]}
            </a>
          ))}
        </nav>

        <p className="reading-measure text-sm leading-6 text-muted-foreground">
          {copy.footerBoundary}
        </p>
      </div>
    </footer>
  );
}
