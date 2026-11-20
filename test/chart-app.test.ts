import { describe, expect, it, vi } from "vitest";
import { JSDOM } from "jsdom";

import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";
import { BaziCalculator } from "../src/calculators/bazi-calculator.js";
import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import { createZiweiViewModel } from "../src/presentation/ziwei-view-model.js";
import { createBaziViewModel } from "../src/presentation/bazi-view-model.js";
import { createLiuyaoViewModel } from "../src/presentation/liuyao-view-model.js";
import { renderChartAppHtml } from "../src/presentation/chart-app.js";
import { calculateLiuyao } from "../src/tools/liuyao.js";
import { createLiuyaoChartPresentation } from "../src/presentation/chart-presentation.js";
import { createLiuyaoPresentationProfile } from "../src/presentation/liuyao-profile.js";

async function canonicalViewModel() {
  const result = await new ZiweiCalculator().calculate({
    system: "ziwei",
    birth: { subjectName: "Nguyễn An", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", place: "Hà Nội", gender: "M" },
  });
  return createZiweiViewModel(result);
}

async function renderedRoot(toolOutput: unknown, meta?: unknown) {
  const html = renderChartAppHtml();
  const dom = new JSDOM(html, {
    runScripts: "dangerously",
    beforeParse(window) {
      (window as unknown as { openai: unknown }).openai = { toolOutput, toolResponseMetadata: meta };
    },
  });
  return dom.window.document.getElementById("root")!;
}

async function renderedWindow(toolOutput: unknown, errorSpy: (...args: unknown[]) => void) {
  const dom = new JSDOM(renderChartAppHtml(), {
    runScripts: "dangerously",
    beforeParse(window) {
      (window as unknown as { openai: unknown }).openai = { toolOutput };
      window.console.error = errorSpy as typeof window.console.error;
    },
  });
  return dom.window.document.getElementById("root")!;
}

describe("chart-app render failures", () => {
  const FALLBACK = "Kết quả chưa có định dạng lá số được hỗ trợ.";

  it("shows the fallback and logs console.error when the Bát Tự render throws", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { subjectName: "Nguyễn An", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
    });
    const vm = { ...createBaziViewModel(result), fiveElements: [null] };
    const spy = vi.fn();
    const root = await renderedWindow({ viewModel: vm }, spy);
    expect(root.textContent).toContain(FALLBACK);
    expect(spy).toHaveBeenCalled();
    expect(String((spy.mock.calls[0]![1] as Error).message)).toContain("null");
  });

  it("shows the fallback and logs console.error when the Lục Hào render throws", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [9, 7, 7, 8, 8, 6], question: "Tôi có nên đổi việc không?" },
    });
    const vm = { ...createLiuyaoViewModel(result) };
    Object.defineProperty(vm, "lines", { enumerable: true, get() { throw new Error("boom"); } });
    const spy = vi.fn();
    const root = await renderedWindow({ viewModel: vm }, spy);
    expect(root.textContent).toContain(FALLBACK);
    expect(spy).toHaveBeenCalled();
  });

  it("prints a plain Lục Hào title and builds hexagram labels only from the parts that exist, never 'undefined'", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [9, 7, 7, 8, 8, 6], question: "Q?" },
    });
    const vm = createLiuyaoViewModel(result);
    const noPrimary = await renderedRoot({ viewModel: { ...vm, primary: undefined, changed: undefined } });
    expect(noPrimary.querySelector("h1")!.textContent).toBe("Quẻ Lục Hào");
    const partial = await renderedRoot({ viewModel: { ...vm, primary: { nameHanViet: "Càn" }, changed: { kingWenNumber: 2 } } });
    expect(partial.querySelector("h1")!.textContent).toBe("Quẻ Lục Hào");
    expect(partial.textContent).toContain("Càn");
    expect(partial.textContent).toContain("#2");
    expect(partial.textContent).not.toContain("#?");
    for (const root of [noPrimary, partial]) expect(root.textContent).not.toMatch(/undefined|null|NaN/);
  });
});

