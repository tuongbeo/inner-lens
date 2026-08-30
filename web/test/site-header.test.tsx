import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { LanguageSwitcher } from "@/components/site/language-switcher";
import { PageShell } from "@/components/site/page-shell";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { EN_SITE_COPY } from "@/content/en/site";
import { VI_SITE_COPY } from "@/content/vi/site";
import { SERVICE_VERSION } from "../../src/version";

afterEach(cleanup);

describe("LanguageSwitcher", () => {
  it("switches a Vietnamese page to its page-key English route", () => {
    render(
      <LanguageSwitcher
        locale="vi"
        pageKey="privacy"
        label={VI_SITE_COPY.languageLabel}
      />,
    );

    const switcher = screen.getByRole("link", { name: /English/i });
    expect(switcher).toHaveTextContent("EN");
    expect(switcher).toHaveAttribute("href", "/en/privacy");
  });

  it("switches an English page to its page-key Vietnamese route", () => {
    render(
      <LanguageSwitcher
        locale="en"
        pageKey="support"
        label={EN_SITE_COPY.languageLabel}
      />,
    );

    const switcher = screen.getByRole("link", { name: /Tiếng Việt/i });
    expect(switcher).toHaveTextContent("VI");
    expect(switcher).toHaveAttribute("href", "/support");
  });
});

describe("SiteHeader", () => {
  it("uses the approved no-tagline logo and page-key language switch", () => {
    render(<SiteHeader locale="vi" pageKey="privacy" copy={VI_SITE_COPY} />);

    expect(screen.getByRole("img", { name: "Inner Lens" })).toHaveAttribute(
      "src",
      "/brand/master/inner-lens-horizontal-no-tagline.svg",
    );
    expect(screen.getByRole("link", { name: /English/i })).toHaveAttribute(
      "href",
      "/en/privacy",
    );
  });

  it("provides a localized 44-pixel mobile menu trigger", () => {
    render(<SiteHeader locale="vi" pageKey="home" copy={VI_SITE_COPY} />);

    expect(
      screen.getByRole("button", { name: VI_SITE_COPY.menuLabel }),
    ).toHaveClass("min-h-11", "min-w-11");
  });

  it("preserves the global focus indicator on the logo and mobile navigation links", async () => {
    const user = userEvent.setup();
    render(<SiteHeader locale="vi" pageKey="home" copy={VI_SITE_COPY} />);

    expect(screen.getByRole("link", { name: "Inner Lens" })).not.toHaveClass(
      "focus-visible:outline-none",
    );

    await user.click(
      screen.getByRole("button", { name: VI_SITE_COPY.menuLabel }),
    );
    const dialog = screen.getByRole("dialog");
    for (const label of Object.values(VI_SITE_COPY.nav)) {
      expect(within(dialog).getByRole("link", { name: label })).not.toHaveClass(
        "focus-visible:outline-none",
      );
    }
  });

  it("keeps mobile navigation scrollable inside a height-constrained Sheet", async () => {
    const user = userEvent.setup();
    render(<SiteHeader locale="vi" pageKey="home" copy={VI_SITE_COPY} />);

    await user.click(
      screen.getByRole("button", { name: VI_SITE_COPY.menuLabel }),
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveClass("flex", "min-h-0", "flex-col");
    expect(
      within(dialog).getByRole("navigation", { name: "Inner Lens" }),
    ).toHaveClass("min-h-0", "flex-1", "overflow-y-auto");
  });

  it("opens and closes the localized mobile menu", async () => {
    const user = userEvent.setup();
    render(<SiteHeader locale="vi" pageKey="home" copy={VI_SITE_COPY} />);

    await user.click(
      screen.getByRole("button", { name: VI_SITE_COPY.menuLabel }),
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeVisible();
    expect(
      within(dialog).getByRole("button", {
        name: VI_SITE_COPY.closeMenuLabel,
      }),
    ).toHaveClass("min-h-11", "min-w-11");

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("returns focus to the mobile trigger after Escape", async () => {
    const user = userEvent.setup();
    render(<SiteHeader locale="en" pageKey="home" copy={EN_SITE_COPY} />);
    const trigger = screen.getByRole("button", {
      name: EN_SITE_COPY.menuLabel,
    });

    await user.click(trigger);
    expect(screen.getByRole("dialog")).toBeVisible();
    await user.keyboard("{Escape}");

    expect(trigger).toHaveFocus();
  });

  it("closes the mobile Sheet when a navigation link is activated", async () => {
    const user = userEvent.setup();
    render(<SiteHeader locale="vi" pageKey="home" copy={VI_SITE_COPY} />);

    await user.click(
      screen.getByRole("button", { name: VI_SITE_COPY.menuLabel }),
    );
    const dialog = screen.getByRole("dialog");
    const preventDocumentNavigation = (event: MouseEvent) =>
      event.preventDefault();
    window.addEventListener("click", preventDocumentNavigation);
    try {
      await user.click(
        within(dialog).getByRole("link", { name: VI_SITE_COPY.nav.bazi }),
      );
    } finally {
      window.removeEventListener("click", preventDocumentNavigation);
    }

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("SiteFooter", () => {
  it("renders localized footer links, the service version, and boundary copy", () => {
    render(<SiteFooter locale="vi" copy={VI_SITE_COPY} />);
    const footer = screen.getByRole("contentinfo");

    expect(
      within(footer).getByRole("link", {
        name: VI_SITE_COPY.footer.methodology,
      }),
    ).toHaveAttribute("href", "/methodology");
    expect(
      within(footer).getByRole("link", { name: VI_SITE_COPY.footer.privacy }),
    ).toHaveAttribute("href", "/privacy");
    expect(
      within(footer).getByRole("link", { name: VI_SITE_COPY.footer.terms }),
    ).toHaveAttribute("href", "/terms");
    expect(
      within(footer).getByRole("link", { name: VI_SITE_COPY.footer.support }),
    ).toHaveAttribute("href", "/support");
    expect(within(footer).getByText(`v${SERVICE_VERSION}`)).toBeVisible();
    expect(within(footer).getByText(VI_SITE_COPY.footerBoundary)).toBeVisible();
    expect(
      within(footer).getByRole("link", { name: "Inner Lens" }),
    ).toHaveClass("min-h-11");
  });

  it("preserves the global focus indicator on the compact logo link", () => {
    render(<SiteFooter locale="en" copy={EN_SITE_COPY} />);

    expect(screen.getByRole("link", { name: "Inner Lens" })).not.toHaveClass(
      "focus-visible:outline-none",
    );
  });
});

describe("PageShell", () => {
  it("provides a localized skip link targeting the main content", () => {
    render(
      <PageShell locale="en" pageKey="home" copy={EN_SITE_COPY}>
        <p>Page content</p>
      </PageShell>,
    );

    expect(
      screen.getByRole("link", { name: EN_SITE_COPY.skipLabel }),
    ).toHaveAttribute("href", "#main-content");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
  });
});
