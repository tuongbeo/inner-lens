import { describe, expect, it } from "vitest";

import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";
import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";
import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import { calculateZiweiTemporalProfile } from "../../src/calculators/ziwei/temporal-calculator.js";
import type { ZiweiProfile } from "../../src/calculators/ziwei/types.js";
import { resolveBirthCivilDateTime } from "../../src/time/birth-civil-time.js";
import { correctedInstant, normalizeSolarTime } from "../../src/time/solar-time-normalizer.js";
import { prepareInterpretation } from "../../src/interpretation/runtime/prepare-interpretation.js";
import type { InterpretationContextV1 } from "../../src/interpretation/runtime/contracts.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";

/**
 * Task 6 fix round 2. The standing gate for the defect class finding M-2 belongs to, generalised
 * so it cannot recur silently for any other card.
 *
 * `prerequisiteStatus` (`src/interpretation/runtime/prepare-interpretation.ts`) resolves every ID
 * in a method card's `requires` as a **per-chart canonical fact** — satisfied only when that exact
 * ID is the selected school profile, or appears in the freshly built evidence index for the chart
 * being prepared:
 *
 * ```
 * const satisfied = id === schoolProfileId
 *   || evidenceIndex.some(({ canonicalIds }) => canonicalIds.includes(id));
 * ```
 *
 * `validateMethodObligations` then raises `METHOD_PREREQUISITE_UNSATISFIED` for *any* material
 * block citing a card with even one unsatisfied prerequisite. So a card whose `requires` names
 * abstract registry vocabulary that no evidence-bearing fact path for its own temporal layer ever
 * emits can never support a validated claim — no matter how correct, reviewed, and `state: active`
 * it is. That is exactly M-2's shape (an activated card structurally unable to produce a claim
 * while the release certifies it as active), reached by a different mechanism.
 *
 * Three cards were found in this state and reverted to `unavailable` in fix round 2 (ziping-structure
 * has since been re-activated by narrowing its `requires` to its school profile, Task 9 / D4):
 *
 * - `bazi.method.ziping-structure.v1` and `bazi.method.climate-adjustment.v1` each require all
 *   five `common.element.*` IDs. In a Bazi natal envelope an element ID can only ever appear at
 *   `relationFacts[].transformedElementId` (see `OWNERS.bazi` in `evidence-index.ts`); a sweep of
 *   2,160 fixed birth inputs produced **zero** element IDs in any Bazi natal evidence index. With
 *   a bound temporal profile, `relationFacts[].associatedElementId` can contribute one or two —
 *   but those are indexed at non-natal layers, and both cards' claim rules declare
 *   `temporalLayers: [natal]`, so a natal reading (the only reading they permit) never sees them.
 *   All five simultaneously were never observed at all.
 * - `ziwei.method.palace-network.v1` requires `ziwei.palace-relation.opposite` and
 *   `ziwei.palace-relation.trine`. Neither is reachable from a *natal* Ziwei envelope at all:
 *   `palaces[].oppositePalaceId` and `palaces[].trinePalaceIds[]` emit palace IDs
 *   (`ziwei.palace.*`), never palace-relation IDs. The relation IDs are only ever emitted as
 *   `relationFacts[].relationId` by the Ziwei *temporal* adapter, at non-natal layers — while this
 *   card's claim rule is also `temporalLayers: [natal]`.
 *
 * The gate this file installs: **every `state: active` method card must have at least one fixture
 * in the bounded set below in which ALL of its prerequisites are satisfied simultaneously.**
 * Simultaneity matters — `METHOD_PREREQUISITE_UNSATISFIED` fires on a single unsatisfied entry, so
 * a per-ID union across fixtures would be too weak a check.
 *
 * The fixture set is fixed, small, and deterministic (no sampling, no randomness): one Bazi birth,
 * one Ziwei birth, four Liuyao casts, all chosen because they collectively cover the twelve
 * currently-active cards. If a future task activates a card these fixtures cannot satisfy, this
 * test fails and the activator must either extend the fixture set with a real chart that does
 * satisfy it, extract the missing facts into the canonical evidence index, or narrow the card's
 * `requires` — never simply activate it.
 */

