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
  it("shows the cast chips: formatted time, Năm, Tháng, Ngày, Giờ pillars and Tuần Không", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    const root = render(vm, presentation);
    const chips = root.querySelector(".chips") as HTMLElement;
    expect(chips).not.toBeNull();
    expect(chips.textContent).toContain("Gieo lúc 23:45 · 03/11/2026 (GMT+7)");
    for (const label of ["Năm", "Tháng", "Ngày", "Giờ", "Tuần Không"]) expect(chips.textContent).toContain(label);
    const h = presentation.header!;
    for (const v of [h.year, h.month, h.day, h.hour, ...h.voidBranches]) expect(chips.textContent).toContain(v);
    expect(chips.textContent).not.toMatch(/[一-鿿]/);
    expect(chips.textContent).not.toContain("Asia/Ho_Chi_Minh");
    expect(chips.textContent).not.toMatch(/\d{4}-\d{2}-\d{2}T/);
  });

  it("shows the time the user cast at, and the solar-corrected time and traditional date as separate labelled chips", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    const withExtras = { ...clone(vm), cast: { localDateTime: "2026-11-20T09:30:00", timezone: "Asia/Ho_Chi_Minh", correctedLocalDateTime: "2026-11-20T09:47:30", traditionalDate: "2026-11-21" } };
    const text = (render(withExtras, presentation).querySelector(".chips") as HTMLElement).textContent!;
    expect(text).toContain("Gieo lúc 09:30 · 20/11/2026 (GMT+7)");
    expect(text).toContain("Giờ mặt trời 09:47");
    expect(text).toContain("Ngày truyền thống 21/11/2026");
    expect(text).not.toContain("Gieo lúc 09:47");
    const plain = { ...clone(vm), cast: { localDateTime: "2026-11-20T09:30:00", timezone: "Asia/Ho_Chi_Minh" } };
    const plainText = (render(plain, presentation).querySelector(".chips") as HTMLElement).textContent!;
    expect(plainText).not.toContain("Giờ mặt trời");
    expect(plainText).not.toContain("Ngày truyền thống");
  });

  it("omits the pillar chips and invents no date when presentation or header is null", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    const noPresentation = render(vm, null);
    expect(noPresentation.textContent).not.toContain("Tuần Không");
    const noHeader = render(vm, { ...presentation, header: null });
    expect(noHeader.textContent).not.toContain("Tuần Không");
    const untimed = await fixture([9, 7, 7, 8, 8, 6], false);
    expect(untimed.presentation.header).toBeNull();
    const root = render(untimed.vm, untimed.presentation);
    expect(root.textContent).not.toContain("Gieo lúc");
    expect(root.textContent).not.toContain("Tuần Không");
  });

  it("shows both hexagram figures with number, name and the palace of the primary", async () => {
    const { vm, presentation } = await fixture([7, 7, 7, 7, 7, 7]);
    const solo = render(vm, presentation);
    expect(solo.querySelectorAll(".hexfig")).toHaveLength(1);
    expect(solo.textContent).toContain(`#${vm.primary.kingWenNumber} ${vm.primary.nameHanViet}`);
    expect(solo.textContent).toContain("Cung Càn (Kim)");

    const moving = await fixture([9, 7, 7, 8, 8, 6]);
    const root = render(moving.vm, moving.presentation);
    const figures = Array.from(root.querySelectorAll(".hexfig")) as HTMLElement[];
    expect(figures).toHaveLength(2);
    expect(root.textContent).toContain(`#${moving.vm.primary.kingWenNumber} ${moving.vm.primary.nameHanViet}`);
    expect(root.textContent).toContain(`#${moving.vm.changed!.kingWenNumber} ${moving.vm.changed!.nameHanViet}`);
    // the changed figure flips only the moving lines (positions 1 and 6, rows run 6..1)
    const polarities = (figure: HTMLElement) => Array.from(figure.querySelectorAll(".hexfig-line")).map((n) => (n.classList.contains("yang") ? "yang" : "yin"));
    const primary = polarities(figures[0]!);
    const changed = polarities(figures[1]!);
    expect(primary).toHaveLength(6);
    changed.forEach((p, i) => {
      const flipped = i === 0 || i === 5;
      expect(p).toBe(flipped ? (primary[i] === "yang" ? "yin" : "yang") : primary[i]);
    });
  });

  it("shows the legacy casting summary as a chip when no structured cast time exists", async () => {
    const { vm, presentation } = await fixture([7, 7, 7, 7, 7, 7]);
    const legacy = { ...clone(vm), castingSummary: "Giờ gieo quẻ: thử nghiệm" } as Record<string, unknown>;
    delete legacy.cast;
    const root = render(legacy, presentation);
    expect(root.textContent).toContain("Giờ gieo quẻ: thử nghiệm");
  });

  it("primary table has the columns Lục Thú, Hào, Lục Thân, Can Chi, Hành, Thế/Động (no Phục Thần column when none exists) and no scroll container", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    const withoutHidden = { ...presentation, hiddenByLine: [] };
    const root = render(vm, withoutHidden);
    expect(root.querySelector(".table-scroll")).toBeNull();
    const table = root.querySelector("table.hex-table")!;
    expect(table.parentElement!.classList.contains("table-scroll")).toBe(false);
    expect(table.querySelector("caption.sr-only")!.textContent).toContain("hào 6 xuống hào 1");
    expect(texts(table.querySelectorAll("thead th"))).toEqual(["Lục Thú", "Hào", "Lục Thân", "Can Chi", "Hành", "Thế/Động"]);
    const rows = Array.from(table.querySelectorAll("tbody tr"));
    expect(rows).toHaveLength(6);
    expect(rows.map((r) => r.querySelector(".sr-only")!.textContent)).toEqual(
      [6, 5, 4, 3, 2, 1].map((n) => expect.stringContaining("Hào " + n + ",")),
    );
    rows.forEach((r) => expect(r.querySelectorAll("td")).toHaveLength(6));
  });

  it("adds a Phục Thần column aligned with the line that carries it, only when some line has one", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    const withHidden = { ...presentation, hiddenByLine: [{ position: 4, liuQin: "Thê Tài", stem: { source: "x", translated: "Giáp", isTranslated: true }, branch: { source: "y", translated: "Tý", isTranslated: true } }] } as unknown as LiuyaoChartPresentation;
    const root = render(vm, withHidden);
    const table = root.querySelector("table.hex-table")!;
    expect(texts(table.querySelectorAll("thead th"))).toEqual(["Lục Thú", "Phục Thần", "Hào", "Lục Thân", "Can Chi", "Hành", "Thế/Động"]);
    Array.from(table.querySelectorAll("tbody tr")).forEach((row, i) => {
      const cell = row.querySelectorAll("td")[1]!;
      expect(cell.textContent).toBe(6 - i === 4 ? "Thê Tài Giáp Tý" : "—");
    });
  });

  it("marks Thế, Ứng and Động as text chips in the last column, with a shape on the line itself", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    const root = render(vm, presentation);
    const rows = Array.from(root.querySelectorAll("table.hex-table tbody tr"));
    const last = (row: Element) => Array.from(row.querySelectorAll("td")).at(-1)!;
    expect(rows.flatMap((r) => Array.from(last(r).querySelectorAll(".mvb"))).map((n) => n.textContent)).toEqual(["Động", "Động"]);
    // rows run 6..1: lines 6 and 1 move
    expect(last(rows[0]!).querySelector(".mvb")).not.toBeNull();
    expect(last(rows[5]!).querySelector(".mvb")).not.toBeNull();
    for (let i = 1; i < 5; i++) expect(last(rows[i]!).querySelector(".mvb")).toBeNull();
    expect(root.querySelectorAll(".so").length).toBe(2);
    const labels = Array.from(root.querySelectorAll(".so")).map((n) => n.textContent).sort();
    expect(labels).toEqual(["Thế", "Ứng"]);
    expect(rows[0]!.querySelector(".sr-only")!.textContent).toContain("động");
    expect(rows[0]!.querySelector(".hao-line.changing")).not.toBeNull();
  });

  it("lists only the moving lines under Hào động biến thành, with the changed facts", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    expect(presentation.changedLines.map((c) => c.position).sort()).toEqual([1, 6]);
    const root = render(vm, presentation);
    const section = root.querySelector("section.moving-lines") as HTMLElement;
    expect(section.querySelector("h3")!.textContent).toBe("Hào động biến thành");
    const cards = Array.from(section.querySelectorAll(".moving-card")) as HTMLElement[];
    expect(cards).toHaveLength(2);
    const byPosition = (position: number) => cards.find((c) => c.dataset.position === String(position))!;
    for (const c of presentation.changedLines) {
      const card = byPosition(c.position);
      expect(card.textContent).toContain(`Hào ${c.position}`);
      expect(card.textContent).toContain(`→ ${c.liuQin} ${c.naJia.stem.translated} ${c.naJia.branch.translated}`);
    }
    expect(cards.map((c) => c.dataset.position)).toEqual(["6", "1"]);
    expect(section.textContent).toContain("Chỉ hào động có Nạp Giáp và Lục Thân ở quẻ biến");
  });

  it("has no moving-lines section and no changed figure when nothing moves", async () => {
    const { vm, presentation } = await fixture([7, 7, 7, 7, 7, 7]);
    expect(vm.changed).toBeNull();
    const root = render(vm, presentation);
    expect(root.querySelector(".moving-lines")).toBeNull();
    expect(root.textContent).not.toContain("Hào động biến thành");
    expect(root.querySelectorAll(".hexfig")).toHaveLength(1);
    expect(root.querySelector(".mvb")).toBeNull();
  });

  it("lines up Thế and Ứng chips", async () => {
    const { vm, presentation } = await fixture([7, 7, 7, 7, 7, 7]);
    const root = render(vm, presentation);
    expect(Array.from(root.querySelectorAll(".so")).map((n) => n.textContent).sort()).toEqual(["Thế", "Ứng"]);
  });

  it("falls back to the old Phục Thần paragraph and no moving section without presentation", async () => {
    const { vm } = await fixture([9, 7, 7, 8, 8, 6]);
    const root = render(vm, null);
    expect(texts(root.querySelectorAll("table.hex-table thead th"))).toEqual(["Lục Thú", "Hào", "Lục Thân", "Can Chi", "Hành", "Thế/Động"]);
    expect(root.querySelector(".moving-lines")).toBeNull();
    expect(root.querySelectorAll(".hexfig")).toHaveLength(2);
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
    delete odd.cast;
    odd.hiddenSpirits = "x";
    (odd.lines as Array<Record<string, unknown>>)[2] = { position: 4 };
    (odd.lines as unknown[])[3] = null;
    expect(() => render(odd, presentation)).not.toThrow();
    const oddPresentation = { ...presentation, hiddenByLine: [null, { position: "x" }], changedLines: [{}, null], header: { month: 5 } };
    expect(() => render(vm, oddPresentation as never)).not.toThrow();
    expect(() => render(vm, { ...presentation, hiddenByLine: undefined, changedLines: undefined } as never)).not.toThrow();
    expect(() => render({ ...clone(vm), cast: { localDateTime: "nope", timezone: "Not/AZone" } }, presentation)).not.toThrow();
  });

  it("renders text-only for hostile rendered fields", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    const H = "<img src=x onerror=alert(1)>";
    const hostile = clone(vm);
    hostile.palace.trigramName = { source: "x", translated: H + "P" } as never;
    hostile.primary.nameHanViet = H + "N";
    hostile.changed!.nameHanViet = H + "C";
    hostile.lines[0].liuQin = H + "L";
    hostile.lines[0].liuShou = H + "T";
    hostile.lines[0].naJia.stem = { source: "x", translated: H + "J" } as never;
    const hp = clone(presentation);
    hp.header!.month = H + "M";
    hp.changedLines[0].liuQin = H + "G";
    const root = render(hostile, hp);
    expect(root.querySelector("img")).toBeNull();
    expect(root.querySelector("[onerror]")).toBeNull();
    for (const marker of ["P", "N", "C", "G", "M", "L", "T", "J"]) {
      expect(root.textContent).toContain(H + marker);
    }
    // the question is shown by the page subtitle (main.ts), not by the renderer; see chart-app.test.ts
  });
});

