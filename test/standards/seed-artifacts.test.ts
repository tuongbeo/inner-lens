import { readFileSync, readdirSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";

const root = new URL("../..", import.meta.url);
const load = (path: string) => parse(readFileSync(new URL(path, root), "utf8"));

function methodCardPaths(directory = "standards/method-cards"): string[] {
  return readdirSync(new URL(directory, root), { withFileTypes: true }).flatMap((entry) => {
    const path = `${directory}/${entry.name}`;
    return entry.isDirectory() ? methodCardPaths(path) : entry.name.endsWith(".yaml") ? [path] : [];
  }).sort();
}

const canonicalIds = {
  elements: [
    "common.element.wood",
    "common.element.fire",
    "common.element.earth",
    "common.element.metal",
    "common.element.water",
  ],
  stems: [
    "common.stem.jia",
    "common.stem.yi",
    "common.stem.bing",
    "common.stem.ding",
    "common.stem.wu",
    "common.stem.ji",
    "common.stem.geng",
    "common.stem.xin",
    "common.stem.ren",
    "common.stem.gui",
  ],
  branches: [
    "common.branch.zi",
    "common.branch.chou",
    "common.branch.yin",
    "common.branch.mao",
    "common.branch.chen",
    "common.branch.si",
    "common.branch.wu",
    "common.branch.wei",
    "common.branch.shen",
    "common.branch.you",
    "common.branch.xu",
    "common.branch.hai",
  ],
};

const expectedLocales = ["zh-Hant", "zh-Hans", "vi", "en"];

const sourceRefSchema = JSON.parse(readFileSync(new URL("standards/schemas/source-ref.schema.json", root), "utf8"));
const definitionSchema = JSON.parse(readFileSync(new URL("standards/schemas/definition.schema.json", root), "utf8"));
const schoolProfileSchema = JSON.parse(
  readFileSync(new URL("standards/schemas/school-profile.schema.json", root), "utf8"),
);
const methodCardSchema = JSON.parse(
  readFileSync(new URL("standards/schemas/method-card.schema.json", root), "utf8"),
);
const ajv = new Ajv2020({ strict: true });
for (const schema of [sourceRefSchema, definitionSchema, schoolProfileSchema, methodCardSchema]) {
  ajv.addSchema(schema);
}

describe("OMDS seed artifacts", () => {
  it("declares the exact selection role for every current school profile", () => {
    const expectedRoles = new Map([
      ["standards/schools/bazi-climate-adjustment-v1.yaml", "opt-in"],
      ["standards/schools/bazi-strength-balancing-v1.yaml", "opt-in"],
      ["standards/schools/bazi-ziping-structure-v1.yaml", "default"],
      ["standards/schools/liuyao-jingfang-zengshan-v1.yaml", "default"],
      ["standards/schools/ziwei-feixing-v1.yaml", "deferred"],
      ["standards/schools/ziwei-qintian-sihua-v1.yaml", "deferred"],
      ["standards/schools/ziwei-sanhe-v1.yaml", "deferred"],
      ["standards/schools/ziwei-zhongzhou-v1.yaml", "default"],
    ]);

    for (const [path, selectionRole] of expectedRoles) {
      const profile = load(path);
      expect(profile.selectionRole, path).toBe(selectionRole);
    }
  });

  it("defines the exact common cycles with complete localized source-checked definitions", () => {
    const artifacts = [
      ["standards/registry/common/five-elements.yaml", canonicalIds.elements],
      ["standards/registry/common/heavenly-stems.yaml", canonicalIds.stems],
      ["standards/registry/common/earthly-branches.yaml", canonicalIds.branches],
    ] as const;

    for (const [path, expectedIds] of artifacts) {
      const artifact = load(path);
      expect(artifact.definitions.map((definition: { id: string }) => definition.id)).toEqual(expectedIds);

      for (const definition of artifact.definitions) {
        expect(Object.keys(definition.labels).sort()).toEqual(expectedLocales.slice().sort());
        expect(Object.keys(definition.aliases).sort()).toEqual(expectedLocales.slice().sort());
        expect(definition.status).toBe("source-checked");
        expect(definition.sources).toHaveLength(1);
        expect(definition.sources[0]).toMatchObject({
          sourceId: "jinchenma94-bazi-skill",
          revision: "112a5d84cd1a001a0038cafca3be68d93e4c0cc9",
        });
        expect(ajv.validate(definitionSchema.$id, definition), ajv.errorsText()).toBe(true);
      }
    }
  });

  it("keeps the three school profiles explicit and non-mixing", () => {
    const liuyao = load("standards/schools/liuyao-jingfang-zengshan-v1.yaml");
    const bazi = load("standards/schools/bazi-ziping-structure-v1.yaml");
    const ziwei = load("standards/schools/ziwei-zhongzhou-v1.yaml");

    expect(liuyao.id).toBe("liuyao.school.jingfang-zengshan.v1");
    expect(liuyao.primaryMethods).toEqual([
      "liuyao.method.question-contract.v1",
      "liuyao.method.use-spirit-selection.v1",
      "liuyao.method.month-day-strength.v1",
      "liuyao.method.moving-line-effects.v1",
      "liuyao.method.combinations.v1",
      "liuyao.method.tomb-storage.v1",
      "liuyao.method.timing.v1",
    ]);
    expect(liuyao.sources).toContainEqual({
      sourceId: "johnson-liuyao-divination",
      locator: "skill/liuyao-divination/SKILL.md#L37-L76",
      revision: "1a5a78b513c0e7b46dfb29f74043bcf978c32a3e",
      note: "Pinned source order normalized into the seven procedure-only cards listed in primaryMethods.",
    });
    expect(bazi.id).toBe("bazi.school.ziping-structure.v1");
    expect(bazi.prohibitedMixing).toEqual([
      "bazi.method.useful-god.balance",
      "bazi.method.useful-god.climate-adjustment",
      "bazi.method.useful-god.bridging",
    ]);
    expect(ziwei.id).toBe("ziwei.school.zhongzhou.v1");
    expect(ziwei.prohibitedMixing).toEqual([
      "ziwei.school.sanhe.v1",
      "ziwei.school.feixing.v1",
      "ziwei.school.qintian-sihua.v1",
    ]);

    for (const profile of [liuyao, bazi, ziwei]) {
      expect(ajv.validate(schoolProfileSchema.$id, profile), ajv.errorsText()).toBe(true);
    }
  });

  it("records a Liuyao question contract before interpretive selection", () => {
    const methodCard = load("standards/method-cards/liuyao-question-contract-v1.yaml");

    expect(methodCard.id).toBe("liuyao.method.question-contract.v1");
    expect(methodCard.schoolProfileId).toBe("liuyao.school.jingfang-zengshan.v1");
    expect(methodCard.workflow).toEqual([
      "Read context.question exactly as supplied; if it is absent, record the question contract as incomplete and stop before selecting a focus line.",
      "Extract only the explicit subject, object, declared relationship, time horizon, and decision alternatives without adding motives, traits, or unstated history.",
      "Classify whether the request concerns a Liuyao decision object; preserve ambiguity when the text could refer to more than one object or relation category.",
      "Use liuyao.role.world and liuyao.role.response only as structural self and counterpart positions, keeping those roles separate from the five relationId categories.",
      "List missing inputs that would change relation selection, especially an unnamed object, ambiguous counterpart, or absent time horizon.",
      "Hand the explicit object and every unresolved alternative to use-spirit selection without evaluating strength, timing, or result.",
      "This workflow implements liuyao.claim.question-contract-scope.v1, approved by the normalization-safety-review at revision task-1-claim-rule-review.2026-09-03 (standards/reviews/liuyao/jingfang-zengshan-claim-rules.yaml).",
    ]);
    expect(methodCard.safetyPolicy).toMatchObject({ version: 1 });
    expect(methodCard).not.toHaveProperty("prohibitedInferences");
    expect(ajv.validate(methodCardSchema.$id, methodCard), ajv.errorsText()).toBe(true);
  });

  it("migrates every authored method card to a complete typed safety policy", () => {
    const paths = methodCardPaths();
    // Task 10A added standards/method-cards/bazi/career-attribution-v1.yaml; Task 10 (layers P3)
    // added standards/method-cards/ziwei/career-attribution-v1.yaml; relationship attribution Task 6
    // added standards/method-cards/ziwei/relationship-attribution-v1.yaml; Task 7 added
    // standards/method-cards/bazi/relationship-attribution-v1.yaml; domain framework Phase 2 Task 7 added
    // standards/method-cards/ziwei/family-property-domain-v1.yaml; domain framework Phase 2 Task 18 added
    // standards/method-cards/bazi/family-structure-v1.yaml; wave 2b Task 5 added
    // standards/method-cards/ziwei/inner-life-structure-v1.yaml.
    expect(paths).toHaveLength(31);

    for (const path of paths) {
      const card = load(path);
      expect(card, path).toHaveProperty("safetyPolicy.version", 1);
      expect(card, path).not.toHaveProperty("prohibitedInferences");
      expect(card.safetyPolicy.prohibitedPractices.length, path).toBeGreaterThanOrEqual(5);
      expect(ajv.validate(methodCardSchema.$id, card), `${path}: ${ajv.errorsText()}`).toBe(true);
    }
  });
});
