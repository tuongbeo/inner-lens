import { describe, expect, it } from "vitest";

import worker from "../../src/index.js";
import {
  CHART_APP_URI,
  CHART_WIDGET_RENDERER_VERSION,
  renderChartAppHtml,
} from "../../src/presentation/chart-app.js";
import {
  REPORT_APP_URI,
  renderInterpretationReport,
  REPORT_WIDGET_RENDERER_VERSION,
} from "../../src/presentation/report-app.js";

async function mcpRequest(method: string, params: Record<string, unknown>, id: number) {
  const response = await worker.fetch(new Request("https://inner-lens.test/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
  }), {} as never, {} as never);
  expect(response.status).toBe(200);
  return JSON.parse((await response.text()).replace("event: message\ndata: ", ""));
}

describe("report widget publication", () => {
  it("publishes a distinct local-only Skybridge resource with an empty CSP", async () => {
    const resources = await mcpRequest("resources/list", {}, 501);
    const report = resources.result.resources.find((resource: { uri: string }) => resource.uri === REPORT_APP_URI);

    expect(REPORT_APP_URI).toBe("ui://widget/inner-lens-report.html");
    expect(REPORT_APP_URI).not.toBe(CHART_APP_URI);
    expect(REPORT_WIDGET_RENDERER_VERSION).toBe(1);
    expect(CHART_WIDGET_RENDERER_VERSION).toBe(1);
    expect(report).toMatchObject({
      mimeType: "text/html+skybridge",
      _meta: {
        "openai/widgetCSP": { connect_domains: [], resource_domains: [] },
      },
    });

    const read = await mcpRequest("resources/read", { uri: REPORT_APP_URI }, 502);
    expect(read.result.contents[0]).toMatchObject({ uri: REPORT_APP_URI, mimeType: "text/html+skybridge" });
    expect(read.result.contents[0].text).toContain("window.openai.toolOutput");
  });

  it("attaches the report template only to the validator and leaves chart tools byte-compatible", async () => {
    const before = renderChartAppHtml();
    const tools = (await mcpRequest("tools/list", {}, 503)).result.tools as Array<{
      name: string;
      _meta?: Record<string, unknown>;
    }>;
    const templates = Object.fromEntries(tools.map((tool) => [tool.name, tool._meta?.["openai/outputTemplate"]]));

    expect(templates.validate_interpretation_report).toBe(REPORT_APP_URI);
    expect(templates.prepare_interpretation).toBeUndefined();
    for (const name of ["generate_personal_profile", "cast_liuyao", "calculate_liuyao_chart"]) {
      expect(templates[name]).toBe(CHART_APP_URI);
    }
    for (const [name, template] of Object.entries(templates)) {
      if (name !== "validate_interpretation_report") expect(template).not.toBe(REPORT_APP_URI);
    }
    expect(renderChartAppHtml()).toBe(before);
  });

  // Plan 4 Task 8: Ziwei's own calculation-only tools follow the exact same rule as Bazi's
  // (calculate_bazi_temporal_profile) and prepare_interpretation above -- a tool that returns
  // deterministic facts for another tool to consume next, not a widget-rendered result, carries no
  // "openai/outputTemplate" at all. generate_personal_profile (already asserted above as
  // CHART_APP_URI) is the one Ziwei tool that does render a widget, since it is the same shared
  // natal-chart entry point Bazi uses -- there is no separate Ziwei-only chart tool to add here.
  it("attaches no output template to Ziwei's temporal-calculation or export tools", async () => {
    const tools = (await mcpRequest("tools/list", {}, 505)).result.tools as Array<{
      name: string;
      _meta?: Record<string, unknown>;
    }>;
    const templates = Object.fromEntries(tools.map((tool) => [tool.name, tool._meta?.["openai/outputTemplate"]]));

    expect(templates.calculate_ziwei_temporal_profile).toBeUndefined();
    expect(templates.export_ziwei_chart).toBeUndefined();
  });

  // Task 3 (Plan 5): `renderInterpretationReport` is the authoritative bilingual
  // renderer this widget resource is built around. It is exported alongside the
  // resource identity/version so both halves of the widget's contract -- "what
  // URI does the host attach" and "what does the authoritative renderer produce
  // for that URI's content" -- are pinned together in one place.
  it("exposes the authoritative bilingual renderer this widget resource is built around", () => {
    for (const locale of ["vi", "en"] as const) {
      const html = renderInterpretationReport({ nextAction: "repair-once" }, locale);
      expect(html).toContain("<main");
      expect(html).toContain(`lang="${locale}"`);
      expect(html).not.toContain("innerHTML");
      expect(html).not.toContain("fetch(");
    }
  });
});
