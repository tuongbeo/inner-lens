import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";

import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";
import { createLiuyaoChartPresentation, type LiuyaoChartPresentation } from "../../src/presentation/chart-presentation.js";
import { createLiuyaoPresentationProfile } from "../../src/presentation/liuyao-profile.js";
import { createLiuyaoViewModel, type LiuyaoViewModel } from "../../src/presentation/liuyao-view-model.js";
import { calculateLiuyao } from "../../src/tools/liuyao.js";
import { renderLiuyao } from "../../src/ui/liuyao.js";

const QUESTION = "Tôi có nên đổi việc không?";

async function fixture(
  lines: number[],
  withTime = true,
): Promise<{ vm: LiuyaoViewModel; presentation: LiuyaoChartPresentation }> {
  if (withTime) {
    const response = await calculateLiuyao({
      subjectName: "Nguyễn An", lines: lines as never, question: QUESTION, confirmedQuestion: true,
      castAtLocal: "2026-11-03T23:45:00", timezone: "Asia/Ho_Chi_Minh", timeBasis: "civil",
    });
    expect(response).not.toHaveProperty("isError");
    const sc = response.structuredContent as { canonicalResult: unknown; viewModel: LiuyaoViewModel };
    const presentation = createLiuyaoChartPresentation(createLiuyaoPresentationProfile(sc.canonicalResult, "Nguyễn An"))!;
    expect(presentation.header).not.toBeNull();
    return { vm: sc.viewModel, presentation };
  }
  const result = await new LiuyaoCalculator().calculate({
    system: "liuyao",
    liuyao: { subjectName: "Nguyễn An", lines: lines as never, question: QUESTION },
  });
  const presentation = createLiuyaoChartPresentation(createLiuyaoPresentationProfile(result))!;
  expect(presentation).not.toBeNull();
  return { vm: createLiuyaoViewModel(result), presentation };
}

function render(vm: unknown, presentation: LiuyaoChartPresentation | null): HTMLElement {
  const doc = new JSDOM("<!doctype html><body></body>").window.document;
  const node = renderLiuyao(doc, vm as LiuyaoViewModel, presentation);
  doc.body.appendChild(node);
  return node;
}

const texts = (nodes: ArrayLike<Element>): string[] => Array.from(nodes).map((n) => n.textContent ?? "");
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

