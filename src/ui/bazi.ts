import type { BaziChartPresentation, ElementTag, PillarKey } from "../presentation/chart-presentation.js";
import type { BaziDisplayPillar, BaziViewModel } from "../presentation/bazi-view-model.js";
import { add, displayText, el } from "./dom.js";
import { ELEMENT_CLASS } from "./tokens.js";

const PILLARS: ReadonlyArray<{ key: PillarKey; label: string }> = [
  { key: "year", label: "Năm" },
  { key: "month", label: "Tháng" },
  { key: "day", label: "Ngày" },
  { key: "hour", label: "Giờ" },
];

function elementClass(tag: ElementTag | undefined): string {
  return tag && typeof tag.element === "string" && Object.hasOwn(ELEMENT_CLASS, tag.element)
    ? ELEMENT_CLASS[tag.element]
    : "";
}

/** A text run tinted by element; the element name is always printed so color is never the only carrier. */
function elementText(doc: Document, text: string, tag: ElementTag | undefined, cls = ""): HTMLElement {
  const known = elementClass(tag);
  const node = el(doc, "span", [cls, known].filter(Boolean).join(" "), text);
  if (known && tag) add(node, el(doc, "span", "el-name", ` ${displayText(tag.label)}`));
  return node;
}

function presentationOf(p: BaziChartPresentation | null, key: PillarKey): BaziChartPresentation["pillars"][PillarKey] | undefined {
  const pillars = p && p.pillars;
  return pillars && Object.hasOwn(pillars, key) ? pillars[key] : undefined;
}

function dataRow(doc: Document, table: HTMLElement, label: string, cell: (key: PillarKey) => HTMLElement): void {
  const tr = add(table, el(doc, "tr"));
  const th = add(tr, el(doc, "th", "", label));
  th.setAttribute("scope", "row");
  PILLARS.forEach(({ key }) => add(tr, cell(key)));
}

function pillarTable(doc: Document, vm: BaziViewModel, presentation: BaziChartPresentation | null): HTMLElement {
  const wrap = el(doc, "div", "table-scroll");
  wrap.setAttribute("role", "region");
  wrap.setAttribute("tabindex", "0");
  wrap.setAttribute("aria-label", "Bảng Tứ Trụ Bát Tự, có thể cuộn ngang");
  const table = add(wrap, el(doc, "table", "bazi-table"));
  add(table, el(doc, "caption", "sr-only", "Tứ Trụ Bát Tự: trụ Năm, Tháng, Ngày, Giờ từ trái sang phải"));
  const head = add(add(table, el(doc, "thead")), el(doc, "tr"));
  ["Trụ", ...PILLARS.map((p) => p.label)].forEach((h) => add(head, el(doc, "th", "", h))
    .setAttribute("scope", "col"));
  const body = add(table, el(doc, "tbody"));
  const pillar = (key: PillarKey): BaziDisplayPillar => vm.pillars[key];
  const voids = new Set(presentation && Array.isArray(presentation.voidPillars) ? presentation.voidPillars : []);

  dataRow(doc, body, "Thập Thần", (key) => {
    const td = el(doc, "td");
    add(td, el(doc, "span", "", key === "day" ? "Nhật Chủ" : displayText(pillar(key).tenGod)));
    return td;
  });
  dataRow(doc, body, "Can", (key) => {
    const td = el(doc, "td", "han");
    add(td, elementText(doc, displayText(pillar(key).stem), presentationOf(presentation, key)?.stem));
    return td;
  });
  dataRow(doc, body, "Chi", (key) => {
    const td = el(doc, "td", "han");
    add(td, elementText(doc, displayText(pillar(key).branch), presentationOf(presentation, key)?.branch));
    return td;
  });
  dataRow(doc, body, "Tàng Can", (key) => {
    const td = el(doc, "td");
    const hidden = pillar(key).hiddenStems || [];
    const tags = presentationOf(presentation, key)?.hiddenStems || [];
    if (!hidden.length) add(td, el(doc, "span", "hidden-stem", "—"));
    hidden.forEach((h, i) => {
      const line = add(td, el(doc, "div", "hidden-stem"));
      add(line, elementText(doc, displayText(h.stem), tags[i]));
      add(line, el(doc, "span", "ten-god", ` (${displayText(h.tenGod)})`));
    });
    return td;
  });
  dataRow(doc, body, "Nạp Âm", (key) => el(doc, "td", "", displayText(pillar(key).naYin)));
  dataRow(doc, body, "Không Vong (theo trụ ngày)", (key) => {
    if (!presentation) return el(doc, "td", "", "không có");
    return voids.has(key) ? el(doc, "td", "voidmark", "Không Vong") : el(doc, "td", "", "—");
  });
  return wrap;
}

function factsBlock(doc: Document, vm: BaziViewModel): HTMLElement {
  const facts = el(doc, "div", "grid facts");
  const begins = vm.lifeCycles && vm.lifeCycles.begins;
  [["Nhật Chủ", displayText(vm.dayMaster)], ["Tuần Không", displayText(vm.voidBranches)], ["Mốc Đại Vận", displayText(begins)]].forEach(([k, v]) => {
    const card = add(facts, el(doc, "div", "card"));
    add(card, el(doc, "div", "fact-label", k));
    add(card, el(doc, "div", "", v));
  });
  return facts;
}

function elementBars(doc: Document, vm: BaziViewModel): HTMLElement {
  const list = el(doc, "ul", "element-bars");
  const items = Array.isArray(vm.fiveElements) ? vm.fiveElements : [];
  const max = Math.max(1, ...items.map((e) => (Number.isFinite(e.count) ? e.count : 0)));
  items.forEach((e) => {
    const count = Number.isFinite(e.count) ? e.count : 0;
    const cls = Object.hasOwn(ELEMENT_CLASS, e.element) ? ELEMENT_CLASS[e.element] : "";
    const li = add(list, el(doc, "li", ["element-chip", cls].filter(Boolean).join(" ")));
    li.style.setProperty("--w", `${Math.round((count / max) * 100)}%`);
    add(li, el(doc, "span", "element-label", `${displayText(e.label)} ${count}`));
    add(li, el(doc, "span", "element-bar"));
  });
  return list;
}

function dayunStrip(doc: Document, vm: BaziViewModel): HTMLElement {
  const strip = el(doc, "div", "dayun-strip");
  const steps = (vm.lifeCycles && vm.lifeCycles.daYun) || [];
  steps.forEach((step) => {
    const chip = add(strip, el(doc, "div", "dayun-step" + (step.isCurrent ? " current" : "")));
    add(chip, el(doc, "div", "", displayText(step.ganZhi)));
    add(chip, el(doc, "div", "", `${step.startAge}-${step.endAge} tuổi`));
  });
  return strip;
}

export function renderBazi(doc: Document, vm: BaziViewModel, presentation: BaziChartPresentation | null): HTMLElement {
  const root = el(doc, "div", "bazi");
  const missing = PILLARS.find(({ key }) => !vm.pillars || !Object.hasOwn(vm.pillars, key) || !vm.pillars[key]);
  if (missing) {
    add(root, el(doc, "div", "empty", `Thiếu dữ liệu trụ ${missing.label}`));
    return root;
  }
  add(root, pillarTable(doc, vm, presentation));
  add(root, factsBlock(doc, vm));
  add(root, el(doc, "h2", "", "Ngũ Hành (Can + Tàng Can)"));
  add(root, elementBars(doc, vm));
  add(root, el(doc, "h2", "", "Đại Vận"));
  add(root, dayunStrip(doc, vm));
  return root;
}
