import { describe, expect, it } from "vitest";

import type { CalculatorPort } from "../src/core/contracts.js";
import { InsightService } from "../src/core/insight-service.js";
import { encodeConfirmationToken, type BirthConfirmationPayload } from "../src/time/confirmation-token.js";
import { CANONICAL_DUPLICATE_FIELDS, generateProfile } from "../src/tools/profile.js";
import { exportZiweiChart } from "../src/tools/ziwei-chart.js";
import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";
import { BaziCalculator } from "../src/calculators/bazi-calculator.js";

const calculator: CalculatorPort = new BaziCalculator();

function tokenFor(payload: BirthConfirmationPayload, issuedAt = Date.now()): string {
  return encodeConfirmationToken(payload, issuedAt);
}

const basePayload: BirthConfirmationPayload = {
  kind: "birth", system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", calendar: "gregorian",
  isLeapMonth: false, gender: "M", timezone: "Asia/Ho_Chi_Minh", longitude: undefined,
  timeBasis: "civil", dayBoundaryConvention: "civil-midnight", repeatedTimeDisambiguation: undefined,
  place: undefined, subjectName: undefined,
};

describe("generateProfile", () => {
  it("rejects a missing confirmationToken before calculation", async () => {
    const result = await generateProfile(new InsightService(calculator), {
      system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", timezone: "Asia/Ho_Chi_Minh", gender: "M",
      confirmationToken: "",
    } as unknown as Parameters<typeof generateProfile>[1]);
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("Confirmation invalid");
  });

  it("rejects a confirmationToken whose fields no longer match the current call", async () => {
    const token = tokenFor(basePayload);
    const result = await generateProfile(new InsightService(calculator), {
      system: "bazi", birthDate: "1990-01-01", birthTime: "09:00", timezone: "Asia/Ho_Chi_Minh", gender: "M",
      confirmationToken: token,
    });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("mismatched:birthTime");
  });

  it("passes explicit birth details to the calculator boundary when the token matches", async () => {
    const payload: BirthConfirmationPayload = {
      ...basePayload, subjectName: "Nguyen Van A",
    };
    const result = await generateProfile(new InsightService(calculator), {
      system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", timezone: "Asia/Ho_Chi_Minh", gender: "M",
      subjectName: "Nguyen Van A", confirmationToken: tokenFor(payload),
    });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toMatchObject({
      system: "bazi", schemaVersion: "omds.bazi-profile.v1",
      interpretationPolicy: { subject: "Nguyen Van A", contextScope: "current-conversation-only" },
    });
    expect(result.structuredContent).not.toHaveProperty("rawProfile");
  });

  it("passes explicit apparent-solar choices to CalculatorPort", async () => {
    let captured: unknown;
    const capturing: CalculatorPort = {
      async calculate(request) {
        captured = request;
        return new ZiweiCalculator().calculate(request);
      },
    };
    const payload: BirthConfirmationPayload = {
      kind: "birth", system: "ziwei", birthDate: "2026-11-03", birthTime: "23:45", calendar: "gregorian",
      isLeapMonth: false, gender: "F", timezone: "Asia/Ho_Chi_Minh", longitude: 105.8342,
      timeBasis: "apparent-solar", dayBoundaryConvention: "zi-hour-start", repeatedTimeDisambiguation: undefined,
      place: undefined, subjectName: undefined,
    };
    await generateProfile(new InsightService(capturing), {
      system: "ziwei", birthDate: "2026-11-03", birthTime: "23:45", timezone: "Asia/Ho_Chi_Minh",
      longitude: 105.8342, timeBasis: "apparent-solar", dayBoundaryConvention: "zi-hour-start", gender: "F",
      confirmationToken: tokenFor(payload),
    });
    expect(captured).toMatchObject({
      birth: { timeBasis: "apparent-solar", dayBoundaryConvention: "zi-hour-start", repeatedTimeDisambiguation: undefined },
    });
  });

  it("defaults to apparent-solar when timeBasis is omitted and a longitude is available", async () => {
    let captured: unknown;
    const capturing: CalculatorPort = {
      async calculate(request) {
        captured = request;
        return new BaziCalculator().calculate(request);
      },
    };
    const payload: BirthConfirmationPayload = {
      kind: "birth", system: "bazi", birthDate: "1991-02-01", birthTime: "19:45", calendar: "gregorian",
      isLeapMonth: false, gender: "M", timezone: "Asia/Ho_Chi_Minh", longitude: 105.8542,
      timeBasis: "apparent-solar", dayBoundaryConvention: "civil-midnight", repeatedTimeDisambiguation: undefined,
      place: "Hà Nội", subjectName: undefined,
    };
    const result = await generateProfile(new InsightService(capturing), {
      system: "bazi", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh",
      longitude: 105.8542, place: "Hà Nội", gender: "M", confirmationToken: tokenFor(payload),
    });
    expect(result.isError).toBeUndefined();
    expect(captured).toMatchObject({ birth: { timeBasis: "apparent-solar", dayBoundaryConvention: "civil-midnight" } });
  });

  it("rejects apparent solar time without longitude", async () => {
    const payload: BirthConfirmationPayload = {
      ...basePayload, timeBasis: "apparent-solar", longitude: undefined,
    };
    const result = await generateProfile(new InsightService(calculator), {
      system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", timezone: "Asia/Ho_Chi_Minh",
      timeBasis: "apparent-solar", dayBoundaryConvention: "civil-midnight", gender: "M",
      confirmationToken: tokenFor(payload),
    });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("longitude is required for apparent-solar");
  });

  it("attaches an evidence-addressable overview to Ziwei output", async () => {
    const payload: BirthConfirmationPayload = {
      kind: "birth", system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", calendar: "gregorian",
      isLeapMonth: false, gender: "M", timezone: "Asia/Ho_Chi_Minh", longitude: undefined,
      timeBasis: "civil", dayBoundaryConvention: "civil-midnight", repeatedTimeDisambiguation: undefined,
      place: undefined, subjectName: "Nguyễn Văn A",
    };
    const result = await generateProfile(new InsightService(new ZiweiCalculator()), {
      system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh",
      gender: "M", subjectName: "Nguyễn Văn A", confirmationToken: tokenFor(payload),
    });
    expect(result.structuredContent).toMatchObject({
      overview: {
        subjectLabel: "Nguyễn Văn A", contextScope: "current-conversation-only",
        requiredDomains: ["life", "career", "wealth", "relationship", "health"],
      },
    });
    expect((result.structuredContent as { overview: Record<string, unknown> }).overview).not.toHaveProperty("requiredActionCount");
  });

  it("attaches a translated, grid-positioned view model to Ziwei output for immediate widget rendering", async () => {
    const payload: BirthConfirmationPayload = {
      kind: "birth", system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", calendar: "gregorian",
      isLeapMonth: false, gender: "M", timezone: "Asia/Ho_Chi_Minh", longitude: undefined,
      timeBasis: "civil", dayBoundaryConvention: "civil-midnight", repeatedTimeDisambiguation: undefined,
      place: undefined, subjectName: "Nguyễn Văn A",
    };
    const result = await generateProfile(new InsightService(new ZiweiCalculator()), {
      system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh",
      gender: "M", subjectName: "Nguyễn Văn A", confirmationToken: tokenFor(payload),
    });
    expect(result.structuredContent).toMatchObject({ viewModel: { kind: "ziwei-view-model", subject: { label: "Nguyễn Văn A" } } });
    expect((result.structuredContent as { viewModel: { palaces: unknown[] } }).viewModel.palaces).toHaveLength(12);
  });

  it("fails closed when the calculator does not return a canonical profile", async () => {
    const brokenCalculator: CalculatorPort = {
      async calculate(request) {
        return { system: request.system, rawProfile: { not: "a valid ziwei profile" }, assumptions: [] };
      },
    };
    const payload: BirthConfirmationPayload = {
      kind: "birth", system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", calendar: "gregorian",
      isLeapMonth: false, gender: "M", timezone: "Asia/Ho_Chi_Minh", longitude: undefined,
      timeBasis: "civil", dayBoundaryConvention: "civil-midnight", repeatedTimeDisambiguation: undefined,
      place: undefined, subjectName: undefined,
    };
    const result = await generateProfile(new InsightService(brokenCalculator), {
      system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh",
      gender: "M", confirmationToken: tokenFor(payload),
    });
    expect(result.isError).toBe(true);
    expect(result).not.toHaveProperty("structuredContent");
  });

  it("attaches an evidence-addressable overview to Bazi output too", async () => {
    const payload: BirthConfirmationPayload = {
      kind: "birth", system: "bazi", birthDate: "2000-08-01", birthTime: "16:54", calendar: "gregorian",
      isLeapMonth: false, gender: "M", timezone: "Asia/Shanghai", longitude: undefined,
      timeBasis: "civil", dayBoundaryConvention: "civil-midnight", repeatedTimeDisambiguation: undefined,
      place: undefined, subjectName: "Nguyễn An",
    };
    const result = await generateProfile(new InsightService(new BaziCalculator()), {
      system: "bazi", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai",
      gender: "M", subjectName: "Nguyễn An", confirmationToken: tokenFor(payload),
    });
    expect(result.structuredContent).toMatchObject({
      overview: {
        subjectLabel: "Nguyễn An", contextScope: "current-conversation-only",
        requiredDomains: ["character", "career", "wealth", "relationship", "wellbeing"],
      },
    });
    expect((result.structuredContent as { overview: Record<string, unknown> }).overview).not.toHaveProperty("requiredActionCount");
  });

  it("marks inputConfidence A for a fully resolved profile with no boundary sensitivity", async () => {
    const payload: BirthConfirmationPayload = { ...basePayload, subjectName: "Nguyễn An" };
    const result = await generateProfile(new InsightService(new BaziCalculator()), {
      system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", timezone: "Asia/Ho_Chi_Minh", gender: "M",
      subjectName: "Nguyễn An", confirmationToken: tokenFor(payload),
    });
    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toMatchObject({ inputConfidence: "A" });
  });

  it("marks inputConfidence C when a birthplace is supplied but no longitude resolves for it", async () => {
    const payload: BirthConfirmationPayload = {
      ...basePayload, subjectName: "Nguyễn An", place: "Một nơi không có trong bảng tra",
    };
    const result = await generateProfile(new InsightService(new BaziCalculator()), {
      system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", timezone: "Asia/Ho_Chi_Minh", gender: "M",
      subjectName: "Nguyễn An", place: "Một nơi không có trong bảng tra", confirmationToken: tokenFor(payload),
    });
    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toMatchObject({ inputConfidence: "C" });
  });

  it("marks inputConfidence B for a profile with material boundary sensitivity", async () => {
    const payload: BirthConfirmationPayload = {
      ...basePayload, subjectName: "Nguyễn An", calendar: "lunar", birthDate: "2026-09-25", birthTime: "23:45",
      gender: "F", longitude: 105.8342, timeBasis: "apparent-solar",
    };
    const result = await generateProfile(new InsightService(new BaziCalculator()), {
      system: "bazi", birthDate: "2026-09-25", birthTime: "23:45", timezone: "Asia/Ho_Chi_Minh", gender: "F",
      calendar: "lunar", longitude: 105.8342, timeBasis: "apparent-solar",
      subjectName: "Nguyễn An", confirmationToken: tokenFor(payload),
    });
    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toMatchObject({ inputConfidence: "B" });
  });
});

