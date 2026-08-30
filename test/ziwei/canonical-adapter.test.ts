import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { astro } from "iztro";
import { parse } from "yaml";
import { describe, expect, it, vi } from "vitest";

import {
  adaptZiweiProfile,
  canonicalBrightness,
  canonicalPalace,
  canonicalScope,
  canonicalStar,
  canonicalStarType,
  canonicalTransformation,
} from "../../src/calculators/ziwei/canonical-adapter.js";
import { ziweiStaticTables } from "../../src/calculators/ziwei/static-tables.js";
import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import type { ZiweiProfile } from "../../src/calculators/ziwei/types.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import { omdsCatalog } from "../../src/standards/catalog.js";
import type { SourceRef } from "../../src/standards/types.js";

const EXPECTED_MAJOR_STARS = [
  "紫微", "天机", "太阳", "武曲", "天同", "廉贞", "天府",
  "太阴", "贪狼", "巨门", "天相", "天梁", "七杀", "破军",
] as const;

const EXPECTED_MINOR_STARS = [
  "左辅", "右弼", "文昌", "文曲", "天魁", "天钺", "禄存",
  "天马", "地空", "地劫", "火星", "铃星", "擎羊", "陀罗",
] as const;

const EXPECTED_ADJECTIVE_STARS = [
  "红鸾", "天喜", "天姚", "咸池", "解神", "三台", "八座", "恩光",
  "天贵", "龙池", "凤阁", "天才", "天寿", "台辅", "封诰", "天巫",
  "华盖", "天官", "天福", "天厨", "天月", "天德", "月德", "天空",
  "旬空", "截路", "空亡", "龙德", "截空", "劫杀", "大耗", "孤辰",
  "寡宿", "蜚廉", "破碎", "天刑", "阴煞", "天哭", "天虚", "天使",
  "天伤", "年解",
] as const;

const EXPECTED_SOURCE_HASHES = {
  "src/data/constants.ts": "e2411f73c7ea438b5186f2a3ef29fa54587ab78e25620b5a52b409ce9244043a",
  "src/data/stars.ts": "87d2fdbb4501db7b6aa054237cba4de38210e7b3dbd97e849ce1936c0f735b95",
  "src/data/heavenlyStems.ts": "f50a96b4fda42f834b2ff7aea36533a38bd5bcee94b74d5ecc1deb22ee07279c",
  "src/i18n/locales/zh-CN/star.ts": "cb82069097bf3a0d2d358ef49bb6c2c9e9e12e36e73b334c56c88fcad9454814",
  "src/i18n/locales/zh-TW/star.ts": "319a90e1752e45cf7da911d41e7ccf35b9defb8cec0e39294ef9f4a86b10f062",
  "src/i18n/locales/vi-VN/star.ts": "5733ac862f38dc80af54e84321af04794381c976cd2946eeea12a92fe74cfb04",
  "src/i18n/locales/en-US/star.ts": "0174f22cf41927e994e7c04e02ae4dc98016dae42d69ef68d2428d4c0591934b",
  "src/i18n/locales/zh-CN/palace.ts": "667558d1a58e5a5a705603a6b2627133e4fca66c9e1e74b3b97428474376ab05",
  "src/i18n/locales/zh-TW/palace.ts": "2a0a68d803f94c4d7dec19bfe1fea71ea79958286285b2afa785e5848c155ec3",
  "src/i18n/locales/vi-VN/palace.ts": "dbf02a4d805f58bea4ba2ed7fd05c03f704cdf0d66dc6042b0cd99b06be3372d",
  "src/i18n/locales/en-US/palace.ts": "f2d02754171622c2d4e090cad9756cd4f2f838f7b3e5887f7c7e012303fca6dc",
  "src/i18n/locales/zh-CN/brightness.ts": "60e7482aeab0c2889151866848c0ce74cd341635345c1e8e2700c4f15f89e968",
  "src/i18n/locales/zh-TW/brightness.ts": "4bfa22a8d5be7b44ac5ee390f2c66b78cfaa3a0880c70ca70eafcf3fc576aebf",
  "src/i18n/locales/vi-VN/brightness.ts": "c971fb698bbe0f316f18b98892a5c2c3e0e7d3312d7909f66bf9a523d59b1208",
  "src/i18n/locales/en-US/brightness.ts": "cb2dbac204df1c2e35808d5c13c7ec10913edd72f4fcbde0bf34f077e5f81a9c",
  "src/i18n/locales/zh-CN/mutagen.ts": "d5ee20069607d71c9773ec0bfb6401c4a36e47cbc29bb19c21268e1e9f9e10eb",
  "src/i18n/locales/zh-TW/mutagen.ts": "394359aca7bd93efc40bfbd9facfa3d9256845f11a92605959d37ca39f647044",
  "src/i18n/locales/vi-VN/mutagen.ts": "405a4efae2bfd2cb3cdbc73934b37625ec8f90c16c8ed28353c16fb902775643",
  "src/i18n/locales/en-US/mutagen.ts": "c8306a9f2cb2e73ad280cea15908446df99b5729020faccd38e58425eae1d172",
  "src/star/majorStar.ts": "1bb69864538458df73871f62fd826e1180ba9a33a8db89da3e7d4983dbe418a2",
  "src/star/minorStar.ts": "0145876ffd2ce68ff3fc3fa3d797ee0f222dd468eae78ac54a2f07a4aec429ff",
  "src/star/adjectiveStar.ts": "be0e7afce2ffb75155e92116add91e4e59fd91b796ebff870b40e0dfb19eb02e",
  "src/astro/astro.ts": "6395b69223bcd321557ea1744d56fc231883035768f338b8e8b4394f0a3b100a",
  "src/astro/palace.ts": "a9c6d8444d5edcd241068f5bd83fed3aa38a57b206cebb221f86b8d4057b5273",
  "src/astro/FunctionalSurpalaces.ts": "37b84d0f2c895fcd53c9a795c17d83743160ac4c099888691e04167f0eb8f0da",
} as const;

