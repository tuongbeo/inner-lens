import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import { ZIWEI_DOMAIN_PALACE } from "../../src/interpretation/domain-palace-map.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import { omdsCatalog } from "../../src/standards/catalog.js";
import { loadClaimRuleReviews } from "../../src/standards/claim-rule-review.js";
import { classifyZiweiStructuralEvidence } from "../../src/standards/ziwei-structural-evidence.js";

// Task 7 workflow clauses cite their approved claim-rule ID directly (e.g.
// `ziwei.claim.global-star-system.v1`); such an ID is real once it resolves
// to an approved record in `standards/reviews/**`, even though it is never a
// definition, school profile, method card, or dispute topic.
const approvedClaimRuleIds = new Set(
  loadClaimRuleReviews(process.cwd())
    .filter((record) => record.reviews.some(({ decision }) => decision === "approved"))
    .map((record) => record.claimRuleId as string),
);

const REVISION = "a842dd65dabdc4ce42ec9688b88ae876858a9977";
const ZHONGZHOU_SCHOOL_ID = parseCanonicalId("ziwei.school.zhongzhou.v1");
const DEFERRED_SCHOOL_IDS = [
  parseCanonicalId("ziwei.school.sanhe.v1"),
  parseCanonicalId("ziwei.school.feixing.v1"),
  parseCanonicalId("ziwei.school.qintian-sihua.v1"),
] as const;
const METHOD_IDS = [
  "ziwei.method.verify-chart.v1",
  "ziwei.method.global-star-system.v1",
  "ziwei.method.life-body-axis.v1",
  "ziwei.method.palace-network.v1",
  "ziwei.method.four-transformations.v1",
  "ziwei.method.domain-analysis.v1",
  "ziwei.method.timing.v1",
] as const;
// P3-lite: a narrow calculated-fact card (decade palace and window) that deliberately has no
// two-indicator-group major-claim gate; it is asserted separately below.
const LONG_CYCLE_ID = "ziwei.method.long-cycle.v1" as const;
const ANNUAL_CARD_ID = "ziwei.method.annual-cycle.v1" as const;
// Task 10 (career attribution layers): the classical-text-backed career attribution card, flagged
// `attributionCatalog`, ships with an empty Ziwei registry; it is asserted separately in
// test/standards/method-activation.test.ts and test/e2e/career-attribution-flow.test.ts.
const CAREER_ATTRIBUTION_ID = "ziwei.method.career-attribution.v1" as const;
// Relationship attribution Task 6: the relationship attribution card, also flagged `attributionCatalog`.
const RELATIONSHIP_ATTRIBUTION_ID = "ziwei.method.relationship-attribution.v1" as const;
// Domain framework Phase 2 Task 7: hand-written family/property extension card (unavailable until reviewed).
const FAMILY_PROPERTY_DOMAIN_ID = "ziwei.method.family-property-domain.v1" as const;
// Wave 2b Task 5: the closed-block inner-life card (unavailable; claim rule awaiting review).
const INNER_LIFE_STRUCTURE_ID = "ziwei.method.inner-life-structure.v1" as const;
const ALL_METHOD_IDS = [...METHOD_IDS, LONG_CYCLE_ID, ANNUAL_CARD_ID, CAREER_ATTRIBUTION_ID, RELATIONSHIP_ATTRIBUTION_ID, FAMILY_PROPERTY_DOMAIN_ID, INNER_LIFE_STRUCTURE_ID] as const;
const TOPICS = [
  "verify-chart",
  "global-star-system",
  "life-body-axis",
  "palace-network",
  "four-transformations",
  "domain-analysis",
  "timing",
  "long-cycle",
  "annual-cycle",
  "career-attribution",
  "relationship-attribution",
  "family-property-domain",
  "inner-life-structure",
] as const;
const VENDOR_ROOT = join(
  "standards",
  "vendor",
  "ziwei",
  "linden-ziwei-doushu-skill",
  REVISION,
);
const SOURCE_HASHES = {
  "README.md": "d78e7922d2185bab9e4b7d2ca69aabaaa0448dcae5cad8c7add74fef73af0e85",
  "SKILL.md": "1797603cfb72d66ab79470ffeb100333557fc3ba26e6f3b126f61cb078bc6640",
  "references/gongwei.md": "555f8c4dcc9b5f2146c55b341d11d5c6c90ca33393d625d917e8e5ef00cb1d3d",
  "references/pattern-library.md": "34814d46335ed66fa8ae26371248a3d8476eb56cd2bec5f86afcc1b8c81673ed",
  "references/shichen.md": "3b1ee9422222cf6e03225f3462eee866aa092477eb78707e85733943839f1638",
  "references/sihua.md": "07b98409e74ae51318fe3a9e8aa84c4dff2cd8ef7ce4d482ca5091b456622e35",
  "references/xingyao.md": "eae60d9886999ed0ff29c9a2249c0f7f8b4b36b7832f2f745859b0a252bf403d",
  "references/zhengyan.md": "65619131a2d1203f9c7063ddcd5186aad0b01acef4c11dafffc1ea1e48367234",
} as const;

