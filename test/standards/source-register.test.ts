import { existsSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { verifyPinnedSource } from "../../src/standards/classical-source-pin.js";

function source(sourceId: string): Record<string, unknown> | undefined {
  const register = parse(readFileSync("standards/sources/source-register.yaml", "utf8")) as {
    sources: Array<Record<string, unknown>>;
  };
  return register.sources.find((entry) => entry.sourceId === sourceId);
}

describe("OMDS source register", () => {
  it("pins every adopted upstream to a full Git revision", () => {
    const register = parse(readFileSync("standards/sources/source-register.yaml", "utf8"));
    expect(register.sources).toHaveLength(23);
    expect(new Set(register.sources.map((source: { sourceId: string }) => source.sourceId)).size).toBe(23);
    for (const source of register.sources) {
      // classical-text sources pin the numeric Wikisource revid; integrity lives in pinnedFiles[].sha256.
      expect(source.revision).toMatch(source.role === "classical-text" ? /^[0-9]+$/ : /^[0-9a-f]{40}$/);
    }
  });

  it("verifies every pinned classical-text file against its registered SHA-256", () => {
    const register = parse(readFileSync("standards/sources/source-register.yaml", "utf8")) as {
      sources: Array<{ sourceId: string; role: string; pinnedFiles?: { path: string; sha256: string }[] }>;
    };
    const classical = register.sources.filter((entry) => entry.role === "classical-text");
    expect(classical.map((entry) => entry.sourceId)).toEqual([
      "classic.ziwei-doushu-quanshu",
      "classic.ditiansui",
      "classic.qiongtong-baojian",
      "classic.sanming-tonghui",
      "classic.yuanhai-ziping",
    ]);
    for (const record of classical) {
      expect(() => verifyPinnedSource("standards/vendor/classics", { pinnedFiles: record.pinnedFiles ?? [] }), record.sourceId)
        .not.toThrow();
    }
  });

  it("puts the Ziping compendia in one lineage group and 《滴天髓》 in its own, so only a ditiansui x ziping-corpus pair can agree", () => {
    const register = parse(readFileSync("standards/sources/source-register.yaml", "utf8")) as {
      sources: Array<{ sourceId: string; lineageGroup?: string }>;
    };
    const lineage = (sourceId: string) => register.sources.find((entry) => entry.sourceId === sourceId)?.lineageGroup;
    expect(lineage("classic.sanming-tonghui")).toBe("ziping-corpus");
    expect(lineage("classic.yuanhai-ziping")).toBe("ziping-corpus");
    expect(lineage("classic.ditiansui")).toBe("ditiansui");
  });

  it("keeps the three sxtwl astronomical-calendar oracle records scoped to distinct, non-overlapping Bazi schools", () => {
    const sxtwlSourceIds = [
      "sxtwl-astronomical-calendar",
      "sxtwl-astronomical-calendar.strength-balancing",
      "sxtwl-astronomical-calendar.climate-adjustment",
    ];
    const schoolProfileIds = sxtwlSourceIds.map((sourceId) => {
      const record = source(sourceId);
      expect(record?.reviewStatus).toBe("cross-validated");
      const scope = record?.schoolProfileIds as string[] | undefined;
      expect(scope).toHaveLength(1);
      return scope![0];
    });

    expect(schoolProfileIds).toEqual([
      "bazi.school.ziping-structure.v1",
      "bazi.school.strength-balancing.v1",
      "bazi.school.climate-adjustment.v1",
    ]);
    expect(new Set(schoolProfileIds).size).toBe(sxtwlSourceIds.length);
  });

  it.each(["yaomancy-liuyao-engine", "bopo-najia"])(
    "scopes the cross-validated Liuyao oracle %s to the Jingfang-Zengshan school",
    (sourceId) => {
      expect(source(sourceId)).toMatchObject({
        reviewStatus: "cross-validated",
        systems: ["liuyao"],
        schoolProfileIds: ["liuyao.school.jingfang-zengshan.v1"],
      });
    },
  );

  it("keeps calculation roles separate from attested method authority", () => {
    expect(source("yaomancy-liuyao-engine")?.role).toBe("calculation-oracle");
    expect(source("yaomancy-liuyao-method-authority")).toMatchObject({
      role: "method-authority",
      revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3",
      reviewStatus: "owner-attested",
      systems: ["liuyao"],
      schoolProfileIds: ["liuyao.school.jingfang-zengshan.v1"],
    });
  });

  it.each([
    "johnson-liuyao-method-authority",
    "jinchenma94-bazi-method-authority",
    "linden-ziwei-method-authority",
  ])("requires an exact private attestation for %s", (sourceId) => {
    expect(source(sourceId)?.attestationIds).toHaveLength(1);
  });

  it("keeps the three Jinchenma Bazi method-authority records scoped to distinct, non-overlapping schools", () => {
    const jinchenmaSourceIds = [
      "jinchenma94-bazi-method-authority",
      "jinchenma94-bazi-method-authority.strength-balancing",
      "jinchenma94-bazi-method-authority.climate-adjustment",
    ];
    const schoolProfileIds = jinchenmaSourceIds.map((sourceId) => {
      const record = source(sourceId);
      const scope = record?.schoolProfileIds as string[] | undefined;
      expect(scope).toHaveLength(1);
      return scope![0];
    });

    expect(schoolProfileIds).toEqual([
      "bazi.school.ziping-structure.v1",
      "bazi.school.strength-balancing.v1",
      "bazi.school.climate-adjustment.v1",
    ]);
    expect(new Set(schoolProfileIds).size).toBe(jinchenmaSourceIds.length);
  });

  it("pins the authoritative lunar calendar engine to its tag commit and npm artifact", () => {
    const register = parse(readFileSync("standards/sources/source-register.yaml", "utf8"));
    expect(register.sources.find((source: { sourceId: string }) => (
      source.sourceId === "lunar-typescript-calendar"
    ))).toEqual({
      sourceId: "lunar-typescript-calendar",
      repository: "https://github.com/6tail/lunar-typescript",
      revision: "0f3e95d15e31f1a7c7b93d624542649347328a20",
      packageGitHead: "a376ec2b8fd1b3069e24c92801bab8707fccd49d",
      locator: "tag:0f3e95d15e31f1a7c7b93d624542649347328a20/src/lib/{Lunar,LunarYear,ShouXingUtil,LunarUtil,EightChar,Yun,DaYun}.ts; npm-githead:a376ec2b8fd1b3069e24c92801bab8707fccd49d/src/lib/{Lunar,LunarYear,ShouXingUtil,LunarUtil,EightChar,Yun,DaYun}.ts; npm:lunar-typescript@1.8.6/dist/lib/{Lunar,LunarYear,ShouXingUtil,LunarUtil,EightChar,Yun,DaYun}.mjs",
      role: "calculation-library",
      scope: "authoritative exact solar-term and Ganzhi boundaries for Liuyao plus Bazi EightChar, hidden-stem, Nayin, Yun, and DaYun facts",
      upstreamStatus: "maintained",
      reviewStatus: "source-checked",
      package: {
        name: "lunar-typescript",
        version: "1.8.6",
        integrity: "sha512-5Eo4T/cnuXfrgO4k5LCpOGHIUOuz5hCF/IfNv0T29WY2shR36Hiz+ecN9WjnUuxUKhql9gbOkPaQoqLFKtPRNA==",
      },
    });

    const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
    expect(lock.packages[""].dependencies["lunar-typescript"]).toBe("1.8.6");
    expect(lock.packages["node_modules/lunar-typescript"]).toMatchObject({
      version: "1.8.6",
      resolved: "https://registry.npmjs.org/lunar-typescript/-/lunar-typescript-1.8.6.tgz",
      integrity: "sha512-5Eo4T/cnuXfrgO4k5LCpOGHIUOuz5hCF/IfNv0T29WY2shR36Hiz+ecN9WjnUuxUKhql9gbOkPaQoqLFKtPRNA==",
    });
  });

  it("backs every cross-validated source with a real, existing differentialEvidence file (not just a YAML word)", () => {
    const register = parse(readFileSync("standards/sources/source-register.yaml", "utf8")) as {
      sources: Array<Record<string, unknown>>;
    };
    const crossValidated = register.sources.filter((entry) => entry.reviewStatus === "cross-validated");
    expect(crossValidated.length).toBeGreaterThan(0);
    for (const entry of crossValidated) {
      const evidence = entry.differentialEvidence as string[] | undefined;
      expect(evidence, `${entry.sourceId} differentialEvidence`).toBeDefined();
      expect(evidence!.length).toBeGreaterThan(0);
      for (const relativePath of evidence!) {
        expect(relativePath).toMatch(/^conformance\/.*\.json$/);
        expect(existsSync(relativePath), `${entry.sourceId}: ${relativePath}`).toBe(true);
      }
    }
  });

  it("requires the source-register schema to demand differentialEvidence for any cross-validated source", () => {
    const schema = JSON.parse(readFileSync("standards/schemas/source-register.schema.json", "utf8"));
    const conditions = schema.properties.sources.items.allOf as Array<{
      if: { properties: { reviewStatus?: { const?: string } } };
      then: { required: string[] };
    }>;
    const crossValidatedCondition = conditions.find(
      ({ if: condition }) => condition.properties.reviewStatus?.const === "cross-validated",
    );
    expect(crossValidatedCondition?.then.required).toEqual(["differentialEvidence"]);
  });

  it("registers the in-repo Ziwei oracle with its real coverage limits and links it only to the cards it covers", () => {
    const oracle = source("ziwei-temporal-oracle");
    expect(oracle?.role).toBe("differential-oracle");
    expect(oracle?.reviewStatus).toBe("cross-validated");
    expect(oracle?.systems).toEqual(["ziwei"]);
    expect(oracle?.schoolProfileIds).toEqual(["ziwei.school.zhongzhou.v1"]);
    expect(oracle?.differentialEvidence).toEqual(["conformance/ziwei-temporal/approved-cases.json"]);
    // The scope must say what the oracle does not cover and that it has had no human expert review.
    const scope = String(oracle?.scope);
    expect(scope).toContain("Does NOT cover star brightness");
    expect(scope).toContain("no human expert review");
    expect(scope).toContain("annual window");
    expect(scope).toContain("leap-month");
    expect(scope).toContain("references/sihua.md#L30-L43");
    expect(scope).toContain("46 annual cases");
    expect(scope).toContain("Covers 58 cases: 12 natal");
    expect(scope).not.toContain("Covers 16 cases");

    const activation = parse(readFileSync("standards/activation/method-activation.yaml", "utf8"));
    const refsByCard = new Map<string, string[]>(
      activation.records.map((record: { methodCardId: string; oracleRefs: string[] }) => [
        record.methodCardId,
        record.oracleRefs,
      ]),
    );
    for (const card of [
      "ziwei.method.four-transformations.v1",
      "ziwei.method.global-star-system.v1",
      "ziwei.method.life-body-axis.v1",
    ]) expect(refsByCard.get(card), card).toEqual(["ziwei-temporal-oracle"]);
    // domain-analysis relies on brightness and the Tian-Kui/Tian-Yue pair, which the oracle does not cover.
    expect(refsByCard.get("ziwei.method.domain-analysis.v1")).toEqual([]);
  });

  it("retains methodology-reference only as a migration role while admitting the activation roles", () => {
    const schema = JSON.parse(readFileSync("standards/schemas/source-register.schema.json", "utf8"));
    expect(schema.properties.sources.items.properties.role.enum).toEqual([
      "method-authority",
      "calculation-library",
      "calculation-oracle",
      "differential-oracle",
      "static-tables",
      "normalization-note",
      "dissent",
      "methodology-reference",
      "classical-text",
    ]);
  });

  describe("classical-text role", () => {
    const schema = JSON.parse(readFileSync("standards/schemas/source-register.schema.json", "utf8"));
    const validate = new Ajv2020({ allErrors: true, strict: true }).compile(schema);
    const classical = (): Record<string, unknown> => ({
      sourceId: "ziping-zhenquan-wikisource",
      repository: "https://zh.wikisource.org/wiki/子平真詮",
      revision: "12345678",
      role: "classical-text",
      scope: "Classical text pinned for citation only.",
      upstreamStatus: "maintained",
      reviewStatus: "source-checked",
      author: "沈孝瞻",
      era: "清",
      lineageGroup: "ziping",
      edition: "Wikisource revid 12345678",
      citeAs: ["子平真詮", "Tử Bình Chân Thuyên"],
      pinnedFiles: [{ path: "ziping/12345/子平真詮.txt", sha256: "a".repeat(64) }],
    });
    const check = (record: Record<string, unknown>) => validate({ version: 1, sources: [record] });

    it("accepts a complete record at source-checked without any attestation", () => {
      expect(check(classical()), JSON.stringify(validate.errors)).toBe(true);
    });

    it("rejects a record missing lineageGroup", () => {
      const record = classical();
      delete record.lineageGroup;
      expect(check(record)).toBe(false);
    });

    it("takes the numeric Wikisource revid as revision and rejects git-style or non-numeric values", () => {
      expect(check({ ...classical(), revision: "0123456789abcdef0123456789abcdef01234567" })).toBe(false);
      expect(check({ ...classical(), revision: "abc" })).toBe(false);
    });

    it("keeps the 40-hex revision requirement for other roles", () => {
      expect(check({ ...source("sxtwl-astronomical-calendar"), revision: "12345678" })).toBe(false);
    });

    it("forbids the classical-text fields on other roles", () => {
      expect(check({ ...classical(), role: "dissent" })).toBe(false);
    });
  });
});