describe("chart-app Ziwei widget", () => {
  it("shows translated palace and star names, not raw source objects", async () => {
    const viewModel = await canonicalViewModel();
    const root = await renderedRoot({ viewModel });

    expect(root.textContent).toContain("Quan Lộc");
    expect(root.textContent).toContain("Tử Vi");
    expect(root.textContent).not.toContain("[object Object]");
    expect(root.textContent).not.toContain("官禄");
    expect(root.textContent).not.toContain("紫微");
    expect(root.textContent).not.toContain("死");
  });

  it("shows Hán-Việt stem/branch with a space, and translated Mệnh chủ/Thân chủ/Cục", async () => {
    const viewModel = await canonicalViewModel();
    const root = await renderedRoot({ viewModel });

    expect(root.textContent).toContain("Kỷ Mão");
    expect(root.textContent).toContain("Phá Quân");
    expect(root.textContent).toContain("Hỏa Tinh");
    expect(root.textContent).toContain("Thổ Ngũ Cục");
  });

  it("places every palace at its classic grid position, not a sequential list", async () => {
    const viewModel = await canonicalViewModel();
    const root = await renderedRoot({ viewModel });

    for (const palace of viewModel.palaces) {
      const card = root.querySelector(`[data-palace-index="${palace.index}"]`) as HTMLElement | null;
      expect(card, `palace ${palace.index} should be rendered`).not.toBeNull();
      expect(card!.style.getPropertyValue("--row")).toBe(String(palace.position.row + 1));
      expect(card!.style.getPropertyValue("--col")).toBe(String(palace.position.column + 1));
    }
  });

  it("renders one merged center panel in the classic 2x2 hole, not a separate facts section", async () => {
    const viewModel = await canonicalViewModel();
    const root = await renderedRoot({ viewModel });

    const center = root.querySelector('[data-panel="center"]') as HTMLElement | null;
    expect(center).not.toBeNull();
    expect(center!.style.getPropertyValue("--row")).toBe("2 / span 2");
    expect(center!.style.getPropertyValue("--col")).toBe("2 / span 2");
    expect(center!.textContent).toContain("Thổ Ngũ Cục");
    expect(center!.textContent).toContain("Phá Quân");
    expect(center!.textContent).toContain("Hỏa Tinh");
  });

  it("shows Đại Vận, Trường Sinh per palace, and Nạp Âm in the center panel", async () => {
    const viewModel = await canonicalViewModel();
    const root = await renderedRoot({ viewModel });

    const soulCard = root.querySelector('[data-palace-index="1"]') as HTMLElement;
    const soulFooter = soulCard.querySelector(".decade") as HTMLElement;
    expect(soulFooter).not.toBeNull();
    expect(soulFooter.textContent).toContain("ĐV 5–14");
    expect(soulFooter.textContent).toContain("Tử");

    const center = root.querySelector('[data-panel="center"]') as HTMLElement;
    expect(center.textContent).toContain("Nạp Âm");
    expect(center.textContent).toContain("Lộ Bàng Thổ");
  });

  it("marks Tuần/Triệt/Không Vong on the palaces that carry them, not buried in the star list", async () => {
    const viewModel = await canonicalViewModel();
    const root = await renderedRoot({ viewModel });

    const voidStars = new Set(["Triệt Lộ", "Không Vong", "Tuần Không"]);
    const markedPalaces = viewModel.palaces.filter((palace) =>
      palace.adjectiveStars.some((star) => voidStars.has(star.name.translated))
    );
    expect(markedPalaces.length).toBeGreaterThan(0);
    for (const palace of markedPalaces) {
      const card = root.querySelector(`[data-palace-index="${palace.index}"]`) as HTMLElement;
      const expected = palace.adjectiveStars.filter((star) => voidStars.has(star.name.translated)).map((star) => star.name.translated);
      expect(card.querySelector(".voidmark")!.textContent).toContain(expected[0]);
    }

    expect(root.textContent).not.toContain("截路");
    expect(root.textContent).not.toContain("空亡");
    expect(root.textContent).not.toContain("旬空");
  });

  it("does not show the static disclaimer note in the widget (safety disclosure lives in the chat response, not the UI)", () => {
    const html = renderChartAppHtml();
    expect(html).not.toContain("Dữ liệu truyền thống dùng để suy ngẫm");
    expect(html).not.toContain('class="note"');
  });

  it("skips non-object palace entries instead of throwing, and shows the empty message when none remain", async () => {
    const empty = await renderedRoot({ system: "ziwei", viewModel: { kind: "ziwei-view-model", palaces: [null, 7, "x"] } });
    expect(empty.textContent).toContain("Chưa có dữ liệu 12 cung");
    const vm = await canonicalViewModel();
    const mixed = await renderedRoot({ viewModel: { ...vm, palaces: [null, ...vm.palaces, "x"] } });
    expect(mixed.querySelectorAll("[data-palace-index]")).toHaveLength(12);
    expect(mixed.textContent).not.toContain("Kết quả chưa có định dạng");
  });

  it("falls back to the unsupported-format message and logs when the Ziwei render throws", async () => {
    const vm = await canonicalViewModel();
    const broken = { ...vm };
    Object.defineProperty(broken, "identity", { enumerable: true, get() { throw new Error("boom"); } });
    const spy = vi.fn();
    const root = await renderedWindow({ viewModel: broken }, spy);
    expect(root.textContent).toContain("Kết quả chưa có định dạng lá số được hỗ trợ.");
    expect(spy).toHaveBeenCalled();
  });

  it("still renders a plain list from an untranslated raw fallback without crashing", async () => {
    const root = await renderedRoot({ system: "ziwei", rawProfile: { palaces: [] } });
    expect(root.textContent).toContain("Chưa có dữ liệu 12 cung");
  });
});

