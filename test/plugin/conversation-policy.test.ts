import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";

import expectedTools from "../../conformance/mcp/expected-tools.json";
import worker from "../../src/index.js";
import {
  INTERPRETATION_RULE,
  SERVER_INSTRUCTIONS,
  conversationPolicy,
  interpretationPolicy,
  nextStep,
  PROFILE_REUSE_RULE,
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
  calculate_bazi_temporal_profile: "d03a952262084a8c86956b0ecc05036c4d2c1fd9d281da3ffaffb8e66441da81",
  cast_liuyao: "ca6ea29a4b3fc17867c9bd71469b6fbde39bcd01784ae960beae868c80b0d790",
  export_ziwei_chart: "86debd07f078107c2667c4e14577ee50a2d14ae7122554a69721504c1b07532a",
  calculate_liuyao_chart: "f329afcb89835c5b18a96d7cbe44ebd563304a11121949d9fc9cd3074b492894",
  export_chart_widget: "34d8a9c0c9df3f9a0d3b30f391dd9bb54a76bd8305b6de8a4004c722a8434e02",
  // PR #46 adds required confirmationSummary to these two output schemas.
  // Removing that property and its required entry reproduces the previous pins exactly.
  confirm_birth_details: "3306237fb531df45a104426a76550d6ce91648a011097e6647b3a407c4fc50c8",
  confirm_casting_details: "02a2c9d67a6755a20e47b986b18d1fb0a8a149e6eb10dcffd6faf4562e3c263f",
  generate_personal_profile: "72247429c95948fd4ff75cbb3d7c01dbe64d568226574c5b929f522b2fc62302",
  // PR #46 clarifies these input descriptions to require structuredContent.canonicalResult.
  get_bazi_life_cycle_context: "9ed8d8c5a2310602331c858e19086c484e1350a6025dee8700b6f9e2d7b38a55",
  get_bazi_compatibility_context: "751f141af6c79d426961a279f01909548ea7f295053c9802c8ed71e9f60a7633",
  get_cross_method_overlap: "a11bf35416b1a84ed161e92518802f17d1155dae6fbc1df70b5180a016acd3cf",
  get_cross_method_evidence: "e1e871e7da13ac4a9349cf6a69fee031911a10c7ab70bb1e7db89796664f4c1a",
  get_service_capabilities: "6776b68da01c6178a80623aab803402065e8d055e494ba8c2d3927da0efa8761",
  // The single-source concordance value adds one enum member to attributionMatches[].concordance in this output schema.
  // Layers P1 adds optional attributionMatches[].attributionDetail to this output schema.
  // Domain framework Phase 1a adds optional readingContract.route and readingContract.commonDomain to the input,
  // and to the reading contract carried in this output schema.
  // Wave 2b adds the ninth commonDomain enum member inner_life_leisure to both (input and output reading contract).
  prepare_interpretation: "878976468782f7e4a3b8856721a75bb217644f45cb8734ab9a5e23aa27db2b0a",
  // Layers P1 adds the optional attributionDisplays field to this output schema; its concordance is narrowed to agree|single-source (spec 4.2).
  // Domain framework Phase 1a adds optional readingContract.route and readingContract.commonDomain to the input.
  // Wave 2b adds the ninth commonDomain enum member inner_life_leisure to that input.
  validate_interpretation_report: "dec83918f7c120ab6211ec603bbd4449d435237888614cff1af8d50c8f0bad61",
  calculate_ziwei_temporal_profile: "357a26ddff9fc1b1adb4435cd1788725c22ea43d7cfbe025f9c421a98d54b60b",
} as const;

