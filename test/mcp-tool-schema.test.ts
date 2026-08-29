import { describe, expect, it } from "vitest";

import worker from "../src/index.js";

async function mcpRequest(method: string, params: Record<string, unknown>, id: number) {
  const response = await worker.fetch(new Request("https://inner-lens.test/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
  }), {} as never, {} as never);

  expect(response.status).toBe(200);
  return JSON.parse((await response.text()).replace("event: message\ndata: ", ""));
}

describe("MCP tool publication", () => {
  it("advertises the dedicated Ziwei chart exporter", async () => {
    const response = await mcpRequest("tools/list", {}, 201);
    const exporter = response.result.tools.find((tool: { name: string }) => tool.name === "export_ziwei_chart");

    expect(exporter).toBeDefined();
    expect(exporter.description).toContain("complete twelve-palace SVG and text alternative");
  });

  it("publishes confirmedBirthDetails as a required writable boolean", async () => {
    const response = await mcpRequest("tools/list", {}, 202);
    const profile = response.result.tools.find((tool: { name: string }) => tool.name === "generate_personal_profile");

    expect(profile.inputSchema.required).toContain("confirmedBirthDetails");
    expect(profile.inputSchema.properties.confirmedBirthDetails).toMatchObject({ type: "boolean" });
    expect(profile.inputSchema.properties.confirmedBirthDetails).not.toHaveProperty("const");
  });

  it("publishes ChatGPT-compatible Liuyao array and confirmation schemas", async () => {
    const response = await mcpRequest("tools/list", {}, 203);
    const tools = response.result.tools as Array<{ name: string; inputSchema: any }>;
    const manual = tools.find((tool) => tool.name === "calculate_liuyao_chart")!;
    const randomized = tools.find((tool) => tool.name === "cast_liuyao")!;

    expect(manual.inputSchema.properties.lines).toMatchObject({ type: "array", minItems: 6, maxItems: 6 });
    expect(Array.isArray(manual.inputSchema.properties.lines.items)).toBe(false);
    expect(manual.inputSchema.properties.lines.items).toMatchObject({ type: "number", enum: [6, 7, 8, 9] });
    expect(manual.inputSchema.properties.confirmedQuestion).toMatchObject({ type: "boolean" });
    expect(manual.inputSchema.properties.confirmedQuestion).not.toHaveProperty("const");
    expect(randomized.inputSchema.properties.confirmedCastingDetails).toMatchObject({ type: "boolean" });
    expect(randomized.inputSchema.properties.confirmedCastingDetails).not.toHaveProperty("const");
  });
});