describe("renderLiuyao", () => {
  it("shows a header with month, day, hour pillars and Tuần Không", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    const root = render(vm, presentation);
    const header = root.querySelector(".casting-header") as HTMLElement;
    expect(header).not.toBeNull();
    for (const label of ["Nguyệt", "Nhật", "Giờ", "Tuần Không"]) expect(header.textContent).toContain(label);
    const h = presentation.header!;
    for (const v of [h.month, h.day, h.hour, ...h.voidBranches]) expect(header.textContent).toContain(v);
    expect(header.textContent).not.toMatch(/[一-鿿]/);
  });

  it("omits the header and invents no date when presentation or header is null", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    expect(render(vm, null).querySelector(".casting-header")).toBeNull();
    const noHeader = render(vm, { ...presentation, header: null });
    expect(noHeader.querySelector(".casting-header")).toBeNull();
    expect(noHeader.textContent).not.toContain("Nguyệt");
    const untimed = await fixture([9, 7, 7, 8, 8, 6], false);
    expect(untimed.presentation.header).toBeNull();
    expect(render(untimed.vm, untimed.presentation).querySelector(".casting-header")).toBeNull();
  });

  it("keeps the Cung line and the casting summary", async () => {
    const { vm, presentation } = await fixture([7, 7, 7, 7, 7, 7]);
    const withSummary = { ...vm, castingSummary: "Giờ gieo quẻ: thử nghiệm" };
    const root = render(withSummary, presentation);
    expect(root.textContent).toContain("Cung: Càn (Kim)");
    expect(root.textContent).toContain("Giờ gieo quẻ: thử nghiệm");
  });

  it("primary table has the columns Lục Thú, Phục Thần, Vạch Hào, Nạp Giáp, Ngũ Hành, Lục Thân, Trạng thái", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    const root = render(vm, presentation);
    const wrap = root.querySelector(".table-scroll") as HTMLElement;
    expect(wrap.getAttribute("role")).toBe("region");
    expect(wrap.getAttribute("tabindex")).toBe("0");
    expect(wrap.hasAttribute("aria-label")).toBe(false);
    const caption = wrap.querySelector("caption.sr-only")!;
    expect(caption.id).not.toBe("");
    expect(wrap.getAttribute("aria-labelledby")).toBe(caption.id);
    expect(caption.textContent).toContain("có thể cuộn ngang");
    const ids = Array.from(root.querySelectorAll("caption")).map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    const table = root.querySelector("table.hex-table:not(.changed)")!;
    expect(texts(table.querySelectorAll("thead th"))).toEqual([
      "Lục Thú", "Phục Thần", "Vạch Hào", "Nạp Giáp", "Ngũ Hành", "Lục Thân", "Trạng thái",
    ]);
    const rows = Array.from(table.querySelectorAll("tbody tr"));
    expect(rows).toHaveLength(6);
    expect(rows.map((r) => r.querySelector(".sr-only")!.textContent)).toEqual(
      [6, 5, 4, 3, 2, 1].map((n) => expect.stringContaining("Hào " + n + ",")),
    );
  });

  it("aligns each Phục Thần with the line that carries it", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    expect(presentation.hiddenByLine.length).toBeGreaterThan(0);
    const root = render(vm, presentation);
    const rows = Array.from(root.querySelectorAll("table.hex-table:not(.changed) tbody tr"));
    rows.forEach((row, i) => {
      const position = 6 - i;
      const cell = row.querySelectorAll("td")[1];
      const hidden = presentation.hiddenByLine.find((h) => h.position === position);
      if (hidden) {
        expect(cell.textContent).toBe(`${hidden.liuQin} ${hidden.stem.translated} ${hidden.branch.translated}`);
      } else {
        expect(cell.textContent).toBe("—");
      }
    });
    expect(root.textContent).not.toContain("Phục Thần:");
  });

  it("marks changing lines with ○ or × plus a text equivalent", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    const root = render(vm, presentation);
    const rows = Array.from(root.querySelectorAll("table.hex-table:not(.changed) tbody tr"));
    const markers = Array.from(root.querySelectorAll(".dong-marker"));
    expect(markers).toHaveLength(2);
    markers.forEach((m) => expect(m.getAttribute("aria-hidden")).toBe("true"));
    // line 1 is 9 (old yang, ○); line 6 is 6 (old yin, ×) — rows run 6..1
    expect(rows[0].querySelector(".dong-marker")!.textContent).toBe("×");
    expect(rows[5].querySelector(".dong-marker")!.textContent).toBe("○");
    expect(rows[0].querySelector(".sr-only")!.textContent).toContain("động");
    expect(rows[5].querySelector(".sr-only")!.textContent).toContain("động");
    for (let i = 1; i < 5; i++) expect(rows[i].querySelector(".dong-marker")).toBeNull();
  });

  it("shows the changed hexagram as a second table beside the primary", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    const root = render(vm, presentation);
    expect(root.querySelectorAll(".table-scroll")).toHaveLength(2);
    const changed = root.querySelector("table.hex-table.changed")!;
    expect(changed).not.toBeNull();
    expect(texts(changed.querySelectorAll("thead th"))).toEqual(["Vạch Hào", "Nạp Giáp", "Ngũ Hành", "Lục Thân"]);
    const title = changed.closest(".table-scroll")!.parentElement!.textContent!;
    expect(title).toContain(vm.changed!.nameHanViet);
    const rows = Array.from(changed.querySelectorAll("tbody tr"));
    expect(rows).toHaveLength(6);
  });

  it("fills Nạp Giáp and Lục Thân of the changed table only for moving lines (Ruling 2)", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    expect(presentation.changedLines.map((c) => c.position).sort()).toEqual([1, 6]);
    const root = render(vm, presentation);
    const rows = Array.from(root.querySelectorAll("table.hex-table.changed tbody tr"));
    rows.forEach((row, i) => {
      const position = 6 - i;
      const cells = Array.from(row.querySelectorAll("td")).slice(1).map((td) => td.textContent);
      const c = presentation.changedLines.find((x) => x.position === position);
      if (c) {
        expect(cells).toEqual([
          `${c.naJia.stem.translated} ${c.naJia.branch.translated}`,
          c.naJia.fiveElement.translated,
          c.liuQin,
        ]);
      } else {
        expect(cells).toEqual(["—", "—", "—"]);
      }
    });
    expect(root.querySelector(".changed-note")!.textContent).toMatch(/hào tĩnh|không động/i);
    // the changed column shape flips only the moving lines
    const changedBars = Array.from(root.querySelectorAll("table.hex-table.changed .hao-line"));
    const primaryBars = Array.from(root.querySelectorAll("table.hex-table:not(.changed) .hao-line"));
    expect(changedBars).toHaveLength(6);
    changedBars.forEach((bar, i) => {
      const flipped = i === 0 || i === 5;
      const primary = primaryBars[i].classList.contains("yang") ? "yang" : "yin";
      const expected = flipped ? (primary === "yang" ? "yin" : "yang") : primary;
      expect(bar.classList.contains(expected)).toBe(true);
    });
  });

  it("has no changed table when there is no changed hexagram", async () => {
    const { vm, presentation } = await fixture([7, 7, 7, 7, 7, 7]);
    expect(vm.changed).toBeNull();
    const root = render(vm, presentation);
    expect(root.querySelector("table.hex-table.changed")).toBeNull();
    expect(root.querySelectorAll(".table-scroll")).toHaveLength(1);
    expect(root.querySelector(".dong-marker")).toBeNull();
  });

  it("lines up Thế and Ứng markers", async () => {
    const { vm, presentation } = await fixture([7, 7, 7, 7, 7, 7]);
    const root = render(vm, presentation);
    expect(root.querySelectorAll(".shi-marker")).toHaveLength(1);
    expect(root.querySelectorAll(".ying-marker")).toHaveLength(1);
  });

  it("falls back to the old Phục Thần paragraph and no changed table without presentation", async () => {
    const { vm } = await fixture([9, 7, 7, 8, 8, 6]);
    const root = render(vm, null);
    expect(texts(root.querySelectorAll("table.hex-table thead th"))).toEqual([
      "Lục Thú", "Vạch Hào", "Nạp Giáp", "Ngũ Hành", "Lục Thân", "Trạng thái",
    ]);
    expect(root.querySelector("table.hex-table.changed")).toBeNull();
    expect(root.querySelector(".changed-hex")).not.toBeNull();
    expect(root.textContent).toContain("Quẻ biến: #" + vm.changed!.kingWenNumber);
    if (vm.hiddenSpirits.length) expect(root.textContent).toContain("Phục Thần:");
  });

  it("degrades with five lines", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    const broken = clone(vm);
    broken.lines = broken.lines.slice(0, 5);
    const root = render(broken, presentation);
    expect(root.textContent).toContain("Thiếu dữ liệu hào");
    expect(root.querySelector("table")).toBeNull();
  });

  it("tolerates partial and odd payloads without throwing", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    expect(() => render({}, null)).not.toThrow();
    expect(() => render(null, null)).not.toThrow();
    expect(() => render({ lines: "nope" }, presentation)).not.toThrow();
    const odd = clone(vm) as unknown as Record<string, unknown>;
    delete odd.palace;
    odd.hiddenSpirits = "x";
    (odd.lines as Array<Record<string, unknown>>)[2] = { position: 4 };
    (odd.lines as unknown[])[3] = null;
    expect(() => render(odd, presentation)).not.toThrow();
    const oddPresentation = { ...presentation, hiddenByLine: [null, { position: "x" }], changedLines: [{}, null], header: { month: 5 } };
    expect(() => render(vm, oddPresentation as never)).not.toThrow();
    expect(() => render(vm, { ...presentation, hiddenByLine: undefined, changedLines: undefined } as never)).not.toThrow();
  });

  it("renders text-only for a hostile question and hostile rendered fields", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    const H = "<img src=x onerror=alert(1)>";
    const hostile = clone(vm);
    hostile.question = H + "Q";
    hostile.castingSummary = H + "S";
    hostile.palace.trigramName = { source: "x", translated: H + "P" } as never;
    hostile.primary.nameHanViet = H + "N";
    hostile.changed!.nameHanViet = H + "C";
    hostile.lines[0].liuQin = H + "L";
    hostile.lines[0].liuShou = H + "T";
    hostile.lines[0].naJia.stem = { source: "x", translated: H + "J" } as never;
    const hp = clone(presentation);
    hp.header!.month = H + "M";
    hp.hiddenByLine[0].liuQin = H + "F";
    hp.changedLines[0].liuQin = H + "G";
    const root = render(hostile, hp);
    expect(root.querySelector("img")).toBeNull();
    expect(root.querySelector("[onerror]")).toBeNull();
    for (const marker of ["S", "P", "C", "F", "G", "M", "L", "T", "J"]) {
      expect(root.textContent).toContain(H + marker);
    }
    // the question is shown by the page title (main.ts), not by the renderer; see chart-app.test.ts
  });
});

