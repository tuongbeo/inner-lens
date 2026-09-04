import { readFileSync } from "node:fs";

import { Temporal } from "@js-temporal/polyfill";
import { describe, expect, it } from "vitest";

import {
  resolveCivilAge,
  resolveTraditionalAge,
  resolveZiweiAge,
  ZiweiAgeConventionUnavailableError,
  ZIWEI_AGE_CONVENTION_ID,
  instantOfTraditionalAge,
} from "../../src/calculators/ziwei/age-convention.js";

/**
 * `conformance/ziwei-temporal/approved-cases.json` records local wall-clock instants (no UTC
 * offset) for the `Asia/Ho_Chi_Minh` timezone the plan's 1991 acceptance chart uses throughout.
 * Asia/Ho_Chi_Minh has been a fixed UTC+7 with no DST since 1975 (the oracle script's own `TZ`
 * comment), so every fixture instant below is interpreted against this one fixed timezone.
 */
const TIMEZONE = "Asia/Ho_Chi_Minh";
/** The plan's 1991 acceptance chart birth instant, shared by every `age-boundary`/`cycle-boundary`
 *  fixture case (all prefixed `acceptance-1991-`; the birth itself is recorded verbatim on the
 *  sibling `acceptance-1991-02-01-male`/`-female-direction` natal fixtures in the same file). */
const BIRTH_LOCAL = "1991-02-01T19:45:00";
/** Five-element bureau (土五局 = 5) and long-cycle direction for the acceptance chart's two
 *  genders, per `acceptance-1991-02-01-{male,female}-long-cycle`. */
const MALE_BUREAU = 5;

function toInstant(localDateTime: string): string {
  return Temporal.PlainDateTime.from(localDateTime).toZonedDateTime(TIMEZONE).toInstant().toString();
}

const approvedCases = JSON.parse(
  readFileSync(new URL("../../conformance/ziwei-temporal/approved-cases.json", import.meta.url), "utf8"),
);

interface AgeBoundaryFacts {
  before: { instant: string; civilAge: number; nominalAge: number };
  at: { instant: string; civilAge: number; nominalAge: number };
  after: { instant: string; civilAge: number; nominalAge: number };
}

interface OracleEntry {
  caseId: string;
  kind: string;
  facts: Record<string, unknown>;
}

const entries = (approvedCases.entries as OracleEntry[]);
const ageBoundaryCases = entries.filter((entry) => entry.kind === "age-boundary");
const cycleBoundaryCase = entries.find((entry) => entry.caseId === "acceptance-1991-cycle-boundary-age-15")!;

describe("resolveCivilAge / resolveTraditionalAge against the approved oracle's age-boundary fixtures", () => {
  it("has both approved age-boundary cases available to test against", () => {
    expect(ageBoundaryCases.map((entry) => entry.caseId)).toEqual([
      "acceptance-1991-civil-age-birthday-boundary",
      "acceptance-1991-nominal-age-lunar-new-year-boundary",
    ]);
  });

  it.each(ageBoundaryCases)("resolves $caseId's before/at/after facts exactly", (entry) => {
    const facts = entry.facts as unknown as AgeBoundaryFacts;
    const birthInstant = toInstant(BIRTH_LOCAL);
    for (const point of ["before", "at", "after"] as const) {
      const targetInstant = toInstant(facts[point].instant);
      expect(resolveCivilAge(birthInstant, targetInstant, TIMEZONE)).toBe(facts[point].civilAge);
      expect(resolveTraditionalAge(birthInstant, targetInstant, TIMEZONE)).toBe(facts[point].nominalAge);
    }
  });

  it("civil age bumps at civil midnight of the birthday anniversary, independent of nominal age", () => {
    const facts = (ageBoundaryCases[0]!.facts as unknown) as AgeBoundaryFacts;
    expect(facts.before.civilAge).toBe(34);
    expect(facts.at.civilAge).toBe(35);
    expect(facts.after.civilAge).toBe(35);
    // Nominal age does NOT move at the civil birthday -- it is Lunar-New-Year-bound, not
    // birthday-bound. All three nominal ages in this fixture are the same value.
    expect(facts.before.nominalAge).toBe(facts.at.nominalAge);
    expect(facts.at.nominalAge).toBe(facts.after.nominalAge);
  });

  it("nominal (traditional) age bumps at Lunar New Year, independent of civil age", () => {
    const facts = (ageBoundaryCases[1]!.facts as unknown) as AgeBoundaryFacts;
    expect(facts.before.nominalAge).toBe(36);
    expect(facts.at.nominalAge).toBe(37);
    expect(facts.after.nominalAge).toBe(37);
    // Civil age does NOT move at Lunar New Year -- all three civil ages in this fixture agree.
    expect(facts.before.civilAge).toBe(facts.at.civilAge);
    expect(facts.at.civilAge).toBe(facts.after.civilAge);
  });
});