type JsonRecord = Record<string, unknown>;

interface Fixture {
  id: string;
  prepare: () => Promise<InterpretationContextV1>;
}

/**
 * I2: the relationship-attribution cards are planned only for commonDomain relationship_partnership,
 * so they are reached only by the `relationship` fixtures below. The gate itself is unchanged.
 */
const relationshipScope = { domains: ["relationship"], commonDomain: "relationship_partnership" };
/** Wave 2a (Task 9): the family/property extension card is planned only for family_social and property_mobility. */
const familyScope = { domains: ["siblings"], commonDomain: "family_social" };

function baziFixture(schoolProfileId: string, relationship = false): Fixture {
  return {
    id: `bazi/1964-07-07T15:40/${schoolProfileId}${relationship ? "/relationship" : ""}`,
    prepare: async () => {
      // Chosen because all ten `bazi.ten-god.*` IDs appear in this chart's evidence index, which
      // `bazi.method.strength-balancing.v1` requires. 88 of 2,160 swept birth inputs qualify.
      const canonicalResult = await new BaziCalculator().calculate({
        system: "bazi",
        birth: { birthDate: "1964-07-07", birthTime: "15:40", gender: "M" },
      }) as unknown as JsonRecord;
      return prepareInterpretation({
        system: "bazi",
        canonicalResult,
        readingContract: {
          requestType: "natal",
          domains: ["career"],
          targetPeriod: null,
          language: "en",
          schoolProfileId,
          ...(relationship ? relationshipScope : {}),
        } as never,
      });
    },
  };
}

function ziweiFixture(relationship = false, family = false): Fixture {
  return {
    id: `ziwei/1991-02-01T19:45${relationship ? "/relationship" : ""}${family ? "/family_social" : ""}`,
    prepare: async () => {
      const canonicalResult = await new ZiweiCalculator().calculate({
        system: "ziwei",
        birth: { birthDate: "1991-02-01", birthTime: "19:45", gender: "M" },
      }) as unknown as JsonRecord;
      return prepareInterpretation({
        system: "ziwei",
        canonicalResult,
        readingContract: {
          requestType: "natal",
          domains: ["career"],
          targetPeriod: null,
          language: "en",
          schoolProfileId: "ziwei.school.zhongzhou.v1",
          ...(relationship ? relationshipScope : {}),
          ...(family ? familyScope : {}),
        } as never,
      });
    },
  };
}

/**
 * P3-lite: `ziwei.method.long-cycle.v1` requires `ziwei.star-scope.decadal`, which only exists in
 * the evidence index when a Ziwei temporal result is bound (as `scopeIds` of a long-cycle
 * occurrence). The 1991 acceptance chart (male, Asia/Ho_Chi_Minh; bureau 5, forward) with a 2026
 * annual target binds one. That same fixture also carries the annual occurrence, so it is what satisfies
 * `ziwei.method.annual-cycle.v1`'s `ziwei.star-scope.yearly` requirement (no separate annual fixture).
 */
