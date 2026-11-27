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
  it("publishes separate chart and report apps and links only their producing tools", async () => {
    const resources = await mcpRequest("resources/list", {}, 200);
    const app = resources.result.resources.find((resource: { uri: string }) => resource.uri === "ui://widget/inner-lens-chart.html");
    expect(app).toMatchObject({ mimeType: "text/html+skybridge" });
    expect(resources.result.resources).toContainEqual(
      expect.objectContaining({ uri: "ui://widget/inner-lens-report.html", mimeType: "text/html+skybridge" }),
    );

    const read = await mcpRequest("resources/read", { uri: app.uri }, 204);
    expect(read.result.contents[0].text).toContain("Inner Lens · Lá số");
    expect(read.result.contents[0].text).toContain("toolOutput");
    expect(read.result.contents[0].text).toContain("Lá số Bát Tự");
    expect(read.result.contents[0].text).toContain("Lá số Tử Vi");
    expect(read.result.contents[0].text).toContain("Quẻ Lục Hào");

    const tools = await mcpRequest("tools/list", {}, 205);
    expect(tools.result.tools.filter((tool: { _meta?: Record<string, unknown> }) => (
      tool._meta?.["openai/outputTemplate"] === "ui://widget/inner-lens-report.html"
    )).map((tool: { name: string }) => tool.name)).toEqual(["validate_interpretation_report"]);
    for (const name of ["generate_personal_profile", "cast_liuyao", "calculate_liuyao_chart"]) {
      const tool = tools.result.tools.find((candidate: { name: string }) => candidate.name === name);
      expect(tool._meta["openai/outputTemplate"]).toBe(app.uri);
      expect(tool.annotations.readOnlyHint).toBe(true);
    }
  });

  it("sets readOnlyHint, openWorldHint, and destructiveHint on every published tool", async () => {
    const response = await mcpRequest("tools/list", {}, 207);
    const tools = response.result.tools as Array<{ name: string; annotations?: Record<string, unknown> }>;

    expect(tools.length).toBeGreaterThan(0);
    for (const tool of tools) {
      expect(tool.annotations, `${tool.name} is missing annotations`).toBeDefined();
      expect(tool.annotations?.readOnlyHint, `${tool.name} is missing readOnlyHint`).toBe(true);
      expect(tool.annotations?.openWorldHint, `${tool.name} is missing openWorldHint`).toBe(false);
      expect(tool.annotations?.destructiveHint, `${tool.name} is missing destructiveHint`).toBe(false);
    }
  });

  it("publishes prepare_interpretation as a closed-world, non-widget preparation gate", async () => {
    const response = await mcpRequest("tools/list", {}, 208);
    const tool = response.result.tools.find((candidate: { name: string }) => candidate.name === "prepare_interpretation");

    expect(tool).toMatchObject({
      annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
    });
    expect(tool._meta?.["openai/outputTemplate"]).toBeUndefined();
    expect(tool.inputSchema.additionalProperties).toBe(false);
    expect(tool.inputSchema.properties.canonicalResult).toMatchObject({ type: "object" });
    expect(tool.inputSchema.properties.temporalResult).toMatchObject({ type: "object" });
    expect(tool.outputSchema).toMatchObject({ additionalProperties: false });
    expect(tool.description).toContain("exact canonical result from this current conversation");
    expect(tool.description).toContain("matching generated Inner Lens Skill");
    expect(tool.description).toContain("complete its ordered method pack");
    expect(tool.description).toContain("validate_interpretation_report");
    expect(tool.description).not.toMatch(/future|when .* released/i);
  });

  it("publishes optional, described route and commonDomain on the reading contract", async () => {
    const response = await mcpRequest("tools/list", {}, 211);
    for (const name of ["prepare_interpretation", "validate_interpretation_report"]) {
      const tool = response.result.tools.find((candidate: { name: string }) => candidate.name === name);
      const contract = tool.inputSchema.properties.readingContract;

      expect(contract.additionalProperties).toBe(false);
      expect(Object.keys(contract.properties).sort()).toEqual([
        "commonDomain", "domains", "language", "requestType", "route", "schoolProfileId", "targetPeriod",
      ]);
      expect([...contract.required].sort()).toEqual([
        "domains", "language", "requestType", "schoolProfileId", "targetPeriod",
      ]);
      expect(contract.properties.route).toMatchObject({ enum: ["structure", "timing", "situation", "cross-method"] });
      expect(contract.properties.route.description).toContain("Optional; the generated Skills require it.");
      expect(contract.properties.commonDomain.enum).toHaveLength(9);
      expect(contract.properties.commonDomain.description).toContain("add mandatory limitations");
    }
  });

  it("publishes validate_interpretation_report with the exact closed-world repair protocol", async () => {
    const response = await mcpRequest("tools/list", {}, 209);
    const tool = response.result.tools.find((candidate: { name: string }) => candidate.name === "validate_interpretation_report");

    expect(tool).toMatchObject({
      annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
    });
    expect(tool._meta?.["openai/outputTemplate"]).toBe("ui://widget/inner-lens-report.html");
    expect(tool.inputSchema.additionalProperties).toBe(false);
    expect(Object.keys(tool.inputSchema.properties).sort()).toEqual([
      "attempt", "canonicalResult", "preparedContextDigest", "readingContract", "report", "temporalResult",
    ]);
    expect([...tool.inputSchema.required].sort()).toEqual([
      "attempt", "canonicalResult", "preparedContextDigest", "readingContract", "report",
    ]);
    expect(tool.inputSchema.properties.canonicalResult).toMatchObject({ type: "object" });
    expect(tool.inputSchema.properties.temporalResult).toMatchObject({ type: "object" });
    expect(tool.inputSchema.properties.report).toMatchObject({ type: "object" });
    expect(tool.inputSchema.properties.attempt).toEqual({ type: "number", enum: [1, 2] });
    expect(tool.outputSchema.additionalProperties).toBe(false);
    expect(Object.keys(tool.outputSchema.properties).sort()).toEqual([
      "attempt", "attributionDisplays", "calculationDigest", "errors", "fallback", "nextAction", "schemaVersion", "valid", "validatedReport",
    ]);
    expect(tool.description).toContain("one repair");
    expect(tool.description).toContain("stateless");
    expect(tool.description).toContain("literal attempt");
    expect(tool.description).toContain("generated Skills enforce at most one repair");
    expect(tool.description).toContain("attempt two becomes deterministic canonical facts only");
    expect(tool.description).not.toMatch(/future|when .* released/i);
  });

  it("publishes calculate_ziwei_temporal_profile with a strict, single-instant target schema", async () => {
    const response = await mcpRequest("tools/list", {}, 210);
    const tool = response.result.tools.find((candidate: { name: string }) => candidate.name === "calculate_ziwei_temporal_profile");

    expect(tool).toMatchObject({
      annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
    });
    expect(tool.inputSchema.additionalProperties).toBe(false);
    expect(tool.inputSchema.required).toEqual(["ziweiProfile", "targetPeriod"]);
    expect(tool.inputSchema.properties.ziweiProfile).toMatchObject({ type: "object" });
    expect(tool.inputSchema.properties.targetPeriod.properties.granularity).toMatchObject({
      enum: ["long-cycle", "annual", "monthly", "daily", "casting-moment"],
    });
    expect(tool.outputSchema.properties.schemaVersion).toMatchObject({ const: "omds.ziwei-temporal-profile.v1" });
    expect(tool.outputSchema.properties.schoolProfileId).toMatchObject({ const: "ziwei.school.zhongzhou.v1" });
    expect(tool.description).toContain("exact canonical Ziwei profile");
    expect(tool.description).toContain("prepare_interpretation");
    expect(tool.description).not.toContain("rawProfile");
  });

  it("advertises the dedicated Ziwei chart exporter as a portable export, not the automatic widget trigger", async () => {
    const response = await mcpRequest("tools/list", {}, 201);
    const exporter = response.result.tools.find((tool: { name: string }) => tool.name === "export_ziwei_chart");

    expect(exporter).toBeDefined();
    expect(exporter.description).toContain("complete twelve-palace SVG and text alternative");
    expect(exporter._meta?.["openai/outputTemplate"]).toBeUndefined();
  });

  it("publishes ChatGPT-compatible Liuyao array and confirmation schemas", async () => {
    const response = await mcpRequest("tools/list", {}, 203);
    const tools = response.result.tools as Array<{ name: string; inputSchema: any }>;
    const manual = tools.find((tool) => tool.name === "calculate_liuyao_chart")!;

    expect(manual.inputSchema.properties.lines).toMatchObject({ type: "array", minItems: 6, maxItems: 6 });
    expect(Array.isArray(manual.inputSchema.properties.lines.items)).toBe(false);
    expect(manual.inputSchema.properties.lines.items).toMatchObject({ type: "number", enum: [6, 7, 8, 9] });
    expect(manual.inputSchema.properties.confirmedQuestion).toMatchObject({ type: "boolean" });
    expect(manual.inputSchema.properties.confirmedQuestion).not.toHaveProperty("const");
  });

  it("publishes confirmationToken as a required string on generate_personal_profile and cast_liuyao, and advertises the confirm tools", async () => {
    const response = await mcpRequest("tools/list", {}, 202);
    const tools = response.result.tools as Array<{ name: string; inputSchema: any; _meta?: Record<string, unknown> }>;
    const profile = tools.find((tool) => tool.name === "generate_personal_profile")!;
    const randomized = tools.find((tool) => tool.name === "cast_liuyao")!;
    const confirmBirth = tools.find((tool) => tool.name === "confirm_birth_details")!;
    const confirmCasting = tools.find((tool) => tool.name === "confirm_casting_details")!;

    expect(profile.inputSchema.required).toContain("confirmationToken");
    expect(profile.inputSchema.properties).not.toHaveProperty("confirmedBirthDetails");
    expect(randomized.inputSchema.required).toContain("confirmationToken");
    expect(randomized.inputSchema.properties).not.toHaveProperty("confirmedCastingDetails");
    expect(confirmBirth).toBeDefined();
    expect(confirmBirth._meta?.["openai/outputTemplate"]).toBeUndefined();
    expect(confirmCasting).toBeDefined();
    expect(confirmCasting._meta?.["openai/outputTemplate"]).toBeUndefined();
  });

  it("no longer advertises a Zod-level default for timeBasis, so real MCP transport can distinguish an omitted value from an explicit civil choice", async () => {
    const response = await mcpRequest("tools/list", {}, 206);
    const tools = response.result.tools as Array<{ name: string; inputSchema: any }>;
    const profile = tools.find((tool) => tool.name === "generate_personal_profile")!;
    expect(profile.inputSchema.properties.timeBasis).not.toHaveProperty("default");
    expect(profile.inputSchema.properties.timeBasis.enum).toEqual(["civil", "local-mean-solar", "apparent-solar"]);
  });
});