describe("stale presentation", () => {
  it("never lists a resting line under Hào động biến thành even if changedLines names it", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    const resting = vm.lines.find((l) => !l.changing)!;
    const moving = presentation.changedLines[0]!;
    const stale = { ...presentation, changedLines: [...presentation.changedLines, { ...moving, position: resting.position }] };
    const root = render(vm, stale as LiuyaoChartPresentation);
    const positions = Array.from(root.querySelectorAll(".moving-card")).map((c) => (c as HTMLElement).dataset.position);
    expect(positions).not.toContain(String(resting.position));
    expect(positions).toHaveLength(2);
  });

  it("never renders an object-shaped Lục Thú or casting summary as [object Object]", async () => {
    const { vm, presentation } = await fixture([9, 7, 7, 8, 8, 6]);
    const legacy = {
      ...clone(vm),
      castingSummary: { nested: 1 },
      lines: vm.lines.map((l, i) => (i === 0 ? { ...l, liuShou: { nested: 1 } } : l)),
    } as Record<string, unknown>;
    delete legacy.cast;
    const root = render(legacy, presentation);
    expect(root.textContent).not.toContain("[object Object]");
    const good = render({ ...legacy, castingSummary: "Tóm tắt gieo quẻ" }, presentation);
    expect(good.textContent).toContain("Tóm tắt gieo quẻ");
  });
});
