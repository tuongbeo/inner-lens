import { describe, expect, it } from "vitest";
import { createOmdsCatalog, omdsCatalog } from "../../src/standards/catalog.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import { omdsCatalogData } from "../../src/standards/generated/omds-catalog.js";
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
        prohibitedInferences: ["unsupported conclusion"],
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
      data.methodCards[0]!.sources[0]!.note = "Caller mutation";
    }).not.toThrow();

    expect(catalog.getDefinition(definitionId).labels.en).toBe("Wood");
    expect(catalog.getSchoolProfile(schoolId).primaryMethods).toEqual([methodCardId]);
    expect(catalog.getMethodCard(methodCardId).workflow).toEqual(["classify-domain"]);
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
