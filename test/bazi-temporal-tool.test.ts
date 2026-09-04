import { describe, expect, it } from "vitest";

import { BaziCalculator } from "../src/calculators/bazi-calculator.js";
import { calculationDigest } from "../src/interpretation/runtime/calculation-digest.js";
import { calculateBaziTemporalProfileTool } from "../src/tools/bazi-temporal.js";
import worker from "../src/index.js";

const fetchWorker = (request: Request) => worker.fetch(request, {} as never, {} as never);

async function listMcpTools(): Promise<Array<{ name: string; description: string; annotations?: Record<string, unknown> }>> {
  const response = await fetchWorker(new Request("https://inner-lens.test/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
  }));
  const body = await response.text();
  const rpcResponse = JSON.parse(body.replace("event: message\ndata: ", ""));
  return rpcResponse.result.tools;
}

const BIRTH = {
  birthDate: "2000-08-01",
  birthTime: "16:54",
  timezone: "Asia/Ho_Chi_Minh",
  gender: "M" as const,
};

async function canonicalBaziProfile() {
  return new BaziCalculator().calculate({ system: "bazi", birth: BIRTH });
}

describe("calculate_bazi_temporal_profile tool", () => {
  it("returns annual-only facts for a five-year range", async () => {
    const result = await calculateBaziTemporalProfileTool({
      baziProfile: await canonicalBaziProfile(),
      targetPeriod: { start: "2026", end: "2030", granularity: "annual" },
    });
    expect(result.structuredContent.schemaVersion).toBe("omds.bazi-temporal-profile.v1");
    expect(result.structuredContent.occurrences.some(({ layer }) => layer === "monthly")).toBe(false);
  });

  it("returns exact daily facts (natal through daily layers) for a daily target", async () => {
    const result = await calculateBaziTemporalProfileTool({
      baziProfile: await canonicalBaziProfile(),
      targetPeriod: { start: "2026-05-15", end: "2026-05-15", granularity: "daily" },
    });
    expect(result.isError).toBeUndefined();
    const layers = new Set(
      (result.structuredContent as { occurrences: Array<{ layer: string }> }).occurrences.map(({ layer }) => layer),
    );
    expect(layers).toEqual(new Set(["natal", "long-cycle", "annual", "monthly", "daily"]));
  });

  it("binds natalCalculationDigest to the exact supplied canonical natal profile", async () => {
    const natal = await canonicalBaziProfile();
    const result = await calculateBaziTemporalProfileTool({
      baziProfile: natal,
      targetPeriod: { start: "2026", end: "2026", granularity: "annual" },
    });
    const expectedDigest = await calculationDigest(natal);
    expect((result.structuredContent as { natalCalculationDigest: string }).natalCalculationDigest).toBe(expectedDigest);
  });

  it("exposes deterministic facts only -- never a favorability, force, or outcome label", async () => {
    const result = await calculateBaziTemporalProfileTool({
      baziProfile: await canonicalBaziProfile(),
      targetPeriod: { start: "2026-05-15", end: "2026-05-15", granularity: "daily" },
    });
    const serialized = JSON.stringify(result.structuredContent);
    expect(serialized).not.toMatch(/favorable|adverse|guarantee|force\b|wealth|profession|diagnos/i);
  });

  it("rejects a target whose granularity does not match its stated precision", async () => {
    const result = await calculateBaziTemporalProfileTool({
      baziProfile: await canonicalBaziProfile(),
      targetPeriod: { start: "2026-01", end: "2026-05", granularity: "annual" },
    });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text.length).toBeGreaterThan(0);
  });

  it("accepts a 20-year annual span (the maximum allowed for a single request)", async () => {
    const result = await calculateBaziTemporalProfileTool({
      baziProfile: await canonicalBaziProfile(),
      targetPeriod: { start: "2010", end: "2029", granularity: "annual" },
    });
    expect(result.isError).toBeUndefined();
    // Li-Chun-anchored annual windows don't align with calendar-year boundaries, so a 20
    // calendar-year span can carry one extra edge window (mirrors the `>=` pattern
    // `temporal-calculator.test.ts` already uses for a 5-year span) -- the point of this test is
    // that a reasonable span is accepted at all, not the exact edge-window count.
    const annualCount = (result.structuredContent as { occurrences: Array<{ layer: string }> })
      .occurrences.filter(({ layer }) => layer === "annual").length;
    expect(annualCount).toBeGreaterThanOrEqual(20);
  });

  it("rejects an oversized annual span with a specific, non-generic error rather than hanging or attempting the calculation", async () => {
    // Pathological unbounded spans like {start: "1000", end: "9999"} must be rejected before
    // `calculateBaziTemporalProfile` ever runs -- otherwise `collectWindows`'s 4000-window cap
    // alone allows ~1e10 window combinations, and `deriveTemporalRelations` is cubic in the
    // resulting occurrence count.
    const result = await calculateBaziTemporalProfileTool({
      baziProfile: await canonicalBaziProfile(),
      targetPeriod: { start: "1000", end: "9999", granularity: "annual" },
    });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toMatch(
      /annual target period spans 9000 years, exceeding the 20-year maximum for a single request/,
    );

    const justOverLimit = await calculateBaziTemporalProfileTool({
      baziProfile: await canonicalBaziProfile(),
      targetPeriod: { start: "2010", end: "2030", granularity: "annual" },
    });
    expect(justOverLimit.isError).toBe(true);
    expect(justOverLimit.content[0]!.text).toMatch(
      /annual target period spans 21 years, exceeding the 20-year maximum for a single request/,
    );
  });

  it("rejects a casting-moment target period (Liuyao-only granularity)", async () => {
    const result = await calculateBaziTemporalProfileTool({
      baziProfile: await canonicalBaziProfile(),
      targetPeriod: { start: "2026-09-01T10:00:00", end: "2026-09-01T10:00:00", granularity: "casting-moment" },
    });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toMatch(/casting-moment/i);
  });

  it("rejects a Bazi profile calculated without a confirmed timezone (no exact birth instant)", async () => {
    const natalWithoutTimezone = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
    });
    const result = await calculateBaziTemporalProfileTool({
      baziProfile: natalWithoutTimezone,
      targetPeriod: { start: "2026", end: "2026", granularity: "annual" },
    });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toMatch(/confirmed birth-time instant|timezone/i);
  });

  it("rejects a non-Bazi (Ziwei) canonical profile as baziProfile", async () => {
    const result = await calculateBaziTemporalProfileTool({
      baziProfile: { system: "ziwei", schemaVersion: "omds.ziwei-profile.v1" },
      targetPeriod: { start: "2026", end: "2026", granularity: "annual" },
    });
    expect(result.isError).toBe(true);
  });

  it("rejects malformed input before touching the calculator", async () => {
    const missingTarget = await calculateBaziTemporalProfileTool({ baziProfile: await canonicalBaziProfile() });
    expect(missingTarget.isError).toBe(true);
    const missingProfile = await calculateBaziTemporalProfileTool({ targetPeriod: { start: "2026", end: "2026", granularity: "annual" } });
    expect(missingProfile.isError).toBe(true);
  });

  it("never leaks a raw stack trace or internal exception detail in an error result", async () => {
    const result = await calculateBaziTemporalProfileTool({
      baziProfile: { system: "bazi", schemaVersion: "omds.bazi-profile.v1" },
      targetPeriod: { start: "2026", end: "2026", granularity: "annual" },
    });
    expect(result.isError).toBe(true);
    const text = result.content[0]!.text;
    expect(text).not.toMatch(/\n\s*at [A-Za-z]/);
    expect(text).not.toContain(".ts:");
    expect(text).not.toContain("node_modules");
  });

  it("is deterministic and mutation-isolated across repeat calls", async () => {
    const natal = await canonicalBaziProfile();
    const targetPeriod = { start: "2026", end: "2026", granularity: "annual" as const };
    const first = await calculateBaziTemporalProfileTool({ baziProfile: natal, targetPeriod });
    const expected = structuredClone(first.structuredContent);
    (first.structuredContent as { system: string }).system = "mutated";

    const second = await calculateBaziTemporalProfileTool({ baziProfile: natal, targetPeriod });
    expect(second.structuredContent).toEqual(expected);
    expect(second.structuredContent).not.toBe(first.structuredContent);
  });
});

