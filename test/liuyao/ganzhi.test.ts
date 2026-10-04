import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  computeGanzhiContext,
  ganzhiSourceRefs,
} from "../../src/calculators/liuyao/ganzhi.js";

const BEFORE_LI_CHUN = {
  year: { stemId: "common.stem.yi", branchId: "common.branch.si" },
  month: { stemId: "common.stem.ji", branchId: "common.branch.chou" },
} as const;

const AFTER_LI_CHUN = {
  year: { stemId: "common.stem.bing", branchId: "common.branch.wu" },
  month: { stemId: "common.stem.geng", branchId: "common.branch.yin" },
} as const;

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

  it.each([
    ["one second before the Yaomancy reference", "2026-02-04T04:01:50+08:00", "Asia/Shanghai", BEFORE_LI_CHUN],
    ["at the Yaomancy upstream variance", "2026-02-04T04:01:51+08:00", "Asia/Shanghai", BEFORE_LI_CHUN],
    ["one second after the Yaomancy reference", "2026-02-04T04:01:52+08:00", "Asia/Shanghai", BEFORE_LI_CHUN],
    ["one second before the lunar-typescript boundary", "2026-02-04T04:02:07+08:00", "Asia/Shanghai", BEFORE_LI_CHUN],
    ["at the lunar-typescript boundary", "2026-02-04T04:02:08+08:00", "Asia/Shanghai", AFTER_LI_CHUN],
    ["one second after the lunar-typescript boundary", "2026-02-04T04:02:09+08:00", "Asia/Shanghai", AFTER_LI_CHUN],
    ["Yaomancy reference minus one second from New York", "2026-02-03T15:01:50-05:00", "America/New_York", BEFORE_LI_CHUN],
    ["Yaomancy reference plus one second from New York", "2026-02-03T15:01:52-05:00", "America/New_York", BEFORE_LI_CHUN],
    ["lunar boundary minus one second from New York", "2026-02-03T15:02:07-05:00", "America/New_York", BEFORE_LI_CHUN],
    ["lunar boundary plus one second from New York", "2026-02-03T15:02:09-05:00", "America/New_York", AFTER_LI_CHUN],
  ] as const)("follows the declared lunar engine at %s", (_name, castAt, timezone, expected) => {
    const context = computeGanzhiContext(castAt, timezone);
    expect({ year: context.year, month: context.month }).toEqual(expected);
  });

  it("records the 2026 Li Chun product normalization and retained upstream variance", () => {
    const record = JSON.parse(readFileSync(
      "standards/vendor/liuyao/calendar-boundary-dispute.json",
      "utf8",
    ));
    expect(record).toEqual({
      recordVersion: 2,
      topic: "2026 Li Chun exact solar-term boundary divergence",
      referenceTimezone: "Asia/Shanghai",
      observations: [
        {
          sourceId: "yaomancy-liuyao-engine",
          revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3",
          locator: "tests/test_calendar_tz.py:3-5,19-21",
          boundary: "2026-02-04T04:01:51+08:00",
        },
        {
          sourceId: "lunar-typescript-calendar",
          revision: "0f3e95d15e31f1a7c7b93d624542649347328a20",
          locator: "tag 0f3e95d15e31f1a7c7b93d624542649347328a20 and npm gitHead a376ec2b8fd1b3069e24c92801bab8707fccd49d: src/lib/LunarYear.ts:51-80; src/lib/Lunar.ts:119-125,142-190,193-260; src/lib/ShouXingUtil.ts:588-639",
          package: {
            name: "lunar-typescript",
            version: "1.8.6",
            gitHead: "a376ec2b8fd1b3069e24c92801bab8707fccd49d",
            integrity: "sha512-5Eo4T/cnuXfrgO4k5LCpOGHIUOuz5hCF/IfNv0T29WY2shR36Hiz+ecN9WjnUuxUKhql9gbOkPaQoqLFKtPRNA==",
          },
          boundary: "2026-02-04T04:02:08+08:00",
        },
      ],
      resolution: {
        resolutionStatus: "resolved",
        authority: {
          sourceId: "lunar-typescript-calendar",
          revision: "0f3e95d15e31f1a7c7b93d624542649347328a20",
          boundary: "2026-02-04T04:02:08+08:00",
        },
        upstreamVariance: {
          sourceId: "yaomancy-liuyao-engine",
          boundary: "2026-02-04T04:01:51+08:00",
          statement: "The pinned Yaomancy second-level observation is retained as an upstream variance and does not set the Inner Lens product boundary.",
        },
        normalizationStatement: "For deterministic Inner Lens product conformance, the pinned lunar-typescript boundary at 2026-02-04T04:02:08+08:00 is authoritative. This is a deterministic product normalization, not a claim of universal or classical truth.",
      },
      conformanceCases: [
        { caseId: "yaomancy-minus-one-second", castAt: "2026-02-04T04:01:50+08:00", timezone: "Asia/Shanghai", expected: BEFORE_LI_CHUN },
        { caseId: "yaomancy-observed-boundary", castAt: "2026-02-04T04:01:51+08:00", timezone: "Asia/Shanghai", expected: BEFORE_LI_CHUN },
        { caseId: "yaomancy-plus-one-second", castAt: "2026-02-04T04:01:52+08:00", timezone: "Asia/Shanghai", expected: BEFORE_LI_CHUN },
        { caseId: "lunar-typescript-minus-one-second", castAt: "2026-02-04T04:02:07+08:00", timezone: "Asia/Shanghai", expected: BEFORE_LI_CHUN },
        { caseId: "lunar-typescript-product-boundary", castAt: "2026-02-04T04:02:08+08:00", timezone: "Asia/Shanghai", expected: AFTER_LI_CHUN },
        { caseId: "lunar-typescript-plus-one-second", castAt: "2026-02-04T04:02:09+08:00", timezone: "Asia/Shanghai", expected: AFTER_LI_CHUN },
      ],
    });
  });

  it("attributes exact boundaries to lunar-typescript and only projection/rollover rules to Yaomancy", () => {
    expect(ganzhiSourceRefs).toEqual(expect.arrayContaining([
      expect.objectContaining({
        sourceId: "lunar-typescript-calendar",
        revision: "0f3e95d15e31f1a7c7b93d624542649347328a20",
        locator: "git:0f3e95d15e31f1a7c7b93d624542649347328a20/src/lib/LunarYear.ts:51-80,src/lib/Lunar.ts:119-125,142-190,193-260,src/lib/ShouXingUtil.ts:588-639; git:a376ec2b8fd1b3069e24c92801bab8707fccd49d/src/lib/LunarYear.ts:51-80,src/lib/Lunar.ts:119-125,142-190,193-260,src/lib/ShouXingUtil.ts:588-639; npm:lunar-typescript@1.8.6",
        note: expect.stringContaining("authoritative exact solar-term generation"),
      }),
      expect.objectContaining({
        sourceId: "yaomancy-liuyao-engine",
        locator: "tests/test_calendar_tz.py:3-5,29-64; liuyao/calendar.py:116-163",
        note: expect.stringContaining("does not assert Yaomancy's solar-term event timestamps"),
      }),
      expect.objectContaining({
        sourceId: "yaomancy-liuyao-engine",
        locator: "liuyao/calendar.py:77-84",
        note: expect.stringContaining("day pillar only"),
      }),
    ]));
    expect(ganzhiSourceRefs[0]?.note).toContain(
      "npm metadata gitHead a376ec2b8fd1b3069e24c92801bab8707fccd49d",
    );
    expect(ganzhiSourceRefs[0]?.note).toContain("byte-identical calendar source snapshots");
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
