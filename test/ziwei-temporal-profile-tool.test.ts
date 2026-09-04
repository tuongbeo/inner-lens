import { describe, expect, it } from "vitest";

import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";
import { calculateZiweiTemporalProfile } from "../src/calculators/ziwei/temporal-calculator.js";
import { calculationDigest } from "../src/interpretation/runtime/calculation-digest.js";
import { calculateZiweiTemporalProfileTool } from "../src/tools/ziwei-temporal-profile.js";
import { resolveBirthCivilDateTime } from "../src/time/birth-civil-time.js";
import { correctedInstant, normalizeSolarTime } from "../src/time/solar-time-normalizer.js";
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

/** The plan's 1991 acceptance chart -- also `test/ziwei/temporal-calculator.test.ts` and
 *  `test/ziwei/long-cycle.test.ts`'s shared fixture (five-element bureau 5; forward for the male
 *  chart, backward for the female one). */
const MALE_BIRTH = {
  birthDate: "1991-02-01",
  birthTime: "19:45",
  timezone: "Asia/Ho_Chi_Minh",
  gender: "M" as const,
};
const FEMALE_BIRTH = { ...MALE_BIRTH, gender: "F" as const };

async function canonicalZiweiProfile(birth: typeof MALE_BIRTH = MALE_BIRTH) {
  return new ZiweiCalculator().calculate({ system: "ziwei", birth });
}

async function directBirthInstant(birth: typeof MALE_BIRTH): Promise<string> {
  const civil = resolveBirthCivilDateTime(birth);
  const audit = normalizeSolarTime({ civilDateTime: civil, timezone: birth.timezone, timeBasis: "civil" });
  return correctedInstant(audit, birth.timezone);
}

