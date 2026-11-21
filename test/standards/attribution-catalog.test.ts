import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { assertAttributionCatalog, loadAttributionCatalog, type AttributionSourceInfo } from "../../src/standards/attribution-catalog.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import { reviewedTextDigest } from "../../src/standards/attribution-digest.js";
import type { AttributionDetail, AttributionRecord, AttributionSourceRef } from "../../src/standards/types.js";

const REPO_ROOT = join(import.meta.dirname, "..", "..");
const SIMPLIFIED_TEXT = "官星透干，主贵气。财旺生官，利于仕途。";
const TRADITIONAL_TEXT = "官星透幹，主貴氣。財旺生官，利於仕途。";

let root: string;

function pin(relativePath: string, text: string): void {
  const file = join(root, "standards", "vendor", "classics", relativePath);
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, text, "utf8");
}

const source = (lineageGroup: string, path: string, role = "classical-text"): AttributionSourceInfo => ({
  role,
  lineageGroup,
  pinnedFiles: [{ path }],
});

const sources = new Map<string, AttributionSourceInfo>([
  ["classic.fake-a", source("group-a", "fake-a/1/a.txt")],
  ["classic.fake-b", source("group-b", "fake-b/1/b.txt")],
  ["classic.fake-a2", source("group-a", "fake-a2/1/a2.txt")],
  ["classic.fake-unverified", source("unverified", "fake-u/1/u.txt")],
  ["classic.fake-simplified", source("group-s", "fake-s/1/s.txt")],
  ["classic.fake-method", source("group-m", "fake-a/1/a.txt", "method-authority")],
]);

const ref = (sourceId: string, quote: string): AttributionSourceRef => ({ sourceId, locator: "chapter 1", quote });

const DEFAULT_DETAIL: AttributionDetail = {
  searchScope: "Đã rà soát toàn văn bản đã ghim của nguồn này.",
  machineCondition: "Chỉ xét can tháng lộ Chính Quan trong lá số.",
  variants: [],
  limits: ["Chỉ một nguồn nêu điều này, chưa có nguồn thứ hai xác nhận."],
};

/**
 * Builds a gate-valid record. The short layer carries every source quote (the gate requires at least
 * one); a single-source record gets a default `attributionDetail`; and every approving review carries
 * the matching `reviewedTextDigest` unless the test overrides `reviews` itself.
 */
function record(overrides: Partial<AttributionRecord> = {}): AttributionRecord {
  const merged: AttributionRecord = {
    id: parseCanonicalId("bazi.attribution.career.test-one"),
    topic: "career",
    schoolProfileId: parseCanonicalId("bazi.school.ziping"),
    methodCardId: parseCanonicalId("bazi.method.career-attribution.v1"),
    claimRuleId: parseCanonicalId("bazi.claim.career-test"),
    subject: { kind: "ten-god-exposed", tenGodId: parseCanonicalId("bazi.ten-god.direct-officer"), visibility: "stem" },
    attributionText: "",
    sources: [ref("classic.fake-a", "官星透幹"), ref("classic.fake-b", "財旺生官")],
    concordance: "agree",
    counterChecks: ["Check the structure is not broken."],
    reviews: [],
    ...overrides,
  };
  if (overrides.attributionText === undefined) {
    merged.attributionText = `Theo 《子平真詮》: ${merged.sources.map((s) => `「${s.quote}」`).join(" ")}, Chính Quan lộ can tháng thường được gán với khuôn phép trong công việc.`;
  }
  if (overrides.attributionDetail === undefined && merged.concordance === "single-source") merged.attributionDetail = DEFAULT_DETAIL;
  if (overrides.reviews === undefined) {
    merged.reviews = [
      {
        role: "normalization-safety-review",
        reviewer: "ai-automated-review-no-human-expert",
        revision: "2026-10-07",
        decision: "approved",
        ...(merged.attributionDetail ? { reviewedTextDigest: reviewedTextDigest(merged) } : {}),
      },
    ];
  }
  return merged;
}

const check = (records: AttributionRecord[]): void => assertAttributionCatalog(records, root, { sources });

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "attribution-catalog-"));
  pin("fake-a/1/a.txt", TRADITIONAL_TEXT);
  pin("fake-b/1/b.txt", TRADITIONAL_TEXT);
  pin("fake-a2/1/a2.txt", TRADITIONAL_TEXT);
  pin("fake-u/1/u.txt", TRADITIONAL_TEXT);
  pin("fake-s/1/s.txt", SIMPLIFIED_TEXT);
});

