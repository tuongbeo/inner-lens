import { afterEach, describe, expect, it, vi } from "vitest";

import { computeGanzhiContext } from "../../src/calculators/liuyao/ganzhi.js";

describe("Liuyao Ganzhi context", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("computes the pinned Yaomancy example", () => {
    expect(computeGanzhiContext("2026-06-29T14:30:00+08:00", "Asia/Shanghai")).toEqual({
      year: { stemId: "common.stem.bing", branchId: "common.branch.wu" },
      month: { stemId: "common.stem.jia", branchId: "common.branch.wu" },
      day: { stemId: "common.stem.jia", branchId: "common.branch.xu" },
      hour: { stemId: "common.stem.xin", branchId: "common.branch.wei" },
      voidBranchIds: ["common.branch.shen", "common.branch.you"],
    });
  });

  it("accepts the real DST offset at the supplied instant", () => {
    expect(() => computeGanzhiContext(
      "2026-07-15T12:00:00-04:00",
      "America/New_York",
    )).not.toThrow();
  });

  it.each([
    ["2026-07-15T12:00:00-05:00", "America/New_York", "offset mismatch"],
    ["2026-03-08T02:30:00-05:00", "America/New_York", "nonexistent DST wall time"],
    ["2026-06-29T14:30:00+08:00", "Mars/Olympus_Mons", "invalid IANA zone"],
    ["2026-11-01T01:30:00", "America/New_York", "ambiguous offset-free wall time"],
  ])("rejects %s in %s (%s)", (castAt, timezone) => {
    expect(() => computeGanzhiContext(castAt, timezone)).toThrow();
  });

  it("accepts either explicitly offset occurrence of an ambiguous DST wall time", () => {
    expect(() => computeGanzhiContext(
      "2026-11-01T01:30:00-04:00",
      "America/New_York",
    )).not.toThrow();
    expect(() => computeGanzhiContext(
      "2026-11-01T01:30:00-05:00",
      "America/New_York",
    )).not.toThrow();
  });

  it("uses the absolute instant for year and month while retaining local day and hour", () => {
    const shanghai = computeGanzhiContext(
      "2026-02-04T04:30:00+08:00",
      "Asia/Shanghai",
    );
    const newYork = computeGanzhiContext(
      "2026-02-03T15:30:00-05:00",
      "America/New_York",
    );

    expect({ year: newYork.year, month: newYork.month }).toEqual({
      year: shanghai.year,
      month: shanghai.month,
    });
    expect({ day: newYork.day, hour: newYork.hour }).not.toEqual({
      day: shanghai.day,
      hour: shanghai.hour,
    });
  });

  it("does not consult the server clock", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("1901-01-01T00:00:00Z"));
    const earlyClock = computeGanzhiContext("2026-06-29T14:30:00+08:00", "Asia/Shanghai");

    vi.setSystemTime(new Date("2099-12-31T23:59:59Z"));
    expect(computeGanzhiContext("2026-06-29T14:30:00+08:00", "Asia/Shanghai"))
      .toEqual(earlyClock);
  });

  it.each([
    ["2026-02-19T12:00:00Z", "common.branch.zi", ["common.branch.xu", "common.branch.hai"]],
    ["2026-03-01T12:00:00Z", "common.branch.xu", ["common.branch.shen", "common.branch.you"]],
    ["2026-01-10T12:00:00Z", "common.branch.shen", ["common.branch.wu", "common.branch.wei"]],
    ["2026-01-20T12:00:00Z", "common.branch.wu", ["common.branch.chen", "common.branch.si"]],
    ["2026-01-30T12:00:00Z", "common.branch.chen", ["common.branch.yin", "common.branch.mao"]],
    ["2026-02-09T12:00:00Z", "common.branch.yin", ["common.branch.zi", "common.branch.chou"]],
  ] as const)("derives Xun Kong solely from the Jia day pillar at %s", (castAt, dayBranchId, voidBranchIds) => {
    expect(computeGanzhiContext(castAt, "UTC")).toMatchObject({
      day: { stemId: "common.stem.jia", branchId: dayBranchId },
      voidBranchIds,
    });
  });
});
