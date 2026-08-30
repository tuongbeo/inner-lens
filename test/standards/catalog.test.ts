import { describe, expect, it } from "vitest";
import { omdsCatalog } from "../../src/standards/catalog.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";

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
    ).toHaveLength(1);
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
    expect(card.sources[0]!.note).toBe("Question scope and object selection seed reference.");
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
    expect(cards).toHaveLength(1);
  });
});
