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
  it("renders a labelled table with pillars Năm, Tháng, Ngày, Giờ left to right", async () => {
    const { vm, presentation } = await fixture();
    const root = render(vm, presentation);
    const wrap = root.querySelector("div.table-scroll") as HTMLElement;
    expect(wrap.getAttribute("role")).toBe("region");
    expect(wrap.getAttribute("tabindex")).toBe("0");
    expect(wrap.hasAttribute("aria-label")).toBe(false);
    const table = wrap.querySelector("table.bazi-table")!;
    const caption = table.querySelector("caption.sr-only")!;
    expect(caption).not.toBeNull();
    expect(wrap.getAttribute("aria-labelledby")).toBe(caption.id);
    expect(caption.id).not.toBe("");
    const heads = Array.from(table.querySelectorAll("thead th"));
    expect(texts(heads)).toEqual(["Trụ", "Năm", "Tháng", "Ngày", "Giờ"]);
    heads.forEach((h) => expect(h.getAttribute("scope")).toBe("col"));
    table.querySelectorAll("tbody tr").forEach((tr) => {
      expect(tr.firstElementChild!.tagName).toBe("TH");
      expect(tr.firstElementChild!.getAttribute("scope")).toBe("row");
    });
  });

  it("has the rows Thập Thần, Can, Chi, Tàng Can, Nạp Âm, Không Vong in that order", async () => {
    const { vm, presentation } = await fixture();
    const root = render(vm, presentation);
    const labels = texts(root.querySelectorAll("tbody th"));
    expect(labels.map((l) => l.split(" (")[0])).toEqual(["Thập Thần", "Can", "Chi", "Tàng Can", "Nạp Âm", "Không Vong"]);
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
        expect(line.textContent).toContain(vm.pillars[k].hiddenStems[j].tenGod.translated);
      });
    });
    expect(root.textContent).toMatch(/Mộc|Hỏa|Thổ|Kim|Thủy/);
  });

  it("marks the pillars in the day Không Vong pair", async () => {
    const { vm, presentation } = await fixture();
    const forced: BaziChartPresentation = { ...presentation, voidPillars: ["month"] };
    const root = render(vm, forced);
    const label = root.querySelectorAll("tbody th")[5].textContent!;
    expect(label).toContain("theo trụ ngày");
    const cells = rowCells(root, "Không Vong");
    expect(texts(cells)).toEqual(["—", "Không Vong", "—", "—"]);
    const real = rowCells(render(vm, presentation), "Không Vong");
    KEYS.forEach((k, i) => expect(real[i].textContent).toBe(presentation.voidPillars.includes(k) ? "Không Vong" : "—"));
  });

  it("keeps Nhật Chủ / Tuần Không / Mốc Đại Vận facts and the five-element tally", async () => {
    const { vm, presentation } = await fixture();
    const root = render(vm, presentation);
    const facts = root.querySelector(".facts")!.textContent!;
    expect(facts).toContain("Nhật Chủ");
    expect(facts).toContain(vm.dayMaster.translated);
    expect(facts).toContain("Tuần Không");
    expect(facts).toContain("Ngọ Mùi");
    expect(facts).toContain("Mốc Đại Vận");
    expect(facts).toContain(vm.lifeCycles.begins);
    expect(root.textContent).toContain("Ngũ Hành (Can + Tàng Can)");
    const chips = Array.from(root.querySelectorAll("ul.element-bars > li.element-chip")) as HTMLElement[];
    expect(chips).toHaveLength(5);
    chips.forEach((chip, i) => {
      expect(chip.textContent).toBe(`${vm.fiveElements[i].label} ${vm.fiveElements[i].count}`);
      expect(chip.style.getPropertyValue("--w")).toMatch(/^\d+%$/);
    });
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
        expect(a.querySelectorAll(".dayun-step")).toHaveLength(steps.length);
        expect(markers(a), `year ${year}`).toEqual([2]);
        expect(markers(render(noCurrent, presentation)), `year ${year}`).toEqual([]);
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it("works without presentation (missing _meta)", async () => {
    const { vm } = await fixture();
    const root = render(vm, null);
    expect(root.querySelector("table.bazi-table")).not.toBeNull();
    expect(root.querySelector("tbody [class*='el-']")).toBeNull();
    expect(texts(rowCells(root, "Không Vong"))).toEqual(["không có", "không có", "không có", "không có"]);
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
    expect(root.querySelector(".facts")!.textContent).toContain(H + "D");
  });
});
