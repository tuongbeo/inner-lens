import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";

import worker from "../../src/index.js";
import {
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

const baseDescriptions = {
  cast_liuyao:
    "Cast a new six-line Liuyao chart for a supplied reflection question using three unbiased virtual coins per line. Returns chart structure, not a prediction or guarantee.",
  calculate_liuyao_chart:
    "Convert six supplied coin-method line values into primary and changed Liuyao hexagram structure. It does not interpret, predict, or guarantee outcomes.",
  export_chart_widget:
    "Export supplied Inner Lens chart data as a portable, script-free SVG widget. No chart data is stored.",
  generate_personal_profile:
    "Calculate a Bazi or Ziwei profile from supplied birth details. Returns source data for reflective interpretation; it does not predict or guarantee outcomes.",
  get_bazi_life_cycle_context:
    "Get structured Bazi annual and active-decade context for reflective discussion. It does not predict or guarantee outcomes.",
  get_bazi_compatibility_context:
    "Compare the day and month branch structures of two Bazi profiles for reflection. It does not rate, predict, or determine a relationship.",
  get_service_capabilities:
    "Return the currently available Inner Lens capabilities and MVP boundaries.",
} as const;

const unchangedContractHashes = {
  cast_liuyao: "eb8640c7d4c6e544e4396cfa704166aa04c049e19a267e86596550692d7ae3c7",
  calculate_liuyao_chart: "2f09acdb68830ef10caedb375288f8979d83e9156882578124ce1fb072485ff7",
  export_chart_widget: "f3ac0063579c0494be6eed270220bb3f379864587ec3a59c89280eb8fa474383",
  generate_personal_profile: "4a677fbff7622ac9babe990b6ad045f7fb14c268f2aa5cd76f8f510a264e1cfc",
  get_bazi_life_cycle_context: "2c3ac39d665d9cbce640eeea1c4b1125089ea7e6cd36ffb61bedab829303a5aa",
  get_bazi_compatibility_context: "2e70c1e7ce533888e75a92fc5f989bb71a268b0a879624b31e6bedb619a8a281",
  get_service_capabilities: "040873c88f52eb4bf7305937d0067f32197069bc3da1c4b431304606a04d56f9",
} as const;

describe("MCP conversation policy", () => {
  it("is bounded guidance with the complete evidence, report, and safety contract", () => {
    expect(conversationPolicy.length).toBeLessThan(1_200);
    expect(reportContractHint).toBe("inner-lens.interpretation-report.v1");
    for (const phrase of [
      "facts only from tool structuredContent",
      "never invent or alter chart data",
      "Use the matching Inner Lens Skill",
      "Declare the selected school",
      "exact fact paths and method-card IDs",
      "supporting and counter-evidence",
      "qualitative support labels, never probabilities or scores",
      "symbolic, bounded window, not a guaranteed event",
      "Do not diagnose",
      "professional advice",
      "high-stakes conclusions",
      "remedies",
      "guarantee outcomes",
      reportContractHint,
      "unavailable or conflicting evidence",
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

  it("returns deterministic, bounded, system-specific Skill pointers", () => {
    for (const system of ["liuyao", "bazi", "ziwei"] as const) {
      const first = toolGuidance(system);
      expect(first).toBe(toolGuidance(system));
      expect(first.length).toBeLessThan(500);
      expect(first).toContain(system);
      expect(first).toContain(`interpret-${system}`);
      expect(first).toContain(reportContractHint);
    }
    expect(() => toolGuidance("qimen" as never)).toThrow("Unsupported Inner Lens system: qimen");
  });

  it("routes the mixed profile once by request system and states shared obligations once", () => {
    expect(profileToolGuidance.length).toBeLessThan(500);
    expect(profileToolGuidance).toContain("request.system=bazi -> interpret-bazi");
    expect(profileToolGuidance).toContain("request.system=ziwei -> interpret-ziwei");
    for (const sharedClause of [
      "structuredContent",
      "selected school",
      "fact paths",
      "method-card IDs",
      "counter-evidence",
      reportContractHint,
    ]) {
      expect(profileToolGuidance.split(sharedClause)).toHaveLength(2);
    }
  });
});

describe("MCP policy wiring", () => {
  it("returns the exact conversation policy from initialize", async () => {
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
    expect(message.result.instructions).toBe(conversationPolicy);
  });

  it("changes only intended descriptions and preserves every public tool contract", async () => {
    const message = await mcpRequest({ jsonrpc: "2.0", id: "policy-list", method: "tools/list", params: {} });
    const tools = message.result.tools as Array<Record<string, any>>;
    expect(tools.map(({ name }) => name)).toEqual(Object.keys(baseDescriptions));

    const descriptions = Object.fromEntries(tools.map(({ name, description }) => [name, description]));
    expect(descriptions).toEqual({
      cast_liuyao: `${baseDescriptions.cast_liuyao} ${toolGuidance("liuyao")}`,
      calculate_liuyao_chart: `${baseDescriptions.calculate_liuyao_chart} ${toolGuidance("liuyao")}`,
      export_chart_widget: baseDescriptions.export_chart_widget,
      generate_personal_profile:
        `${baseDescriptions.generate_personal_profile} ${profileToolGuidance}`,
      get_bazi_life_cycle_context:
        `${baseDescriptions.get_bazi_life_cycle_context} ${toolGuidance("bazi")}`,
      get_bazi_compatibility_context:
        `${baseDescriptions.get_bazi_compatibility_context} ${toolGuidance("bazi")}`,
      get_service_capabilities: baseDescriptions.get_service_capabilities,
    });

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
