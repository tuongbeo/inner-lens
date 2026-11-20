import { describe, expect, it } from "vitest";

import { exportChartWidget } from "../src/tools/chart-widget.js";
import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";
import { createZiweiViewModel } from "../src/presentation/ziwei-view-model.js";

describe("exportChartWidget", () => {
  it("escapes untrusted text in a self-contained SVG", () => {
    const result = exportChartWidget({ title: "A <chart>", chart: { value: "</text><script>alert(1)</script>" } });
    const svg = result.structuredContent.svg;
    expect(svg).toContain("A &lt;chart&gt;");
    expect(svg).not.toContain("<script>");
    expect(result.structuredContent.format).toBe("image/svg+xml");
  });

  it("preserves the generic exporter for arbitrary records", () => {
    const result = exportChartWidget({ title: "Generic", chart: { system: "bazi", pillars: ["A", "B"] } });
    expect(result.structuredContent.svg).toContain('width="720"');
    expect(result.structuredContent).not.toHaveProperty("plainText");
  });

  it("delegates validated Ziwei view models to the twelve-palace renderer", async () => {
    const result = await new ZiweiCalculator().calculate({ system: "ziwei", birth: { subjectName: "An", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", gender: "M" } });
    const exported = exportChartWidget({ title: "Ziwei", chart: createZiweiViewModel(result) });
    expect(exported.structuredContent.svg.match(/data-palace-index=/g)).toHaveLength(12);
    expect(exported.structuredContent.truncated).toBe(false);
    expect(exported.structuredContent).toHaveProperty("plainText");
  });
  it("exports a legacy Ziwei view model whose palace lacks star lists", async () => {
    const result = await new ZiweiCalculator().calculate({ system: "ziwei", birth: { subjectName: "An", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", gender: "M" } });
    const legacy = structuredClone(createZiweiViewModel(result)) as unknown as { palaces: Array<Record<string, unknown>> };
    delete legacy.palaces[0]!.majorStars;
    delete legacy.palaces[1]!.minorStars;
    delete legacy.palaces[2]!.adjectiveStars;
    const exported = exportChartWidget({ title: "Ziwei", chart: legacy as never });
    expect(exported.structuredContent.svg.match(/data-palace-index=/g)).toHaveLength(12);
    expect(exported.structuredContent.svg).not.toContain("undefined");
  });
});