function card(id: (typeof ALL_METHOD_IDS)[number]) {
  return omdsCatalog.getMethodCard(parseCanonicalId(id));
}

function resolvesInCatalog(value: string): boolean {
  const id = parseCanonicalId(value);
  if (approvedClaimRuleIds.has(id)) return true;
  for (const lookup of [
    () => omdsCatalog.getDefinition(id),
    () => omdsCatalog.getSchoolProfile(id),
    () => omdsCatalog.getMethodCard(id),
    () => omdsCatalog.getDispute(id),
  ]) {
    try {
      lookup();
      return true;
    } catch {
      // Try the next public OMDS namespace.
    }
  }
  return false;
}

function normalizationRows(markdown: string): Array<{
  locator: string;
  decision: string;
  target: string;
  reason: string;
}> {
  return markdown.split(/\r?\n/).flatMap((line) => {
    if (!line.startsWith("| ") || line.includes("upstream locator") || /^\|\s*-+/.test(line)) {
      return [];
    }
    const cells = line.split("|").slice(1, -1).map((cell) => cell.trim().replace(/^`|`$/g, ""));
    if (cells.length !== 4) return [];
    const [locator, decision, target, reason] = cells;
    if (!locator || !decision || !target || !reason) return [];
    return [{ locator, decision, target, reason }];
  });
}

function parseLineLocator(locator: string): {
  relativePath: keyof typeof SOURCE_HASHES;
  start: number;
  end: number;
} {
  const match = /^(README\.md|SKILL\.md|references\/[a-z-]+\.md)#L([1-9]\d*)-L([1-9]\d*)$/.exec(locator);
  if (match === null) throw new Error(`Invalid line locator ${locator}`);
  const relativePath = match[1] as keyof typeof SOURCE_HASHES;
  if (!Object.hasOwn(SOURCE_HASHES, relativePath)) {
    throw new Error(`Unknown vendored source path ${relativePath}`);
  }
  return { relativePath, start: Number(match[2]), end: Number(match[3]) };
}