describe("calculate_ziwei_temporal_profile tool", () => {
  it("returns canonical Ziwei annual facts for an explicit year", async () => {
    const result = await calculateZiweiTemporalProfileTool({
      ziweiProfile: await canonicalZiweiProfile(),
      targetPeriod: { start: "2026", end: "2026", granularity: "annual" },
    });
    expect(result.isError).toBeUndefined();
    expect(result.structuredContent.schemaVersion).toBe("omds.ziwei-temporal-profile.v1");
    expect(result.structuredContent.target).toMatchObject({ start: "2026", end: "2026", granularity: "annual" });
  });

  it("returns exact daily facts (natal through daily layers) for a daily target", async () => {
    const result = await calculateZiweiTemporalProfileTool({
      ziweiProfile: await canonicalZiweiProfile(),
      targetPeriod: { start: "2026-05-15", end: "2026-05-15", granularity: "daily" },
    });
    expect(result.isError).toBeUndefined();
    const layers = new Set(
      (result.structuredContent as { occurrences: Array<{ layer: string }> }).occurrences.map(({ layer }) => layer),
    );
    expect(layers).toEqual(new Set(["natal", "long-cycle", "daily"]));
  });

  it("rejects a target inferred from the server clock (targetPeriod is required)", async () => {
    const result = await calculateZiweiTemporalProfileTool({ ziweiProfile: await canonicalZiweiProfile() });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text.length).toBeGreaterThan(0);
  });

  it("binds natalCalculationDigest to the exact supplied canonical natal profile", async () => {
    const natal = await canonicalZiweiProfile();
    const result = await calculateZiweiTemporalProfileTool({
      ziweiProfile: natal,
      targetPeriod: { start: "2026", end: "2026", granularity: "annual" },
    });
    const expectedDigest = await calculationDigest(natal);
    expect((result.structuredContent as { natalCalculationDigest: string }).natalCalculationDigest).toBe(expectedDigest);
  });

  it("exposes deterministic facts only -- never a favorability, force, or outcome label", async () => {
    const result = await calculateZiweiTemporalProfileTool({
      ziweiProfile: await canonicalZiweiProfile(),
      targetPeriod: { start: "2026-05-15", end: "2026-05-15", granularity: "daily" },
    });
    // "wealth"/"career" are excluded: both are real canonical Ziwei palace names
    // (`ziwei.palace.wealth`, `ziwei.palace.career`), not interpretive claims.
    const serialized = JSON.stringify(result.structuredContent);
    expect(serialized).not.toMatch(/favorable|adverse|guarantee|force\b|profession|diagnos/i);
  });

  it.each([
    ["long-cycle" as const, "2026"],
    ["casting-moment" as const, "2026-09-01T10:00:00"],
  ])("rejects a %s target granularity (only annual/monthly/daily are accepted)", async (granularity, value) => {
    const result = await calculateZiweiTemporalProfileTool({
      ziweiProfile: await canonicalZiweiProfile(),
      targetPeriod: { start: value, end: value, granularity },
    });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toMatch(/annual, monthly, or daily/i);
  });

  it("rejects a multi-instant annual range (this tool resolves exactly one target instant)", async () => {
    const result = await calculateZiweiTemporalProfileTool({
      ziweiProfile: await canonicalZiweiProfile(),
      targetPeriod: { start: "2020", end: "2026", granularity: "annual" },
    });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toMatch(/exactly one target instant/i);
  });

  it("rejects a target whose granularity does not match its stated precision", async () => {
    const result = await calculateZiweiTemporalProfileTool({
      ziweiProfile: await canonicalZiweiProfile(),
      targetPeriod: { start: "2026-01", end: "2026-01", granularity: "annual" },
    });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text.length).toBeGreaterThan(0);
  });

  it("rejects a Ziwei profile calculated without a confirmed timezone (no exact birth instant)", async () => {
    const natalWithoutTimezone = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
    });
    const result = await calculateZiweiTemporalProfileTool({
      ziweiProfile: natalWithoutTimezone,
      targetPeriod: { start: "2026", end: "2026", granularity: "annual" },
    });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toMatch(/confirmed birth-time instant|timezone/i);
  });

  it("rejects a non-Ziwei (Bazi) canonical profile as ziweiProfile", async () => {
    const result = await calculateZiweiTemporalProfileTool({
      ziweiProfile: { system: "bazi", schemaVersion: "omds.bazi-profile.v1" },
      targetPeriod: { start: "2026", end: "2026", granularity: "annual" },
    });
    expect(result.isError).toBe(true);
  });

  it("rejects malformed input before touching the calculator", async () => {
    const missingTarget = await calculateZiweiTemporalProfileTool({ ziweiProfile: await canonicalZiweiProfile() });
    expect(missingTarget.isError).toBe(true);
    const missingProfile = await calculateZiweiTemporalProfileTool({ targetPeriod: { start: "2026", end: "2026", granularity: "annual" } });
    expect(missingProfile.isError).toBe(true);
  });

  it("never leaks a raw stack trace or internal exception detail in an error result", async () => {
    const result = await calculateZiweiTemporalProfileTool({
      ziweiProfile: { system: "ziwei", schemaVersion: "omds.ziwei-profile.v1" },
      targetPeriod: { start: "2026", end: "2026", granularity: "annual" },
    });
    expect(result.isError).toBe(true);
    const text = result.content[0]!.text;
    expect(text).not.toMatch(/\n\s*at [A-Za-z]/);
    expect(text).not.toContain(".ts:");
    expect(text).not.toContain("node_modules");
  });

  it("is deterministic and mutation-isolated across repeat calls", async () => {
    const natal = await canonicalZiweiProfile();
    const targetPeriod = { start: "2026", end: "2026", granularity: "annual" as const };
    const first = await calculateZiweiTemporalProfileTool({ ziweiProfile: natal, targetPeriod });
    const expected = structuredClone(first.structuredContent);
    (first.structuredContent as { system: string }).system = "mutated";

    const second = await calculateZiweiTemporalProfileTool({ ziweiProfile: natal, targetPeriod });
    expect(second.structuredContent).toEqual(expected);
    expect(second.structuredContent).not.toBe(first.structuredContent);
  });

  describe("deriving five-element bureau and long-cycle direction from the natal profile", () => {
    it.each([
      ["male (yang year -> forward)", MALE_BIRTH, "forward" as const],
      ["female (yang year -> backward)", FEMALE_BIRTH, "backward" as const],
    ])("matches calculateZiweiTemporalProfile called with the explicit oracle-approved bureau/direction (%s)", async (_label, birth, expectedDirection) => {
      const natal = await canonicalZiweiProfile(birth);
      const target = { start: "2026", end: "2026", granularity: "annual" as const };

      const toolResult = await calculateZiweiTemporalProfileTool({ ziweiProfile: natal, targetPeriod: target });
      expect(toolResult.isError).toBeUndefined();

      const expected = await calculateZiweiTemporalProfile({
        natal,
        birthInstant: await directBirthInstant(birth),
        gender: birth.gender,
        timezone: birth.timezone,
        dayBoundaryConvention: "civil-midnight",
        timeBasis: "civil",
        fiveElementBureau: 5,
        longCycleDirection: expectedDirection,
        target,
      });

      expect(toolResult.structuredContent).toEqual(expected);
    });
  });
});

describe("calculate_ziwei_temporal_profile MCP registration", () => {
  it("registers with read-only, closed-world, non-destructive annotations", async () => {
    const tools = await listMcpTools();
    const byName = Object.fromEntries(tools.map((tool) => [tool.name, tool]));

    const temporalTool = byName.calculate_ziwei_temporal_profile;
    expect(temporalTool).toBeDefined();
    expect(temporalTool!.annotations).toMatchObject({
      readOnlyHint: true,
      openWorldHint: false,
      destructiveHint: false,
    });
    expect(temporalTool!.description).toContain("exact canonical Ziwei profile");
    expect(temporalTool!.description).toContain("prepare_interpretation");
    expect(temporalTool!.description).not.toContain("rawProfile");
  });
});