describe("MCP conversation policy", () => {
  // Task 6 finding M-3: the phrase assertions below used to require the *stale* claims
  // ("limitations-only", "facts and explicit limitations only") that told the model all
  // interpretation was unavailable. Thirteen method cards are active (7 Liuyao, 1 Bazi, 5 Ziwei), so
  // those claims are false and were removed; the length bounds, the pipeline vocabulary, and every
  // safety prohibition stay exactly as they were, and the accurate posture is asserted in their
  // place.
  it("is bounded guidance for the active report-v2 pipeline", () => {
    expect(conversationPolicy.length).toBeLessThan(1_200);
    expect(reportContractHint).toBe("inner-lens.interpretation-report.v2");
    for (const phrase of [
      "facts only from tool structuredContent",
      "never invent or alter chart data",
      "prepare_interpretation",
      "registered prepare_interpretation",
      "validate_interpretation_report",
      "matching generated Skill",
      "report widget",
      "Do not interpret directly from overview",
      "current clock",
      "Do not diagnose",
      "professional advice",
      "high-stakes conclusions",
      "remedies",
      "guarantee outcomes",
      reportContractHint,
      "Reviewed interpretation is active",
      "rich temporal schemas stay unavailable",
      "keep every other boundary an explicit limitation",
    ]) {
      expect(conversationPolicy).toContain(phrase);
    }
    expect(conversationPolicy).not.toContain("not registered");
    expect(conversationPolicy).not.toMatch(/future|later validator|when .* released/i);
  });

  // The same instructions reach hosts that attach the report widget (ChatGPT) and hosts that do
  // not (Claude), so neither sentence may assume the widget is displayed.
  it("does not assume the report widget is displayed", () => {
    for (const [name, text] of [["conversationPolicy", conversationPolicy], ["INTERPRETATION_RULE", INTERPRETATION_RULE]] as const) {
      expect(text, name).toContain("report widget");
      expect(text, name).toMatch(/written answer/);
      expect(text, name).toMatch(/never claim(?:ing)? a widget is shown/i);
    }
    expect(SERVER_INSTRUCTIONS).toContain("validatedReport");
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

  it("returns deterministic, bounded, system-specific active pipeline guidance", () => {
    // Same M-3 correction: per-system guidance now states that system's real active posture
    // instead of asserting its result is limitations-only.
    for (const system of ["liuyao", "bazi", "ziwei"] as const) {
      const first = toolGuidance(system);
      expect(first).toBe(toolGuidance(system));
      expect(first.length).toBeLessThan(500);
      expect(first).toContain(system);
      expect(first).toContain("prepare_interpretation");
      expect(first).toContain("registered");
      expect(first).toContain("matching generated Skill");
      expect(first).toContain("validate_interpretation_report");
      expect(first).toContain("reviewed method cards are active at");
      expect(first).toContain("No forecast layer or rich temporal schema is available");
      expect(first).toContain(reportContractHint);
      expect(first).not.toMatch(/future|later validator|when .* released/i);
    }
  });

  it("routes the mixed profile through the active report-v2 pipeline", () => {
    expect(profileToolGuidance.length).toBeLessThan(500);
    expect(profileToolGuidance).toContain("request.system=bazi");
    expect(profileToolGuidance).toContain("prepare_interpretation");
    expect(profileToolGuidance).toContain("registered");
    expect(profileToolGuidance).toContain("matching generated Skill");
    expect(profileToolGuidance).toContain("validate_interpretation_report");
    expect(profileToolGuidance).toContain("Active reviewed natal cards");
    expect(profileToolGuidance).toContain("No forecast layer or rich temporal schema is available");
    expect(profileToolGuidance).not.toMatch(/future|later validator|when .* released/i);
    for (const sharedClause of [
      "structuredContent",
      reportContractHint,
    ]) {
      expect(profileToolGuidance.split(sharedClause)).toHaveLength(2);
    }
  });
  it("gives every system an explicit nextStep", () => {
    for (const system of ["liuyao", "bazi", "ziwei"] as const) {
      const step = nextStep(system);
      expect(step.length).toBeLessThan(600);
      expect(step).toContain(`interpret-${system}`);
      expect(step).toContain("prepare_interpretation");
      expect(step).toContain("canonicalResult");
      expect(step).toContain("validate_interpretation_report");
      expect(step).toContain("do not interpret from overview");
      expect(interpretationPolicy(system, "Test").firstResponse).toContain(step);
      expect(interpretationPolicy(system, "Test")).not.toHaveProperty("nextStep");
    }
    for (const system of ["bazi", "ziwei"] as const) {
      expect(nextStep(system)).toContain("generate_personal_profile");
      expect(nextStep(system)).toContain("confirm_birth_details");
    }
    expect(nextStep("liuyao")).toContain("cast_liuyao");
    expect(nextStep("liuyao")).toContain("calculate_liuyao_chart");
    expect(nextStep("liuyao")).toContain("confirm_casting_details");
    expect(nextStep("liuyao")).not.toContain("generate_personal_profile");
  });

  it("pins the reuse rule at the decision point", () => {
    expect(PROFILE_REUSE_RULE.length).toBeLessThan(400);
    for (const phrase of [
      "canonicalResult", "this conversation", "same subject", "same system",
      "confirm_birth_details", "generate_personal_profile", "missing, truncated",
      "any detail changed", "duplicate chart",
    ]) {
      expect(PROFILE_REUSE_RULE).toContain(phrase);
    }
    expect(PROFILE_REUSE_RULE).not.toMatch(/future|later validator|when .* released/i);
    for (const system of ["bazi", "ziwei"] as const) {
      expect(nextStep(system)).toContain("reuse its canonicalResult");
    }
  });

  it("tells the model how to present confirmation choices", () => {
    for (const phrase of ["Lựa chọn cần bạn xác nhận:", "radio-group", "date-picker", "Never pick an option for the user", "one turn", "already answered", "isLeapMonth and dayBoundaryConvention"]) {
      expect(SERVER_INSTRUCTIONS).toContain(phrase);
    }
  });

  it("names the three skills in the server instructions", () => {
    for (const skill of ["interpret-ziwei", "interpret-bazi", "interpret-liuyao"]) expect(SERVER_INSTRUCTIONS).toContain(skill);
    expect(SERVER_INSTRUCTIONS).toContain("list the installed skills");
    expect(conversationPolicy.length).toBeLessThan(1_200);
  });

  it("names the skill in per-system tool guidance", () => {
    for (const system of ["liuyao", "bazi", "ziwei"] as const) {
      expect(toolGuidance(system)).toContain(`interpret-${system}`);
      expect(toolGuidance(system)).toContain("matching generated Skill");
      expect(toolGuidance(system).length).toBeLessThan(500);
    }
    expect(profileToolGuidance.length).toBeLessThan(500);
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
    expect(message.result.instructions).toContain("complete the ordered method pack");
    expect(message.result.instructions).toContain("attempt 2 becomes facts-only");
    expect(message.result.instructions).toContain("Reviewed interpretation is active");
    expect(message.result.instructions).toContain("rich temporal schemas stay unavailable");
    expect(message.result.instructions).toContain("no calendar-dated forecast");
    expect(message.result.instructions).not.toMatch(/future|later validator|when .* released/i);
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
    expect(descriptions.cast_liuyao).toContain("matching generated Skill");
    expect(descriptions.calculate_liuyao_chart).toContain("matching generated Skill");
    expect(descriptions.generate_personal_profile).toContain("matching generated Skill");
    expect(descriptions.prepare_interpretation).toContain("matching generated Inner Lens Skill");
    expect(descriptions.validate_interpretation_report).toContain("generated Skills enforce at most one repair");
    for (const name of [
      "cast_liuyao",
      "calculate_liuyao_chart",
      "generate_personal_profile",
      "prepare_interpretation",
      "validate_interpretation_report",
    ]) {
      expect(descriptions[name]).not.toMatch(/future|later validator|when .* released/i);
    }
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
  it("names the three interpretation skills in the prepare_interpretation description", async () => {
    const message = await mcpRequest({ jsonrpc: "2.0", id: "policy-prepare", method: "tools/list", params: {} });
    const tool = (message.result.tools as Array<Record<string, any>>).find(({ name }) => name === "prepare_interpretation")!;
    for (const skill of ["interpret-ziwei", "interpret-bazi", "interpret-liuyao"]) expect(tool.description).toContain(skill);
  });

  it("returns nextStep inside a Liuyao result without breaking its output schema", async () => {
    const message = await mcpRequest({
      jsonrpc: "2.0", id: "policy-liuyao", method: "tools/call",
      params: { name: "calculate_liuyao_chart", arguments: { lines: [7, 8, 9, 7, 6, 8], question: "Có nên nhận lời mời làm việc mới không?", confirmedQuestion: true } },
    });
    expect(message.result.isError).toBeUndefined();
    expect(message.result.structuredContent.interpretationPolicy.firstResponse).toContain("cast_liuyao");
  });
});