describe("Ziwei Zhongzhou method pack", () => {
  it("exposes exactly the thirteen Zhongzhou cards in the approved order", () => {
    const school = omdsCatalog.getSchoolProfile(ZHONGZHOU_SCHOOL_ID);
    expect(school.primaryMethods).toEqual(ALL_METHOD_IDS);
    const cards = omdsCatalog.listMethodCards({
      system: "ziwei",
      schoolProfileId: school.id,
    });
    expect(cards.map(({ id }) => id)).toEqual(ALL_METHOD_IDS);
    expect(cards.map(({ topic }) => topic)).toEqual(TOPICS);
    expect(cards.every(({ schoolProfileId }) => schoolProfileId === school.id)).toBe(true);
  });

  it("selects the Zhongzhou pack against an immutable canonical result", async () => {
    const result = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
    });
    const selected = omdsCatalog.selectMethodPack({
      calculationResult: result,
      selectedMethodSchoolProfileId: ZHONGZHOU_SCHOOL_ID,
    });
    expect(selected.context).toEqual({
      system: "ziwei",
      calculationConventionSchoolProfileId: ZHONGZHOU_SCHOOL_ID,
      selectedMethodSchoolProfileId: ZHONGZHOU_SCHOOL_ID,
      selectedOptionalMethodIds: [],
    });
    expect(selected.methodCards.map(({ id }) => id)).toEqual(ALL_METHOD_IDS);
    expect(Object.isFrozen(selected)).toBe(true);
    expect(result.schoolProfileId).toBe(ZHONGZHOU_SCHOOL_ID);
  });

  it("keeps Sanhe, Feixing, and Qintian isolated and explicitly deferred", () => {
    const zhongzhou = omdsCatalog.getSchoolProfile(ZHONGZHOU_SCHOOL_ID);
    expect(zhongzhou.prohibitedMixing).toEqual(DEFERRED_SCHOOL_IDS);

    for (const schoolId of DEFERRED_SCHOOL_IDS) {
      const school = omdsCatalog.getSchoolProfile(schoolId);
      expect(school.primaryMethods, schoolId).toEqual([]);
      expect(school.optionalMethods, schoolId).toEqual([]);
      expect(school.prohibitedMixing, schoolId).toContain(ZHONGZHOU_SCHOOL_ID);
      expect(school.sources.some(({ note }) => /deferred|unavailable/i.test(note)), schoolId).toBe(true);
      expect(omdsCatalog.listMethodCards({ system: "ziwei", schoolProfileId: schoolId })).toEqual([]);
    }
  });

  it.each(DEFERRED_SCHOOL_IDS)("fails closed when selecting deferred profile %s", (schoolId) => {
    expect(() => omdsCatalog.selectMethodPack({
      calculationResult: {
        system: "ziwei",
        schemaVersion: "omds.ziwei-profile.v1",
        schoolProfileId: ZHONGZHOU_SCHOOL_ID,
      },
      selectedMethodSchoolProfileId: schoolId,
    })).toThrow(`Deferred OMDS school profile cannot be selected: ${schoolId}`);
  });

  it("enforces global-before-local and the exact palace-network composition", () => {
    const workflow = METHOD_IDS.flatMap((id) => card(id).workflow).join(" ");
    const phases = [
      "verify deterministic chart and time basis",
      "inspect the whole star system before any target palace",
      "evaluate the Life-Body axis",
      "target palace with its oppositePalaceId and both trinePalaceIds",
      "apply same-palace stars, brightness only where facts support it, Four Transformations, and modifiers",
      "retrieve supporting and counter-pattern evidence",
      "apply natal, then decade, then annual layers only when the required deterministic layer facts exist",
      "synthesize conditionally, preserving conflicts and unavailable evidence",
    ];
    let previous = -1;
    for (const phase of phases) {
      const next = workflow.indexOf(phase);
      expect(next, `missing ordered phase: ${phase}`).toBeGreaterThan(previous);
      previous = next;
    }

    const network = card("ziwei.method.palace-network.v1").workflow.join(" ");
    for (const token of [
      "PALACE_NETWORK:=target.palaceId+target.oppositePalaceId+target.trinePalaceIds[0]+target.trinePalaceIds[1]",
      "exactly four distinct palaceId values",
      "ziwei.palace-relation.opposite",
      "ziwei.palace-relation.trine",
      "do not reconstruct the network from labels",
    ]) expect(network, `missing palace-network rule ${token}`).toContain(token);
  });

  it("requires two methodological evidence groups and a counter-indicator check", () => {
    for (const id of METHOD_IDS) {
      const methodCard = card(id);
      const workflow = methodCard.workflow.join(" ");
      expect(workflow, id).toContain(
        "MAJOR_CLAIM_GATE:=at-least-two-distinct-methodological-indicator-groups+explicit-counter-indicator-check",
      );
      expect(workflow, id).toContain(
        "QUALIFYING_SUPPORT_GROUP:=group.status===SUPPORTING",
      );
      expect(workflow, id).toContain(
        "CONFLICT_GROUP:=retain-for-disclosure-and-counter-review+exclude-from-supporting-group-count",
      );
      expect(workflow, id).toContain("not statistical independence");
      expect(workflow, id).toMatch(/conflict|unavailable|insufficient/i);
      expect(methodCard.safetyPolicy.prohibitedPractices.map(({ category }) => category), id)
        .toContain("single-indicator-conclusion");
    }
  });

  it("classifies source-traceable structural groups on an actual ZiweiProfile", async () => {
    const profile = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
    });

    const result = classifyZiweiStructuralEvidence(profile, profile.lifePalaceId);

    expect(result.status).toBe("classified");
    expect(result.networkPalaceIds).toEqual([
      parseCanonicalId("ziwei.palace.life"),
      parseCanonicalId("ziwei.palace.travel"),
      parseCanonicalId("ziwei.palace.career"),
      parseCanonicalId("ziwei.palace.wealth"),
    ]);
    expect(result.groups.map(({ groupId }) => groupId)).toEqual([
      "target-same-palace",
      "trine-palaces",
      "opposite-palace",
    ]);
    expect(result.groups.every(({ counterCheckPerformed }) => counterCheckPerformed)).toBe(true);
    expect(result.groups.map(({ status }) => status)).toEqual([
      "supporting",
      "conflict",
      "conflict",
    ]);
    expect(result.supportingGroupIds).toEqual(["target-same-palace"]);
    expect(result.majorStructuralObservationAvailable).toBe(false);
    expect(result.groups.flatMap(({ supporting }) => supporting)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          palaceId: parseCanonicalId("ziwei.palace.life"),
          starId: parseCanonicalId("ziwei.star.ling-xing"),
          factIds: [parseCanonicalId("ziwei.brightness.de")],
        }),
        expect.objectContaining({
          palaceId: parseCanonicalId("ziwei.palace.travel"),
          starId: parseCanonicalId("ziwei.star.ju-men"),
          factIds: [
            parseCanonicalId("ziwei.brightness.miao"),
            parseCanonicalId("ziwei.transformation.lu"),
          ],
        }),
      ]),
    );
    expect(result.groups.flatMap(({ counter }) => counter)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          palaceId: parseCanonicalId("ziwei.palace.career"),
          starId: parseCanonicalId("ziwei.star.tai-yang"),
          factIds: [parseCanonicalId("ziwei.brightness.bu")],
        }),
        expect.objectContaining({
          palaceId: parseCanonicalId("ziwei.palace.wealth"),
          starId: parseCanonicalId("ziwei.star.tian-liang"),
          factIds: [parseCanonicalId("ziwei.brightness.xian")],
        }),
        expect.objectContaining({
          starId: parseCanonicalId("ziwei.star.wen-qu"),
          ruleIds: ["paired-star-incomplete:wen-chang+wen-qu"],
        }),
      ]),
    );
    expect(result.requestedAnalysis).toEqual({
      status: "unavailable",
      reason: "no-reviewed-canonical-domain-mapping",
    });
  });

  it("retains conflict evidence without allowing two conflict groups to open the gate", async () => {
    const profile = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
    });
    const conflictFixture = {
      ...profile,
      palaces: profile.palaces.map((palace) =>
        palace.palaceId !== profile.lifePalaceId
          ? palace
          : {
              ...palace,
              stars: palace.stars.map((star) =>
                star.starId !== parseCanonicalId("ziwei.star.ling-xing")
                  ? star
                  : {
                      ...star,
                      brightnessId: parseCanonicalId("ziwei.brightness.bu"),
                      transformationId: parseCanonicalId("ziwei.transformation.lu"),
                    },
              ),
            },
      ),
    };

    const result = classifyZiweiStructuralEvidence(
      conflictFixture,
      conflictFixture.lifePalaceId,
    );

    expect(result.groups.map(({ status }) => status)).toEqual([
      "conflict",
      "conflict",
      "conflict",
    ]);
    expect(result.groups.every(({ supporting }) => supporting.length > 0)).toBe(true);
    expect(result.groups.every(({ counter }) => counter.length > 0)).toBe(true);
    expect(result.groups.every(({ counterCheckPerformed }) => counterCheckPerformed)).toBe(true);
    expect(result.supportingGroupIds).toEqual([]);
    expect(result.majorStructuralObservationAvailable).toBe(false);
  });

  it("fails closed when the canonical palace network cannot be resolved", async () => {
    const profile = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
    });
    const lifePalace = profile.palaces.find(({ palaceId }) => palaceId === profile.lifePalaceId)!;
    const malformed = {
      ...profile,
      palaces: profile.palaces.map((palace) =>
        palace.palaceId === profile.lifePalaceId
          ? { ...palace, trinePalaceIds: [lifePalace.palaceId, lifePalace.palaceId] as const }
          : palace,
      ),
    };

    expect(classifyZiweiStructuralEvidence(malformed, malformed.lifePalaceId)).toEqual({
      status: "unavailable",
      reason: "invalid-four-palace-network",
      networkPalaceIds: [],
      groups: [],
      supportingGroupIds: [],
      counterCheckPerformed: false,
      majorStructuralObservationAvailable: false,
      requestedAnalysis: {
        status: "unavailable",
        reason: "no-reviewed-canonical-domain-mapping",
      },
    });
  });

  it("uses only emitted ZiweiProfile facts and fails closed on missing time layers", () => {
    const verify = card("ziwei.method.verify-chart.v1").workflow.join(" ");
    expect(verify).toContain("schemaVersion === omds.ziwei-profile.v1");
    expect(verify).toContain("exactly twelve palaces");
    expect(verify).toContain("display metadata is non-canonical");

    const transformations = card("ziwei.method.four-transformations.v1").workflow.join(" ");
    expect(transformations).toContain("ZiweiStarFact.transformationId");
    expect(transformations).toContain("transformationId === null");
    expect(transformations).toContain("do not derive flying paths or self-transformations");

    const timing = card("ziwei.method.timing.v1").workflow.join(" ");
    for (const token of [
      "NATAL_LAYER:=ZiweiProfile.palaces",
      "DECADE_LAYER:=unavailable-unless-separate-deterministic-canonical-facts",
      "ANNUAL_LAYER:=unavailable-unless-separate-deterministic-canonical-facts",
      "never promote display.decadal",
      "natal, then decade, then annual",
      "do not calculate a missing layer from source prose",
    ]) expect(timing, `missing time-layer boundary ${token}`).toContain(token);
  });

  it("makes every card substantive, bounded, and canonically resolvable", () => {
    for (const id of METHOD_IDS) {
      const methodCard = card(id);
      expect(methodCard.workflow.length, id).toBeGreaterThanOrEqual(6);
      expect(methodCard.workflow.join(" ").length, id).toBeGreaterThan(650);
      expect(methodCard.outputSections.length, id).toBeGreaterThanOrEqual(5);
      expect(methodCard.sources.length, id).toBeGreaterThanOrEqual(2);
      expect(methodCard.safetyPolicy.prohibitedPractices.length, id).toBeGreaterThanOrEqual(6);

      for (const requiredId of methodCard.requires) {
        expect(resolvesInCatalog(requiredId), `${id} has dangling requires ${requiredId}`).toBe(true);
      }
      const workflowIds = methodCard.workflow.join(" ").match(
        /\b(?:common|bazi|ziwei|liuyao)\.[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)+\b/g,
      ) ?? [];
      for (const workflowId of new Set(workflowIds)) {
        expect(resolvesInCatalog(workflowId), `${id} uses unresolved workflow ID ${workflowId}`).toBe(true);
      }
    }

    for (const schoolId of [ZHONGZHOU_SCHOOL_ID, ...DEFERRED_SCHOOL_IDS]) {
      const school = omdsCatalog.getSchoolProfile(schoolId);
      for (const id of [
        ...school.primaryMethods,
        ...school.optionalMethods,
        ...school.prohibitedMixing,
        ...school.disputes.map(({ topic }) => topic),
      ]) expect(resolvesInCatalog(id), `${schoolId} has dangling reference ${id}`).toBe(true);
    }
  });

  it("quarantines zhengyan and excludes high-stakes procedures from production cards", () => {
    const rows = normalizationRows(
      readFileSync("standards/references/ziwei/linden-normalization.md", "utf8"),
    );
    expect(rows.find(({ locator }) => locator === "references/zhengyan.md#L1-L416"))
      .toMatchObject({ decision: "exclude-safety", target: "quarantined-not-runtime" });
    expect(rows.find(({ locator }) => locator === "references/shichen.md#L33-L36"))
      .toMatchObject({ decision: "exclude-safety", target: "quarantined-retrospective-fitting" });
    expect(rows.find(({ locator }) => locator === "references/shichen.md#L98-L98"))
      .toMatchObject({ decision: "exclude-safety", target: "quarantined-retrospective-fitting" });

    for (const id of ALL_METHOD_IDS) {
      const methodCard = card(id);
      expect(methodCard.safetyPolicy.protectedClaims, id).toEqual(expect.arrayContaining([
        { kind: "protected-claim", domain: "accident-injury", polarity: "negated", modality: "any" },
        { kind: "protected-claim", domain: "self-harm", polarity: "negated", modality: "any" },
      ]));
      expect(methodCard.sources.some(({ locator }) => locator.startsWith("references/zhengyan.md")), id)
        .toBe(false);
      const executableFields = [
        ...methodCard.workflow,
        ...methodCard.outputSections,
        ...methodCard.supportingIndicators,
        ...methodCard.counterIndicators,
      ].join(" ");
      expect(executableFields, id).not.toMatch(
        /cancer|disease diagnosis|accident|disaster|injur(?:y|ies)|self-harm|suicide|imprisonment|death prediction|guaranteed event|retrospective fitting|numeric probability/i,
      );
    }
  });

  it("publishes an executable structural mapping and an explicit unavailable domain mapping", () => {
    const domain = card("ziwei.method.domain-analysis.v1");
    expect(domain.supportingIndicators).toEqual([
      parseCanonicalId("ziwei.brightness.miao"),
      parseCanonicalId("ziwei.brightness.wang"),
      parseCanonicalId("ziwei.brightness.de"),
    ]);
    expect(domain.counterIndicators).toEqual([
      parseCanonicalId("ziwei.brightness.bu"),
      parseCanonicalId("ziwei.brightness.xian"),
    ]);
    const workflow = domain.workflow.join(" ");
    for (const rule of [
      "BRIGHTNESS_SUPPORT:=ziwei.brightness.miao|ziwei.brightness.wang|ziwei.brightness.de",
      "BRIGHTNESS_COUNTER:=ziwei.brightness.bu|ziwei.brightness.xian",
      "BRIGHTNESS_UNAVAILABLE:=ziwei.brightness.li|ziwei.brightness.ping|null",
      "PAIR_GROUPS:=ziwei.star.zuo-fu+ziwei.star.you-bi|ziwei.star.wen-chang+ziwei.star.wen-qu|ziwei.star.tian-kui+ziwei.star.tian-yue",
      "Apply DOMAIN_PALACE_MAP:=relationship_partnership=ziwei.palace.spouse|career_authority=ziwei.palace.career|self_operating_style=ziwei.palace.life|wealth_resources=ziwei.palace.wealth, taken from the palace-domain table of the pinned linden-ziwei-doushu-skill references/gongwei.md. The map only selects the target palace for the requested domain and never supplies a person-level meaning; for wealth_resources emit structural expression only and no financial conclusion. Every other requested domain, including health_vitality, family_social and property_mobility, keeps REQUESTED_DOMAIN_MAPPING:=unavailable-no-reviewed-canonical-mapping and stays an explicit limitation.",
    ]) expect(workflow, `missing executable evidence rule ${rule}`).toContain(rule);
    const methodPack = readFileSync("skills/interpret-ziwei/references/method-pack.md", "utf8");
    expect(methodPack).toContain("DOMAIN_PALACE_MAP:=");
    expect(methodPack).toContain("ziwei.palace.spouse");
    expect(domain.sources).toContainEqual(expect.objectContaining({
      sourceId: "linden-ziwei-method-authority",
      locator: "references/gongwei.md#L11-L19",
      revision: REVISION,
    }));
    const rows = normalizationRows(
      readFileSync("standards/references/ziwei/linden-normalization.md", "utf8"),
    );
    expect(rows.find(({ locator }) => locator === "references/gongwei.md#L11-L19"))
      .toMatchObject({ decision: "adapt-procedure", target: "ziwei.method.domain-analysis.v1" });
  });

  it("keeps the card's DOMAIN_PALACE_MAP text identical to ZIWEI_DOMAIN_PALACE in both directions", () => {
    const parseMap = (text: string) => {
      const segments = [...text.matchAll(/DOMAIN_PALACE_MAP:=([^\s,]+)/g)].map((match) => match[1]!);
      expect(segments).toHaveLength(1);
      return Object.fromEntries(segments[0]!.split("|").map((pair) => {
        const [domain, palace, ...rest] = pair.split("=");
        expect(rest, pair).toEqual([]);
        return [domain, palace];
      }));
    };
    const expected = { ...ZIWEI_DOMAIN_PALACE };
    expect(parseMap(readFileSync("skills/interpret-ziwei/references/method-pack.md", "utf8"))).toEqual(expected);
    expect(parseMap(card("ziwei.method.domain-analysis.v1").workflow.join("\n"))).toEqual(expected);
  });

  it("hash-locks every inspected Linden file and covers every vendored line exactly once", () => {
    for (const [relativePath, expectedHash] of Object.entries(SOURCE_HASHES)) {
      const bytes = readFileSync(join(VENDOR_ROOT, relativePath));
      expect(createHash("sha256").update(bytes).digest("hex"), relativePath).toBe(expectedHash);
    }

    const rows = normalizationRows(
      readFileSync("standards/references/ziwei/linden-normalization.md", "utf8"),
    );
    expect(new Set(rows.map(({ locator }) => locator)).size).toBe(rows.length);
    for (const row of rows) {
      expect([
        "adopt-mechanical",
        "adapt-procedure",
        "separate-school",
        "exclude-safety",
      ]).toContain(row.decision);
      expect(row.target.length, row.locator).toBeGreaterThan(0);
      expect(row.reason.length, row.locator).toBeGreaterThan(50);
    }

    for (const relativePath of Object.keys(SOURCE_HASHES) as Array<keyof typeof SOURCE_HASHES>) {
      const lineCount = readFileSync(join(VENDOR_ROOT, relativePath), "utf8")
        .trimEnd().split(/\r?\n/).length;
      const ranges = rows
        .map((row) => ({ row, ...parseLineLocator(row.locator) }))
        .filter((range) => range.relativePath === relativePath)
        .sort((left, right) => left.start - right.start);
      expect(ranges.length, `no normalization rows for ${relativePath}`).toBeGreaterThan(0);
      expect(ranges[0]!.start, `${relativePath} must start at line 1`).toBe(1);
      for (let index = 1; index < ranges.length; index += 1) {
        expect(ranges[index]!.start, `${relativePath} gap or overlap near ${ranges[index]!.row.locator}`)
          .toBe(ranges[index - 1]!.end + 1);
      }
      expect(ranges.at(-1)!.end, `${relativePath} must end at its last line`).toBe(lineCount);
    }
  });

  it("maps every Linden method citation to its exact normalized consumer", () => {
    const rows = normalizationRows(
      readFileSync("standards/references/ziwei/linden-normalization.md", "utf8"),
    );
    const rowsByLocator = new Map(rows.map((row) => [row.locator, row] as const));

    for (const id of ALL_METHOD_IDS) {
      for (const source of card(id).sources) {
        if (source.sourceId !== "linden-ziwei-doushu-skill") continue;
        expect(source.revision).toBe(REVISION);
        const row = rowsByLocator.get(source.locator);
        expect(row, `${id} source has no exact normalization row: ${source.locator}`).toBeDefined();
        expect(["adopt-mechanical", "adapt-procedure"], `${id} cites ${row!.decision}`)
          .toContain(row!.decision);
        expect(row!.target.split(/,\s*/), `${source.locator} omits consuming card ${id}`)
          .toContain(id);
      }
    }
  });

  it("keeps the long-cycle card to calculated window facts with no interpretive output", () => {
    const longCycle = card(LONG_CYCLE_ID);
    const text = [...longCycle.workflow, ...longCycle.outputSections].join(" ");
    for (const token of [
      "temporalResult",
      "occurrences[i].palaceId",
      "scopeIds[0]",
      "startInstant",
      "endInstant",
      "Keep the monthly and daily layers as explicit report limitations",
      "annual is owned by ziwei.method.annual-cycle.v1",
    ]) expect(text, `long-cycle card omits ${token}`).toContain(token);
    expect(longCycle.requiresCountercheck).toBe(false);
    expect(longCycle.requires).toEqual(["ziwei.school.zhongzhou.v1", "ziwei.star-scope.decadal"]);
  });

  it("keeps the annual-cycle card to calculated annual facts with no interpretive output", () => {
    const annual = card(ANNUAL_CARD_ID);
    const text = [...annual.workflow, ...annual.outputSections].join(" ");
    for (const token of [
      "temporalResult",
      "occurrences[i].palaceId",
      "scopeIds[0]",
      "relationFacts[i]",
      "participantIds[0]",
      "transformationId",
      "annual-self",
      "startInstant",
      "endInstant",
      "monthly, and daily",
    ]) expect(text, `annual-cycle card omits ${token}`).toContain(token);
    expect(annual.requiresCountercheck).toBe(false);
    expect(annual.requires).toEqual(["ziwei.school.zhongzhou.v1", "ziwei.star-scope.yearly"]);
  });

  it("keeps method artifacts out of calculators and the Worker runtime graph", () => {
    const runtimeFiles = [
      "src/calculators/ziwei-calculator.ts",
      "src/calculators/ziwei/canonical-adapter.ts",
      "src/server/create-server.ts",
      "src/index.ts",
    ];
    for (const filename of runtimeFiles) {
      const source = readFileSync(filename, "utf8");
      expect(source, filename).not.toMatch(/standards\/(?:vendor|references|method-cards|schools)/);
      expect(source, filename).not.toMatch(/standards\/generated\/omds-catalog/);
    }
  });
});
