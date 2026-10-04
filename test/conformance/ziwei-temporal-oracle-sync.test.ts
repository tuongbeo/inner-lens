import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { buildApprovedCases } from "../../scripts/sync-ziwei-temporal-oracle.js";

const approved = JSON.parse(
  readFileSync(new URL("../../conformance/ziwei-temporal/approved-cases.json", import.meta.url), "utf8"),
) as { entries: unknown[] };

describe("buildApprovedCases", () => {
  it("reproduces the committed approved-cases.json envelope", () => {
    const result = buildApprovedCases({
      entries: approved.entries,
      calendarSubstrate: { package: "sxtwl", version: "2.0.7" },
    });
    expect(result).toEqual(approved);
  });

  it("rejects a missing sxtwl version", () => {
    expect(() =>
      buildApprovedCases({ entries: approved.entries, calendarSubstrate: { package: "sxtwl", version: null } }),
    ).toThrow(/sxtwl version/i);
  });
});
