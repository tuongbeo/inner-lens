import { describe, expect, it } from "vitest";

import { exportChartWidget } from "../src/tools/chart-widget.js";

describe("exportChartWidget", () => {
  it("escapes untrusted text in a self-contained SVG", () => {
    const result = exportChartWidget({ title: "A <chart>", chart: { value: "</text><script>alert(1)</script>" } });
    const svg = result.structuredContent.svg;
    expect(svg).toContain("A &lt;chart&gt;");
    expect(svg).not.toContain("<script>");
    expect(result.structuredContent.format).toBe("image/svg+xml");
  });
});
