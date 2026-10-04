import { describe, expect, it } from "vitest";

import { MAX_PROBE_KB, PROBE_TOOL_NAME, PROBE_WIDGET_URI } from "./protocol.js";
import worker from "./worker.js";

async function mcpRequest(method: string, params: Record<string, unknown>, id: number) {
  const response = await worker.fetch(new Request("https://probe.test/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
  }));
  expect(response.status).toBe(200);
  return JSON.parse((await response.text()).replace("event: message\ndata: ", ""));
}

const callProbe = (kb: number | undefined, id: number) =>
  mcpRequest("tools/call", { name: PROBE_TOOL_NAME, arguments: kb === undefined ? {} : { kb } }, id);

describe("probe MCP server", () => {
  it("publishes the probe widget as skybridge with an empty CSP", async () => {
    const resources = await mcpRequest("resources/list", {}, 1);
    const widget = resources.result.resources.find((resource: { uri: string }) => resource.uri === PROBE_WIDGET_URI);
    expect(widget.mimeType).toBe("text/html+skybridge");
    expect(widget._meta["openai/widgetCSP"]).toEqual({ connect_domains: [], resource_domains: [] });

    const read = await mcpRequest("resources/read", { uri: PROBE_WIDGET_URI }, 2);
    expect(read.result.contents[0].text).toContain("probe-root");
  });

  it("links only probe_chart_ui to the widget and marks it read-only", async () => {
    const tools = await mcpRequest("tools/list", {}, 3);
    expect(tools.result.tools.map((tool: { name: string }) => tool.name)).toEqual(["probe_chart_ui"]);
    const [tool] = tools.result.tools;
    expect(tool._meta["openai/outputTemplate"]).toBe(PROBE_WIDGET_URI);
    expect(tool.annotations).toEqual({ readOnlyHint: true, openWorldHint: false, destructiveHint: false });
  });

  it("returns distinguishable structuredContent and _meta", async () => {
    const first = (await callProbe(0, 4)).result;
    const second = (await callProbe(0, 5)).result;
    expect(first.structuredContent.marker.startsWith("S-")).toBe(true);
    expect(first._meta.marker.startsWith("M-")).toBe(true);
    expect(first.structuredContent.marker.slice(2)).toBe(first._meta.marker.slice(2));
    expect(first._meta.marker.slice(2)).not.toBe(second._meta.marker.slice(2));
    expect(JSON.stringify(first.structuredContent)).not.toContain("M-");
  });

  it("pads each channel by kb kilobytes", async () => {
    const padded = (await callProbe(4, 6)).result;
    expect(JSON.stringify(padded.structuredContent).length).toBeGreaterThanOrEqual(4096);
    expect(JSON.stringify(padded._meta).length).toBeGreaterThanOrEqual(4096);
    const bare = (await callProbe(0, 7)).result;
    expect(JSON.stringify(bare.structuredContent).length).toBeLessThan(1024);
    expect(JSON.stringify(bare._meta).length).toBeLessThan(1024);
  });

  it("rejects kb outside 0..512 or non-integer", async () => {
    expect(MAX_PROBE_KB).toBe(512);
    for (const [index, kb] of [-1, 513, 1.5].entries()) {
      const response = await callProbe(kb, 10 + index);
      const rejected = response.error !== undefined || response.result?.isError === true;
      expect(rejected, `kb=${kb}`).toBe(true);
      expect(response.result?.structuredContent).toBeUndefined();
    }
  });

  it("GET /health returns ok", async () => {
    const response = await worker.fetch(new Request("https://probe.test/health"));
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("ok");
  });

  it("answers OPTIONS and adds CORS headers like the production worker", async () => {
    const preflight = await worker.fetch(new Request("https://probe.test/mcp", { method: "OPTIONS" }));
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("access-control-allow-origin")).toBe("*");
    const health = await worker.fetch(new Request("https://probe.test/health"));
    expect(health.headers.get("access-control-allow-origin")).toBe("*");
  });
});
