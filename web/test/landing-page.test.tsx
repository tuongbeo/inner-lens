import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PageApp } from "@/app/page-app";
import { LandingPage } from "@/components/landing/landing-page";
import { EN_HOME_CONTENT } from "@/content/en/home";
import { EN_SITE_COPY } from "@/content/en/site";
import { assertLocalePurity } from "@/content/glossary";
import { VI_HOME_CONTENT } from "@/content/vi/home";
import { VI_SITE_COPY } from "@/content/vi/site";

afterEach(cleanup);

describe("LandingPage", () => {
  it("renders one H1 and the section headings in the intended order", () => {
    render(
      <LandingPage
        locale="vi"
        content={VI_HOME_CONTENT}
        siteCopy={VI_SITE_COPY}
      />,
    );

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: VI_HOME_CONTENT.heading }),
    ).toBeVisible();
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent),
    ).toEqual([
      VI_HOME_CONTENT.methodsHeading,
      VI_HOME_CONTENT.workflowHeading,
      VI_HOME_CONTENT.boundariesHeading,
      VI_HOME_CONTENT.timeHeading,
      VI_HOME_CONTENT.finalHeading,
    ]);
  });

  it("links all three Vietnamese method cards to their method routes", () => {
    render(
      <LandingPage
        locale="vi"
        content={VI_HOME_CONTENT}
        siteCopy={VI_SITE_COPY}
      />,
    );

    const expectedLinks = [
      ["Khám phá Bát Tự", "/bazi"],
      ["Khám phá Tử Vi", "/ziwei"],
      ["Khám phá Lục Hào", "/liuyao"],
    ] as const;

    for (const [name, href] of expectedLinks) {
      expect(screen.getByRole("link", { name })).toHaveAttribute("href", href);
    }
  });

  it("gives every method-card CTA a 44-pixel touch target", () => {
    render(
      <LandingPage
        locale="vi"
        content={VI_HOME_CONTENT}
        siteCopy={VI_SITE_COPY}
      />,
    );

    for (const method of VI_HOME_CONTENT.methods) {
      expect(screen.getByRole("link", { name: method.linkLabel })).toHaveClass(
        "min-h-11",
      );
    }
  });

  it("renders all four numbered workflow items", () => {
    render(
      <LandingPage
        locale="vi"
        content={VI_HOME_CONTENT}
        siteCopy={VI_SITE_COPY}
      />,
    );

    for (const number of ["01", "02", "03", "04"]) {
      expect(screen.getByText(number)).toBeVisible();
    }
  });

  it("renders the three supported time-basis identifiers as code values", () => {
    render(
      <LandingPage
        locale="en"
        content={EN_HOME_CONTENT}
        siteCopy={EN_SITE_COPY}
      />,
    );

    for (const code of ["civil", "local-mean-solar", "apparent-solar"]) {
      expect(screen.getByText(code, { selector: "code" })).toBeVisible();
    }
  });

  it("uses the primary and outline Button variants for hero CTAs", () => {
    render(
      <LandingPage
        locale="en"
        content={EN_HOME_CONTENT}
        siteCopy={EN_SITE_COPY}
      />,
    );

    expect(
      screen.getByRole("link", { name: EN_HOME_CONTENT.primaryCta.label }),
    ).toHaveClass("bg-primary");
    expect(
      screen.getByRole("link", { name: EN_HOME_CONTENT.secondaryCta.label }),
    ).toHaveClass("border", "bg-background");
  });

  it("keeps the rendered Vietnamese page free of mixed English prose", () => {
    const { container } = render(
      <LandingPage
        locale="vi"
        content={VI_HOME_CONTENT}
        siteCopy={VI_SITE_COPY}
      />,
    );

    expect(() =>
      assertLocalePurity("vi", { render: container.textContent ?? "" }),
    ).not.toThrow();
  });

  it("keeps the rendered English page free of Vietnamese-only prose", () => {
    const { container } = render(
      <LandingPage
        locale="en"
        content={EN_HOME_CONTENT}
        siteCopy={EN_SITE_COPY}
      />,
    );

    expect(container).not.toHaveTextContent(VI_HOME_CONTENT.eyebrow);
    expect(() =>
      assertLocalePurity("en", { render: container.textContent ?? "" }),
    ).not.toThrow();
  });
});

describe("PageApp", () => {
  it("resolves and renders the locale-specific home page inside the shell", () => {
    render(<PageApp pageKey="home" locale="en" />);

    expect(
      screen.getByRole("heading", { level: 1, name: EN_HOME_CONTENT.heading }),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: EN_SITE_COPY.skipLabel }),
    ).toHaveAttribute("href", "#main-content");
  });

  it("routes non-home keys to their migrated article content", () => {
    render(<PageApp pageKey="privacy" locale="vi" />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Chính sách quyền riêng tư" }),
    ).toBeVisible();
  });
});
