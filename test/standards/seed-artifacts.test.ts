import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";

const root = new URL("../..", import.meta.url);
const load = (path: string) => parse(readFileSync(new URL(path, root), "utf8"));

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
      "liuyao.method.jingfang-najia",
      "liuyao.method.eight-palace",
      "liuyao.method.shi-ying",
      "liuyao.method.use-spirit",
      "liuyao.method.month-day-strength",
      "liuyao.method.moving-change",
    ]);
    expect(liuyao.sources).toContainEqual({
      sourceId: "johnson-liuyao-divination",
      locator: "skill/liuyao-divination/SKILL.md#interpretation-workflow--断卦八步",
      revision: "1a5a78b513c0e7b46dfb29f74043bcf978c32a3e",
      note: "Use-spirit selection workflow reference.",
    });
    expect(bazi.id).toBe("bazi.school.ziping-structure.v1");
    expect(bazi.prohibitedMixing).toEqual([
      "bazi.method.useful-god.balance",
      "bazi.method.useful-god.climate-adjustment",
      "bazi.method.useful-god.bridging",
    ]);
    expect(ziwei.id).toBe("ziwei.school.zhongzhou.v1");
    expect(ziwei.prohibitedMixing).toEqual(["ziwei.method.qintian-sihua"]);

    for (const profile of [liuyao, bazi, ziwei]) {
      expect(ajv.validate(schoolProfileSchema.$id, profile), ajv.errorsText()).toBe(true);
    }
  });

  it("records a Liuyao question contract before interpretive selection", () => {
    const methodCard = load("standards/method-cards/liuyao-question-contract-v1.yaml");

    expect(methodCard.id).toBe("liuyao.method.question-contract.v1");
    expect(methodCard.schoolProfileId).toBe("liuyao.school.jingfang-zengshan.v1");
    expect(methodCard.workflow).toEqual([
      "classify-domain",
      "identify-object",
      "record-desired-outcome",
      "record-counterparty",
      "record-time-horizon",
      "record-decision-alternatives",
    ]);
    expect(methodCard.prohibitedInferences).toEqual([
      "personality profiling",
      "conclusions before use-spirit selection",
    ]);
    expect(ajv.validate(methodCardSchema.$id, methodCard), ajv.errorsText()).toBe(true);
  });
});
