import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";

import expectedTools from "../../conformance/mcp/expected-tools.json";
import worker from "../../src/index.js";
import {
  SERVER_INSTRUCTIONS,
  conversationPolicy,
  profileToolGuidance,
  reportContractHint,
  toolGuidance,
} from "../../src/policies/conversation-policy.js";

const fetchWorker = (request: Request) => worker.fetch(request, {} as never, {} as never);

async function mcpRequest(body: unknown): Promise<Record<string, any>> {
  const response = await fetchWorker(new Request("https://inner-lens.test/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify(body),
  }));
  const text = await response.text();
  const data = text.split("\n").find((line) => line.startsWith("data: "));
  return JSON.parse(data ? data.slice(6) : text) as Record<string, any>;
}

const unchangedContractHashes = {
  cast_liuyao: "251f951a7b744d5a5bb6d22d16e43d2066ea577109dc561823c58a0ee388f91a",
  export_ziwei_chart: "86debd07f078107c2667c4e14577ee50a2d14ae7122554a69721504c1b07532a",
  calculate_liuyao_chart: "e847765aa563e184b49562cb363f46ec1129883f298c91637bf7436f2ebb35fc",
  export_chart_widget: "34d8a9c0c9df3f9a0d3b30f391dd9bb54a76bd8305b6de8a4004c722a8434e02",
  confirm_birth_details: "cc69879638051fa89e46653d553032097077fc11352eebae4803f1d461f35a51",
  confirm_casting_details: "69e02364447ab89cae8f43556dbc69cf22aa1d569d228c1524ab5ac3e489f013",
  generate_personal_profile: "aa31e624f8922615c794de791a14fcd07f8e440b11b4c4d16e560976ceb4f79e",
  get_bazi_life_cycle_context: "e9f183027add9ca5cda257f5f115fc4215fa612400d6326f0a6179edd0712130",
  get_bazi_compatibility_context: "6cf51e3eb35b85288fd86ca46fa38afd3096a2208cec1590320ebf7984dc4108",
  get_cross_method_overlap: "58de9be6b906364c209b6a0f69a51342713eb2c0375f06581fb8343ba96224cb",
  get_service_capabilities: "6776b68da01c6178a80623aab803402065e8d055e494ba8c2d3927da0efa8761",
} as const;

describe("MCP conversation policy", () => {
  it("is bounded, facts-only guidance with an explicit unavailable preparation gate", () => {
    expect(conversationPolicy.length).toBeLessThan(1_200);
    expect(reportContractHint).toBe("inner-lens.interpretation-report.v2");
    for (const phrase of [
      "facts only from tool structuredContent",
      "never invent or alter chart data",
      "prepare_interpretation",
      "not registered",
      "not available",
      "Do not interpret directly from overview",
      "current clock",
      "Do not diagnose",
      "professional advice",
      "high-stakes conclusions",
      "remedies",
      "guarantee outcomes",
      reportContractHint,
      "facts and explicit limitations only",
    ]) {
      expect(conversationPolicy).toContain(phrase);
    }
  });

  it("contains no substantive method vocabulary or embedded canonical method data", () => {
    const allGuidance = [
      conversationPolicy,
      profileToolGuidance,
      toolGuidance("liuyao"),
      toolGuidance("bazi"),
      toolGuidance("ziwei"),
    ].join("\n");
    for (const forbidden of [
      /(?:liuyao|bazi|ziwei)\.method\./i,
      /Cự Môn|Ju Men|Ten Gods?|Thập Thần|Shi Shen/i,
      /Dụng Thần|Dung Than|useful[- ]god|use[- ]spirit/i,
      /Na Jia|Najia|Nạp Giáp|Six Relations|Lục Thân|Six Spirits?|Lục Thần/i,
      /(?:line|branch) lookup|assistant mapping|counter mapping|card order/i,
      /star meaning|palace meaning|source excerpt/i,
      /standards\/(?:method-cards|references|registry)|omds-catalog|vendor\//i,
    ]) {
      expect(allGuidance).not.toMatch(forbidden);
    }
  });

  it("returns deterministic, bounded, system-specific facts-only routing guidance", () => {
    for (const system of ["liuyao", "bazi", "ziwei"] as const) {
      const first = toolGuidance(system);
      expect(first).toBe(toolGuidance(system));
      expect(first.length).toBeLessThan(500);
      expect(first).toContain(system);
      expect(first).toContain("prepare_interpretation");
      expect(first).toContain("not available");
      expect(first).toContain(reportContractHint);
    }
  });

  it("routes the mixed profile to the unavailable preparation gate", () => {
    expect(profileToolGuidance.length).toBeLessThan(500);
    expect(profileToolGuidance).toContain("request.system=bazi");
    expect(profileToolGuidance).toContain("prepare_interpretation");
    expect(profileToolGuidance).toContain("not available");
    for (const sharedClause of [
      "structuredContent",
      reportContractHint,
    ]) {
      expect(profileToolGuidance.split(sharedClause)).toHaveLength(2);
    }
  });
});

describe("MCP policy wiring", () => {
  it("returns the composed server policy from initialize", async () => {
    const message = await mcpRequest({
      jsonrpc: "2.0",
      id: "policy-init",
      method: "initialize",
      params: {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "policy-test", version: "1" },
      },
    });
    expect(message.result.instructions).toBe(SERVER_INSTRUCTIONS);
    expect(message.result.instructions).toContain(conversationPolicy);
    expect(message.result.instructions).toContain("BIRTH INPUT CLARIFICATION");
    expect(message.result.instructions).toContain("CASTING TIME CONFIRMATION");
  });

  it("composes fail-closed guidance while preserving every pinned public tool contract", async () => {
    const message = await mcpRequest({ jsonrpc: "2.0", id: "policy-list", method: "tools/list", params: {} });
    const tools = message.result.tools as Array<Record<string, any>>;
    expect(tools.map(({ name }) => name).sort()).toEqual(expectedTools);

    const descriptions = Object.fromEntries(tools.map(({ name, description }) => [name, description]));
    expect(descriptions.cast_liuyao).toContain(toolGuidance("liuyao"));
    expect(descriptions.calculate_liuyao_chart).toContain(toolGuidance("liuyao"));
    expect(descriptions.generate_personal_profile).toContain(profileToolGuidance);
    expect(descriptions.get_bazi_life_cycle_context).toContain(toolGuidance("bazi"));
    expect(descriptions.get_bazi_compatibility_context).toContain(toolGuidance("bazi"));
    expect(descriptions.cast_liuyao).not.toContain("apply the Liuyao Skill");
    expect(descriptions.calculate_liuyao_chart).not.toContain("apply the Liuyao Skill");
    expect(descriptions.generate_personal_profile).not.toContain("matching Skill");
    for (const name of [
      "confirm_birth_details",
      "confirm_casting_details",
      "export_chart_widget",
      "export_ziwei_chart",
      "get_cross_method_overlap",
      "get_service_capabilities",
    ]) {
      expect(descriptions[name]).not.toContain(reportContractHint);
    }

    for (const tool of tools) {
      const contract = {
        name: tool.name,
        inputSchema: tool.inputSchema,
        annotations: tool.annotations,
        outputSchema: tool.outputSchema,
      };
      const hash = createHash("sha256").update(JSON.stringify(contract)).digest("hex");
      expect(hash, tool.name).toBe(unchangedContractHashes[tool.name as keyof typeof unchangedContractHashes]);
    }
  });
});
