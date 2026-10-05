import { describe, expect, it } from "vitest";

import { BaziCalculator } from "../src/calculators/bazi-calculator.js";
import { stemElement } from "../src/calculators/ganzhi-elements.js";
import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import { createBaziViewModel } from "../src/presentation/bazi-view-model.js";
import {
  CHART_PRESENTATION_MAX_BYTES,
  chartPresentationMeta,
  createBaziChartPresentation,
  createLiuyaoChartPresentation,
  type PillarKey,
} from "../src/presentation/chart-presentation.js";
import { createLiuyaoPresentationProfile } from "../src/presentation/liuyao-profile.js";
import { calculateLiuyao } from "../src/tools/liuyao.js";

const keys: PillarKey[] = ["year", "month", "day", "hour"];
const han = /[一-鿿]/;

async function baziVm() {
  const result = await new BaziCalculator().calculate({
    system: "bazi",
    birth: { subjectName: "Nguyễn An", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
  });
  return createBaziViewModel(result);
}

async function liuyaoProfile(lines: number[], withTime = true) {
  const response = await calculateLiuyao({
    subjectName: "Nguyễn An", lines: lines as never, question: "Tôi có nên đổi việc không?", confirmedQuestion: true,
    ...(withTime ? { castAtLocal: "2026-11-03T23:45:00", timezone: "Asia/Ho_Chi_Minh", timeBasis: "civil" as const } : {}),
  });
  expect(response).not.toHaveProperty("isError");
  const sc = response.structuredContent as { canonicalResult: unknown; viewModel: { hiddenSpirits: unknown[] } };
  return { profile: createLiuyaoPresentationProfile(sc.canonicalResult, "Nguyễn An"), vm: sc.viewModel, response };
}

describe("bazi chart presentation", () => {
  it("bazi presentation tags every Can, Chi and hidden stem with its element", async () => {
    const vm = await baziVm();
    const p = createBaziChartPresentation(vm);
    expect(p.schemaVersion).toBe(1);
    expect(p.system).toBe("bazi");
    for (const k of keys) {
      expect(p.pillars[k].stem.element).toBe(stemElement(vm.pillars[k].stem.source));
      expect(p.pillars[k].hiddenStems).toHaveLength(vm.pillars[k].hiddenStems.length);
      for (const t of [p.pillars[k].stem, p.pillars[k].branch, ...p.pillars[k].hiddenStems]) {
        expect(t.label).toMatch(/^(Mộc|Hỏa|Thổ|Kim|Thủy)$/);
      }
    }
  });

  it("bazi presentation marks the pillars whose branch is in the day Không Vong pair", async () => {
    const vm = await baziVm();
    const p = createBaziChartPresentation(vm);
    const pair = Array.from(vm.voidBranches.source);
    expect([...p.voidPillars].sort()).toEqual(keys.filter((k) => pair.includes(vm.pillars[k].branch.source)).sort());
  });
});

describe("liuyao chart presentation", () => {
  it("liuyao presentation lists changed lines only for changing lines' positions", async () => {
    const { profile } = await liuyaoProfile([9, 7, 7, 8, 8, 6]);
    const p = createLiuyaoChartPresentation(profile)!;
    // Only the changing lines (values 9 and 6, positions 1 and 6) carry a changed-line fact.
    expect(p.changedLines.map((l) => l.position)).toEqual([1, 6]);
    for (const line of p.changedLines) {
      expect(line.naJia.stem.translated).not.toBe("");
      expect(line.naJia.branch.isTranslated).toBe(true);
      expect(line.naJia.fiveElement.translated).toMatch(/^(Mộc|Hỏa|Thổ|Kim|Thủy)$/);
    }
    const none = createLiuyaoChartPresentation((await liuyaoProfile([7, 7, 7, 7, 7, 7])).profile)!;
    expect(none.changedLines).toEqual([]);
  });

  it("liuyao presentation header carries month, day, hour pillars and the two void branches in Vietnamese", async () => {
    const p = createLiuyaoChartPresentation((await liuyaoProfile([9, 7, 7, 8, 8, 6])).profile)!;
    expect(p.header).not.toBeNull();
    const h = p.header!;
    for (const v of [h.year, h.month, h.day, h.hour]) expect(v).toMatch(/^\S+ \S+$/);
    expect(h.voidBranches).toHaveLength(2);
    expect(JSON.stringify(h)).not.toMatch(han);
  });

  it("liuyao presentation has a null header without a casting time", async () => {
    const reading = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [9, 7, 7, 8, 8, 6], question: "Tôi có nên đổi việc không?" },
    });
    const p = createLiuyaoChartPresentation(createLiuyaoPresentationProfile(reading))!;
    expect(p.header).toBeNull();
  });

  it("returns null instead of defaulting when a changed line has no valid polarity", async () => {
    const { profile } = await liuyaoProfile([9, 7, 7, 8, 8, 6]);
    const lines = (profile as { changedLines: Array<Record<string, unknown>> }).changedLines;
    for (const bad of [undefined, "", "YANG", 1, null]) {
      const broken = { ...profile, changedLines: lines.map((l, i) => (i === 0 ? { ...l, polarity: bad } : l)) };
      expect(createLiuyaoChartPresentation(broken), String(bad)).toBeNull();
    }
    const ok = createLiuyaoChartPresentation(profile)!;
    expect(ok.changedLines.map((l) => l.polarity).every((v) => v === "yin" || v === "yang")).toBe(true);
  });

  it("returns null instead of an empty name when a void branch is not a non-empty string", async () => {
    const { profile } = await liuyaoProfile([9, 7, 7, 8, 8, 6]);
    const ganzhi = (profile as { ganzhi: Record<string, unknown> }).ganzhi;
    for (const voids of [[1, "子"], ["", "子"], [null, undefined]]) {
      expect(createLiuyaoChartPresentation({ ...profile, ganzhi: { ...ganzhi, voidBranches: voids } }), JSON.stringify(voids)).toBeNull();
    }
  });

  it("returns null for a profile that is not a canonical reading", () => {
    expect(createLiuyaoChartPresentation({ lines: [] })).toBeNull();
  });

  it("hiddenByLine carries the position of the line holding the hidden spirit and matches the view model count", async () => {
    const { profile, vm } = await liuyaoProfile([9, 7, 7, 8, 8, 6]);
    const p = createLiuyaoChartPresentation(profile)!;
    expect(p.hiddenByLine).toHaveLength(vm.hiddenSpirits.length);
    for (const h of p.hiddenByLine) expect(h.position).toBeGreaterThanOrEqual(1);
    for (const h of p.hiddenByLine) expect(h.position).toBeLessThanOrEqual(6);
  });
});

