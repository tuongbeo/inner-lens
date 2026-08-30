import { renderToStaticMarkup } from "react-dom/server";
import { act, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PageApp } from "@/app/page-app";
import { EN_HOME_CONTENT } from "@/content/en/home";

describe("client entry", () => {
  it("hydrates the prerendered route selected from the browser pathname", async () => {
    window.history.replaceState({}, "", "/en");
    document.body.innerHTML = `<div id="root">${renderToStaticMarkup(
      <PageApp pageKey="home" locale="en" />,
    )}</div>`;

    await act(async () => {
      await import("@/app/entry-client");
    });

    expect(
      screen.getByRole("heading", { level: 1, name: EN_HOME_CONTENT.heading }),
    ).toBeVisible();
    expect(document.querySelectorAll("#root")).toHaveLength(1);
  });
});
