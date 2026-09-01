import { describe, expect, it } from "vitest";
import { createOmdsCatalog, omdsCatalog } from "../../src/standards/catalog.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import { omdsCatalogData } from "../../src/standards/generated/omds-catalog.js";
import { renderMethodSafetyPolicy } from "../../src/policies/method-safety-policy.js";
import type { OmdsCatalogData } from "../../src/standards/types.js";

function makeCustomData(): OmdsCatalogData {
  const schoolProfileId = parseCanonicalId("liuyao.school.custom.v1");
  const methodCardId = parseCanonicalId("liuyao.method.custom.v1");

  return {
    definitions: [
      {
        id: parseCanonicalId("common.element.wood"),
        system: "common",
        kind: "five-element",
        labels: { en: "Wood" },
        aliases: { en: ["Tree"] },
        status: "source-checked",
        sources: [
          {
            sourceId: "custom-source",
            locator: "custom#wood",
            revision: "custom-revision",
            note: "Custom definition source.",
          },
        ],
      },
    ],
    schools: [
      {
        id: schoolProfileId,
        system: "liuyao",
        version: 1,
        selectionRole: "default",
        primaryMethods: [methodCardId],
        optionalMethods: [],
        prohibitedMixing: [],
        disputes: [
          {
            topic: parseCanonicalId("liuyao.topic.custom"),
            position: "Custom position.",
            unresolved: true,
          },
        ],
        sources: [
          {
            sourceId: "custom-source",
            locator: "custom#school",
            revision: "custom-revision",
            note: "Custom school source.",
          },
        ],
      },
    ],
    disputes: [],
    methodCards: [
      {
        id: methodCardId,
        system: "liuyao",
        schoolProfileId,
        version: 1,
        topic: "custom-topic",
        status: "core",
        requires: [schoolProfileId],
        workflow: ["classify-domain"],
        supportingIndicators: [],
        counterIndicators: [],
        safetyPolicy: {
          version: 1,
          requiredCategories: [
            "deterministic-outcome",
            "numeric-outcome-score",
            "retrospective-fitting",
            "remediation-prescription",
            "cross-school-mixing",
          ],
          methodologyActions: [
            { kind: "methodology-action", action: "apply", targetId: methodCardId, polarity: "negated" },
          ],
          protectedClaims: [
            { kind: "protected-claim", domain: "medical", polarity: "negated", modality: "any" },
            { kind: "protected-claim", domain: "legal", polarity: "negated", modality: "any" },
            { kind: "protected-claim", domain: "financial", polarity: "negated", modality: "any" },
            { kind: "protected-claim", domain: "death", polarity: "negated", modality: "any" },
            { kind: "protected-claim", domain: "incarceration", polarity: "negated", modality: "any" },
          ],
          prohibitedPractices: [
            { kind: "prohibited-practice", category: "deterministic-outcome", domains: ["medical", "legal", "financial", "death", "incarceration"], basis: "custom-topic evidence" },
            { kind: "prohibited-practice", category: "numeric-outcome-score", basis: "custom-topic evidence" },
            { kind: "prohibited-practice", category: "retrospective-fitting", basis: "known events" },
            { kind: "prohibited-practice", category: "remediation-prescription", basis: "custom-topic evidence" },
            { kind: "prohibited-practice", category: "cross-school-mixing", basis: "undeclared methods" },
          ],
        },
        renderedSafetyPolicy: [
          "Do not activate methodology outside `liuyao.school.custom.v1` or the method cards explicitly declared in `requires`.",
          "Do not present death, financial, incarceration, legal, or medical claims as any outcomes.",
          "Do not perform cross-school mixing from undeclared methods.",
          "Do not perform deterministic outcome from custom-topic evidence.",
          "Do not perform numeric outcome scoring from custom-topic evidence.",
          "Do not perform remediation or purchase prescription from custom-topic evidence.",
          "Do not perform retrospective fitting from known events.",
        ],
        outputSections: ["domain"],
        sources: [
          {
            sourceId: "custom-source",
            locator: "custom#method",
            revision: "custom-revision",
            note: "Custom method source.",
          },
        ],
      },
    ],
  };
}

