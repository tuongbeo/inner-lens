import fs from "node:fs";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

describe("Inner Lens design system", () => {
  it("defines approved brand and spacing tokens", () => {
    const css = fs.readFileSync("web/src/styles/globals.css", "utf8");
    for (const token of ["--brand-navy: #0B132B", "--brand-blue: #2563EB", "--brand-purple: #7C3AED", "--brand-teal: #14B8A6", "--brand-gold: #D4AF37", "--space-24: 6rem"]) {
      expect(css).toContain(token);
    }
  });

  it("keeps local display fonts non-blocking on slow connections", () => {
    const css = fs.readFileSync("web/src/styles/globals.css", "utf8");

    expect(css).not.toContain('@import "@fontsource-variable/inter"');
    expect(css).not.toContain('@import "@fontsource-variable/source-serif-4"');
    expect(css.match(/font-display: optional/g)).toHaveLength(4);
  });

  it("renders the locally owned Button and Card primitives", () => {
    render(<Card><CardHeader><CardTitle>Method</CardTitle></CardHeader><CardContent><Button>Explore</Button></CardContent></Card>);
    expect(screen.getByRole("heading", { name: "Method" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Explore" })).toBeEnabled();
  });
});
