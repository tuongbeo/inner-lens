import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PageApp } from "@/app/page-app";
import { ArticlePage } from "@/components/article/article-page";
import { EN_BAZI_CONTENT } from "@/content/en/bazi";
import { EN_SITE_COPY } from "@/content/en/site";
import { VI_PRIVACY_CONTENT } from "@/content/vi/privacy";

afterEach(cleanup);

describe("ArticlePage", () => {
  it("renders one H1 with stable H2 anchors and semantic content blocks", () => {
    const { container } = render(
      <ArticlePage
        locale="en"
        pageKey="bazi"
        content={EN_BAZI_CONTENT}
        siteCopy={EN_SITE_COPY}
      />,
    );

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: EN_BAZI_CONTENT.heading }),
    ).toBeVisible();
    expect(container.querySelector("section#time-bases")).not.toBeNull();
    expect(container.querySelector("dl dt")?.textContent).toBe("civil");
    expect(container.querySelectorAll("blockquote")).toHaveLength(3);
    expect(
      screen.getByRole("link", { name: "Open Inner Lens in ChatGPT" }),
    ).toHaveAttribute("href", "https://chatgpt.com/");
  });

  it("renders a migrated legal page through PageApp without locale mixing", () => {
    render(<PageApp pageKey="privacy" locale="vi" />);

    expect(
      screen.getByRole("heading", { level: 1, name: VI_PRIVACY_CONTENT.heading }),
    ).toBeVisible();
    expect(screen.getByText(VI_PRIVACY_CONTENT.updated)).toBeVisible();
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(13);
    expect(screen.queryByText("Privacy Policy")).not.toBeInTheDocument();
  });
});
