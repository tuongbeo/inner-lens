import type { ReactNode } from "react";

import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import type { Locale, PageKey, SiteCopy } from "@/content/types";

interface PageShellProps {
  locale: Locale;
  pageKey: PageKey;
  copy: SiteCopy;
  children: ReactNode;
}

export function PageShell({ locale, pageKey, copy, children }: PageShellProps) {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only fixed left-4 top-4 z-50 rounded-md bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only"
      >
        {copy.skipLabel}
      </a>
      <SiteHeader locale={locale} pageKey={pageKey} copy={copy} />
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter locale={locale} copy={copy} />
    </>
  );
}
