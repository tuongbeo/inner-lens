import { describe, expect, it } from "vitest";

import worker from "../src/index.js";
import { SERVICE_VERSION } from "../src/version.js";

const fetchWorker = (request: Request) => worker.fetch(request, {} as never, {} as never);

describe("HTTP worker", () => {
  it("serves health, preflight, and not-found responses", async () => {
    const health = await fetchWorker(new Request("https://inner-lens.test/health"));
    expect(health.status).toBe(200);
    expect(await health.json()).toEqual({ status: "ok", service: "inner-lens", persistence: "none" });
    expect(health.headers.get("access-control-allow-origin")).toBe("*");

    const preflight = await fetchWorker(new Request("https://inner-lens.test/mcp", { method: "OPTIONS" }));
    expect(preflight.status).toBe(204);

    const missing = await fetchWorker(new Request("https://inner-lens.test/missing"));
    expect(missing.status).toBe(404);
  });

  it("initializes the stateless MCP endpoint and advertises the service version", async () => {
    const response = await fetchWorker(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } } }),
    }));
    expect(response.status).toBe(200);
    const body = await response.text();
    expect(body).toContain('"name":"inner-lens"');
    expect(body).toContain(`"version":"${SERVICE_VERSION}"`);
    expect(body).toContain("SUBJECT AND CONTEXT ISOLATION");
    expect(body).toContain("Never use saved memory, prior chats, project history");
  });

  it("calls the Liuyao tool through the MCP transport", async () => {
    const response = await fetchWorker(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "calculate_liuyao_chart", arguments: { lines: [7, 7, 7, 7, 7, 7], question: "How should I approach this decision?", confirmedQuestion: true } } }),
    }));
    expect(response.status).toBe(200);
    const body = await response.text();
    expect(body).toContain('\"kingWenNumber\":1');
    expect(body).toContain('\"name\":\"The Creative\"');
  });

  it("exposes both casting and manual Liuyao tools to connected clients", async () => {
    const response = await fetchWorker(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/list", params: {} }),
    }));
    const body = await response.text();
    expect(body).toContain('"name":"cast_liuyao"');
    expect(body).toContain('"name":"calculate_liuyao_chart"');
    expect(body).toContain('"name":"generate_personal_profile"');
    expect(body).toContain('"confirmedBirthDetails"');
    expect(body).toContain('"confirmedQuestion"');
    expect(body).toContain('"timeBasis"');
    expect(body).toContain('"dayBoundaryConvention"');
    expect(body).toContain('"castAtLocal"');
    expect(body).toContain("casting time and casting location");
    expect(body).not.toContain('"standardLongitude"');
    expect(body).toContain("automatically provide a basic multi-aspect interpretation");
  });
});