describe("chart-app Bazi widget", () => {
  it("shows translated pillar Can-Chi, Thập Thần, Tàng Can, Ngũ Hành, and Đại Vận — no raw Hán", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { subjectName: "Nguyễn An", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
    });
    const vm = createBaziViewModel(result);
    const root = await renderedRoot({ viewModel: vm });

    expect(root.textContent).toContain("Canh");
    expect(root.textContent).toContain("Thìn");
    expect(root.textContent).toContain("Kiếp Tài");
    expect(root.textContent).toContain("Bạch Lạp Kim");
    expect(root.textContent).toContain("Ngũ Hành");
    expect(root.textContent).toContain("Đại Vận");
    expect(root.textContent).not.toMatch(/[一-鿿]/);
  });

  it("renders a hostile subject label in the page title as text only", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { subjectName: "Nguyễn An", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
    });
    const hostile = "<img src=x onerror=alert(1)>";
    const vm = { ...createBaziViewModel(result), subject: { label: hostile } };
    const root = await renderedRoot({ viewModel: vm });
    expect(root.textContent).toContain(hostile);
    expect(root.querySelector("img")).toBeNull();
    expect(root.querySelector("[onerror]")).toBeNull();
  });

  it("does not infer a current Đại Vận step from the wall clock", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { subjectName: "Nguyễn An", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
    });
    const vm = createBaziViewModel(result);
    const root = await renderedRoot({ viewModel: vm });
    expect(root.querySelector(".dayun-step.current")).toBeNull();
  });

  it("shows the Nhật Chủ / Tuần Không / Mốc Đại Vận facts the Thập Thần labels are computed against", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { subjectName: "Nguyễn An", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
    });
    const vm = createBaziViewModel(result);
    const root = await renderedRoot({ viewModel: vm });

    const facts = root.querySelector(".chips") as HTMLElement | null;
    expect(facts).not.toBeNull();
    expect(facts!.textContent).toContain("Nhật Chủ");
    expect(facts!.textContent).toContain(vm.dayMaster.translated);
    expect(facts!.textContent).toContain("Tuần Không");
    expect(facts!.textContent).toContain("Ngọ Mùi");
    expect(facts!.textContent).toContain("Mốc Đại Vận");
    expect(facts!.textContent).toContain(vm.lifeCycles.begins);
    expect(vm.plainText).toContain(`Nhật Chủ: ${vm.dayMaster.translated}`);
    expect(vm.plainText).toContain(`Mốc Đại Vận: ${vm.lifeCycles.begins}`);
  });

  it("labels the Ngũ Hành tally with the scope it actually counts", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { subjectName: "Nguyễn An", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
    });
    const root = await renderedRoot({ viewModel: createBaziViewModel(result) });
    expect(root.textContent).toContain("Ngũ Hành (Can + Tàng Can)");
    expect(root.querySelectorAll(".element-chip")).toHaveLength(5);
  });
});