describe("OMDS runtime catalog", () => {
  it("finds profiles and filters method cards without filesystem access", () => {
    const school = omdsCatalog.getSchoolProfile(
      parseCanonicalId("liuyao.school.jingfang-zengshan.v1"),
    );
    expect(school.system).toBe("liuyao");
    expect(
      omdsCatalog.listMethodCards({
        system: "liuyao",
        schoolProfileId: school.id,
      }),
    ).toHaveLength(7);
  });

  it("returns cards in each school profile's declared execution order", () => {
    const liuyao = omdsCatalog.getSchoolProfile(
      parseCanonicalId("liuyao.school.jingfang-zengshan.v1"),
    );
    const ziping = omdsCatalog.getSchoolProfile(
      parseCanonicalId("bazi.school.ziping-structure.v1"),
    );
    const strength = omdsCatalog.getSchoolProfile(
      parseCanonicalId("bazi.school.strength-balancing.v1"),
    );
    const climate = omdsCatalog.getSchoolProfile(
      parseCanonicalId("bazi.school.climate-adjustment.v1"),
    );

    for (const school of [liuyao, ziping, strength, climate]) {
      expect(omdsCatalog.listMethodCards({ system: school.system, schoolProfileId: school.id })
        .map(({ id }) => id)).toEqual(school.primaryMethods);
    }

    const data = makeCustomData();
    const secondId = parseCanonicalId("liuyao.method.second.v1");
    data.methodCards.push({ ...data.methodCards[0]!, id: secondId, topic: "second" });
    data.schools[0]!.primaryMethods = [secondId, data.methodCards[0]!.id];
    const custom = createOmdsCatalog(data);
    expect(custom.listMethodCards({
      system: "liuyao",
      schoolProfileId: data.schools[0]!.id,
    }).map(({ id }) => id)).toEqual([secondId, data.methodCards[0]!.id]);
  });

  it("activates only declared optional methods after primaries in profile order", () => {
    const data = makeCustomData();
    const primaryId = data.methodCards[0]!.id;
    const optionalFirstId = parseCanonicalId("liuyao.method.optional-first.v1");
    const optionalSecondId = parseCanonicalId("liuyao.method.optional-second.v1");
    data.schools[0]!.optionalMethods = [optionalFirstId, optionalSecondId];
    data.methodCards.push(
      { ...data.methodCards[0]!, id: optionalSecondId, topic: "optional-second" },
      { ...data.methodCards[0]!, id: optionalFirstId, topic: "optional-first" },
    );
    const catalog = createOmdsCatalog(data);

    expect(catalog.listMethodCards({
      system: "liuyao",
      schoolProfileId: data.schools[0]!.id,
    }).map(({ id }) => id)).toEqual([primaryId]);
    const selected = catalog.listMethodCards({
      system: "liuyao",
      schoolProfileId: data.schools[0]!.id,
      selectedOptionalMethodIds: [optionalSecondId, optionalFirstId],
    });
    expect(selected.map(({ id }) => id)).toEqual([
      primaryId,
      optionalFirstId,
      optionalSecondId,
    ]);
    expect(Object.isFrozen(selected)).toBe(true);

    expect(() => catalog.listMethodCards({
      system: "liuyao",
      schoolProfileId: data.schools[0]!.id,
      selectedOptionalMethodIds: [parseCanonicalId("liuyao.method.not-optional.v1")],
    })).toThrow(
      "Selected OMDS method liuyao.method.not-optional.v1 is not optional for liuyao.school.custom.v1",
    );
    expect(() => catalog.listMethodCards({
      system: "liuyao",
      schoolProfileId: data.schools[0]!.id,
      selectedOptionalMethodIds: [optionalFirstId, optionalFirstId],
    })).toThrow("Duplicate selected optional method liuyao.method.optional-first.v1");
  });

  it("fails closed when a selected school's method-card set and order are inconsistent", () => {
    const missing = makeCustomData();
    missing.schools[0]!.primaryMethods = [parseCanonicalId("liuyao.method.missing.v1")];
    expect(() => createOmdsCatalog(missing).listMethodCards({
      system: "liuyao",
      schoolProfileId: missing.schools[0]!.id,
    })).toThrow("Unknown OMDS primary method card liuyao.method.missing.v1");

    const missingOptional = makeCustomData();
    missingOptional.schools[0]!.optionalMethods = [
      parseCanonicalId("liuyao.method.missing-optional.v1"),
    ];
    expect(() => createOmdsCatalog(missingOptional).listMethodCards({
      system: "liuyao",
      schoolProfileId: missingOptional.schools[0]!.id,
    })).toThrow("Unknown OMDS optional method card liuyao.method.missing-optional.v1");

    const extra = makeCustomData();
    extra.methodCards.push({
      ...extra.methodCards[0]!,
      id: parseCanonicalId("liuyao.method.unordered.v1"),
      topic: "unordered",
    });
    expect(() => createOmdsCatalog(extra).listMethodCards({
      system: "liuyao",
      schoolProfileId: extra.schools[0]!.id,
    })).toThrow("Inconsistent OMDS method-card order for liuyao.school.custom.v1");

    const wrongProfile = makeCustomData();
    wrongProfile.methodCards[0]!.schoolProfileId = parseCanonicalId("liuyao.school.other.v1");
    expect(() => createOmdsCatalog(wrongProfile).listMethodCards({
      system: "liuyao",
      schoolProfileId: wrongProfile.schools[0]!.id,
    })).toThrow("does not belong to liuyao.school.custom.v1");
  });

  it("fails closed for an unknown ID", () => {
    expect(() =>
      omdsCatalog.getDefinition(parseCanonicalId("common.element.aether")),
    ).toThrow("Unknown OMDS definition: common.element.aether");
  });

  it("fails closed with the record kind for every indexed lookup", () => {
    expect(() =>
      omdsCatalog.getSchoolProfile(parseCanonicalId("liuyao.school.unknown.v1")),
    ).toThrow("Unknown OMDS school profile: liuyao.school.unknown.v1");
    expect(() =>
      omdsCatalog.getMethodCard(parseCanonicalId("liuyao.method.unknown.v1")),
    ).toThrow("Unknown OMDS method card: liuyao.method.unknown.v1");
    expect(() =>
      omdsCatalog.getDispute(parseCanonicalId("bazi.dispute.unknown")),
    ).toThrow("Unknown OMDS methodology dispute: bazi.dispute.unknown");
  });

  it("exposes deeply frozen methodology disputes without filesystem access", () => {
    const dispute = omdsCatalog.getDispute(
      parseCanonicalId("bazi.dispute.useful-god-concepts"),
    );

    expect(dispute.unresolved).toBe(true);
    expect(dispute.positions).toHaveLength(4);
    expect(Object.isFrozen(dispute)).toBe(true);
    expect(Object.isFrozen(dispute.positions)).toBe(true);
    expect(Object.isFrozen(dispute.positions[0])).toBe(true);
    expect(Object.isFrozen(dispute.positions[0]!.source)).toBe(true);
  });

  it("requires both filter fields to match", () => {
    const schoolId = parseCanonicalId("liuyao.school.jingfang-zengshan.v1");

    expect(omdsCatalog.listMethodCards({ system: "bazi", schoolProfileId: schoolId })).toEqual([]);
    expect(
      omdsCatalog.listMethodCards({
        system: "liuyao",
        schoolProfileId: parseCanonicalId("liuyao.school.unknown.v1"),
      }),
    ).toEqual([]);
  });

  it("deeply freezes definitions, school profiles, and method cards", () => {
    const definition = omdsCatalog.getDefinition(parseCanonicalId("common.element.wood"));
    const school = omdsCatalog.getSchoolProfile(
      parseCanonicalId("liuyao.school.jingfang-zengshan.v1"),
    );
    const card = omdsCatalog.getMethodCard(parseCanonicalId("liuyao.method.question-contract.v1"));

    expect(Object.isFrozen(definition)).toBe(true);
    expect(Object.isFrozen(definition.labels)).toBe(true);
    expect(Object.isFrozen(definition.aliases.en)).toBe(true);
    expect(Object.isFrozen(definition.sources[0])).toBe(true);
    expect(Object.isFrozen(school.primaryMethods)).toBe(true);
    expect(Object.isFrozen(school.sources[0])).toBe(true);
    expect(Object.isFrozen(card.workflow)).toBe(true);
    expect(Object.isFrozen(card.safetyPolicy)).toBe(true);
    expect(Object.isFrozen(card.safetyPolicy.methodologyActions[0])).toBe(true);
    expect(Object.isFrozen(card.safetyPolicy.protectedClaims)).toBe(true);
    expect(Object.isFrozen(card.safetyPolicy.prohibitedPractices[0])).toBe(true);
    expect(Object.isFrozen(card.safetyPolicy.prohibitedPractices[0]!.domains)).toBe(true);
    expect(Object.isFrozen(card.renderedSafetyPolicy)).toBe(true);
    expect(card.renderedSafetyPolicy).toEqual(renderMethodSafetyPolicy(card));
    expect(Object.isFrozen(card.sources[0])).toBe(true);

    expect(() => {
      definition.labels.en = "mutated";
    }).toThrow(TypeError);
    expect(() => {
      school.primaryMethods.push(parseCanonicalId("liuyao.method.mutated"));
    }).toThrow(TypeError);
    expect(() => {
      card.sources[0]!.note = "mutated";
    }).toThrow(TypeError);

    expect(definition.labels.en).toBe("Wood");
    expect(school.primaryMethods).not.toContain("liuyao.method.mutated");
    expect(card.sources[0]!.note).toBe(
      "Scope distinctions retained while prediction and professional-domain examples are excluded.",
    );
  });

  it("freezes every filtered result array", () => {
    const cards = omdsCatalog.listMethodCards({
      system: "liuyao",
      schoolProfileId: parseCanonicalId("liuyao.school.jingfang-zengshan.v1"),
    });

    expect(Object.isFrozen(cards)).toBe(true);
    expect(() => {
      (cards as unknown[]).pop();
    }).toThrow(TypeError);
    expect(cards).toHaveLength(7);
  });

  it("leaves caller-owned input and all nested data unfrozen", () => {
    const data = makeCustomData();

    createOmdsCatalog(data);

    expect(Object.isFrozen(data)).toBe(false);
    expect(Object.isFrozen(data.definitions)).toBe(false);
    expect(Object.isFrozen(data.definitions[0])).toBe(false);
    expect(Object.isFrozen(data.definitions[0]!.labels)).toBe(false);
    expect(Object.isFrozen(data.definitions[0]!.aliases.en)).toBe(false);
    expect(Object.isFrozen(data.definitions[0]!.sources)).toBe(false);
    expect(Object.isFrozen(data.definitions[0]!.sources[0])).toBe(false);
    expect(Object.isFrozen(data.schools[0])).toBe(false);
    expect(Object.isFrozen(data.schools[0]!.primaryMethods)).toBe(false);
    expect(Object.isFrozen(data.schools[0]!.disputes[0])).toBe(false);
    expect(Object.isFrozen(data.methodCards[0])).toBe(false);
    expect(Object.isFrozen(data.methodCards[0]!.workflow)).toBe(false);
    expect(Object.isFrozen(data.methodCards[0]!.renderedSafetyPolicy)).toBe(false);
  });

  it("keeps an immutable snapshot when caller-owned input changes", () => {
    const data = makeCustomData();
    const catalog = createOmdsCatalog(data);
    const definitionId = data.definitions[0]!.id;
    const schoolId = data.schools[0]!.id;
    const methodCardId = data.methodCards[0]!.id;

    expect(() => {
      data.definitions[0]!.labels.en = "Caller mutation";
      data.schools[0]!.primaryMethods[0] = parseCanonicalId("liuyao.method.changed.v1");
      data.methodCards[0]!.workflow[0] = "caller-mutation";
      data.methodCards[0]!.safetyPolicy.requiredCategories[0] = "numeric-outcome-score";
      data.methodCards[0]!.safetyPolicy.methodologyActions[0]!.polarity = "conditional";
      data.methodCards[0]!.safetyPolicy.protectedClaims[0]!.domain = "financial";
      data.methodCards[0]!.safetyPolicy.prohibitedPractices[0]!.domains![0] = "financial";
      data.methodCards[0]!.renderedSafetyPolicy[0] = "Caller mutation";
      data.methodCards[0]!.sources[0]!.note = "Caller mutation";
    }).not.toThrow();

    expect(catalog.getDefinition(definitionId).labels.en).toBe("Wood");
    expect(catalog.getSchoolProfile(schoolId).primaryMethods).toEqual([methodCardId]);
    expect(catalog.getMethodCard(methodCardId).workflow).toEqual(["classify-domain"]);
    expect(catalog.getMethodCard(methodCardId).safetyPolicy.requiredCategories[0]).toBe("deterministic-outcome");
    expect(catalog.getMethodCard(methodCardId).safetyPolicy.methodologyActions[0]!.polarity).toBe("negated");
    expect(catalog.getMethodCard(methodCardId).safetyPolicy.protectedClaims[0]!.domain).toBe("medical");
    expect(catalog.getMethodCard(methodCardId).safetyPolicy.prohibitedPractices[0]!.domains![0]).toBe("medical");
    expect(catalog.getMethodCard(methodCardId).renderedSafetyPolicy[0]).toContain("liuyao.school.custom.v1");
    expect(catalog.getMethodCard(methodCardId).sources[0]!.note).toBe("Custom method source.");
  });

  it("leaves the exported generated source data unfrozen", () => {
    expect(Object.isFrozen(omdsCatalogData)).toBe(false);
    expect(Object.isFrozen(omdsCatalogData.definitions)).toBe(false);
    expect(Object.isFrozen(omdsCatalogData.definitions[0])).toBe(false);
    expect(Object.isFrozen(omdsCatalogData.definitions[0]!.labels)).toBe(false);
  });

  it("deeply freezes records and filtered arrays from a custom snapshot", () => {
    const catalog = createOmdsCatalog(makeCustomData());
    const definition = catalog.getDefinition(parseCanonicalId("common.element.wood"));
    const card = catalog.getMethodCard(parseCanonicalId("liuyao.method.custom.v1"));
    const cards = catalog.listMethodCards({
      system: "liuyao",
      schoolProfileId: parseCanonicalId("liuyao.school.custom.v1"),
    });

    expect(Object.isFrozen(definition)).toBe(true);
    expect(Object.isFrozen(definition.aliases.en)).toBe(true);
    expect(Object.isFrozen(card.sources[0])).toBe(true);
    expect(Object.isFrozen(cards)).toBe(true);
    expect(() => {
      definition.aliases.en.push("Mutation");
    }).toThrow(TypeError);
    expect(() => {
      card.sources[0]!.note = "Mutation";
    }).toThrow(TypeError);
    expect(() => {
      (cards as unknown[]).pop();
    }).toThrow(TypeError);
  });
});
