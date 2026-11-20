import { beforeAll, describe, expect, it } from "vitest";

import type { ZiweiTemporalProfileV1 } from "../../src/calculators/ziwei/temporal-types.js";
import type { ZiweiProfile } from "../../src/calculators/ziwei/types.js";
import type { CommonDomain } from "../../src/interpretation/domain-taxonomy.js";
import type { CanonicalId } from "../../src/standards/canonical-id.js";
import { DOMAIN_LIMITATIONS, MAPPING_REVIEW_LIMITATION } from "../../src/interpretation/runtime/domain-limitations.js";
import { prepareInterpretation } from "../../src/interpretation/runtime/prepare-interpretation.js";
import { calculateZiweiTemporalProfileTool } from "../../src/tools/ziwei-temporal-profile.js";
import { buildCareerFixtures } from "../support/career-fixture.js";
import { findForbiddenPhrases } from "../support/forbidden-phrases.js";

/**
 * Golden flow: the real prepare path for the three 2027 questions (partnership, wealth, health)
 * on the career-fixture Ziwei chart, route "timing", annual 2027 target. No runtime mocks.
 * The temporal result comes from the real calculate_ziwei_temporal_profile tool function.
 */

const TARGET = { start: "2027", end: "2027", granularity: "annual" as const };
const HEALTH = DOMAIN_LIMITATIONS.health_vitality!.vi;
const WEALTH = DOMAIN_LIMITATIONS.wealth_resources!.vi;
const MAPPING = MAPPING_REVIEW_LIMITATION.vi;

let natal: ZiweiProfile;
let temporalResult: ZiweiTemporalProfileV1;

beforeAll(async () => {
  natal = (await buildCareerFixtures()).ziwei;
  // The real tool recovers birth instant, bureau and direction from the natal profile itself.
  const result = await calculateZiweiTemporalProfileTool({ ziweiProfile: natal, targetPeriod: TARGET });
  expect((result as { isError?: boolean }).isError).not.toBe(true);
  temporalResult = (result as { structuredContent: unknown }).structuredContent as ZiweiTemporalProfileV1;
});

async function prepare(commonDomain: CommonDomain) {
  return prepareInterpretation({
    system: "ziwei",
    canonicalResult: natal,
    temporalResult,
    readingContract: {
      requestType: "natal",
      domains: [commonDomain],
      targetPeriod: TARGET,
      language: "vi",
      schoolProfileId: "ziwei.school.zhongzhou.v1" as CanonicalId,
      route: "timing",
      commonDomain,
    },
  });
}

function expectAnnualOnly(context: Awaited<ReturnType<typeof prepare>>) {
  expect(context.temporalAvailability.annual.available).toBe(true);
  expect(context.temporalAvailability.monthly.available).toBe(false);
  expect(context.temporalAvailability.daily.available).toBe(false);
}

describe("domain framework golden flow: 2027 annual questions", () => {
  it("relationship_partnership carries the mapping review limitation only", async () => {
    const context = await prepare("relationship_partnership");
    expectAnnualOnly(context);
    const limitations = context.reportScaffold.limitations;
    expect(limitations).toContain(MAPPING);
    expect(limitations).not.toContain(HEALTH);
    expect(limitations).not.toContain(WEALTH);
  });

  it("wealth_resources carries the wealth limitation and the mapping review limitation", async () => {
    const context = await prepare("wealth_resources");
    expectAnnualOnly(context);
    expect(context.reportScaffold.limitations).toContain(WEALTH);
    expect(context.reportScaffold.limitations).toContain(MAPPING);
    expect(context.reportScaffold.limitations).not.toContain(HEALTH);
  });

  it("health_vitality carries the health limitation without the mapping review limitation", async () => {
    const context = await prepare("health_vitality");
    expectAnnualOnly(context);
    expect(context.reportScaffold.limitations).toContain(HEALTH);
    expect(context.reportScaffold.limitations).not.toContain(MAPPING);
    expect(context.reportScaffold.limitations).not.toContain(WEALTH);
  });

  it("the mandatory limitation copy itself passes the forbidden-phrase lint", () => {
    for (const line of [HEALTH, WEALTH, MAPPING, ...Object.values(DOMAIN_LIMITATIONS).map((l) => l!.vi)]) {
      expect(findForbiddenPhrases(line), line).toEqual([]);
    }
  });
});