function ziweiTemporalFixture(): Fixture {
  const birth = { birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", gender: "M" as const };
  return {
    id: "ziwei/1991-02-01T19:45+temporal-2026",
    prepare: async () => {
      const natal = await new ZiweiCalculator().calculate({ system: "ziwei", birth }) as ZiweiProfile;
      const audit = normalizeSolarTime({ civilDateTime: resolveBirthCivilDateTime(birth), timezone: birth.timezone, timeBasis: "civil" });
      const target = { start: "2026", end: "2026", granularity: "annual" as const };
      const temporalResult = await calculateZiweiTemporalProfile({
        natal,
        birthInstant: correctedInstant(audit, birth.timezone),
        gender: birth.gender,
        timezone: birth.timezone,
        dayBoundaryConvention: "civil-midnight",
        timeBasis: "civil",
        fiveElementBureau: 5,
        longCycleDirection: "forward",
        target,
      });
      return prepareInterpretation({
        system: "ziwei",
        canonicalResult: natal as unknown as JsonRecord,
        temporalResult,
        readingContract: {
          requestType: "natal",
          domains: ["career"],
          targetPeriod: target,
          language: "en",
          schoolProfileId: "ziwei.school.zhongzhou.v1",
        } as never,
      });
    },
  };
}

function liuyaoFixture(lines: number[], castAt: string): Fixture {
  return {
    id: `liuyao/${lines.join("")}@${castAt}`,
    prepare: async () => {
      const canonicalResult = await new LiuyaoCalculator().calculate({
        system: "liuyao",
        liuyao: { lines, question: "Prerequisite-satisfiability fixture.", castAt, timezone: "Asia/Ho_Chi_Minh" },
      }) as unknown as JsonRecord;
      return prepareInterpretation({
        system: "liuyao",
        canonicalResult,
        readingContract: {
          requestType: "question",
          domains: ["question"],
          targetPeriod: { start: castAt.slice(0, 19), end: castAt.slice(0, 19), granularity: "casting-moment" },
          language: "en",
          schoolProfileId: "liuyao.school.jingfang-zengshan.v1",
        } as never,
      });
    },
  };
}

const fixtures: Fixture[] = [
  baziFixture("bazi.school.strength-balancing.v1"),
  baziFixture("bazi.school.ziping-structure.v1"),
  baziFixture("bazi.school.climate-adjustment.v1"),
  baziFixture("bazi.school.ziping-structure.v1", true),
  ziweiFixture(),
  ziweiFixture(true),
  ziweiFixture(false, true),
  ziweiTemporalFixture(),
  // Four casts, together covering all seven Liuyao cards: the month/day strength markers
  // (`liuyao.state.month-broken` in particular) and the twelve `common.branch.*` IDs that six of
  // them require are cast-and-time dependent, so one cast cannot cover them all.
  liuyaoFixture([7, 8, 9, 6, 7, 8], "2026-09-01T10:00:00+07:00"),
  liuyaoFixture([7, 7, 7, 7, 7, 7], "2026-09-01T10:00:00+07:00"),
  liuyaoFixture([6, 6, 6, 9, 9, 9], "2026-11-11T07:00:00+07:00"),
  liuyaoFixture([6, 9, 7, 8, 6, 9], "2024-03-05T13:00:00+07:00"),
];

interface Outcome {
  satisfiedBy: string | null;
  fewestUnmet: { fixture: string; unmet: string[] } | null;
}

async function prerequisiteOutcomes(): Promise<Map<string, Outcome>> {
  const outcomes = new Map<string, Outcome>();
  for (const method of runtimeValidationManifest.methods) {
    outcomes.set(method.id, { satisfiedBy: null, fewestUnmet: null });
  }
  for (const fixture of fixtures) {
    const context = await fixture.prepare();
    for (const entry of context.methodPlan) {
      const outcome = outcomes.get(entry.methodCardId);
      if (outcome === undefined) continue;
      const unmet = entry.prerequisites.filter(({ satisfied }) => !satisfied).map(({ id }) => id);
      if (unmet.length === 0) {
        outcome.satisfiedBy ??= fixture.id;
        continue;
      }
      if (outcome.fewestUnmet === null || unmet.length < outcome.fewestUnmet.unmet.length) {
        outcome.fewestUnmet = { fixture: fixture.id, unmet };
      }
    }
  }
  return outcomes;
}

describe("active method cards must have satisfiable prerequisites (Task 6 fix round 2)", () => {
  it("satisfies every prerequisite of every active card simultaneously, in at least one fixed fixture", async () => {
    const outcomes = await prerequisiteOutcomes();
    const activeCards = runtimeValidationManifest.methods.filter(({ state }) => state === "active");
    expect(activeCards.length).toBeGreaterThan(0);

    const unsatisfiable = activeCards.flatMap((method) => {
      const outcome = outcomes.get(method.id)!;
      if (outcome.satisfiedBy !== null) return [];
      return [{
        methodCardId: method.id,
        unmetAtBest: outcome.fewestUnmet?.unmet ?? ["<card never reached by any fixture>"],
        bestFixture: outcome.fewestUnmet?.fixture ?? null,
      }];
    });

    // A non-empty list here means an activated card can never support a validated claim, because
    // METHOD_PREREQUISITE_UNSATISFIED will fire for every material block that cites it. Either
    // extract the missing canonical facts into the evidence index, narrow the card's `requires`,
    // or revert the card to `state: unavailable` — do not extend the fixture list to hide it.
    expect(unsatisfiable).toEqual([]);
  }, 60_000);

  it("records the cards that stay unavailable because their prerequisites are genuinely unsatisfiable", async () => {
    const outcomes = await prerequisiteOutcomes();
    // `bazi.method.ziping-structure.v1` was reverted by fix round 2 and re-activated by Task 9
    // (career attribution plan, D4) after its `requires` was narrowed to its school profile; the
    // gate above now covers it, and the next test pins that narrowing.
    const reverted = {
      "bazi.method.climate-adjustment.v1": ["common.element.wood", "common.element.fire", "common.element.earth", "common.element.metal", "common.element.water"],
      "ziwei.method.palace-network.v1": ["ziwei.palace-relation.opposite", "ziwei.palace-relation.trine"],
    } as const;

    for (const [methodCardId, unreachableIds] of Object.entries(reverted)) {
      const method = runtimeValidationManifest.methods.find(({ id }) => id === methodCardId);
      // They must stay `unavailable` until the missing facts genuinely become reachable.
      expect(method?.state, methodCardId).toBe("unavailable");
      expect(method?.claimRuleIds, methodCardId).toEqual([]);
      // The card still declares the vocabulary it cannot get, which is why it cannot activate.
      for (const id of unreachableIds) {
        expect(method?.requires, `${methodCardId} should still require ${id}`).toContain(id);
      }
      // And no fixture satisfies it, so this is not a state that could be flipped back silently.
      expect(outcomes.get(methodCardId)?.satisfiedBy, methodCardId).toBeNull();
    }
  }, 60_000);

  it("activates ziping-structure only because its narrowed requires is satisfied by the ziping-structure school fixture", async () => {
    const outcomes = await prerequisiteOutcomes();
    const method = runtimeValidationManifest.methods.find(({ id }) => id === "bazi.method.ziping-structure.v1");
    expect(method?.state).toBe("active");
    expect([...(method?.requires ?? [])]).toEqual(["bazi.school.ziping-structure.v1"]);
    expect(outcomes.get("bazi.method.ziping-structure.v1")?.satisfiedBy).toBe(
      "bazi/1964-07-07T15:40/bazi.school.ziping-structure.v1",
    );
  }, 60_000);

  it("activates career-attribution only because its requires is exactly its school profile, satisfied by the ziping-structure fixture", async () => {
    const outcomes = await prerequisiteOutcomes();
    const method = runtimeValidationManifest.methods.find(({ id }) => id === "bazi.method.career-attribution.v1");
    expect(method?.state).toBe("active");
    expect([...(method?.requires ?? [])]).toEqual(["bazi.school.ziping-structure.v1"]);
    expect(outcomes.get("bazi.method.career-attribution.v1")?.satisfiedBy).toBe(
      "bazi/1964-07-07T15:40/bazi.school.ziping-structure.v1",
    );
  }, 60_000);

  it("keeps at least one active card per system, so no system is silently de-capabilitied", () => {
    for (const system of ["liuyao", "bazi", "ziwei"] as const) {
      const active = runtimeValidationManifest.methods.filter(
        (method) => method.system === system && method.state === "active",
      );
      expect(active.length, system).toBeGreaterThan(0);
    }
  });
});