describe("stale presentation", () => {
  it("never fills changed-hexagram facts for a resting line even if changedLines lists it", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    const rest = (vm as unknown as { primary: { lines: Array<{ position: number; changing: boolean }> } }).primary?.lines;
    const resting = (rest ?? (vm as never as { lines: Array<{ position: number; changing: boolean }> }).lines).find((l) => !l.changing)!;
    const moving = presentation.changedLines[0];
    const stale = { ...presentation, changedLines: [...presentation.changedLines, { ...moving, position: resting.position }] };
    const node = render(vm, stale as LiuyaoChartPresentation);
    const rows = Array.from(node.querySelectorAll(".hex-table.changed tbody tr")).map((tr) => ({
      text: tr.querySelector(".sr-only")?.textContent ?? "",
      rest: Array.from(tr.querySelectorAll("td")).slice(1).map((c) => c.textContent),
    }));
    const row = rows.find((r) => r.text.includes(`Hào ${resting.position} `))!;
    expect(row.rest).toEqual(["—", "—", "—"]);
  });

  it("never renders an object-shaped Lục Thú or casting summary as [object Object]", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    const hostile = {
      ...vm,
      castingSummary: { nested: 1 },
      lines: vm.lines.map((l, i) => (i === 0 ? { ...l, liuShou: { nested: 1 } } : l)),
    };
    const root = render(hostile, presentation);
    expect(root.textContent).not.toContain("[object Object]");
    expect(root.querySelector(".sub + .sub, p.sub")?.textContent ?? "").not.toContain("object");
    const good = render({ ...vm, castingSummary: "Tóm tắt gieo quẻ" }, presentation);
    expect(good.textContent).toContain("Tóm tắt gieo quẻ");
  });
});
