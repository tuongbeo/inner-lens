import { describe, expect, it } from "vitest";

import { prepareInterpretation } from "../../src/interpretation/runtime/prepare-interpretation.js";
import { validateRuntimeReport } from "../../src/interpretation/runtime/validate-runtime-report.js";
import { validateInterpretationReportTool } from "../../src/tools/validate-interpretation-report.js";
import { INNER_LIFE_CARD_ID, INNER_LIFE_DOMAIN, type ClosedLanguage } from "../support/closed-block-2b.js";
import { buildInnerLifeFixtures } from "../support/inner-life-fixture.js";
import { BAZI_SCHOOL, closedBlock, codesOf, prepareZiwei } from "../support/inner-life-helpers.js";

/**
 * DORMANT BY DESIGN (branch review I2, owner decision B): the enum value inner_life_leisure and the closed-block
 * machinery are live, but the card ziwei.method.inner-life-structure.v1 is `unavailable`, so on the REAL artifacts no
 * inner_life_leisure report can validate. These tests pin that production state with the real manifest, the real
 * prepareInterpretation and the real validator (no fixture seam). When the card is activated they change on purpose:
 * the scaffold-only report stays invalid, the block passes, and attempt 2 no longer falls back to facts-only.
 */
const LANGUAGES: readonly ClosedLanguage[] = ["vi", "en"];

/** The REAL scaffold (it carries the "is unavailable" limitation), unlike the fixture context. */
const realReport = (scaffold: unknown, domainAnalysis: unknown[]) => ({ ...(structuredClone(scaffold) as object), domainAnalysis });

describe("Ziwei inner_life_leisure on the real artifacts (card unavailable)", () => {
  it.each(LANGUAGES)("%s: prepare plans the card as unavailable with its limitation, and no block-free report validates", async (language) => {
    const value = await prepareZiwei({ chart: "male", language });
    const real = value.realContext;
    expect(real.methodPlan.find(({ methodCardId }) => methodCardId === INNER_LIFE_CARD_ID)?.status).toBe("unavailable");
    expect(real.reportScaffold.limitations).toContain(`Method ${INNER_LIFE_CARD_ID} is unavailable.`);
    const result = await validateRuntimeReport({
      canonicalResult: value.canonicalResult as never,
      readingContract: value.readingContract as never,
      preparedContextDigest: real.preparedContextDigest,
      report: realReport(real.reportScaffold, []),
      attempt: 1,
    });
    expect(result.valid).toBe(false);
    expect(codesOf(result)).toContain("REPORT_CLOSED_BLOCK_MISMATCH");
  });

  it("a report with the exact closed block is METHOD_CARD_UNAVAILABLE", async () => {
    const value = await prepareZiwei({ chart: "male" });
    const result = await validateRuntimeReport({
      canonicalResult: value.canonicalResult as never,
      readingContract: value.readingContract as never,
      preparedContextDigest: value.realContext.preparedContextDigest,
      report: realReport(value.realContext.reportScaffold, [closedBlock(value)]),
      attempt: 1,
    });
    expect(result.valid).toBe(false);
    expect(codesOf(result)).toContain("METHOD_CARD_UNAVAILABLE");
  });

  it("through the tool: attempt 1 asks to repair once, attempt 2 renders facts-only and never prints the domain id", async () => {
    const value = await prepareZiwei({ chart: "male" });
    const call = async (attempt: 1 | 2) => (await validateInterpretationReportTool({
      canonicalResult: value.canonicalResult,
      readingContract: value.readingContract,
      preparedContextDigest: value.realContext.preparedContextDigest,
      report: realReport(value.realContext.reportScaffold, []),
      attempt,
    })).structuredContent as { valid: boolean; nextAction: string; fallback?: unknown };
    const first = await call(1);
    expect(first.valid).toBe(false);
    expect(first.nextAction).toBe("repair-once");
    const second = await call(2);
    expect(second.valid).toBe(false);
    expect(second.nextAction).toBe("render-facts-only");
    expect(JSON.stringify(second.fallback)).not.toContain(INNER_LIFE_DOMAIN);
  });
});

describe("Bazi with the same domain on the real artifacts", () => {
  it("prepare succeeds without the Ziwei card, and the scaffold-only report is REPORT_CLOSED_BLOCK_MISMATCH (a Bazi reading never validates for this domain)", async () => {
    const fixtures = await buildInnerLifeFixtures();
    const readingContract = {
      requestType: "natal", domains: [INNER_LIFE_DOMAIN], targetPeriod: null, language: "vi",
      schoolProfileId: BAZI_SCHOOL, route: "structure", commonDomain: INNER_LIFE_DOMAIN,
    };
    const context = await prepareInterpretation({ system: "bazi", canonicalResult: fixtures.baziMale as never, readingContract: readingContract as never });
    expect(context.methodPlan.map(({ methodCardId }) => methodCardId)).not.toContain(INNER_LIFE_CARD_ID);
    const result = await validateRuntimeReport({
      canonicalResult: fixtures.baziMale as never,
      readingContract: readingContract as never,
      preparedContextDigest: context.preparedContextDigest,
      report: realReport(context.reportScaffold, []),
      attempt: 1,
    });
    expect(result.valid).toBe(false);
    expect(codesOf(result)).toContain("REPORT_CLOSED_BLOCK_MISMATCH");
  });
});