describe("generateProfile _meta.chartPresentation", () => {
  it("adds _meta.chartPresentation for Bazi without leaking it into structuredContent or content", async () => {
    const payload: BirthConfirmationPayload = { ...basePayload, subjectName: "Nguyễn An" };
    const result = await generateProfile(new InsightService(new BaziCalculator()), {
      system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", timezone: "Asia/Ho_Chi_Minh", gender: "M",
      subjectName: "Nguyễn An", confirmationToken: tokenFor(payload),
    }) as { _meta?: { chartPresentation?: { system: string } }; structuredContent?: unknown; content: Array<{ text: string }> };
    expect(result._meta?.chartPresentation?.system).toBe("bazi");
    expect(JSON.stringify(result.structuredContent)).not.toContain("chartPresentation");
    expect(result.content[0]!.text).not.toContain("chartPresentation");
  });

  it("adds no _meta for Ziwei in Phase 1", async () => {
    const payload: BirthConfirmationPayload = {
      kind: "birth", system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", calendar: "gregorian",
      isLeapMonth: false, gender: "M", timezone: "Asia/Ho_Chi_Minh", longitude: undefined,
      timeBasis: "civil", dayBoundaryConvention: "civil-midnight", repeatedTimeDisambiguation: undefined,
      place: undefined, subjectName: "Nguyễn Văn A",
    };
    const result = await generateProfile(new InsightService(new ZiweiCalculator()), {
      system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh",
      gender: "M", subjectName: "Nguyễn Văn A", confirmationToken: tokenFor(payload),
    });
    expect(result.isError).toBeUndefined();
    expect(result).not.toHaveProperty("_meta");
  });
});

