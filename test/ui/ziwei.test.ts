import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";

import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import { createZiweiViewModel, type ZiweiViewModel } from "../../src/presentation/ziwei-view-model.js";
import { renderZiwei } from "../../src/ui/ziwei.js";
import { palaceRelations } from "../../src/ui/ziwei-relations.js";
import { MUTAGEN_BADGES, PALACE_SEQUENCE } from "../../src/ui/tokens.js";

async function canonicalViewModel(): Promise<ZiweiViewModel> {
  const result = await new ZiweiCalculator().calculate({
    system: "ziwei",
    birth: { subjectName: "Nguyễn An", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", place: "Hà Nội", gender: "M" },
  });
  return createZiweiViewModel(result);
}

function render(vm: ZiweiViewModel, options?: { compact?: boolean }): HTMLElement {
  const doc = new JSDOM("<!doctype html><body></body>").window.document;
  const node = renderZiwei(doc, vm, options);
  doc.body.appendChild(node);
  return node;
}

const VOID = new Set(["Triệt Lộ", "Không Vong", "Tuần Không"]);

describe("renderZiwei", () => {
  it("shows star brightness as text", async () => {
    const vm = await canonicalViewModel();
    const root = render(vm);
    let withBrightness = 0;
    for (const palace of vm.palaces) {
      const card = root.querySelector(`[data-palace-index="${palace.index}"]`) as HTMLElement;
      const shown = Array.from(card.querySelectorAll(".star-brightness")).map((n) => n.textContent);
      const expected = [...palace.majorStars, ...palace.minorStars]
        .filter((s) => s.brightness.source !== "")
        .map((s) => s.brightness.translated);
      withBrightness += expected.length;
      expect(shown).toEqual(expected);
    }
    expect(withBrightness).toBeGreaterThan(0);
  });

  it("renders each Tứ Hóa as a labelled badge, not just a color", async () => {
    const vm = await canonicalViewModel();
    const root = render(vm);
    const badges = Array.from(root.querySelectorAll(".palace .mutagen[data-mutagen]")) as HTMLElement[];
    const starsWithMutagen = vm.palaces.flatMap((p) => [...p.majorStars, ...p.minorStars]).filter((s) => s.mutagen);
    expect(badges.length).toBe(starsWithMutagen.length);
    for (const b of badges) {
      expect(["loc", "quyen", "khoa", "ky"]).toContain(b.dataset.mutagen);
      expect(b.textContent).toMatch(/Lộc|Quyền|Khoa|Kỵ/);
      expect(b.getAttribute("aria-label")).toMatch(/^Hóa /);
    }
    // The four kinds are distinct in key and symbol.
    const keys = Object.values(MUTAGEN_BADGES).map((m) => m.key);
    const symbols = Object.values(MUTAGEN_BADGES).map((m) => m.symbol);
    expect(new Set(keys).size).toBe(4);
    expect(new Set(symbols).size).toBe(4);
    const seen = new Set(badges.map((b) => b.dataset.mutagen));
    expect(seen.size).toBeGreaterThan(1);
  });

  it("shows Tiểu Hạn ages in the detail of the selected palace", async () => {
    const vm = await canonicalViewModel();
    const root = render(vm);
    for (const palace of vm.palaces) {
      (root.querySelector(`[data-palace-index="${palace.index}"]`) as HTMLElement).click();
      const th = root.querySelector(".palace-detail .tieuhan") as HTMLElement;
      expect(th).not.toBeNull();
      expect(th.textContent).toContain("Tiểu Hạn");
      expect(palace.tieuHan.length).toBeGreaterThan(0);
      expect(th.textContent).toContain(palace.tieuHan.join(" "));
    }
    expect(root.querySelectorAll(".palace-cell .tieuhan")).toHaveLength(0);
  });

  it("lists adjective stars in a compact row without repeating void marks", async () => {
    const vm = await canonicalViewModel();
    const root = render(vm);
    for (const palace of vm.palaces) {
      const card = root.querySelector(`[data-palace-index="${palace.index}"]`) as HTMLElement;
      const adj = card.querySelector(".adjective-stars") as HTMLElement | null;
      const names = palace.adjectiveStars.map((s) => s.name.translated);
      const plain = names.filter((n) => !VOID.has(n));
      const voids = names.filter((n) => VOID.has(n));
      if (plain.length) {
        expect(adj).not.toBeNull();
        for (const n of plain) expect(adj!.textContent).toContain(n);
      }
      for (const n of voids) {
        expect(adj?.textContent ?? "").not.toContain(n);
        expect(card.querySelector(".voidmark")!.textContent).toContain(n);
      }
    }
  });

  it("shows the birth-year Tứ Hóa strip with translated names", async () => {
    const vm = await canonicalViewModel();
    expect(vm.yearlyMutagens.length).toBe(4);
    const root = render(vm);
    const strip = root.querySelector(".birth-mutagens") as HTMLElement;
    expect(strip).not.toBeNull();
    expect(strip.getAttribute("aria-label")).toBe("Tứ Hóa năm sinh");
    for (const m of vm.yearlyMutagens) {
      expect(strip.textContent).toContain(`${m.mutagen.translated}: ${m.starName.translated} (${m.palaceName.translated})`);
    }
    expect(strip.textContent).not.toMatch(/[一-鿿]/);

    const empty = render({ ...vm, yearlyMutagens: [] });
    expect(empty.querySelector(".birth-mutagens")).toBeNull();
  });

  it("places each grid cell by its palace position and lists all palaces in Mệnh-to-Phụ Mẫu order when compact", async () => {
    const vm = await canonicalViewModel();
    const desktop = render(vm);
    for (const palace of vm.palaces) {
      const card = desktop.querySelector(`[data-palace-index="${palace.index}"]`) as HTMLElement;
      expect(card.style.getPropertyValue("--row")).toBe(String(palace.position.row + 1));
      expect(card.style.getPropertyValue("--col")).toBe(String(palace.position.column + 1));
    }
    const compact = render(vm, { compact: true });
    const entries = Array.from(compact.querySelectorAll("details.all-palaces .palace-entry")) as HTMLElement[];
    const expected = [...vm.palaces]
      .sort((a, b) => PALACE_SEQUENCE.indexOf(a.name.source) - PALACE_SEQUENCE.indexOf(b.name.source))
      .map((p) => p.index);
    expect(entries.map((e) => Number(e.dataset.allIndex))).toEqual(expected);
  });

  it("keeps the center panel facts", async () => {
    const vm = await canonicalViewModel();
    const root = render(vm);
    const center = root.querySelector('[data-panel="center"]') as HTMLElement;
    expect(center.style.getPropertyValue("--row")).toBe("2 / span 2");
    expect(center.style.getPropertyValue("--col")).toBe("2 / span 2");
    for (const label of ["Cục", "Mệnh chủ", "Thân chủ", "Nạp Âm"]) expect(center.textContent).toContain(label);
    expect(center.textContent).toContain(vm.identity.fiveElementsClass);
    expect(center.textContent).toContain(vm.identity.mingNaYin);
  });

  it("shows solar and Vietnamese lunar dates in the center without Han characters", async () => {
    const vm = await canonicalViewModel();
    const root = render(vm);
    const sub = (root.querySelector('[data-panel="center"] .sub') as HTMLElement).textContent!;
    expect(sub).toBe(`${vm.dates.solar} · 17 tháng Chạp năm 1990`);
    expect(sub).not.toMatch(/[㐀-鿿]/);
  });

  it("shows only the solar date for legacy payloads without lunarVi (never the Han lunar string)", async () => {
    for (const lunarVi of [undefined, null]) {
      const vm = await canonicalViewModel();
      const legacy = { ...vm, dates: { ...vm.dates, lunarVi } } as unknown as ZiweiViewModel;
      if (lunarVi === undefined) delete (legacy.dates as Partial<ZiweiViewModel["dates"]>).lunarVi;
      const root = render(legacy);
      const center = root.querySelector('[data-panel="center"]') as HTMLElement;
      expect((center.querySelector(".sub") as HTMLElement).textContent).toBe(vm.dates.solar);
      expect(center.textContent).not.toContain(vm.dates.lunar);
      expect(center.textContent).not.toMatch(/[㐀-鿿]/);
    }
  });

  it("never displays the Han Can Chi string (dates.chinese) anywhere in the widget", async () => {
    const vm = await canonicalViewModel();
    expect(vm.dates.chinese).toMatch(/[㐀-鿿]/);
    const root = render(vm);
    expect(root.textContent).not.toContain(vm.dates.chinese);
    for (const pillar of vm.dates.chinese.split(" ")) expect(root.textContent).not.toContain(pillar);
  });

  it("renders hostile lunarVi as inert text", async () => {
    const vm = await canonicalViewModel();
    const hostile = "<img src=x onerror=alert(1)>";
    vm.dates.lunarVi = hostile;
    const root = render(vm);
    expect(root.querySelector("img")).toBeNull();
    expect(root.querySelector('[data-panel="center"] .sub')!.textContent).toContain(hostile);
  });

  it("renders text-only for hostile subject and star names", async () => {
    const vm = structuredClone(await canonicalViewModel());
    const hostile = "<img src=x onerror=alert(1)>";
    vm.subject.label = hostile;
    vm.palaces[0]!.majorStars[0] = { ...(vm.palaces[0]!.majorStars[0] ?? vm.palaces[0]!.minorStars[0]!), name: { source: hostile, translated: hostile, isTranslated: false } };
    const root = render(vm);
    expect(root.querySelector("img")).toBeNull();
    expect(root.textContent).toContain(hostile);
  });

  it("gives each birth-year Tứ Hóa badge a full aria-label with star and palace", async () => {
    const vm = await canonicalViewModel();
    const root = render(vm);
    const badges = Array.from(root.querySelectorAll(".birth-mutagens .mutagen[aria-label]")) as HTMLElement[];
    expect(badges.length).toBe(vm.yearlyMutagens.length);
    vm.yearlyMutagens.forEach((m, i) => {
      const label = badges[i]!.getAttribute("aria-label")!;
      expect(label).toContain(m.starName.translated);
      expect(label).toContain(m.palaceName.translated);
      expect(label).toMatch(/^Hóa /);
    });
  });

  it("tolerates a view model without identity", async () => {
    const vm = structuredClone(await canonicalViewModel()) as Partial<ZiweiViewModel>;
    delete vm.identity;
    const root = render(vm as ZiweiViewModel);
    expect(root.querySelectorAll("[data-palace-index]").length).toBe(12);
    expect(root.querySelector('[data-panel="center"]')).not.toBeNull();
  });

  it("tolerates stars and palaces without names", async () => {
    const vm = structuredClone(await canonicalViewModel());
    const star = { ...vm.palaces[0]!.majorStars[0]! } as Partial<(typeof vm.palaces)[number]["majorStars"][number]>;
    delete star.name;
    vm.palaces[0]!.majorStars[0] = star as (typeof vm.palaces)[number]["majorStars"][number];
    delete (vm.palaces[1] as Partial<(typeof vm.palaces)[number]>).name;
    const root = render(vm);
    expect(root.querySelectorAll("[data-palace-index]").length).toBe(12);
  });
});

describe("legacy yearlyMutagens without translated names", () => {
  it("skips items lacking starName and hides the strip when none are usable", async () => {
    const vm = await canonicalViewModel();
    const legacy = vm.yearlyMutagens.map(({ star, mutagen, palace, earthlyBranch }) => ({ star, mutagen, palace, earthlyBranch }));
    const none = render({ ...vm, yearlyMutagens: legacy as never });
    expect(none.querySelector(".birth-mutagens")).toBeNull();
    expect(none.textContent).not.toContain("không có (không có)");
    const mixed = render({ ...vm, yearlyMutagens: [legacy[0], vm.yearlyMutagens[1]] as never });
    expect(mixed.querySelector(".birth-mutagens")).not.toBeNull();
    expect(mixed.textContent).not.toContain("không có (không có)");
  });

  it("renders the center panel as the first child of the grid in DOM order", async () => {
    const root = render(await canonicalViewModel());
    const grid = root.querySelector(".palaces") as HTMLElement;
    expect((grid.firstElementChild as HTMLElement).dataset.panel).toBe("center");
    expect(grid.querySelectorAll("[data-palace-index]")).toHaveLength(12);
  });

  it("skips malformed palace entries without throwing", async () => {
    const vm = await canonicalViewModel();
    const root = render({ ...vm, palaces: [null, undefined, 5, "x", ...vm.palaces] } as unknown as ZiweiViewModel);
    expect(root.querySelectorAll("[data-palace-index]")).toHaveLength(12);
  });

  it("renders an unknown mutagen as plain text without a data-mutagen hook or aria-label", async () => {
    const vm = await canonicalViewModel();
    const unknown = { source: "X", translated: "Lạ" };
    const palaces = vm.palaces.map((p, i) => i === 0
      ? { ...p, majorStars: [{ ...p.majorStars[0]!, mutagen: unknown }, ...p.majorStars.slice(1)] }
      : p);
    const root = render({ ...vm, palaces } as ZiweiViewModel);
    const badge = Array.from(root.querySelectorAll(".mutagen")).find((n) => n.textContent === "Lạ") as HTMLElement;
    expect(badge).toBeDefined();
    expect(badge.dataset.mutagen).toBeUndefined();
    expect(badge.hasAttribute("aria-label")).toBe(false);
  });

  it("PALACE_SEQUENCE lists the 12 palaces in classic order", () => {
    expect([...PALACE_SEQUENCE]).toEqual([
      "命宫", "兄弟", "夫妻", "子女", "财帛", "疾厄", "迁移", "仆役", "官禄", "田宅", "福德", "父母",
    ]);
    expect(new Set(PALACE_SEQUENCE).size).toBe(12);
  });
});

describe("renderZiwei selection and layouts", () => {
  const cellsWith = (root: HTMLElement, cls: string) => Array.from(root.querySelectorAll(`.palace-cell.${cls}`)) as HTMLElement[];
  const indexOf = (el: HTMLElement) => Number(el.dataset.palaceIndex);

  it("selects the Mệnh palace by default with one opposite and two trine cells", async () => {
    const vm = await canonicalViewModel();
    const root = render(vm);
    const soul = vm.palaces.find((p) => p.isSoulPalace)!.index;
    const relations = palaceRelations(soul);
    expect(cellsWith(root, "sel").map(indexOf)).toEqual([soul]);
    expect(cellsWith(root, "opp").map(indexOf)).toEqual([relations.opposite]);
    expect(cellsWith(root, "tri").map(indexOf).sort()).toEqual([...relations.trines].sort());
    expect((root.querySelector('.palace-cell[aria-pressed="true"]') as HTMLElement).dataset.palaceIndex).toBe(String(soul));
    expect(root.querySelectorAll('.palace-cell[aria-pressed="true"]')).toHaveLength(1);
  });

  it("moves the selection, the relations and the detail when another cell is clicked", async () => {
    const vm = await canonicalViewModel();
    const root = render(vm);
    const target = vm.palaces.find((p) => !p.isSoulPalace && p.index === 3)!;
    (root.querySelector(`[data-palace-index="${target.index}"]`) as HTMLElement).click();
    const relations = palaceRelations(target.index);
    expect(cellsWith(root, "sel").map(indexOf)).toEqual([target.index]);
    expect(cellsWith(root, "opp").map(indexOf)).toEqual([relations.opposite]);
    expect(cellsWith(root, "tri")).toHaveLength(2);
    expect(root.querySelector(".palace-detail h2")!.textContent).toContain(target.name.translated);
    // Clicking the same cell again keeps exactly one selection.
    (root.querySelector(`[data-palace-index="${target.index}"]`) as HTMLElement).click();
    expect(cellsWith(root, "sel")).toHaveLength(1);
    expect(cellsWith(root, "opp")).toHaveLength(1);
  });

  it("says Vô chính diệu without major stars and Không có sao only when every list is empty", async () => {
    const vm = structuredClone(await canonicalViewModel());
    const noMajor = vm.palaces.find((p) => p.majorStars.length > 0 && p.minorStars.length > 0)!;
    noMajor.majorStars = [];
    const empty = vm.palaces.find((p) => p !== noMajor)!;
    empty.majorStars = []; empty.minorStars = []; empty.adjectiveStars = [];
    const root = render(vm);
    const stars = (p: { index: number }) => (root.querySelector(`[data-palace-index="${p.index}"] .stars`) as HTMLElement).textContent ?? "";
    expect(stars(noMajor)).toContain("Vô chính diệu");
    expect(stars(noMajor)).not.toContain("Không có sao");
    expect(stars(empty)).toBe("Không có sao");
    expect(root.textContent).not.toContain("Không có dữ liệu sao");
  });

  it("prints Mệnh and Thân badges only when they differ from the palace name", async () => {
    const vm = structuredClone(await canonicalViewModel());
    const soul = vm.palaces.find((p) => p.isSoulPalace)!;
    soul.isBodyPalace = true;
    for (const p of vm.palaces) if (p !== soul) p.isBodyPalace = false;
    const root = render(vm);
    expect((root.querySelector(`[data-palace-index="${soul.index}"] .changing`) as HTMLElement).textContent).toBe("Thân");
    const other = vm.palaces.find((p) => p !== soul)!;
    other.isBodyPalace = true;
    soul.isBodyPalace = false;
    const second = render(vm);
    expect(second.querySelector(`[data-palace-index="${soul.index}"] .changing`)).toBeNull();
    expect((second.querySelector(`[data-palace-index="${other.index}"] .changing`) as HTMLElement).textContent).toBe("Thân");
  });

  it("renders a palace without majorStars without throwing and without claiming Vô chính diệu", async () => {
    const vm = structuredClone(await canonicalViewModel());
    const target = vm.palaces.find((p) => !p.isSoulPalace)!;
    delete (target as Partial<typeof target>).majorStars;
    const root = render(vm);
    expect(root.querySelector(`[data-palace-index="${target.index}"]`)!.textContent).not.toContain("Vô chính diệu");
  });

  it("builds the compact layout: map, detail, tam phương tứ chính and a closed list of all palaces", async () => {
    const vm = await canonicalViewModel();
    const root = render(vm, { compact: true });
    const soul = vm.palaces.find((p) => p.isSoulPalace)!;
    expect(root.querySelectorAll(".minimap .palace-cell")).toHaveLength(12);
    const soulCell = root.querySelector(`.minimap [data-palace-index="${soul.index}"]`) as HTMLElement;
    expect(soulCell.textContent).toMatch(/^Mệnh/);
    const cluster = root.querySelector("section.tam-phuong") as HTMLElement;
    expect(cluster.querySelector("h2")!.textContent).toBe(`Tam phương tứ chính của ${soul.name.translated}`);
    const cards = Array.from(cluster.querySelectorAll("article")) as HTMLElement[];
    expect(cards).toHaveLength(3);
    expect(cards.filter((c) => c.textContent!.includes("Đối cung"))).toHaveLength(1);
    expect(cards.filter((c) => c.textContent!.includes("Tam hợp"))).toHaveLength(2);
    expect((root.querySelector("details.all-palaces") as HTMLDetailsElement).open).toBe(false);
    expect(root.querySelector("details.all-palaces summary")!.textContent).toBe("Xem cả 12 cung");
    // Selecting another cell updates the cluster heading.
    const other = vm.palaces.find((p) => p.index !== soul.index)!;
    (root.querySelector(`.minimap [data-palace-index="${other.index}"]`) as HTMLElement).click();
    expect(root.querySelector("section.tam-phuong h2")!.textContent).toBe(`Tam phương tứ chính của ${other.name.translated}`);
  });
  it("announces a selection through a persistent status region and quiets the rebuilt chart", async () => {
    const vm = await canonicalViewModel();
    const root = render(vm);
    const status = root.querySelector('[role="status"]') as HTMLElement;
    expect(status).not.toBeNull();
    const target = vm.palaces.find((p) => !p.isSoulPalace && p.index === 3)!;
    (root.querySelector(`[data-palace-index="${target.index}"]`) as HTMLElement).click();
    expect(root.querySelector('[role="status"]')).toBe(status);
    expect(status.textContent).toContain(`Cung đang chọn: ${target.name.translated}`);
    expect(status.textContent).toContain("Đối cung:");
    expect(root.querySelector(".palaces-body")!.getAttribute("aria-live")).toBe("off");
    const afterFirst = status.textContent;
    const another = vm.palaces.find((p) => p.index === 7)!;
    (root.querySelector(`[data-palace-index="${another.index}"]`) as HTMLElement).click();
    expect(status.textContent).not.toBe(afterFirst);
    expect(root.querySelectorAll('[role="status"]')).toHaveLength(1);
  });

  it("marks the Thân palace with text in the phone map instead of a frame", async () => {
    const vm = structuredClone(await canonicalViewModel());
    const body = vm.palaces.find((p) => p.isBodyPalace && !p.isSoulPalace && p.name.translated !== "Thân");
    if (!body) throw new Error("fixture has no separate Thân palace");
    const root = render(vm, { compact: true });
    expect(root.querySelector(`.minimap [data-palace-index="${body.index}"] .nm`)!.textContent).toContain("Thân");
  });
});

describe("renderZiwei lifetime and state", () => {
  function withMedia(vm: ZiweiViewModel, matches: boolean) {
    const dom = new JSDOM("<!doctype html><body></body>");
    const listeners = new Set<() => void>();
    let removed = 0;
    const mql = {
      matches,
      addEventListener: (_: string, fn: () => void) => { listeners.add(fn); },
      removeEventListener: (_: string, fn: () => void) => { removed += 1; listeners.delete(fn); },
    };
    (dom.window as unknown as { matchMedia: () => typeof mql }).matchMedia = () => mql;
    const node = renderZiwei(dom.window.document, vm);
    dom.window.document.body.appendChild(node);
    const flip = (next: boolean) => { mql.matches = next; [...listeners].forEach((fn) => fn()); };
    return { dom, node, flip, listeners, removedCount: () => removed };
  }

  it("repaints on a media change while connected and removes its listener once detached", async () => {
    const vm = await canonicalViewModel();
    const { node, flip, listeners, removedCount } = withMedia(vm, true);
    expect(node.querySelector(".minimap")).not.toBeNull();
    flip(false);
    expect(node.querySelector(".minimap")).toBeNull();
    expect(node.querySelector(".grid-cell")).not.toBeNull();
    expect(listeners.size).toBe(1);
    node.remove();
    flip(true);
    expect(removedCount()).toBe(1);
    expect(listeners.size).toBe(0);
    expect(node.querySelector(".minimap")).toBeNull();
  });

  it("keeps the focused cell and the open list entries across a repaint", async () => {
    const vm = await canonicalViewModel();
    const { dom, node, flip } = withMedia(vm, true);
    (node.querySelector("details.all-palaces") as HTMLDetailsElement).open = true;
    (node.querySelector("details.palace-entry") as HTMLDetailsElement).open = true;
    const openIndex = (node.querySelector("details.palace-entry") as HTMLElement).dataset.allIndex;
    const other = vm.palaces.find((p) => !p.isSoulPalace)!;
    (node.querySelector(`.minimap [data-palace-index="${other.index}"]`) as HTMLElement).click();
    expect((node.querySelector("details.all-palaces") as HTMLDetailsElement).open).toBe(true);
    expect((node.querySelector(`details.palace-entry[data-all-index="${openIndex}"]`) as HTMLDetailsElement).open).toBe(true);
    expect((dom.window.document.activeElement as HTMLElement).dataset.palaceIndex).toBe(String(other.index));
    flip(false);
    expect(node.contains(dom.window.document.activeElement)).toBe(true);
    expect((dom.window.document.activeElement as HTMLElement).dataset.palaceIndex).toBe(String(other.index));
  });

  it("hides the visible relation tag from screen readers while keeping the sr-only text", async () => {
    const root = render(await canonicalViewModel());
    const tags = Array.from(root.querySelectorAll(".rel-tag")) as HTMLElement[];
    expect(tags.length).toBeGreaterThan(0);
    tags.forEach((tag) => expect(tag.getAttribute("aria-hidden")).toBe("true"));
    expect(root.querySelectorAll(".palace-cell .sr-only").length).toBe(tags.length);
  });

  it("returns to exactly one selected, one opposite and two trine cells after soul, opposite, soul", async () => {
    const vm = await canonicalViewModel();
    const root = render(vm);
    const soul = vm.palaces.find((p) => p.isSoulPalace)!.index;
    const counts = () => ({
      sel: root.querySelectorAll(".palace-cell.sel").length,
      opp: root.querySelectorAll(".palace-cell.opp").length,
      tri: root.querySelectorAll(".palace-cell.tri").length,
      pressed: root.querySelectorAll('.palace-cell[aria-pressed="true"]').length,
    });
    const click = (index: number) => (root.querySelector(`[data-palace-index="${index}"]`) as HTMLElement).click();
    for (const index of [soul, palaceRelations(soul).opposite, soul]) {
      click(index);
      expect(counts()).toEqual({ sel: 1, opp: 1, tri: 2, pressed: 1 });
    }
  });

  it("chooses the phone layout when matchMedia is missing and the window is narrow", async () => {
    const vm = await canonicalViewModel();
    const dom = new JSDOM("<!doctype html><body></body>");
    Object.defineProperty(dom.window, "innerWidth", { value: 390, configurable: true });
    const node = renderZiwei(dom.window.document, vm);
    expect(node.querySelector(".minimap")).not.toBeNull();
    const wide = new JSDOM("<!doctype html><body></body>");
    Object.defineProperty(wide.window, "innerWidth", { value: 1280, configurable: true });
    expect(renderZiwei(wide.window.document, vm).querySelector(".minimap")).toBeNull();
  });
});
