import { readFileSync } from "node:fs";

import { Temporal } from "@js-temporal/polyfill";
import { describe, expect, it } from "vitest";

import { instantOfTraditionalAge } from "../../src/calculators/ziwei/age-convention.js";
import {
  calculateZiweiLongCycleWindows,
  longCycleWindowTable,
} from "../../src/calculators/ziwei/long-cycle.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";

const TIMEZONE = "Asia/Ho_Chi_Minh";
const BIRTH_LOCAL = "1991-02-01T19:45:00";
const BUREAU = 5;

function toInstant(localDateTime: string): string {
  return Temporal.PlainDateTime.from(localDateTime).toZonedDateTime(TIMEZONE).toInstant().toString();
}

const approvedCases = JSON.parse(
  readFileSync(new URL("../../conformance/ziwei-temporal/approved-cases.json", import.meta.url), "utf8"),
);

interface WindowFixture {
  ageStart: number;
  ageEnd: number;
  cycleIndex: number;
  palaceId: string;
}

interface OracleEntry {
  caseId: string;
  kind: string;
  facts: Record<string, unknown>;
}

const entries = approvedCases.entries as OracleEntry[];
const maleLongCycle = entries.find((entry) => entry.caseId === "acceptance-1991-02-01-male-long-cycle")!;
const femaleLongCycle = entries.find((entry) => entry.caseId === "acceptance-1991-02-01-female-long-cycle")!;

function expectTableMatchesFixture(
  table: ReturnType<typeof longCycleWindowTable>,
  fixtureWindows: WindowFixture[],
): void {
  expect(table).toHaveLength(fixtureWindows.length);
  const sortedFixture = [...fixtureWindows].sort((a, b) => a.cycleIndex - b.cycleIndex);
  for (const [index, window] of table.entries()) {
    const expected = sortedFixture[index]!;
    expect(window.cycleIndex).toBe(expected.cycleIndex);
    expect(window.ageStart).toBe(expected.ageStart);
    expect(window.ageEnd).toBe(expected.ageEnd);
    expect(window.palaceId).toBe(parseCanonicalId(expected.palaceId));
  }
}

describe("longCycleWindowTable against the approved oracle's long-cycle fixtures", () => {
  it("reproduces the male (forward) decade table exactly", () => {
    const facts = maleLongCycle.facts as { fiveElementBureau: { number: number }; windows: WindowFixture[] };
    expect(facts.fiveElementBureau.number).toBe(BUREAU);
    const table = longCycleWindowTable(BUREAU, "forward");
    expectTableMatchesFixture(table, facts.windows);
  });

  it("reproduces the female (backward) decade table exactly", () => {
    const facts = femaleLongCycle.facts as { fiveElementBureau: { number: number }; windows: WindowFixture[] };
    expect(facts.fiveElementBureau.number).toBe(BUREAU);
    const table = longCycleWindowTable(BUREAU, "backward");
    expectTableMatchesFixture(table, facts.windows);
  });

  it("never conflates ageStart/ageEnd into a single displayed range (distinct numeric fields)", () => {
    const table = longCycleWindowTable(BUREAU, "forward");
    for (const window of table) {
      expect(typeof window.ageStart).toBe("number");
      expect(typeof window.ageEnd).toBe("number");
      expect(window.ageEnd).toBe(window.ageStart + 9);
    }
  });
});

describe("calculateZiweiLongCycleWindows", () => {
  const birthInstant = toInstant(BIRTH_LOCAL);

  it("produces long-cycle occurrences overlapping the requested target period, forward direction", () => {
    const occurrences = calculateZiweiLongCycleWindows({
      birthInstant,
      timezone: TIMEZONE,
      fiveElementBureau: BUREAU,
      direction: "forward",
      target: { start: "2004", end: "2004", granularity: "long-cycle" },
    });
    // Nominal age at any point in calendar year 2004 spans the 2004-01-22 Lunar New Year
    // boundary, so both cycle 0 (age 5-14, ziwei.palace.life) and cycle 1 (age 15-24,
    // ziwei.palace.parents) legitimately overlap this target year.
    const palaceIds = occurrences.map((occurrence) => occurrence.palaceId).sort();
    expect(palaceIds).toEqual(["ziwei.palace.life", "ziwei.palace.parents"].sort());
    for (const occurrence of occurrences) {
      expect(occurrence.layer).toBe("long-cycle");
      expect(occurrence.scopeIds).toEqual(["ziwei.star-scope.decadal"]);
      expect(Date.parse(occurrence.startInstant)).toBeLessThan(Date.parse(occurrence.endInstant));
    }
  });

  it("anchors each occurrence's startInstant to the grounded Lunar-New-Year nominal-age boundary, not a birthday anniversary", () => {
    const occurrences = calculateZiweiLongCycleWindows({
      birthInstant,
      timezone: TIMEZONE,
      fiveElementBureau: BUREAU,
      direction: "forward",
      target: { start: "2004", end: "2004", granularity: "long-cycle" },
    });
    const cycle1 = occurrences.find((occurrence) => occurrence.palaceId === "ziwei.palace.parents")!;
    const expectedStart = instantOfTraditionalAge(birthInstant, 15, TIMEZONE);
    expect(cycle1.startInstant).toBe(expectedStart.toString());
    expect(
      Temporal.Instant.from(cycle1.startInstant).toZonedDateTimeISO(TIMEZONE).toPlainDate().toString(),
    ).toBe("2004-01-22");
  });

  it("changes the active long-cycle occurrence set only at the approved (nominal-age) boundary, not a day earlier", () => {
    const dayBefore = calculateZiweiLongCycleWindows({
      birthInstant,
      timezone: TIMEZONE,
      fiveElementBureau: BUREAU,
      direction: "forward",
      target: { start: "2003", end: "2003", granularity: "long-cycle" },
    });
    const boundaryYear = calculateZiweiLongCycleWindows({
      birthInstant,
      timezone: TIMEZONE,
      fiveElementBureau: BUREAU,
      direction: "forward",
      target: { start: "2004", end: "2004", granularity: "long-cycle" },
    });
    const dayBeforeKeys = dayBefore.map((occurrence) => occurrence.occurrenceKey).sort();
    const boundaryYearKeys = boundaryYear.map((occurrence) => occurrence.occurrenceKey).sort();
    // 2003 is fully inside cycle 0 (age 5-14); 2004 straddles the cycle 0/1 boundary at the
    // 2004-01-22 Lunar New Year, so its occurrence set must differ from 2003's.
    expect(dayBeforeKeys).toEqual(["long-cycle-0"]);
    expect(boundaryYearKeys).not.toEqual(dayBeforeKeys);
    expect(boundaryYearKeys).toContain("long-cycle-1");
  });

  it("rejects a non-long-cycle target granularity", () => {
    expect(() =>
      calculateZiweiLongCycleWindows({
        birthInstant,
        timezone: TIMEZONE,
        fiveElementBureau: BUREAU,
        direction: "forward",
        target: { start: "2026", end: "2026", granularity: "annual" },
      }),
    ).toThrow(/long-cycle/);
  });
});