describe("resolveZiweiAge", () => {
  it("returns civil age, traditional age, and cycle index as three distinct fields", () => {
    const birthInstant = toInstant(BIRTH_LOCAL);
    const targetInstant = toInstant("2026-06-15T12:00:00");
    const result = resolveZiweiAge({
      birthInstant,
      targetInstant,
      timezone: TIMEZONE,
      fiveElementBureau: MALE_BUREAU,
    });
    expect(result.civilAge).toBe(35);
    expect(result.traditionalAge).toBe(37);
    expect(result.cycleIndex).toBe(3); // nominal age 37 falls in [35,44] -> cycle 3
    expect(result.ageConventionId).toBe(ZIWEI_AGE_CONVENTION_ID);
    // The three age-shaped fields must never collapse into one another.
    expect(new Set([result.civilAge, result.traditionalAge]).size).toBe(2);
  });

  it("fails closed with ZIWEI_AGE_CONVENTION_UNAVAILABLE below the first decade (童限/childhood span)", () => {
    const birthInstant = toInstant(BIRTH_LOCAL);
    // One month after birth: nominal age is still 1 (or 2, depending on whether Lunar New Year
    // has already passed) -- either way, far below fiveElementBureau (5), so no approved decade
    // rule covers it.
    const targetInstant = toInstant("1991-03-01T00:00:00");
    expect(() =>
      resolveZiweiAge({ birthInstant, targetInstant, timezone: TIMEZONE, fiveElementBureau: MALE_BUREAU }),
    ).toThrow(ZiweiAgeConventionUnavailableError);
  });

  it("fails closed with ZIWEI_AGE_CONVENTION_UNAVAILABLE past the tenth decade (回头大限)", () => {
    const birthInstant = toInstant(BIRTH_LOCAL);
    const targetInstant = toInstant("2130-06-15T12:00:00"); // well past bureau(5) + 100
    expect(() =>
      resolveZiweiAge({ birthInstant, targetInstant, timezone: TIMEZONE, fiveElementBureau: MALE_BUREAU }),
    ).toThrow(ZiweiAgeConventionUnavailableError);
  });

  it("rejects an out-of-range five-element bureau", () => {
    const birthInstant = toInstant(BIRTH_LOCAL);
    const targetInstant = toInstant("2026-06-15T12:00:00");
    expect(() =>
      resolveZiweiAge({ birthInstant, targetInstant, timezone: TIMEZONE, fiveElementBureau: 7 }),
    ).toThrow(/five-element bureau/);
  });
});

/**
 * Documented, deliberate divergence from Task 5's independent oracle -- see
 * `.superpowers/sdd/2026-09-01-inner-lens-ziwei-full-capability/task-3-report.md` and
 * `conformance/ziwei-temporal/README.md`'s "Documented assumptions" #3 for the full grounding
 * investigation. The oracle's own README explicitly flags its decade-boundary convention
 * (birthday-anniversary at civil midnight) as "not yet confirmed against an approved Zhongzhou
 * temporal source." Reading iztro's actual, already-in-production decade-lookup algorithm
 * (`_getHoroscopeBySolarDate` in `FunctionalAstrolabe.js`, under the exact `ageDivide: "normal"`
 * config `ziwei-calculator.ts` already applies) shows decade transitions are keyed off *nominal*
 * (虚岁) age, which only changes at Lunar New Year -- never at a civil birthday. This module
 * implements that grounded convention, so it deliberately does NOT reproduce this fixture's exact
 * `atBoundary.instant`.
 */
describe("cycle-boundary fixture: documented convention divergence (not asserted equal)", () => {
  it("computes a materially different (Lunar-New-Year-anchored) boundary instant than the oracle's unconfirmed birthday-anchored assumption", () => {
    const facts = cycleBoundaryCase.facts as {
      atBoundary: { instant: string; civilAge: number; cycleIndex: number };
    };
    expect(facts.atBoundary.instant).toBe("2006-02-01T00:00:00"); // the oracle's own (unconfirmed) value

    const birthInstant = toInstant(BIRTH_LOCAL);
    // Nominal age 15 is this chart's first cycle-1 boundary (bureau 5, so cycle 1 starts at
    // nominal age 5 + 10 = 15). Under the grounded, iztro-real convention this activates at the
    // Lunar New Year of lunar year (birthLunarYear=1990) + 15 - 1 = 2004, i.e. 2004-01-22 --
    // *two full years* before the oracle's assumed 2006-02-01 civil-birthday instant, because
    // this subject was born in the last lunar month before Chinese New Year 1991 (lunar year
    // 1990), which inflates nominal age relative to civil age throughout their life.
    const groundedBoundary = instantOfTraditionalAge(birthInstant, 15, TIMEZONE);
    expect(groundedBoundary.toZonedDateTimeISO(TIMEZONE).toPlainDate().toString()).toBe("2004-01-22");
    expect(groundedBoundary.toString()).not.toBe(toInstant(facts.atBoundary.instant));
  });
});