const TEST_PROVENANCE: readonly SourceRef[] = [{
  sourceId: "iztro",
  locator: "npm:iztro@2.5.8 test fixture",
  revision: "9d39f1743bf31c2b3c635c9b9556215d9c90ee2c",
  note: "Adapter boundary test.",
}];

type Algorithm = "default" | "zhongzhou";

function configureIztro(algorithm: Algorithm): void {
  astro.config({
    algorithm,
    yearDivide: "normal",
    horoscopeDivide: "normal",
    ageDivide: "normal",
    dayDivide: "forward",
  });
}

function sourceChart(algorithm: Algorithm = "default") {
  configureIztro(algorithm);
  return astro.bySolar("1991-09-01", 11, "male", true, "zh-CN");
}

function allProfileDefinitionIds(profile: ZiweiProfile): string[] {
  return profile.palaces.flatMap((palace) => [
    palace.palaceId,
    palace.branchId,
    palace.stemId,
    palace.oppositePalaceId,
    ...palace.trinePalaceIds,
    ...palace.stars.flatMap((star) => [
      star.starId,
      star.typeId,
      star.scopeId,
      ...(star.brightnessId === null ? [] : [star.brightnessId]),
      ...(star.transformationId === null ? [] : [star.transformationId]),
    ]),
  ]);
}

function sorted(values: Iterable<string>): string[] {
  return [...values].sort((left, right) => left.localeCompare(right));
}

