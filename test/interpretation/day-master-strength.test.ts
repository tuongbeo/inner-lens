import { describe, expect, it } from "vitest";

import { baziStaticTables } from "../../src/calculators/bazi/static-tables.js";
import {
  DAY_MASTER_STRENGTH_CRITERION_ID,
  DAY_MASTER_SUPPORT_TEN_GODS,
  evaluateDayMasterStrength,
} from "../../src/interpretation/runtime/day-master-strength.js";

const FRIEND = "bazi.ten-god.friend";
const ROB = "bazi.ten-god.rob-wealth";
const DIRECT_RESOURCE = "bazi.ten-god.direct-resource";
const WEALTH = "bazi.ten-god.direct-wealth";
const OFFICER = "bazi.ten-god.direct-officer";

const TWO_SUPPORTERS = 2;
const THREE_SUPPORTERS = 3;

/** Hidden-stem ids are irrelevant to the evaluator beyond their count, so the fixtures use placeholders. */
type Slots = readonly (string | null)[];
function pillar(position: string, tenGodIds: Slots) {
  const start = position === "day" ? 0 : 1;
  return { position, tenGodIds, hiddenStemIds: tenGodIds.slice(start).map((_, i) => `common.stem.h${i}`) };
}
function envelope(year: Slots, month: Slots, day: Slots, hour: Slots) {
  return { pillars: [pillar("year", year), pillar("month", month), pillar("day", day), pillar("hour", hour)] };
}

describe("hiddenStemsByBranch order", () => {
  it("confirms chief hidden stem is listed first for every branch", () => {
    const expectedChief: Record<string, string> = {
      "common.branch.zi": "common.stem.gui",
      "common.branch.chou": "common.stem.ji",
      "common.branch.yin": "common.stem.jia",
      "common.branch.mao": "common.stem.yi",
      "common.branch.chen": "common.stem.wu",
      "common.branch.si": "common.stem.bing",
      "common.branch.wu": "common.stem.ding",
      "common.branch.wei": "common.stem.ji",
      "common.branch.shen": "common.stem.geng",
      "common.branch.you": "common.stem.xin",
      "common.branch.xu": "common.stem.wu",
      "common.branch.hai": "common.stem.ren",
    };
    const actual = Object.fromEntries(
      Object.entries(baziStaticTables.hiddenStemsByBranch).map(([branch, stems]) => [branch, stems[0]]),
    );
    expect(actual).toEqual(expectedChief);
  });
});

describe("evaluateDayMasterStrength", () => {
  it("exposes the criterion id and the four support Ten Gods", () => {
    expect(DAY_MASTER_STRENGTH_CRITERION_ID).toBe("bazi.criterion.day-master-strong.v1");
    expect([...DAY_MASTER_SUPPORT_TEN_GODS]).toEqual([
      FRIEND, ROB, "bazi.ten-god.direct-resource", "bazi.ten-god.indirect-resource",
    ]);
  });

  it("strong needs monthCommand", () => {
    // Plenty of supporters elsewhere, but the month chief hidden stem is not a support Ten God.
    const chart = envelope([FRIEND, FRIEND, ROB], [FRIEND, WEALTH, FRIEND], [FRIEND], [FRIEND, FRIEND]);
    const result = evaluateDayMasterStrength(chart, 1);
    expect(result.monthCommand).toBe(false);
    expect(result.strong).toBe(false);
  });

  it("exactly k-1 supporters is not strong", () => {
    const chart = envelope([WEALTH], [OFFICER, FRIEND], [WEALTH], [WEALTH, ROB]);
    // Exactly one supporter (hour hidden slot), so with k = 2 the count is k - 1.
    const result = evaluateDayMasterStrength(chart, TWO_SUPPORTERS);
    expect(result.monthCommand).toBe(true);
    expect(result.strong).toBe(false);
  });

  it("k supporters is strong", () => {
    const chart = envelope([DIRECT_RESOURCE], [OFFICER, FRIEND], [WEALTH], [WEALTH, ROB]);
    const result = evaluateDayMasterStrength(chart, TWO_SUPPORTERS);
    expect(result.strong).toBe(true);
    expect(result.supporterPaths).toEqual(["pillars[0].tenGodIds[0]", "pillars[3].tenGodIds[1]"]);
    expect(result.monthCommandPath).toBe("pillars[1].tenGodIds[1]");
  });

  it("day pillar without stem Ten God contributes only hidden slots", () => {
    // Day pillar tenGodIds[0] is the first HIDDEN slot (index 0), counted; there is no stem slot.
    const chart = envelope([WEALTH], [OFFICER, FRIEND], [FRIEND, ROB], [WEALTH, WEALTH]);
    const result = evaluateDayMasterStrength(chart, THREE_SUPPORTERS - 1);
    expect(result.supporterPaths).toEqual(["pillars[2].tenGodIds[0]", "pillars[2].tenGodIds[1]"]);
    expect(result.strong).toBe(true);
  });

  it("month hidden[0] is never double counted", () => {
    // Only the month command is a support Ten God: it must not count as its own supporter.
    const chart = envelope([WEALTH], [OFFICER, FRIEND], [WEALTH], [WEALTH, WEALTH]);
    const zero = evaluateDayMasterStrength(chart, 1);
    expect(zero.monthCommand).toBe(true);
    expect(zero.strong).toBe(false);
    // With a second month hidden slot that supports, that slot is counted but tenGodIds[1] is not.
    const withSecond = envelope([WEALTH], [OFFICER, FRIEND, ROB], [WEALTH], [WEALTH, WEALTH]);
    expect(evaluateDayMasterStrength(withSecond, 1).strong).toBe(true);
    expect(evaluateDayMasterStrength(withSecond, 1).supporterPaths).toEqual(["pillars[1].tenGodIds[2]"]);
  });

  it("returns no paths when not strong", () => {
    const notStrong = envelope([FRIEND], [OFFICER, FRIEND], [WEALTH], [WEALTH, WEALTH]);
    const result = evaluateDayMasterStrength(notStrong, THREE_SUPPORTERS);
    expect(result.strong).toBe(false);
    expect(result.monthCommand).toBe(true);
    expect(result.supporterPaths).toEqual([]);
    expect(result.monthCommandPath).toBeUndefined();
  });

  it("returns a plain non-strong result for a malformed envelope", () => {
    expect(evaluateDayMasterStrength(null, 1)).toEqual({ strong: false, monthCommand: false, supporterPaths: [] });
  });

  it.each([Number.NaN, 0, -1, 1.5, Number.POSITIVE_INFINITY])("rejects minSupporters %s with a RangeError", (invalid) => {
    const chart = envelope([DIRECT_RESOURCE], [OFFICER, FRIEND], [WEALTH], [WEALTH, ROB]);
    expect(() => evaluateDayMasterStrength(chart, invalid)).toThrow(RangeError);
  });

  it("still evaluates a valid integer minSupporters", () => {
    const chart = envelope([DIRECT_RESOURCE], [OFFICER, FRIEND], [WEALTH], [WEALTH, ROB]);
    expect(evaluateDayMasterStrength(chart, 1).strong).toBe(true);
  });
});
