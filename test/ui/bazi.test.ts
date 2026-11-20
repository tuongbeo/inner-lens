import { JSDOM } from "jsdom";
import { describe, expect, it, vi } from "vitest";

import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";
import { createBaziViewModel, type BaziViewModel } from "../../src/presentation/bazi-view-model.js";
import { createBaziChartPresentation, type BaziChartPresentation, type PillarKey } from "../../src/presentation/chart-presentation.js";
import { renderBazi } from "../../src/ui/bazi.js";

const KEYS: PillarKey[] = ["year", "month", "day", "hour"];

async function fixture(subjectName = "Nguyễn An"): Promise<{ vm: BaziViewModel; presentation: BaziChartPresentation }> {
  const result = await new BaziCalculator().calculate({
    system: "bazi",
    birth: { subjectName, birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
  });
  const vm = createBaziViewModel(result);
  return { vm, presentation: createBaziChartPresentation(vm) };
}

function render(vm: BaziViewModel, presentation: BaziChartPresentation | null): HTMLElement {
  const doc = new JSDOM("<!doctype html><body></body>").window.document;
  const node = renderBazi(doc, vm, presentation);
  doc.body.appendChild(node);
  return node;
}

const texts = (nodes: ArrayLike<Element>): string[] => Array.from(nodes).map((n) => n.textContent ?? "");
const rowCells = (root: HTMLElement, label: string): HTMLElement[] => {
  const row = Array.from(root.querySelectorAll("tbody tr")).find((tr) => tr.querySelector("th")?.textContent?.startsWith(label));
  expect(row, label).toBeDefined();
  return Array.from(row!.querySelectorAll("td")) as HTMLElement[];
};

describe("renderBazi", () => {
  it("renders a captioned table with pillars Năm, Tháng, Ngày, Giờ left to right and no scroll container", async () => {
    const { vm, presentation } = await fixture();
    const root = render(vm, presentation);
    expect(root.querySelector(".table-scroll")).toBeNull();
    const table = root.querySelector("table.bazi-table")!;
    expect(table.parentElement).toBe(root);
    expect(table.querySelector("caption.sr-only")).not.toBeNull();
    expect(table.querySelector("caption")!.textContent).not.toContain("cuộn");
    const heads = Array.from(table.querySelectorAll("thead th"));
    expect(texts(heads)).toEqual(["Trụ", "Năm", "Tháng", "NgàyNhật Chủ", "Giờ"]);
    heads.forEach((h) => expect(h.getAttribute("scope")).toBe("col"));
    table.querySelectorAll("tbody tr").forEach((tr) => {
      expect(tr.firstElementChild!.tagName).toBe("TH");
      expect(tr.firstElementChild!.getAttribute("scope")).toBe("row");
    });
  });

  it("highlights the day column", async () => {
    const { vm, presentation } = await fixture();
    const root = render(vm, presentation);
    const column = (root.querySelectorAll("thead th")[3] as HTMLElement);
    expect(column.classList.contains("dm")).toBe(true);
    expect(column.querySelector(".dm-tag")!.textContent).toBe("Nhật Chủ");
    root.querySelectorAll("tbody tr").forEach((tr) => {
      expect((tr.children[3] as HTMLElement).classList.contains("dm"), tr.firstElementChild!.textContent!).toBe(true);
      expect((tr.children[1] as HTMLElement).classList.contains("dm")).toBe(false);
    });
    expect(rowCells(root, "Thập Thần")[2].querySelector(".tg.me")!.textContent).toBe("Nhật Chủ");
  });

  it("has the rows Thập Thần, Can, Chi, Tàng Can, Nạp Âm in that order", async () => {
    const { vm, presentation } = await fixture();
    const root = render(vm, presentation);
    const labels = texts(root.querySelectorAll("tbody th"));
    expect(labels.map((l) => l.split(" (")[0])).toEqual(["Thập Thần", "Can", "Chi", "Tàng Can", "Nạp Âm"]);
    const tenGod = rowCells(root, "Thập Thần");
    expect(tenGod[2].textContent).toContain("Nhật Chủ");
    expect(tenGod[0].textContent).toBe(vm.pillars.year.tenGod.translated);
  });

  it("colors Can and Chi by element and also prints the element name", async () => {
    const { vm, presentation } = await fixture();
    const root = render(vm, presentation);
    const can = rowCells(root, "Can");
    const chi = rowCells(root, "Chi");
    const hidden = rowCells(root, "Tàng Can");
    KEYS.forEach((k, i) => {
      const p = presentation.pillars[k];
      const canEl = can[i].querySelector(`.el-${p.stem.element}`);
      expect(canEl?.textContent).toContain(p.stem.label);
      expect(canEl?.textContent).toContain(vm.pillars[k].stem.translated);
      expect(chi[i].querySelector(`.el-${p.branch.element}`)?.textContent).toContain(p.branch.label);
      const lines = Array.from(hidden[i].querySelectorAll(".hidden-stem"));
      expect(lines).toHaveLength(p.hiddenStems.length);
      lines.forEach((line, j) => {
        expect(line.querySelector(`.el-${p.hiddenStems[j].element}`)?.textContent).toContain(p.hiddenStems[j].label);
        expect(line.querySelector(".ten-god")!.textContent).toBe(vm.pillars[k].hiddenStems[j].tenGod.translated);
      });
    });
    expect(root.textContent).toMatch(/Mộc|Hỏa|Thổ|Kim|Thủy/);
  });

  it("marks Không Vong only in the branch cell of the void pillars and prints nothing elsewhere", async () => {
    const { vm, presentation } = await fixture();
    const forced: BaziChartPresentation = { ...presentation, voidPillars: ["month"] };
    const root = render(vm, forced);
    expect(texts(root.querySelectorAll("tbody th"))).not.toContain("Không Vong");
    const branches = rowCells(root, "Chi");
    expect(branches.map((c) => c.querySelector(".voidmark")?.textContent ?? "")).toEqual(["", "Không Vong", "", ""]);
    const real = rowCells(render(vm, presentation), "Chi");
    KEYS.forEach((k, i) => expect(real[i].querySelector(".voidmark")?.textContent ?? "").toBe(presentation.voidPillars.includes(k) ? "Không Vong" : ""));
  });

  it("keeps Nhật Chủ / Tuần Không / Mốc Đại Vận as chips and the five-element tally as one segmented bar", async () => {
    const { vm, presentation } = await fixture();
    const root = render(vm, presentation);
    const chips = root.querySelector(".chips")!.textContent!;
    expect(chips).toContain("Nhật Chủ");
    expect(chips).toContain(vm.dayMaster.translated);
    expect(chips).toContain("Tuần Không");
    expect(chips).toContain("Ngọ Mùi");
    expect(chips).toContain("Mốc Đại Vận");
    expect(chips).toContain(vm.lifeCycles.begins);
    expect(root.textContent).toContain("Ngũ Hành (Can + Tàng Can)");
    const bar = root.querySelector(".element-bar") as HTMLElement;
    expect(bar.getAttribute("role")).toBe("img");
    const segments = Array.from(bar.querySelectorAll("i")) as HTMLElement[];
    const positive = vm.fiveElements.filter((e) => e.count > 0);
    expect(segments).toHaveLength(positive.length);
    const widths = segments.map((seg) => parseFloat(seg.style.getPropertyValue("--w")));
    expect(Math.round(widths.reduce((a, b) => a + b, 0))).toBe(100);
    const legend = Array.from(root.querySelectorAll(".element-legend > .element-chip")) as HTMLElement[];
    expect(legend).toHaveLength(5);
    legend.forEach((chip, i) => expect(chip.textContent).toBe(`${vm.fiveElements[i].label} ${vm.fiveElements[i].count}`));
  });

  it("keeps the Đại Vận strip and marks the current step from data only, never the wall clock", async () => {
    const { vm, presentation } = await fixture();
    const steps = vm.lifeCycles.daYun;
    expect(steps.length).toBeGreaterThan(2);
    const withCurrent = {
      ...vm,
      lifeCycles: { ...vm.lifeCycles, daYun: steps.map((s, i) => ({ ...s, isCurrent: i === 2 })) },
    } as BaziViewModel;
    const noCurrent = {
      ...vm,
      lifeCycles: { ...vm.lifeCycles, daYun: steps.map((s) => ({ ...s, isCurrent: false })) },
    } as BaziViewModel;
    const markers = (root: HTMLElement): number[] =>
      Array.from(root.querySelectorAll(".dayun-step")).flatMap((n, i) => (n.classList.contains("current") ? [i] : []));

    vi.useFakeTimers();
    try {
      for (const year of [1990, 2026, 2100]) {
        vi.setSystemTime(new Date(`${year}-06-15T00:00:00Z`));
        const a = render(withCurrent, presentation);
        expect(a.textContent).toContain("Đại Vận");
        expect(a.textContent).toContain("Kéo ngang để xem thêm");
        expect(a.querySelectorAll(".dayun-step")).toHaveLength(steps.length);
        expect(markers(a), `year ${year}`).toEqual([2]);
        expect(markers(render(noCurrent, presentation)), `year ${year}`).toEqual([]);
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it("makes the scrollable Đại Vận strip a labelled, keyboard-reachable region", async () => {
    const { vm, presentation } = await fixture();
    const strip = render(vm, presentation).querySelector(".dayun-strip") as HTMLElement;
    expect(strip.getAttribute("tabindex")).toBe("0");
    expect(strip.getAttribute("role")).toBe("region");
    expect(strip.getAttribute("aria-label")).toBe("Đại Vận");
  });

  it("marks the current Đại Vận step with aria-current and keeps every chip value bold", async () => {
    const { vm, presentation } = await fixture();
    const steps = vm.lifeCycles.daYun;
    const withCurrent = { ...vm, lifeCycles: { ...vm.lifeCycles, daYun: steps.map((s, i) => ({ ...s, isCurrent: i === 1 })) } } as BaziViewModel;
    const root = render(withCurrent, presentation);
    const current = Array.from(root.querySelectorAll(".dayun-step")).filter((n) => n.getAttribute("aria-current") === "step");
    expect(current).toHaveLength(1);
    expect(current[0]!.classList.contains("current")).toBe(true);
    expect(render(vm, presentation).querySelector(".dayun-step[aria-current]")).toBeNull();
    Array.from(root.querySelectorAll(".chips .chip")).forEach((chip) => {
      expect(chip.lastElementChild!.tagName, chip.textContent!).toBe("B");
    });
  });

  it("works without presentation (missing _meta)", async () => {
    const { vm } = await fixture();
    const root = render(vm, null);
    expect(root.querySelector("table.bazi-table")).not.toBeNull();
    expect(root.querySelector("tbody [class*='el-']")).toBeNull();
    expect(root.querySelector("table.bazi-table")!.textContent).not.toContain("không có");
    expect(root.querySelector(".voidmark")).toBeNull();
  });

  it("degrades when a pillar is missing", async () => {
    const { vm, presentation } = await fixture();
    const broken = { ...vm, pillars: { ...vm.pillars } } as unknown as { pillars: Record<string, unknown> };
    delete broken.pillars.hour;
    const root = render(broken as unknown as BaziViewModel, presentation);
    expect(root.textContent).toContain("Thiếu dữ liệu trụ Giờ");
    expect(root.querySelector("table")).toBeNull();
  });

  it("does not resolve inherited properties for unexpected element values", async () => {
    const { vm, presentation } = await fixture();
    const hostile = JSON.parse(JSON.stringify(presentation)) as BaziChartPresentation;
    (hostile.pillars.year.stem as { element: string }).element = "constructor";
    const root = render(vm, hostile);
    expect(rowCells(root, "Can")[0].querySelector("[class*='el-']")).toBeNull();
  });

  it("renders hostile text in rendered fields as text only", async () => {
    const { vm, presentation } = await fixture();
    const H = "<img src=x onerror=alert(1)>";
    const hostile = JSON.parse(JSON.stringify(vm)) as BaziViewModel;
    hostile.pillars.year.naYin.translated = H;
    hostile.pillars.month.hiddenStems[0].tenGod.translated = H + "T";
    hostile.dayMaster.translated = H + "D";
    const root = render(hostile, presentation);
    expect(root.querySelector("img")).toBeNull();
    expect(root.querySelector("[onerror]")).toBeNull();
    expect(rowCells(root, "Nạp Âm")[0].textContent).toBe(H);
    expect(rowCells(root, "Tàng Can")[1].textContent).toContain(H + "T");
    expect(root.querySelector(".chips")!.textContent).toContain(H + "D");
  });
});