afterAll(() => rmSync(root, { recursive: true, force: true }));

describe("assertAttributionCatalog", () => {
  it("accepts verbatim quotes with two independent lineages", () => {
    expect(() => check([record()])).not.toThrow();
  });

  it("rejects a fabricated quote and names the record id", () => {
    const bad = record({ sources: [ref("classic.fake-a", "官星透幹"), ref("classic.fake-b", "這句話並不存在")] });
    expect(() => check([bad])).toThrow(/bazi\.attribution\.career\.test-one/);
    expect(() => check([bad])).toThrow(/quote/);
  });

  it("matches a traditional quote against a simplified pinned text", () => {
    const rec = record({
      concordance: "single-source",
      sources: [ref("classic.fake-simplified", "官星透幹，主貴氣")],
    });
    expect(() => check([rec])).not.toThrow();
  });

  it("matches a simplified quote against a traditional pinned text", () => {
    const rec = record({
      concordance: "single-source",
      sources: [ref("classic.fake-a", "财旺生官，利于仕途")],
    });
    expect(() => check([rec])).not.toThrow();
  });

  it("rejects agree with two sources of the same lineage group", () => {
    const bad = record({ sources: [ref("classic.fake-a", "官星透幹"), ref("classic.fake-a2", "財旺生官")] });
    expect(() => check([bad])).toThrow(/lineage/);
  });

  it("rejects agree when one source has an unverified lineage", () => {
    const bad = record({ sources: [ref("classic.fake-a", "官星透幹"), ref("classic.fake-unverified", "財旺生官")] });
    expect(() => check([bad])).toThrow(/unverified/);
  });

  it("rejects agree with a single source", () => {
    expect(() => check([record({ sources: [ref("classic.fake-a", "官星透幹")] })])).toThrow(/agree/);
  });

  // `partial` and `conflict` mean the sources differ at one point, so they need two distinct sources.
  it.each(["partial", "conflict"] as const)("allows %s with two distinct sources", (concordance) => {
    expect(() => check([record({ concordance, sources: [ref("classic.fake-a", "官星透幹"), ref("classic.fake-unverified", "財旺生官")] })])).not.toThrow();
  });

  it.each(["partial", "conflict"] as const)("rejects %s with a single source, which is what single-source is for", (concordance) => {
    expect(() => check([record({ concordance, sources: [ref("classic.fake-a", "官星透幹")] })])).toThrow(new RegExp(`${concordance} requires at least two distinct sources`));
    expect(() => check([record({ concordance, sources: [ref("classic.fake-a", "官星透幹"), ref("classic.fake-a", "財旺生官")] })]))
      .toThrow(/at least two distinct sources/);
  });

  describe("single-source", () => {
    it("accepts exactly one source with a verified lineage", () => {
      expect(() => check([record({ concordance: "single-source", sources: [ref("classic.fake-a", "官星透幹")] })])).not.toThrow();
    });

    it("rejects two source entries, even from different lineages", () => {
      expect(() => check([record({ concordance: "single-source" })])).toThrow(/single-source requires exactly one source/);
    });

    it("rejects two quotes from the same source", () => {
      expect(() => check([record({ concordance: "single-source", sources: [ref("classic.fake-a", "官星透幹"), ref("classic.fake-a", "財旺生官")] })]))
        .toThrow(/single-source requires exactly one source/);
    });

    it("rejects a source with an unverified lineage", () => {
      expect(() => check([record({ concordance: "single-source", sources: [ref("classic.fake-unverified", "官星透幹")] })]))
        .toThrow(/single-source cannot rely on a source with lineageGroup "unverified"/);
    });

    it("still checks the quote verbatim against the pinned text", () => {
      expect(() => check([record({ concordance: "single-source", sources: [ref("classic.fake-a", "這句話並不存在")] })])).toThrow(/quote not found/);
    });
  });

  it("rejects a record with no sources", () => {
    expect(() => check([record({ concordance: "partial", sources: [] })])).toThrow(/at least one source/);
  });

  it("rejects missing reviews", () => {
    expect(() => check([record({ reviews: [] })])).toThrow(/review/);
  });

  it("rejects reviews without the automated-review marker or approval", () => {
    const base = record().reviews[0]!;
    expect(() => check([record({ reviews: [{ ...base, reviewer: "someone-else" }] })])).toThrow(/ai-automated-review-no-human-expert/);
    expect(() => check([record({ reviews: [{ ...base, decision: "rejected" }] })])).toThrow(/ai-automated-review-no-human-expert/);
  });

  it("rejects unknown sources and non classical-text roles", () => {
    expect(() => check([record({ concordance: "partial", sources: [ref("classic.nope", "官星")] })])).toThrow(/unknown source/i);
    expect(() => check([record({ concordance: "partial", sources: [ref("classic.fake-method", "官星")] })])).toThrow(/classical-text/);
  });

  // Task 10A review: a record must be owned by a method card flagged `attributionCatalog: true` in
  // the generated OMDS catalog; the flagged set is injectable for tests.
  it("rejects a record whose methodCardId is not a card flagged attributionCatalog: true", () => {
    for (const methodCardId of ["bazi.method.strength-balancing.v1", "bazi.method.ten-gods"]) {
      expect(() => check([record({ methodCardId: parseCanonicalId(methodCardId) })]), methodCardId)
        .toThrow(new RegExp(`bazi\\.attribution\\.career\\.test-one: method card ${methodCardId.replaceAll(".", "\\.")} is not flagged attributionCatalog: true`));
    }
  });

  it("uses an injected flagged-card set instead of the generated catalog", () => {
    const flaggedMethodCardIds = new Set(["bazi.method.career-attribution.v2"]);
    const options = { sources, flaggedMethodCardIds };
    expect(() => assertAttributionCatalog([record({ methodCardId: parseCanonicalId("bazi.method.career-attribution.v2") })], root, options)).not.toThrow();
    expect(() => assertAttributionCatalog([record()], root, options))
      .toThrow(/method card bazi\.method\.career-attribution\.v1 is not flagged attributionCatalog: true/);
  });

  it("rejects duplicate record ids", () => {
    expect(() => check([record(), record()])).toThrow(/Duplicate/);
  });

  // Final review I2: the attributionText style lint runs inside the catalog gate (spec §5.3).
  it.each([
    ["no source opener", "Chính Quan lộ can tháng thường được gán với khuôn phép.", /must start with/],
    ["a certainty phrase", "Theo 《子平真詮》, Chính Quan lộ can tháng chắc chắn thăng chức.", /certainty phrase/],
    ["a percentage", "Theo 《子平真詮》, Chính Quan lộ can tháng được gán 80% với khuôn phép.", /percent/],
    ["a protected financial claim", "Theo 《子平真詮》, Chính Quan lộ can tháng thường gắn với đầu tư.", /protected claim: financial/],
    ["a specific year", "Theo 《子平真詮》, Chính Quan lộ can tháng thường được gán với thăng tiến năm 2026.", /specific date/],
  ])("rejects a record whose attributionText has %s, naming the record id", (_label, attributionText, reason) => {
    let message = "";
    try {
      check([record({ attributionText })]);
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    expect(message).toMatch(/bazi\.attribution\.career\.test-one: attributionText/);
    expect(message).toMatch(reason);
  });

  it("aggregates attributionText lint failures with other record errors", () => {
    const first = record({ attributionText: "Theo 《子平真詮》, chắc chắn thành công." });
    const second = record({ id: parseCanonicalId("bazi.attribution.career.test-two"), sources: [] });
    expect(() => check([first, second])).toThrow(/test-one: attributionText[\s\S]*test-two/);
  });

  it("aggregates errors across records", () => {
    const first = record({ reviews: [] });
    const second = record({ id: parseCanonicalId("bazi.attribution.career.test-two"), sources: [] });
    expect(() => check([first, second])).toThrow(/test-one[\s\S]*test-two/);
  });
});

describe("star-brightness gate", () => {
  const ziweiSubject = (requirementStar: string): AttributionRecord["subject"] => ({
    kind: "ziwei-palace-stars",
    palaceId: parseCanonicalId("ziwei.palace.career"),
    starIds: [parseCanonicalId("ziwei.star.tai-yin")],
    requires: [{ kind: "star-brightness", starId: parseCanonicalId(requirementStar), brightnessIds: [parseCanonicalId("ziwei.brightness.miao")] }],
  });

  it("accepts a star-brightness starId that is one of subject.starIds", () => {
    expect(() => check([record({ subject: ziweiSubject("ziwei.star.tai-yin") })])).not.toThrow();
  });

  it("rejects a star-brightness starId not in subject.starIds", () => {
    expect(() => check([record({ subject: ziweiSubject("ziwei.star.tai-yang") })]))
      .toThrow(/bazi\.attribution\.career\.test-one: star-brightness requirement starId ziwei\.star\.tai-yang is not one of subject\.starIds/);
  });
});

describe("layered attribution gate", () => {
  const single = (overrides: Partial<AttributionRecord> = {}): AttributionRecord =>
    record({ concordance: "single-source", sources: [ref("classic.fake-a", "官星透幹")], ...overrides });
  const messageOf = (records: AttributionRecord[]): string => {
    try {
      check(records);
    } catch (error) {
      return error instanceof Error ? error.message : String(error);
    }
    return "";
  };

  it("rejects a short layer that lacks every source quote", () => {
    const bad = record({ attributionText: "Theo 《子平真詮》, Chính Quan lộ can tháng thường được gán với khuôn phép." });
    expect(messageOf([bad])).toContain("attributionText must contain a source quote");
  });

  it("rejects a short layer whose quote appears only inside a book title, not in the bracketed form", () => {
    const bad = record({
      attributionText: "Theo 《子平真詮》, Chính Quan lộ can tháng thường được gán với khuôn phép.",
      sources: [ref("classic.fake-a", "子平"), ref("classic.fake-b", "財旺生官")],
    });
    expect(messageOf([bad])).toContain("attributionText must contain a source quote");
  });

  it("requires attributionDetail for a record using day-master-strong, whatever its concordance", () => {
    const base = record();
    const bad: AttributionRecord = {
      ...base,
      subject: { ...base.subject, requires: [{ kind: "day-master-strong", criterionId: "bazi.criterion.day-master-strong.v1", minSupporters: 2 }] } as AttributionRecord["subject"],
    };
    expect(messageOf([bad])).toContain("a record using day-master-strong requires attributionDetail");
    const good: AttributionRecord = { ...bad, attributionDetail: DEFAULT_DETAIL };
    expect(messageOf([good])).not.toContain("day-master-strong requires attributionDetail");
  });

  it("accepts a short layer whose quote is simplified while the source quote is traditional", () => {
    const rec = record({ attributionText: "Theo 《子平真詮》: 「官星透干」, Chính Quan lộ can tháng thường được gán với khuôn phép.", sources: [ref("classic.fake-a", "官星透幹"), ref("classic.fake-b", "財旺生官")] });
    expect(() => check([rec])).not.toThrow();
  });

  it("rejects a short layer over 420 code points", () => {
    const base = "Theo 《子平真詮》: 「官星透幹」 ";
    const filler = "𠮷".repeat(420 - [...base].length);
    expect(() => check([record({ attributionText: base + filler })])).not.toThrow();
    expect(messageOf([record({ attributionText: base + filler + "𠮷" })])).toContain("attributionText exceeds 420 code points (found 421)");
  });

  it("rejects the phrase đối chiếu in short or detail layer", () => {
    const shortBad = record({ attributionText: "Theo 《子平真詮》: 「官星透幹」 đối chiếu với khuôn phép." });
    expect(messageOf([shortBad])).toContain("đối chiếu");
    const detailBad = single({ attributionDetail: { ...DEFAULT_DETAIL, searchScope: "Đã Đối Chiếu toàn văn." } });
    expect(messageOf([detailBad])).toContain("đối chiếu");
    const limitsBad = single({ attributionDetail: { ...DEFAULT_DETAIL, limits: ["Chưa đối chiếu nguồn khác."] } });
    expect(messageOf([limitsBad])).toContain("đối chiếu");
  });

  it("applies the existing forbidden patterns to every attributionDetail string", () => {
    const bad = single({ attributionDetail: { ...DEFAULT_DETAIL, machineCondition: "Điều kiện khớp 80% trường hợp." } });
    expect(messageOf([bad])).toMatch(/attributionDetail .*percent/);
  });

  it("requires attributionDetail for single-source", () => {
    const bad = single();
    delete bad.attributionDetail;
    expect(messageOf([bad])).toContain("single-source requires attributionDetail");
  });

  it("accepts a single-source record with a detail layer and a matching digest", () => {
    expect(() => check([single()])).not.toThrow();
  });

  it("accepts a variant whose quote is in the pinned text and whose lineageGroup matches the primary", () => {
    const rec = single();
    rec.attributionDetail = { ...DEFAULT_DETAIL, variants: [{ sourceId: "classic.fake-a2", locator: "quyển 1, tờ 3", quote: "財旺生官" }] };
    rec.reviews = [{ ...rec.reviews[0]!, reviewedTextDigest: reviewedTextDigest(rec) }];
    expect(() => check([rec])).not.toThrow();
  });

  it("rejects a variant whose quote is not in the pinned text", () => {
    const rec = single();
    rec.attributionDetail = { ...DEFAULT_DETAIL, variants: [{ sourceId: "classic.fake-a2", locator: "chapter 1", quote: "這句話並不存在" }] };
    rec.reviews = [{ ...rec.reviews[0]!, reviewedTextDigest: reviewedTextDigest(rec) }];
    expect(messageOf([rec])).toMatch(/variant quote not found verbatim in pinned text of classic\.fake-a2/);
  });

  it("rejects a variant from a source with a different lineageGroup", () => {
    const rec = single();
    rec.attributionDetail = { ...DEFAULT_DETAIL, variants: [{ sourceId: "classic.fake-b", locator: "chapter 1", quote: "財旺生官" }] };
    rec.reviews = [{ ...rec.reviews[0]!, reviewedTextDigest: reviewedTextDigest(rec) }];
    expect(messageOf([rec])).toContain("variant source lineageGroup");
  });

  it("does not lint variant locators, which may carry numbers", () => {
    const rec = single();
    rec.attributionDetail = { ...DEFAULT_DETAIL, variants: [{ sourceId: "classic.fake-a2", locator: "quyển 3, tờ 12/14", quote: "財旺生官" }] };
    rec.reviews = [{ ...rec.reviews[0]!, reviewedTextDigest: reviewedTextDigest(rec) }];
    expect(() => check([rec])).not.toThrow();
  });

  it("rejects an approved review with a stale reviewedTextDigest", () => {
    const rec = single();
    rec.reviews = [{ ...rec.reviews[0]!, reviewedTextDigest: reviewedTextDigest({ attributionText: "other", attributionDetail: DEFAULT_DETAIL }) }];
    expect(messageOf([rec])).toContain("reviewedTextDigest");
  });

  it("rejects an approved review with no reviewedTextDigest when a detail layer exists", () => {
    const rec = single();
    rec.reviews = [{ role: "normalization-safety-review", reviewer: "ai-automated-review-no-human-expert", revision: "x", decision: "approved" }];
    expect(messageOf([rec])).toContain("reviewedTextDigest");
  });

  it("accepts a matching digest", () => {
    const rec = single();
    expect(rec.reviews[0]!.reviewedTextDigest).toBe(reviewedTextDigest(rec));
    expect(() => check([rec])).not.toThrow();
  });

  it("goes stale when the detail text changes after review", () => {
    const rec = single();
    rec.attributionDetail = { ...DEFAULT_DETAIL, limits: ["Giới hạn đã được sửa sau khi duyệt."] };
    expect(messageOf([rec])).toContain("reviewedTextDigest");
  });

  it("records without attributionDetail need no digest", () => {
    const rec = record();
    expect(rec.attributionDetail).toBeUndefined();
    expect(rec.reviews[0]!.reviewedTextDigest).toBeUndefined();
    expect(() => check([rec])).not.toThrow();
  });
});

describe("reviewedTextDigest", () => {
  it("is a sha256 hex independent of key order and omits an undefined detail", () => {
    const a = reviewedTextDigest({ attributionText: "x", attributionDetail: DEFAULT_DETAIL });
    const reordered = { limits: DEFAULT_DETAIL.limits, variants: [], machineCondition: DEFAULT_DETAIL.machineCondition, searchScope: DEFAULT_DETAIL.searchScope };
    expect(reviewedTextDigest({ attributionDetail: reordered, attributionText: "x" })).toBe(a);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(reviewedTextDigest({ attributionText: "x", attributionDetail: undefined })).toBe(reviewedTextDigest({ attributionText: "x" }));
  });
});

describe("attribution subject extensions (schema)", () => {
  afterAll(() => rmSync(join(root, "standards", "registry"), { recursive: true, force: true }));

  const baseRecord = (subject: unknown) => ({
    id: "bazi.attribution.career.subject-test",
    topic: "career",
    schoolProfileId: "bazi.school.ziping",
    methodCardId: "bazi.method.career-attribution.v1",
    claimRuleId: "bazi.claim.career-test",
    subject,
    attributionText: "Theo 《子平真詮》, test.",
    attributionDetail: DEFAULT_DETAIL,
    sources: [{ sourceId: "classic.fake-a", locator: "chapter 1", quote: "官星透幹" }],
    concordance: "single-source",
    counterChecks: [],
    reviews: [{ role: "normalization-safety-review", reviewer: "ai-automated-review-no-human-expert", revision: "x", decision: "approved" }],
  });
  const load = (subject: unknown) => {
    const dir = join(root, "standards", "registry", "attributions");
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    mkdirSync(join(root, "standards", "schemas"), { recursive: true });
    copyFileSync(join(REPO_ROOT, "standards", "schemas", "attribution.schema.json"), join(root, "standards", "schemas", "attribution.schema.json"));
    writeFileSync(join(dir, "subject.yaml"), JSON.stringify({ records: [baseRecord(subject)] }), "utf8");
    return loadAttributionCatalog(root);
  };
  const stem = (extra: Record<string, unknown>) => ({ kind: "ten-god-exposed", visibility: "stem", ...extra });

  it("accepts a single tenGodId, a tenGodIds list of two or more, and a yang-blade requirement", () => {
    expect(() => load(stem({ tenGodId: "bazi.ten-god.seven-killings" }))).not.toThrow();
    expect(() => load(stem({ tenGodIds: ["bazi.ten-god.direct-resource", "bazi.ten-god.indirect-resource"] }))).not.toThrow();
    expect(() => load(stem({ tenGodId: "bazi.ten-god.seven-killings", requires: [{ kind: "yang-blade" }] }))).not.toThrow();
  });

  it("accepts visibility any and a ten-god-present requirement with one or more distinct ids", () => {
    expect(() => load({ kind: "ten-god-exposed", visibility: "any", tenGodId: "bazi.ten-god.seven-killings", requires: [{ kind: "ten-god-present", tenGodIds: ["bazi.ten-god.direct-resource"], visibility: "stem" }, { kind: "ten-god-absent", tenGodIds: ["bazi.ten-god.seven-killings"], visibility: "stem" }] })).not.toThrow();
    expect(() => load(stem({ tenGodId: "bazi.ten-god.seven-killings", requires: [{ kind: "ten-god-present", tenGodIds: ["bazi.ten-god.direct-resource", "bazi.ten-god.indirect-resource"], visibility: "any" }, { kind: "yang-blade" }] }))).not.toThrow();
  });

  it.each([
    ["an empty ten-god-present list", { tenGodId: "bazi.ten-god.seven-killings", requires: [{ kind: "ten-god-present", tenGodIds: [], visibility: "stem" }] }],
    ["duplicate ten-god-present ids", { tenGodId: "bazi.ten-god.seven-killings", requires: [{ kind: "ten-god-present", tenGodIds: ["bazi.ten-god.direct-resource", "bazi.ten-god.direct-resource"], visibility: "stem" }] }],
    ["ten-god-present without ids", { tenGodId: "bazi.ten-god.seven-killings", requires: [{ kind: "ten-god-present", visibility: "stem" }] }],
    ["ten-god-present without visibility", { tenGodId: "bazi.ten-god.seven-killings", requires: [{ kind: "ten-god-present", tenGodIds: ["bazi.ten-god.direct-resource"] }] }],
    ["ten-god-absent with a hidden-only visibility", { tenGodId: "bazi.ten-god.seven-killings", requires: [{ kind: "ten-god-absent", tenGodIds: ["bazi.ten-god.direct-resource"], visibility: "hidden" }] }],
    ["yang-blade carrying ids", { tenGodId: "bazi.ten-god.seven-killings", requires: [{ kind: "yang-blade", tenGodIds: ["bazi.ten-god.direct-resource"] }] }],
    ["an unknown visibility", { tenGodId: "bazi.ten-god.seven-killings", visibility: "everywhere" }],
  ])("rejects %s", (_label, extra) => {
    expect(() => load(stem(extra))).toThrow(/Invalid attribution file/);
  });

  it.each([
    ["both tenGodId and tenGodIds", { tenGodId: "bazi.ten-god.seven-killings", tenGodIds: ["bazi.ten-god.direct-resource", "bazi.ten-god.indirect-resource"] }],
    ["neither tenGodId nor tenGodIds", {}],
    ["a one-element tenGodIds", { tenGodIds: ["bazi.ten-god.direct-resource"] }],
    ["duplicate tenGodIds", { tenGodIds: ["bazi.ten-god.direct-resource", "bazi.ten-god.direct-resource"] }],
    ["an unknown requirement kind", { tenGodId: "bazi.ten-god.seven-killings", requires: [{ kind: "strong-day-master" }] }],
    ["an empty requires list", { tenGodId: "bazi.ten-god.seven-killings", requires: [] }],
    ["a duplicate requirement", { tenGodId: "bazi.ten-god.seven-killings", requires: [{ kind: "yang-blade" }, { kind: "yang-blade" }] }],
  ])("rejects %s", (_label, extra) => {
    expect(() => load(stem(extra))).toThrow(/Invalid attribution file/);
  });
});

describe("attribution topic", () => {
  const RELATIONSHIP_CARD = "bazi.method.relationship-attribution.v1";
  const CAREER_CARD = "bazi.method.career-attribution.v1";
  const flaggedMethodCardIds = new Set([RELATIONSHIP_CARD, CAREER_CARD]);
  const options = { sources, flaggedMethodCardIds };

  const loadWith = (overrides: Record<string, unknown>, subject: unknown = { kind: "ten-god-exposed", visibility: "stem", tenGodId: "bazi.ten-god.direct-officer" }) => {
    const dir = join(root, "standards", "registry", "attributions");
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    mkdirSync(join(root, "standards", "schemas"), { recursive: true });
    copyFileSync(join(REPO_ROOT, "standards", "schemas", "attribution.schema.json"), join(root, "standards", "schemas", "attribution.schema.json"));
    const base = {
      id: "bazi.attribution.relationship.topic-test",
      topic: "relationship",
      schoolProfileId: "bazi.school.ziping",
      methodCardId: RELATIONSHIP_CARD,
      claimRuleId: "bazi.claim.relationship-test",
      subject,
      attributionText: "Theo 《子平真詮》, test.",
      attributionDetail: DEFAULT_DETAIL,
      sources: [{ sourceId: "classic.fake-a", locator: "chapter 1", quote: "官星透幹" }],
      concordance: "single-source",
      counterChecks: [],
      reviews: [{ role: "normalization-safety-review", reviewer: "ai-automated-review-no-human-expert", revision: "x", decision: "approved" }],
    };
    writeFileSync(join(dir, "topic.yaml"), JSON.stringify({ records: [{ ...base, ...overrides }] }), "utf8");
    return loadAttributionCatalog(root);
  };

  afterAll(() => rmSync(join(root, "standards", "registry"), { recursive: true, force: true }));

  const genderSubject: AttributionRecord["subject"] = {
    kind: "ten-god-exposed",
    tenGodId: parseCanonicalId("bazi.ten-god.direct-officer"),
    visibility: "stem",
    requires: [{ kind: "subject-gender", gender: "F" }],
  };

  it("accepts topic relationship in the schema and the catalog check", () => {
    const loaded = loadWith({});
    expect(loaded[0]?.topic).toBe("relationship");
    expect(() => assertAttributionCatalog([record({ topic: "relationship", methodCardId: parseCanonicalId(RELATIONSHIP_CARD), subject: genderSubject })], root, options)).not.toThrow();
  });

  it("rejects an unknown topic with a schema error", () => {
    expect(() => loadWith({ topic: "health" })).toThrow(/Invalid attribution file/);
  });

  it("rejects a relationship record whose methodCardId is not a relationship-attribution card", () => {
    expect(() => assertAttributionCatalog([record({ topic: "relationship" })], root, options))
      .toThrow(/topic relationship does not match method card bazi\.method\.career-attribution\.v1/);
  });

  it("rejects a career record whose methodCardId is a relationship-attribution card", () => {
    expect(() => assertAttributionCatalog([record({ methodCardId: parseCanonicalId(RELATIONSHIP_CARD) })], root, options))
      .toThrow(/topic career does not match method card bazi\.method\.relationship-attribution\.v1/);
  });

  describe("subject-gender enforcement on relationship records", () => {
    const relationship = (subject: AttributionRecord["subject"]) =>
      record({ topic: "relationship", methodCardId: parseCanonicalId(RELATIONSHIP_CARD), subject });
    const ziweiNoGender: AttributionRecord["subject"] = {
      kind: "ziwei-palace-stars",
      palaceId: parseCanonicalId("ziwei.palace.spouse"),
      starIds: [parseCanonicalId("ziwei.star.tai-yang")],
    };
    const ziweiGender: AttributionRecord["subject"] = { ...ziweiNoGender, requires: [{ kind: "subject-gender", gender: "M" }] } as AttributionRecord["subject"];
    const baziNoGender: AttributionRecord["subject"] = { kind: "ten-god-exposed", tenGodId: parseCanonicalId("bazi.ten-god.direct-officer"), visibility: "stem" };

    it.each([["ziwei-palace-stars", ziweiNoGender], ["ten-god-exposed", baziNoGender]] as const)(
      "rejects a relationship record without a subject-gender requirement (%s)",
      (_kind, subject) => {
        expect(() => assertAttributionCatalog([relationship(subject)], root, options)).toThrow(/relationship record requires a subject-gender requirement/);
      },
    );

    it.each([["ziwei-palace-stars", ziweiGender], ["ten-god-exposed", genderSubject]] as const)(
      "accepts a relationship record with a subject-gender requirement (%s)",
      (_kind, subject) => {
        expect(() => assertAttributionCatalog([relationship(subject)], root, options)).not.toThrow();
      },
    );

    it("does not require subject-gender for career records", () => {
      expect(() => assertAttributionCatalog([record()], root, options)).not.toThrow();
    });
  });

  describe("subject-gender requirement (schema)", () => {
    const baziSubject = (requires: unknown[]) => ({ kind: "ten-god-exposed", visibility: "stem", tenGodId: "bazi.ten-god.direct-officer", requires });
    const ziweiSubject = (requires: unknown[]) => ({ kind: "ziwei-palace-stars", palaceId: "ziwei.palace.spouse", starIds: ["ziwei.star.tai-yang"], requires });
    const subjects = [["bazi", baziSubject], ["ziwei", ziweiSubject]] as const;

    it.each(subjects)("accepts a valid subject-gender requirement in the %s requires array", (_name, build) => {
      expect(() => loadWith({}, build([{ kind: "subject-gender", gender: "F" }]))).not.toThrow();
    });

    it.each(subjects)("rejects a bad gender value in the %s requires array", (_name, build) => {
      expect(() => loadWith({}, build([{ kind: "subject-gender", gender: "X" }]))).toThrow(/Invalid attribution file/);
    });

    it.each(subjects)("rejects an extra property on subject-gender in the %s requires array", (_name, build) => {
      expect(() => loadWith({}, build([{ kind: "subject-gender", gender: "M", extra: true }]))).toThrow(/Invalid attribution file/);
    });
  });
});

describe("loadAttributionCatalog", () => {
  it("treats a missing attributions directory as an empty catalog", () => {
    mkdirSync(join(root, "standards", "schemas"), { recursive: true });
    expect(loadAttributionCatalog(root)).toEqual([]);
  });

  it("loads a valid YAML record and rejects a schema-invalid one", () => {
    const dir = join(root, "standards", "registry", "attributions");
    mkdirSync(dir, { recursive: true });
    copyFileSync(join(REPO_ROOT, "standards", "schemas", "attribution.schema.json"), join(root, "standards", "schemas", "attribution.schema.json"));
    const file = join(dir, "career.yaml");
    writeFileSync(file, JSON.stringify({ records: [record()] }), "utf8");
    expect(loadAttributionCatalog(root)).toEqual([record()]);
    writeFileSync(file, JSON.stringify({ records: [{ ...record(), subject: { kind: "nope" } }] }), "utf8");
    expect(() => loadAttributionCatalog(root)).toThrow(/Invalid attribution file/);
    rmSync(file);
  });

  it("loads and validates the real catalog against the real register", () => {
    const records = loadAttributionCatalog(REPO_ROOT);
    expect(() => assertAttributionCatalog(records, REPO_ROOT)).not.toThrow();
  });
});