describe("generateProfile payload deduplication", () => {
  const ziweiPayload: BirthConfirmationPayload = {
    kind: "birth", system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", calendar: "gregorian",
    isLeapMonth: false, gender: "M", timezone: "Asia/Ho_Chi_Minh", longitude: undefined,
    timeBasis: "civil", dayBoundaryConvention: "civil-midnight", repeatedTimeDisambiguation: undefined,
    place: undefined, subjectName: "Nguyễn Văn A",
  };
  const baziPayload: BirthConfirmationPayload = { ...ziweiPayload, system: "bazi" };

  async function profileFor(system: "ziwei" | "bazi") {
    const payload = system === "ziwei" ? ziweiPayload : baziPayload;
    const service = new InsightService(system === "ziwei" ? new ZiweiCalculator() : new BaziCalculator());
    const result = await generateProfile(service, {
      system, birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh",
      gender: "M", subjectName: "Nguyễn Văn A", confirmationToken: tokenFor(payload),
    });
    expect(result.isError).toBeUndefined();
    return result.structuredContent as Record<string, any>;
  }

  it.each(["ziwei", "bazi"] as const)("does not repeat canonical fields at the top level for %s", async (system) => {
    const content = await profileFor(system);
    for (const field of CANONICAL_DUPLICATE_FIELDS) expect(content).not.toHaveProperty(field);
    for (const kept of ["system", "schemaVersion", "schoolProfileId", "assumptions", "provenance", "display", "canonicalResult", "interpretationPolicy", "inputConfidence"]) {
      expect(content).toHaveProperty(kept);
    }
    if (system === "ziwei") expect(content.canonicalResult.palaces).toHaveLength(12);
    else expect(content.canonicalResult.pillars.length).toBeGreaterThan(0);
  });

  it.each(["ziwei", "bazi"] as const)("leaves canonicalResult identical to the calculator output for %s", async (system) => {
    const content = await profileFor(system);
    const service = new InsightService(system === "ziwei" ? new ZiweiCalculator() : new BaziCalculator());
    const direct = await service.getProfile({
      system,
      birth: {
        subjectName: "Nguyễn Văn A", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh",
        place: undefined, calendar: "gregorian", isLeapMonth: false, gender: "M", longitude: undefined,
        timeBasis: "civil", dayBoundaryConvention: "civil-midnight", repeatedTimeDisambiguation: undefined,
      },
    });
    expect(content.canonicalResult).toEqual(direct);
  });

  it("keeps the model-visible profile payload within budget", async () => {
    expect(Buffer.byteLength(JSON.stringify(await profileFor("ziwei")))).toBeLessThan(68 * 1024);
    expect(Buffer.byteLength(JSON.stringify(await profileFor("bazi")))).toBeLessThan(27 * 1024);
  });

  it("still feeds export_ziwei_chart from the whole structured result", async () => {
    const exported = exportZiweiChart({ rawProfile: await profileFor("ziwei") });
    expect(exported.isError).toBeUndefined();
    expect((exported.structuredContent as { viewModel: { palaces: unknown[] } }).viewModel.palaces).toHaveLength(12);
  });
  it.each(["ziwei", "bazi"] as const)("tells the model the explicit next step for %s", async (system) => {
    const content = await profileFor(system);
    expect(content.interpretationPolicy.firstResponse).toContain(`interpret-${system}`);
    expect(content.interpretationPolicy.firstResponse).toContain("prepare_interpretation");
    expect(content.interpretationPolicy).not.toHaveProperty("nextStep");
  });
});