describe("chartPresentationMeta", () => {
  it("chartPresentationMeta returns undefined above the byte budget", async () => {
    const huge = { schemaVersion: 1, system: "bazi", pillars: "x".repeat(300000), voidPillars: [] } as never;
    expect(chartPresentationMeta(huge)).toBeUndefined();
    expect(chartPresentationMeta(undefined)).toBeUndefined();
    const real = chartPresentationMeta(createBaziChartPresentation(await baziVm()))!;
    expect(new TextEncoder().encode(JSON.stringify(real.chartPresentation)).length).toBeLessThan(20000);
    expect(CHART_PRESENTATION_MAX_BYTES).toBe(262144);
  });

  it("measures the budget in UTF-8 bytes, not string length", () => {
    const wrap = (text: string) => ({ schemaVersion: 1, system: "bazi", pillars: text, voidPillars: [] }) as never;
    const overhead = new TextEncoder().encode(JSON.stringify(wrap(""))).length;
    // 100000 three-byte characters: string length ~100000 but ~300000 UTF-8 bytes.
    expect(chartPresentationMeta(wrap("仙".repeat(100000)))).toBeUndefined();
    // Exactly at the limit (multi-byte): 87381 * 3 + 1 ASCII pad byte fits, one more byte does not.
    const fit = Math.floor((CHART_PRESENTATION_MAX_BYTES - overhead) / 3);
    const pad = CHART_PRESENTATION_MAX_BYTES - overhead - fit * 3;
    const atLimit = wrap("仙".repeat(fit) + "x".repeat(pad));
    expect(new TextEncoder().encode(JSON.stringify(atLimit)).length).toBe(CHART_PRESENTATION_MAX_BYTES);
    expect(chartPresentationMeta(atLimit)).toBeDefined();
    expect(chartPresentationMeta(wrap("仙".repeat(fit) + "x".repeat(pad + 1)))).toBeUndefined();
  });
});

describe("tool results carry chartPresentation in _meta only", () => {
  it("liuyao result has _meta.chartPresentation and none in structuredContent/content", async () => {
    const { response } = await liuyaoProfile([9, 7, 7, 8, 8, 6]);
    const r = response as unknown as { _meta?: { chartPresentation?: { system: string } }; structuredContent: unknown; content: Array<{ text: string }> };
    expect(r._meta?.chartPresentation?.system).toBe("liuyao");
    expect(JSON.stringify(r.structuredContent)).not.toContain("chartPresentation");
    expect(r.content[0]!.text).not.toContain("chartPresentation");
  });

  it("liuyao _meta is forwarded through castLiuyaoWithRandom", async () => {
    const { castLiuyaoWithRandom } = await import("../src/tools/liuyao.js");
    const { encodeConfirmationToken } = await import("../src/time/confirmation-token.js");
    const { buildCastingConfirmationPayload } = await import("../src/time/confirmation-token.js");
    const base = { castAtLocal: "2026-11-03T23:45:00", timezone: "Asia/Ho_Chi_Minh", timeBasis: "civil" as const };
    const token = encodeConfirmationToken(buildCastingConfirmationPayload(base), Date.now());
    const bytes = { getRandomValues: (a: Uint8Array) => { a.fill(1); return a; } } as never;
    const r = await castLiuyaoWithRandom({
      question: "Tôi có nên đổi việc không?", confirmedQuestion: true, confirmationToken: token, ...base,
    } as never, bytes) as unknown as { isError?: boolean; _meta?: { chartPresentation?: { system: string } } };
    expect(r.isError).toBeUndefined();
    expect(r._meta?.chartPresentation?.system).toBe("liuyao");
  });
});