describe("Ziwei canonical adapter", () => {
  it("normalizes traditional, simplified, and Vietnamese aliases", () => {
    expect(canonicalPalace("官禄")).toBe("ziwei.palace.career");
    expect(canonicalPalace("官祿")).toBe("ziwei.palace.career");
    expect(canonicalPalace("Quan Lộc")).toBe("ziwei.palace.career");
    expect(canonicalStar("巨门")).toBe("ziwei.star.ju-men");
    expect(canonicalStar("巨門")).toBe("ziwei.star.ju-men");
    expect(canonicalStar("Cự Môn")).toBe("ziwei.star.ju-men");
    expect(canonicalTransformation("祿")).toBe("ziwei.transformation.lu");
    expect(canonicalBrightness("Miếu")).toBe("ziwei.brightness.miao");
  });

  it.each([
    ["palace", () => canonicalPalace("unknown"), "Unknown Ziwei palace label: unknown"],
    ["star", () => canonicalStar("unknown"), "Unknown Ziwei star label: unknown"],
    ["transformation", () => canonicalTransformation("unknown"), "Unknown Ziwei transformation label: unknown"],
    ["brightness", () => canonicalBrightness("unknown"), "Unknown Ziwei brightness label: unknown"],
    ["type", () => canonicalStarType("major", "soft"), "Unknown Ziwei star type label: major:soft"],
    ["scope", () => canonicalScope("unknown"), "Unknown Ziwei scope label: unknown"],
  ])("fails closed for an unknown %s label", (_kind, map, message) => {
    expect(map).toThrow(message);
  });

  it.each(["__proto__", "constructor", "prototype"])(
    "fails closed for prototype-like label %s in every canonical map",
    (label) => {
      for (const map of [
        canonicalPalace,
        canonicalStar,
        canonicalTransformation,
        canonicalBrightness,
        canonicalScope,
      ]) {
        expect(() => map(label)).toThrow(/^Unknown Ziwei /);
      }
      expect(() => canonicalStarType("major", label)).toThrow(/^Unknown Ziwei /);
      expect(() => canonicalStarType(label, "major")).toThrow(/^Unknown Ziwei /);
    },
  );

  it("locks iztro 2.5.8 to its npm artifact and source-equivalent Git tag", () => {
    const packageJson = JSON.parse(readFileSync("node_modules/iztro/package.json", "utf8")) as Record<string, unknown>;
    const packageLock = JSON.parse(readFileSync("package-lock.json", "utf8")) as {
      packages: Record<string, Record<string, unknown>>;
    };
    const lock = packageLock.packages["node_modules/iztro"]!;

    expect(packageJson.version).toBe("2.5.8");
    expect(packageJson).not.toHaveProperty("gitHead");
    expect(lock).toMatchObject({
      version: "2.5.8",
      resolved: "https://registry.npmjs.org/iztro/-/iztro-2.5.8.tgz",
      integrity: "sha512-kgyyvxdSEvgJxi6zvHpvzGbXZLGXCdhTHYK2Pe/sRdBIQ7RfCArvupmg2ChUMQCSQGomW7XCI0gWwUuKJwPENg==",
    });
    expect(ziweiStaticTables.sourceLock).toMatchObject({
      sourceId: "iztro",
      version: "2.5.8",
      npmGitHead: null,
      tag: "2.5.8",
      tagRevision: "9d39f1743bf31c2b3c635c9b9556215d9c90ee2c",
      resolved: "https://registry.npmjs.org/iztro/-/iztro-2.5.8.tgz",
      integrity: "sha512-kgyyvxdSEvgJxi6zvHpvzGbXZLGXCdhTHYK2Pe/sRdBIQ7RfCArvupmg2ChUMQCSQGomW7XCI0gWwUuKJwPENg==",
    });

    const register = parse(readFileSync("standards/sources/source-register.yaml", "utf8")) as {
      sources: Array<Record<string, unknown>>;
    };
    expect(register.sources.find(({ sourceId }) => sourceId === "iztro")).toMatchObject({
      revision: "9d39f1743bf31c2b3c635c9b9556215d9c90ee2c",
      reviewStatus: "source-checked",
    });
  });

  it("verifies the exact npm source-map bytes used to compare tag 2.5.8", () => {
    const sourceMap = JSON.parse(readFileSync("node_modules/iztro/dist/iztro.min.js.map", "utf8")) as {
      sources: string[];
      sourcesContent: string[];
    };
    const observed: Record<string, string> = {};

    for (const relativePath of Object.keys(EXPECTED_SOURCE_HASHES)) {
      const index = sourceMap.sources.findIndex((source) => source.endsWith(relativePath));
      expect(index, `missing ${relativePath} from npm source map`).toBeGreaterThanOrEqual(0);
      const content = sourceMap.sourcesContent[index]!.replace(/\r\n/g, "\n");
      observed[relativePath] = createHash("sha256").update(content).digest("hex");
    }

    expect(observed).toEqual(EXPECTED_SOURCE_HASHES);
    expect(ziweiStaticTables.sourceLock.verifiedSourceSha256).toEqual(EXPECTED_SOURCE_HASHES);
  });

  it("covers every natal star label the pinned package emits across source categories", () => {
    const names = {
      major: new Set<string>(),
      minor: new Set<string>(),
      adjective: new Set<string>(),
    };
    const typePairs = new Set<string>();
    const scopes = new Set<string>();
    const brightness = new Set<string>();
    const transformations = new Set<string>();
    let charts = 0;

    for (const algorithm of ["default", "zhongzhou"] as const) {
      configureIztro(algorithm);
      for (let offset = 0; offset < 60; offset += 1) {
        const year = 1984 + offset;
        const month = (offset % 12) + 1;
        const day = (offset % 28) + 1;
        const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        for (let timeIndex = 0; timeIndex <= 12; timeIndex += 1) {
          for (const gender of ["male", "female"] as const) {
            const chart = astro.bySolar(date, timeIndex, gender, true, "zh-CN");
            charts += 1;
            expect(chart.palaces.flatMap((palace) => palace.majorStars)).toHaveLength(14);
            expect(chart.palaces.flatMap((palace) => palace.minorStars)).toHaveLength(14);
            expect(chart.palaces.flatMap((palace) => palace.adjectiveStars)).toHaveLength(
              algorithm === "default" ? 38 : 40,
            );

            for (const palace of chart.palaces) {
              for (const [category, stars] of [
                ["major", palace.majorStars],
                ["minor", palace.minorStars],
                ["adjective", palace.adjectiveStars],
              ] as const) {
                for (const star of stars) {
                  names[category].add(star.name);
                  typePairs.add(`${category}:${star.type}`);
                  scopes.add(star.scope);
                  canonicalStar(star.name);
                  canonicalStarType(category, star.type);
                  canonicalScope(star.scope);
                  if (star.brightness) {
                    brightness.add(star.brightness);
                    canonicalBrightness(star.brightness);
                  }
                  if (star.mutagen) {
                    transformations.add(star.mutagen);
                    canonicalTransformation(star.mutagen);
                  }
                }
              }
            }
          }
        }
      }
    }
    configureIztro("default");

    expect(charts).toBe(3_120);
    expect(sorted(names.major)).toEqual(sorted(EXPECTED_MAJOR_STARS));
    expect(sorted(names.minor)).toEqual(sorted(EXPECTED_MINOR_STARS));
    expect(sorted(names.adjective)).toEqual(sorted(EXPECTED_ADJECTIVE_STARS));
    expect(sorted(typePairs)).toEqual(sorted([
      "major:major",
      "minor:soft",
      "minor:tough",
      "minor:lucun",
      "minor:tianma",
      "adjective:adjective",
      "adjective:flower",
      "adjective:helper",
    ]));
    expect(sorted(scopes)).toEqual(["origin"]);
    expect(sorted(brightness)).toEqual(sorted(["庙", "旺", "得", "利", "平", "不", "陷"]));
    expect(sorted(transformations)).toEqual(sorted(["禄", "权", "科", "忌"]));
    expect(ziweiStaticTables.fixtureSweep).toEqual({
      algorithms: ["default", "zhongzhou"],
      startYear: 1984,
      years: 60,
      monthsCovered: 12,
      daysCovered: 28,
      timeIndices: 13,
      genders: 2,
      charts: 3_120,
    });
  }, 60_000);

  it("preserves the 1991-09-01 chart as a complete canonical profile", async () => {
    const result = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
    });

    expect(result).toMatchObject({
      system: "ziwei",
      schemaVersion: "omds.ziwei-profile.v1",
      schoolProfileId: "ziwei.school.zhongzhou.v1",
      lifePalaceId: "ziwei.palace.life",
      bodyPalaceId: "ziwei.palace.spouse",
      display: {
        nonCanonical: true,
        input: { timeIndex: 11 },
        identity: {
          soulPalaceBranch: "酉",
          bodyPalaceBranch: "未",
          soulPalaceName: "命宫",
          bodyPalaceName: "夫妻",
          soulMainStar: "文曲",
          bodyMainStar: "天相",
          fiveElementsClass: "火六局",
        },
      },
    });
    expect(result).not.toHaveProperty("rawProfile");
    expect(result.palaces).toHaveLength(12);
    expect(new Set(result.palaces.map(({ palaceId }) => palaceId))).toHaveLength(12);
    expect(result.palaces.find(({ isLifePalace }) => isLifePalace)?.branchId).toBe("common.branch.you");
    expect(result.palaces.find(({ isBodyPalace }) => isBodyPalace)?.branchId).toBe("common.branch.wei");
    expect(result.palaces.flatMap(({ stars }) => stars)).toHaveLength(66);
    expect(result.palaces.flatMap(({ stars }) => stars).filter(({ transformationId }) =>
      transformationId !== null)).toHaveLength(4);
    expect(result.provenance).toEqual([
      expect.objectContaining({ sourceId: "iztro", revision: "9d39f1743bf31c2b3c635c9b9556215d9c90ee2c" }),
    ]);
  });

  it("computes opposite and trine palaces from actual chart-array positions", () => {
    const chart = sourceChart();
    const profile = adaptZiweiProfile(chart, TEST_PROVENANCE);

    for (let index = 0; index < profile.palaces.length; index += 1) {
      expect(profile.palaces[index]!.oppositePalaceId).toBe(profile.palaces[(index + 6) % 12]!.palaceId);
      expect(profile.palaces[index]!.trinePalaceIds).toEqual([
        profile.palaces[(index + 4) % 12]!.palaceId,
        profile.palaces[(index + 8) % 12]!.palaceId,
      ]);
    }
    expect(profile.palaces[0]).toMatchObject({
      palaceId: "ziwei.palace.friends",
      stemId: "common.stem.geng",
      branchId: "common.branch.yin",
      oppositePalaceId: "ziwei.palace.siblings",
      trinePalaceIds: ["ziwei.palace.children", "ziwei.palace.parents"],
    });
  });

  it("merges all three star arrays without dropping or deduplicating adjective stars", () => {
    const chart = sourceChart();
    const profile = adaptZiweiProfile(chart, TEST_PROVENANCE);

    chart.palaces.forEach((sourcePalace, index) => {
      const sourceStars = [
        ...sourcePalace.majorStars.map((star) => ["major", star] as const),
        ...sourcePalace.minorStars.map((star) => ["minor", star] as const),
        ...sourcePalace.adjectiveStars.map((star) => ["adjective", star] as const),
      ];
      expect(profile.palaces[index]!.stars).toHaveLength(sourceStars.length);
      expect(profile.palaces[index]!.stars.map(({ starId }) => starId)).toEqual(
        sourceStars.map(([, star]) => canonicalStar(star.name)),
      );
      expect(profile.palaces[index]!.stars.map(({ typeId }) => typeId)).toEqual(
        sourceStars.map(([category, star]) => canonicalStarType(category, star.type)),
      );
    });

    const allFacts = profile.palaces.flatMap(({ stars }) => stars);
    expect(allFacts.some(({ typeId }) => typeId.startsWith("ziwei.star-type.adjective-"))).toBe(true);
  });

  it("resolves every emitted and source-locked ID through OMDS without loading it at calculator runtime", () => {
    const profile = adaptZiweiProfile(sourceChart(), TEST_PROVENANCE);
    expect(omdsCatalog.getSchoolProfile(profile.schoolProfileId).id).toBe(profile.schoolProfileId);

    const sourceLockedIds = [
      ...ziweiStaticTables.palaces.map(({ id }) => id),
      ...ziweiStaticTables.stars.map(({ id }) => id),
      ...ziweiStaticTables.brightness.map(({ id }) => id),
      ...ziweiStaticTables.transformations.map(({ id }) => id),
      ...ziweiStaticTables.starTypes.map(({ id }) => id),
      ...ziweiStaticTables.scopes.map(({ id }) => id),
      ...ziweiStaticTables.palaceRelations.map(({ id }) => id),
    ];
    for (const id of new Set([...allProfileDefinitionIds(profile), ...sourceLockedIds])) {
      expect(omdsCatalog.getDefinition(parseCanonicalId(id)).id).toBe(id);
    }
  });

  it("rejects incomplete, duplicate, reordered, and unknown chart facts", () => {
    const tooShort = sourceChart();
    tooShort.palaces.pop();
    expect(() => adaptZiweiProfile(tooShort, TEST_PROVENANCE)).toThrow(
      "Ziwei adapter requires exactly 12 palaces",
    );

    const duplicatePalace = sourceChart();
    duplicatePalace.palaces[1]!.name = duplicatePalace.palaces[0]!.name;
    expect(() => adaptZiweiProfile(duplicatePalace, TEST_PROVENANCE)).toThrow(
      "Ziwei chart must contain 12 unique palace identities",
    );

    const wrongIndex = sourceChart();
    wrongIndex.palaces[0]!.index = 5;
    expect(() => adaptZiweiProfile(wrongIndex, TEST_PROVENANCE)).toThrow(
      "Ziwei palace index mismatch at chart position 0",
    );

    const unknownStar = sourceChart();
    unknownStar.palaces[0]!.majorStars[0]!.name = "unknown";
    expect(() => adaptZiweiProfile(unknownStar, TEST_PROVENANCE)).toThrow(
      "Unknown Ziwei star label: unknown",
    );
  });

  it("requires exactly one life palace, one body palace, and source provenance", () => {
    const noLife = sourceChart();
    noLife.earthlyBranchOfSoulPalace = "unknown" as never;
    expect(() => adaptZiweiProfile(noLife, TEST_PROVENANCE)).toThrow(
      "Ziwei chart must identify exactly one life palace",
    );

    const twoBodies = sourceChart();
    twoBodies.palaces[0]!.isBodyPalace = true;
    expect(() => adaptZiweiProfile(twoBodies, TEST_PROVENANCE)).toThrow(
      "Ziwei chart must identify exactly one body palace",
    );

    expect(() => adaptZiweiProfile(sourceChart(), [])).toThrow(
      "Ziwei adapter requires source provenance",
    );
  });

  it("copies package facts and provenance without retaining mutable caller references", () => {
    const chart = sourceChart();
    const provenance: SourceRef[] = TEST_PROVENANCE.map((source) => ({ ...source }));
    const profile = adaptZiweiProfile(chart, provenance);
    const firstPalace = profile.palaces[0]!;
    const firstStar = firstPalace.stars[0]!;

    chart.palaces[0]!.name = "unknown";
    chart.palaces[0]!.majorStars[0]!.name = "unknown";
    provenance[0]!.note = "mutated";

    expect(firstPalace.palaceId).toBe("ziwei.palace.friends");
    expect(firstStar.starId).not.toBe("unknown");
    expect(profile.provenance[0]!.note).toBe("Adapter boundary test.");
  });

  it("does not leak the package copyright clock or prior global algorithm configuration", async () => {
    astro.config({ algorithm: "zhongzhou" });
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2001-01-01T00:00:00.000Z"));
      const first = await new ZiweiCalculator().calculate({
        system: "ziwei",
        birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
      });
      vi.setSystemTime(new Date("2099-12-31T23:59:59.000Z"));
      const second = await new ZiweiCalculator().calculate({
        system: "ziwei",
        birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
      });

      expect(second).toEqual(first);
      expect(first.display).not.toHaveProperty("copyright");
      expect(first.display).toMatchObject({ identity: { soulMainStar: "文曲" } });
    } finally {
      vi.useRealTimers();
      configureIztro("default");
    }
  });
});
