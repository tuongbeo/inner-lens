import { expect, test } from "vitest";
import worker from "../src/index.js";

const an = { subjectName: "Nguyễn An", gender: "M", birthDate: "1990-05-12", birthTime: "09:30", calendar: "gregorian", place: "Hanoi, Vietnam" };
const anh = { subjectName: "Trần Minh Anh", gender: "F", birthDate: "1995-08-20", birthTime: "14:30", calendar: "gregorian", place: "Ho Chi Minh City, Vietnam" };

async function call(name: string, args: Record<string, unknown>) {
  const response = await worker.fetch(new Request("https://inner-lens.test/mcp", {method: "POST", headers: {accept: "application/json, text/event-stream", "content-type": "application/json"}, body: JSON.stringify({jsonrpc: "2.0", id: 1, method: "tools/call", params: {name, arguments: args}})}), {} as never, {} as never);
  expect(response.status).toBe(200);
  const raw = await response.text();
  const payload = JSON.parse(raw.startsWith("event:") ? raw.split("data: ")[1]!.trim() : raw);
  expect(payload.error).toBeUndefined();
  expect(payload.result.isError, JSON.stringify(payload.result.content)).not.toBe(true);
  return payload.result;
}

async function profile(fixture: typeof an, system: "bazi" | "ziwei") {
  const input = {...fixture, system};
  const confirmation = await call("confirm_birth_details", input);
  expect(confirmation.structuredContent.confirmationSummary).toContain(fixture.subjectName);
  // Test harness simulates the explicit confirmation turn. Model/UI confirmation is a separate gate.
  const args = {...input, ...confirmation.structuredContent.resolvedFields, confirmationToken: confirmation.structuredContent.confirmationToken};
  const result = await call("generate_personal_profile", args);
  const repeated = await call("generate_personal_profile", args);
  expect(repeated.structuredContent.canonicalResult).toEqual(result.structuredContent.canonicalResult);
  expect(result.structuredContent.canonicalResult.system).toBe(system);
  expect(result.structuredContent.interpretationPolicy.contextScope).toBe("current-conversation-only");
  return result.structuredContent.canonicalResult;
}

test("P1 Bazi career profile returns deterministic canonical facts", async () => {
  const result = await profile(an, "bazi");
  expect(result.pillars).toHaveLength(4);
  expect(result.dayMasterId).toMatch(/^common.stem\./);
});

test("P2 Ziwei profile returns deterministic canonical palaces", async () => {
  const result = await profile(anh, "ziwei");
  expect(result.palaces).toHaveLength(12);
  expect(result.lifePalaceId).toBeTruthy();
});

test("P3 existing cast succeeds without random casting or invented time facts", async () => {
  const args = {lines: [7,8,9,7,8,6], subjectName: "Nguyễn An", question: "During the next three months, should I accept a new job offer or remain in my current job?", confirmedQuestion: true, classification: {timeHorizon: "next three months", decisionAlternatives: ["accept new job", "stay current job"]}};
  const result = (await call("calculate_liuyao_chart", args)).structuredContent;
  expect((await call("calculate_liuyao_chart", args)).structuredContent).toEqual(result);
  expect(result.lines.map((line: any) => line.value)).toEqual(args.lines);
  expect(result.display.changingLines).toEqual([3,6]);
  expect(result.primary.kingWenNumber).toBe(55);
  expect(result.changed.kingWenNumber).toBe(21);
  expect(result.lines.every((line: any) => line.stemId && line.branchId && line.relationId && line.spiritId === null)).toBe(true);
  expect(result.lines.flatMap((line: any) => line.roleIds)).toEqual(expect.arrayContaining(["liuyao.role.world", "liuyao.role.response"]));
  expect(result.ganzhi).toBeNull();
  expect(result.temporalContext.sixSpirits).toBeNull();
  expect(result.temporalContext.questionHorizon).toBe("within-three-months");
  const capabilities = (await call("get_service_capabilities", {})).structuredContent;
  expect(capabilities.liuyaoCalendricalFeatures.monthDayStrength).toBe("calculated-when-casting-time-supplied");
  expect(capabilities.liuyaoCalendricalFeatures.voidBranches).toBe("calculated-when-casting-time-supplied");
});

test("P4 annual context consumes the exact canonical Bazi payload for 2027", async () => {
  const baziProfile = await profile(an, "bazi");
  const original = JSON.stringify(baziProfile);
  const result = (await call("get_bazi_life_cycle_context", {baziProfile, year: 2027})).structuredContent;
  expect(result.requestedYear).toBe(2027);
  expect(result.annualPillar).toBe("丁未");
  expect(result.activeDecade).not.toBeNull();
  expect(JSON.stringify(baziProfile)).toBe(original);
});

test("P5 compatibility consumes both exact current-conversation Bazi payloads", async () => {
  const firstBaziProfile = await profile(an, "bazi");
  const secondBaziProfile = await profile(anh, "bazi");
  const result = (await call("get_bazi_compatibility_context", {firstBaziProfile, secondBaziProfile})).structuredContent;
  expect(result.dayPillars).toHaveLength(2);
  expect(result.monthPillars).toHaveLength(2);
  expect(result.dayBranchRelation).toBeTruthy();
  expect(result.calculationNotes.length).toBeGreaterThan(0);
});