describe("chart-app Liuyao widget", () => {
  it("shows Thế/Ứng markers, translated Nạp Giáp, and Lục Thân — no raw Hán", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { subjectName: "Nguyễn An", lines: [7, 7, 7, 7, 7, 7], question: "Tôi có nên đổi việc không?" },
    });
    const vm = createLiuyaoViewModel(result);
    const root = await renderedRoot({ viewModel: vm });

    expect(root.textContent).toContain("Thuần Càn");
    expect(root.textContent).toContain("Tý");
    expect(root.textContent).toContain("Tử Tôn");
    expect([...root.querySelectorAll(".so")].map((n) => n.textContent).sort()).toEqual(["Thế", "Ứng"]);
    expect(root.textContent).not.toMatch(/[一-鿿]/);
  });

  it("summarizes the actual recorded casting time, not a placeholder", async () => {
    const response = await calculateLiuyao({
      subjectName: "Nguyễn An", lines: [7, 7, 7, 7, 7, 7], question: "Tôi có nên đổi việc không?", confirmedQuestion: true,
      castAtLocal: "2026-11-03T23:45:00", timezone: "Asia/Ho_Chi_Minh", timeBasis: "civil",
    });
    expect(response).not.toHaveProperty("isError");
    const vm = (response.structuredContent as { viewModel: ReturnType<typeof createLiuyaoViewModel> }).viewModel;
    const root = await renderedRoot({ viewModel: vm });

    expect(vm.castingSummary).toBe(
      "Giờ gieo quẻ (đã hiệu chỉnh): 2026-11-03 23:45:00 · Múi giờ: Asia/Ho_Chi_Minh · Ngày truyền thống hiệu lực: 2026-11-03",
    );
    expect(root.textContent).toContain("Gieo lúc 23:45 · 03/11/2026 (GMT+7)");
  });

  it("shows the palace name and element in Vietnamese, never the English trigram name", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "Tôi có nên đổi việc không?" },
    });
    const root = await renderedRoot({ viewModel: createLiuyaoViewModel(result) });

    expect(root.textContent).toContain("Cung Càn (Kim)");
    expect(root.textContent).not.toContain("Qian");
    expect(root.textContent).not.toContain("Metal");
    expect(root.textContent).not.toContain("metal");
  });

  it("labels every hexagram column (Phục Thần only when a line carries one) and shows each line's Nạp Giáp Ngũ Hành", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: {
        lines: [7, 7, 7, 7, 7, 7], question: "Tôi có nên đổi việc không?",
        castingTime: { localDateTime: "2000-08-01T16:54:00", timezone: "Asia/Shanghai" },
      },
    });
    const presentation = createLiuyaoChartPresentation(createLiuyaoPresentationProfile(result))!;
    const root = await renderedRoot({ viewModel: createLiuyaoViewModel(result) }, { chartPresentation: presentation });

    const headers = [...root.querySelectorAll(".hex-table thead th")].map((th) => th.textContent);
    expect(headers).toEqual(["Lục Thú", "Hào", "Lục Thân", "Can Chi", "Hành", "Thế/Động"]);
    const bottomRow = root.querySelectorAll(".hex-table tbody tr")[5];
    // bottom line of pure Càn is 甲子 — Giáp Tý, a Water branch; no hidden spirit on this line
    expect([...bottomRow.querySelectorAll("td")].map((td) => td.textContent)).toEqual([
      "Hào 1, dương, tĩnh. —", "", "Tử Tôn", "Giáp Tý", "Thủy", "",
    ]);
  });

  it("keeps the six columns when no presentation metadata is delivered", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "Tôi có nên đổi việc không?" },
    });
    const root = await renderedRoot({ viewModel: createLiuyaoViewModel(result) });
    expect([...root.querySelectorAll(".hex-table thead th")].map((th) => th.textContent)).toEqual([
      "Lục Thú", "Hào", "Lục Thân", "Can Chi", "Hành", "Thế/Động",
    ]);
    expect(root.textContent).toContain("#1 Thuần Càn");
  });

  it("renders a hostile question and hexagram name as text only", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [9, 7, 7, 8, 8, 6], question: "Tôi có nên đổi việc không?" },
    });
    const hostile = "<img src=x onerror=alert(1)>";
    const vm = createLiuyaoViewModel(result);
    const root = await renderedRoot({ viewModel: { ...vm, question: hostile + "Q", primary: { ...vm.primary, nameHanViet: hostile + "N" } } });
    expect(root.textContent).toContain(hostile + "Q");
    expect(root.textContent).toContain("#" + vm.primary.kingWenNumber + " " + hostile + "N");
    expect(root.querySelector("img")).toBeNull();
    expect(root.querySelector("[onerror]")).toBeNull();
  });

  it("draws each hào as a solid (dương) or broken (âm) bar, not just table text", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [6, 7, 8, 9, 8, 7], question: "Tôi có nên đổi việc không?" },
    });
    const root = await renderedRoot({ viewModel: createLiuyaoViewModel(result) });

    const bars = [...root.querySelectorAll(".hex-table .hao-cell .hao-line")];
    expect(bars).toHaveLength(6);
    // yang lines draw a single unbroken segment; yin lines draw two segments (the broken bar).
    const yangBars = bars.filter((b) => b.classList.contains("yang"));
    const yinBars = bars.filter((b) => b.classList.contains("yin"));
    expect(yangBars.length + yinBars.length).toBe(6);
    yangBars.forEach((b) => expect(b.querySelectorAll(".seg")).toHaveLength(1));
    yinBars.forEach((b) => expect(b.querySelectorAll(".seg")).toHaveLength(2));
    // the two changing lines (values 6 and 9) get a distinguishing class
    expect(root.querySelectorAll(".hex-table .hao-line.changing")).toHaveLength(2);
  });

  it("renders the changed hexagram (quẻ biến) as its own six-line figure when there are changing lines", async () => {
    const changing = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [6, 7, 8, 9, 8, 7], question: "Tôi có nên đổi việc không?" },
    });
    const changingVm = createLiuyaoViewModel(changing);
    const rootWithChange = await renderedRoot({ viewModel: changingVm });

    expect(changingVm.changed).not.toBeNull();
    const figures = rootWithChange.querySelectorAll(".hexfig");
    expect(figures).toHaveLength(2);
    figures.forEach((figure) => expect(figure.querySelectorAll(".hexfig-line")).toHaveLength(6));
    expect(rootWithChange.textContent).toContain("#" + changingVm.changed!.kingWenNumber + " " + changingVm.changed!.nameHanViet);

    const noChange = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "Tôi có nên đổi việc không?" },
    });
    const noChangeVm = createLiuyaoViewModel(noChange);
    const rootNoChange = await renderedRoot({ viewModel: noChangeVm });
    expect(noChangeVm.changed).toBeNull();
    expect(rootNoChange.querySelectorAll(".hexfig")).toHaveLength(1);
  });

  it("gives every hexagram line a screen-reader description of its position, polarity, and movement", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [6, 7, 8, 9, 8, 7], question: "Tôi có nên đổi việc không?" },
    });
    const root = await renderedRoot({ viewModel: createLiuyaoViewModel(result) });

    const descriptions = [...root.querySelectorAll(".hex-table:not(.changed) tbody .sr-only")].map((s) => s.textContent!.trim());
    expect(descriptions).toHaveLength(6);
    expect(descriptions).toContain("Hào 1, âm, động.");
    expect(descriptions).toContain("Hào 4, dương, động.");
    expect(descriptions.some((d) => d.includes("hào Thế"))).toBe(true);
    expect(descriptions.some((d) => d.includes("hào Ứng"))).toBe(true);
  });
});

