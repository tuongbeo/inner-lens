import { Menu, X } from "lucide-react";

import { LanguageSwitcher } from "@/components/site/language-switcher";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { Locale, PageKey, SiteCopy } from "@/content/types";
import { pathFor } from "@/lib/locale";

const PRIMARY_NAV_KEYS = [
  "bazi",
  "ziwei",
  "liuyao",
  "how-it-works",
  "about",
] as const;

interface SiteHeaderProps {
  locale: Locale;
  pageKey: PageKey;
  copy: SiteCopy;
}

export function SiteHeader({ locale, pageKey, copy }: SiteHeaderProps) {
  const items = PRIMARY_NAV_KEYS.map((key) => ({
    key,
    label: copy.nav[key],
    href: pathFor(key, locale),
  }));

  return (
    <header className="border-b bg-background/95 backdrop-blur">
      <div className="site-container flex h-20 items-center justify-between gap-6">
        <a
          href={pathFor("home", locale)}
          className="shrink-0 rounded-sm"
        >
          <img
            src="/brand/master/inner-lens-horizontal-no-tagline.svg"
            width="180"
            height="50"
            alt="Inner Lens"
          />
        </a>

        <nav
          aria-label="Inner Lens"
          className="hidden items-center gap-4 whitespace-nowrap md:flex lg:gap-6"
        >
          {items.map((item) => (
            <a
              key={item.key}
              href={item.href}
              className="inline-flex min-h-11 items-center text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </a>
          ))}
          <LanguageSwitcher
            locale={locale}
            pageKey={pageKey}
            label={copy.languageLabel}
          />
        </nav>

        <Sheet>
          <SheetTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="min-h-11 min-w-11 md:hidden"
              aria-label={copy.menuLabel}
            >
              <Menu data-icon="inline-start" aria-hidden="true" />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="right"
            className="flex min-h-0 flex-col [&>button]:hidden"
          >
            <SheetHeader className="shrink-0 pr-12">
              <SheetClose asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-4 top-4 min-h-11 min-w-11"
                  aria-label={copy.closeMenuLabel}
                >
                  <X data-icon="inline-start" aria-hidden="true" />
                </Button>
              </SheetClose>
              <SheetTitle>Inner Lens</SheetTitle>
              <SheetDescription>{copy.footerBoundary}</SheetDescription>
            </SheetHeader>
            <nav
              aria-label="Inner Lens"
              className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-1 pt-4"
            >
              {items.map((item) => (
                <SheetClose key={item.key} asChild>
                  <a
                    href={item.href}
                    className="flex min-h-11 items-center rounded-md px-3 py-2 text-base font-medium transition-colors hover:bg-muted"
                  >
                    {item.label}
                  </a>
                </SheetClose>
              ))}
              <SheetClose asChild>
                <LanguageSwitcher
                  locale={locale}
                  pageKey={pageKey}
                  label={copy.languageLabel}
                  className="mt-2 w-fit"
                />
              </SheetClose>
            </nav>
          </SheetContent>
        </Sheet>
      </div>
      <noscript>
        <nav
          aria-label={copy.menuLabel}
          className="site-container flex flex-wrap items-center gap-x-4 gap-y-2 border-t py-3 md:hidden"
        >
          {items.map((item) => (
            <a
              key={item.key}
              href={item.href}
              className="inline-flex min-h-11 items-center text-sm font-medium text-muted-foreground"
            >
              {item.label}
            </a>
          ))}
          <LanguageSwitcher
            locale={locale}
            pageKey={pageKey}
            label={copy.languageLabel}
          />
        </nav>
      </noscript>
    </header>
  );
}