describe("calculate_bazi_temporal_profile MCP registration", () => {
  it("registers with read-only annotations and keeps get_bazi_life_cycle_context callable but marked deprecated", async () => {
    const tools = await listMcpTools();
    const byName = Object.fromEntries(tools.map((tool) => [tool.name, tool]));

    const temporalTool = byName.calculate_bazi_temporal_profile;
    expect(temporalTool).toBeDefined();
    expect(temporalTool!.annotations).toMatchObject({
      readOnlyHint: true,
      openWorldHint: false,
      destructiveHint: false,
    });

    const lifeCycleTool = byName.get_bazi_life_cycle_context;
    expect(lifeCycleTool).toBeDefined();
    expect(lifeCycleTool!.description).toMatch(/deprecated/i);
    expect(lifeCycleTool!.description).toContain("calculate_bazi_temporal_profile");
  });

  it("still calculates through get_bazi_life_cycle_context despite the deprecation notice (backward compatible)", async () => {
    const response = await fetchWorker(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: {
          name: "get_bazi_life_cycle_context",
          arguments: { baziProfile: await canonicalBaziProfile(), year: 2026 },
        },
      }),
    }));
    const body = await response.text();
    const rpcResponse = JSON.parse(body.replace("event: message\ndata: ", ""));
    expect(rpcResponse.result.isError).toBeUndefined();
    expect(rpcResponse.result.structuredContent.requestedYear).toBe(2026);
  });
});
