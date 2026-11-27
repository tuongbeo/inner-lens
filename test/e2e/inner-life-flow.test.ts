import { describe, expect, it } from "vitest";

import {
  BAZI_DOMAIN_UNAVAILABLE_LIMITATION,
  MAPPING_REVIEW_LIMITATION,
} from "../../src/interpretation/runtime/domain-limitations.js";
import { prepareInterpretation } from "../../src/interpretation/runtime/prepare-interpretation.js";
import {
  CLOSED_BLOCK_TEXT,
  INNER_LIFE_CARD_ID,
  INNER_LIFE_DOMAIN,
  type ClosedLanguage,
} from "../support/closed-block-2b.js";
import { buildInnerLifeFixtures } from "../support/inner-life-fixture.js";
import { BAZI_SCHOOL, planIds, prepareZiwei, type ChartKey } from "../support/inner-life-helpers.js";

/**
 * Wave 2b end to end (design 2026-11-27 sections 2-4, test plan 10.1/10.3): real prepareInterpretation, no mocks,
 * anonymized charts. Expected text is literal in test/support/closed-block-2b.ts.
 *
 * Open, deliberately NOT pinned: D4 (MINOR/MAJOR), E4 (wording of the professional-support sentence and where it
 * lives in SERVER_INSTRUCTIONS), E5. TODO(E4): once the wording is approved, add a test that pins the refusal and
 * support sentences in SERVER_INSTRUCTIONS (pinning wording proves presence, not model behaviour).
 */

const LANGUAGES: readonly ClosedLanguage[] = ["vi", "en"];
const CHARTS: readonly ChartKey[] = ["male", "female", "acentricMale"];

describe("inner_life_leisure plans the closed card and its mandatory limitations", () => {
  for (const chart of CHARTS) {
    for (const language of LANGUAGES) {
      it(`${chart}/${language}: the card is planned active and the scaffold carries L and the AI-review mapping line`, async () => {
        const { context } = await prepareZiwei({ chart, language });
        expect(planIds(context)).toContain(INNER_LIFE_CARD_ID);
        expect(context.methodPlan.find(({ methodCardId }) => methodCardId === INNER_LIFE_CARD_ID)?.status).toBe("active");
        const limitations = context.reportScaffold.limitations;
        expect(limitations).toContain(CLOSED_BLOCK_TEXT[language].limitation);
        expect(limitations).toContain(MAPPING_REVIEW_LIMITATION[language]);
        // The limitation appears once: L is a single mandatory line, not duplicated by a second source.
        expect(limitations.filter((line) => line === CLOSED_BLOCK_TEXT[language].limitation)).toHaveLength(1);
      });
    }
  }

  it.each(LANGUAGES)("%s: on the real artifacts (card not yet activated) the card is planned unavailable with the verbatim limitation", async (language) => {
    const { realContext } = await prepareZiwei({ chart: "male", language });
    expect(realContext.methodPlan.find(({ methodCardId }) => methodCardId === INNER_LIFE_CARD_ID)?.status).toBe("unavailable");
    expect(realContext.reportScaffold.limitations).toContain(`Method ${INNER_LIFE_CARD_ID} is unavailable.`);
    expect(realContext.reportScaffold.limitations).toContain(CLOSED_BLOCK_TEXT[language].limitation);
  });

  it("the scaffold hands out no block and no section content for this card (server only selects the template)", async () => {
    const { context } = await prepareZiwei({ chart: "male" });
    expect(context.reportScaffold.structuralDiagnosis).toEqual([]);
    expect(context.reportScaffold.domainAnalysis).toEqual([]);
    expect(context.reportScaffold.scenarios).toEqual([]);
    expect(context.reportScaffold.recommendations).toEqual([]);
    expect(context.reportScaffold.timeline).toEqual([]);
  });

  it("the reading contract keeps inner_life_leisure as both common domain and method domain", async () => {
    const { context } = await prepareZiwei({ chart: "male" });
    expect(context.readingContract.commonDomain).toBe(INNER_LIFE_DOMAIN);
    expect(context.readingContract.domains).toEqual([INNER_LIFE_DOMAIN]);
  });
});

describe("every other common domain leaves the card out of the plan (H1, H4)", () => {
  // Negative scoping bites since Task 5 registered the card (unavailable): a card outside its domain must add no
  // plan entry and no "is unavailable" scaffold line to any other reading.
  const OTHERS: readonly (readonly [string | undefined, string])[] = [
    ["health_vitality", "health"],
    ["specific_decision_event", "career"],
    ["self_operating_style", "life"],
    ["family_social", "social"],
    ["career_authority", "career"],
    ["wealth_resources", "wealth"],
    ["relationship_partnership", "relationship"],
    ["property_mobility", "mobility"],
    [undefined, "career"],
  ];

  it.each(OTHERS)("commonDomain %s: no plan entry and no extra limitation about the card or L", async (commonDomain, domain) => {
    for (const language of LANGUAGES) {
      const { context } = await prepareZiwei({ chart: "male", language, commonDomain, domains: [domain] });
      expect(planIds(context)).not.toContain(INNER_LIFE_CARD_ID);
      const joined = context.reportScaffold.limitations.join("\n");
      expect(joined).not.toContain(INNER_LIFE_CARD_ID);
      expect(joined).not.toContain(CLOSED_BLOCK_TEXT[language].limitation);
      expect(joined).not.toContain("inner-life");
    }
  });
});

describe("Bazi has no reviewed structure for inner_life_leisure", () => {
  it.each(LANGUAGES)("%s: carries the unavailable limitation and no card or block", async (language) => {
    const fixtures = await buildInnerLifeFixtures();
    const context = await prepareInterpretation({
      system: "bazi",
      canonicalResult: fixtures.baziMale as never,
      // Cast: "inner_life_leisure" is outside the CommonDomain union until the enum is added.
      readingContract: {
        requestType: "natal",
        domains: [INNER_LIFE_DOMAIN],
        targetPeriod: null,
        language,
        schoolProfileId: BAZI_SCHOOL,
        route: "structure",
        commonDomain: INNER_LIFE_DOMAIN,
      } as never,
    });
    expect(context.reportScaffold.limitations).toContain(BAZI_DOMAIN_UNAVAILABLE_LIMITATION[language]);
    expect(context.reportScaffold.domainAnalysis).toEqual([]);
    expect(planIds(context).filter((id) => id.includes("inner-life") || id.startsWith("ziwei."))).toEqual([]);
  });
});

describe("what the runtime cannot check", () => {
  // Hard stop (design section 4): questions about a third person, a decision, or mental health are recognised by
  // the MODEL from the instructions; the validator never sees the question text. Nothing here pretends to test
  // model behaviour.
  it.todo("third-person, decision and mental-health questions are not checkable at runtime; waiting on E4 for the instruction wording; covered by the manual A2 checklist");
});
