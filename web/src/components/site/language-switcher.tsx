import * as React from "react";

import { Button } from "@/components/ui/button";
import type { Locale, PageKey } from "@/content/types";
import { cn } from "@/lib/cn";
import { alternatePath } from "@/lib/locale";

type LanguageSwitcherProps = {
  locale: Locale;
  pageKey: PageKey;
  label: string;
} & Omit<React.ComponentProps<"a">, "aria-label" | "children" | "href">;

export const LanguageSwitcher = React.forwardRef<
  HTMLAnchorElement,
  LanguageSwitcherProps
>(function LanguageSwitcher(
  { locale, pageKey, label, className, ...props },
  ref,
) {
  const targetLanguage = locale === "vi" ? "English" : "Tiếng Việt";
  const visibleLabel = locale === "vi" ? "EN" : "VI";

  return (
    <Button asChild size="sm" variant="outline">
      <a
        {...props}
        ref={ref}
        href={alternatePath(pageKey, locale)}
        aria-label={`${label}: ${targetLanguage}`}
        className={cn("min-h-11 min-w-11 rounded-full", className)}
      >
        {visibleLabel}
      </a>
    </Button>
  );
});