describe("chart-app set_globals handling", () => {
  async function liveDom(toolOutput: unknown, meta?: unknown) {
    const dom = new JSDOM(renderChartAppHtml(), {
      url: "https://chart.test/",
      runScripts: "dangerously",
      beforeParse(window) {
        (window as unknown as { openai: unknown }).openai = { toolOutput, toolResponseMetadata: meta, theme: "light" };
      },
    });
    const win = dom.window as unknown as { openai: Record<string, unknown>; dispatchEvent(e: Event): boolean; CustomEvent: typeof CustomEvent };
    const fire = (globals: Record<string, unknown>) => {
      Object.assign(win.openai, globals);
      win.dispatchEvent(new win.CustomEvent("openai:set_globals", { detail: { globals } }));
    };
    return { dom, win, fire, root: dom.window.document.getElementById("root")! };
  }

  it("a theme-only event updates the theme without rebuilding the chart", async () => {
    const viewModel = await canonicalViewModel();
    const { dom, fire, root } = await liveDom({ viewModel });
    const card = root.querySelector("[data-palace-index]");
    expect(card).not.toBeNull();
    fire({ theme: "dark" });
    expect(dom.window.document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(root.querySelector("[data-palace-index]")).toBe(card);
    fire({ maxHeight: 400, displayMode: "inline" });
    expect(root.querySelector("[data-palace-index]")).toBe(card);
  });

  it("an unchanged toolOutput event does not rebuild, a changed one does", async () => {
    const viewModel = await canonicalViewModel();
    const { fire, root } = await liveDom({ viewModel });
    const card = root.querySelector("[data-palace-index]");
    fire({ toolOutput: { viewModel: JSON.parse(JSON.stringify(viewModel)) } });
    expect(root.querySelector("[data-palace-index]")).toBe(card);
    fire({ toolOutput: { viewModel: { ...JSON.parse(JSON.stringify(viewModel)), subject: { label: "Người Khác" } } } });
    expect(root.querySelector("[data-palace-index]")).not.toBe(card);
    expect(root.querySelector("[data-palace-index]")).not.toBeNull();
  });
});

describe("chart-app chrome", () => {
  async function renderedDocument(toolOutput: unknown, meta?: unknown) {
    const dom = new JSDOM(renderChartAppHtml(), {
      runScripts: "dangerously",
      beforeParse(window) {
        (window as unknown as { openai: unknown }).openai = { toolOutput, toolResponseMetadata: meta };
      },
    });
    return dom.window.document;
  }

  it("drops the brand bar and system badge", async () => {
    const doc = await renderedDocument({ system: "ziwei", viewModel: await canonicalViewModel() });
    expect(doc.getElementById("system")).toBeNull();
    expect(doc.querySelector(".brand")).toBeNull();
    expect(doc.body.textContent).not.toContain("Inner Lens");
  });

  it("prints the Ziwei subject name exactly once", async () => {
    const doc = await renderedDocument({ system: "ziwei", viewModel: await canonicalViewModel() });
    const text = doc.getElementById("root")!.textContent ?? "";
    expect(text.split("Nguyễn An")).toHaveLength(2);
  });
});
