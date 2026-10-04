import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { renderPageDocument } from "@/app/render-page";
import { EN_HOME_CONTENT } from "@/content/en/home";
import { EN_SITE_COPY } from "@/content/en/site";

afterEach(() => {
  vi.restoreAllMocks();
});

function installPrerenderedDocument(pathname: string): void {
  const html = renderPageDocument(pathname, {
    entryFile: "/assets/entry-client.js",
    cssFiles: ["/assets/site.css"],
  });
  if (!html) throw new Error(`Missing route fixture: ${pathname}`);

  const parsed = new DOMParser().parseFromString(html, "text/html");
  document.head.innerHTML = parsed.head.innerHTML;
  document.body.innerHTML = parsed.body.innerHTML;
}

describe("client entry", () => {
  it("hydrates the prerendered route selected from the browser pathname", async () => {
    window.history.replaceState({}, "", "/en");
    installPrerenderedDocument("/en");

    const consoleErrors: unknown[][] = [];
    vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
      consoleErrors.push(args);
    });
    const windowErrors: unknown[] = [];
    const onWindowError = (event: ErrorEvent) => {
      windowErrors.push(event.error ?? event.message);
      event.preventDefault();
    };
    window.addEventListener("error", onWindowError);

    try {
      const user = userEvent.setup();
      await act(async () => {
        await import("@/app/entry-client");
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      expect(
        screen.getByRole("heading", { level: 1, name: EN_HOME_CONTENT.heading }),
      ).toBeVisible();
      expect(document.querySelectorAll("#root")).toHaveLength(1);

      await user.click(
        screen.getByRole("button", { name: EN_SITE_COPY.menuLabel }),
      );
      expect(screen.getByRole("dialog")).toBeVisible();
      expect(consoleErrors).toEqual([]);
      expect(windowErrors).toEqual([]);
    } finally {
      window.removeEventListener("error", onWindowError);
    }
  });
});
