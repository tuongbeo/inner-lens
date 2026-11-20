import type { BaziChartPresentation, ElementTag, PillarKey } from "../presentation/chart-presentation.js";
import type { BaziDisplayPillar, BaziViewModel } from "../presentation/bazi-view-model.js";
import { add, displayText, el, hasOwn } from "./dom.js";
import { ELEMENT_CLASS } from "./tokens.js";

const PILLARS: ReadonlyArray<{ key: PillarKey; label: string }> = [
  { key: "year", label: "Năm" },
  { key: "month", label: "Tháng" },
  { key: "day", label: "Ngày" },
  { key: "hour", label: "Giờ" },
];

function elementClass(tag: ElementTag | undefined): string {
  return tag && typeof tag.element === "string" && hasOwn(ELEMENT_CLASS, tag.element)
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
  return pillars && hasOwn(pillars, key) ? pillars[key] : undefined;
}

function dataRow(doc: Document, table: HTMLElement, label: string, cell: (key: PillarKey) => HTMLElement): void {
  const tr = add(table, el(doc, "tr"));
  const th = add(tr, el(doc, "th", "", label));
  th.setAttribute("scope", "row");
  PILLARS.forEach(({ key }) => {
    const td = add(tr, cell(key));
    if (key === "day") td.classList.add("dm");
  });
}

function pillarTable(doc: Document, vm: BaziViewModel, presentation: BaziChartPresentation | null): HTMLElement {
  const table = el(doc, "table", "bazi-table");
  add(table, el(doc, "caption", "sr-only", "Tứ Trụ Bát Tự: trụ Năm, Tháng, Ngày, Giờ từ trái sang phải; cột Ngày là Nhật Chủ"));
  const head = add(add(table, el(doc, "thead")), el(doc, "tr"));
  add(head, el(doc, "th", "", "Trụ")).setAttribute("scope", "col");
  PILLARS.forEach(({ key, label }) => {
    const th = add(head, el(doc, "th", key === "day" ? "dm" : "", label));
    th.setAttribute("scope", "col");
    if (key === "day") add(th, el(doc, "span", "dm-tag", "Nhật Chủ"));
  });
  const body = add(table, el(doc, "tbody"));
  const pillar = (key: PillarKey): BaziDisplayPillar => vm.pillars[key];
  const voids = new Set(presentation && Array.isArray(presentation.voidPillars) ? presentation.voidPillars : []);

  dataRow(doc, body, "Thập Thần", (key) => {
    const td = el(doc, "td");
    add(td, key === "day" ? el(doc, "span", "tg me", "Nhật Chủ") : el(doc, "span", "tg", displayText(pillar(key).tenGod)));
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
    // Không Vong is printed only where it applies, never as an empty row of placeholders.
    if (voids.has(key)) add(td, el(doc, "span", "voidmark", "Không Vong"));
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
      add(line, el(doc, "span", "ten-god", displayText(h.tenGod)));
    });
    return td;
  });
  dataRow(doc, body, "Nạp Âm", (key) => el(doc, "td", "", displayText(pillar(key).naYin)));
  return table;
}

function chipsRow(doc: Document, vm: BaziViewModel, presentation: BaziChartPresentation | null): HTMLElement {
  const row = el(doc, "div", "chips");
  const begins = vm.lifeCycles && vm.lifeCycles.begins;
  const dayStem = presentationOf(presentation, "day")?.stem;
  const chip = (label: string, value: HTMLElement | string): void => {
    const c = add(row, el(doc, "span", "chip"));
    add(c, el(doc, "span", "chip-label", `${label} `));
    add(c, typeof value === "string" ? el(doc, "b", "", value) : value);
  };
  const dayMaster = el(doc, "b", "");
  add(dayMaster, elementText(doc, displayText(vm.dayMaster), dayStem, "chip-value"));
  chip("Nhật Chủ", dayMaster);
  chip("Tuần Không", displayText(vm.voidBranches));
  chip("Mốc Đại Vận", displayText(begins));
  return row;
}

function elementBar(doc: Document, vm: BaziViewModel): HTMLElement {
  const box = el(doc, "div", "element-box");
  const items = Array.isArray(vm.fiveElements) ? vm.fiveElements : [];
  const counts = items.map((e) => (Number.isFinite(e.count) ? e.count : 0));
  const total = counts.reduce((a, b) => a + b, 0);
  const bar = add(box, el(doc, "div", "element-bar"));
  bar.setAttribute("role", "img");
  bar.setAttribute("aria-label", `Phân bố Ngũ Hành: ${items.map((e, i) => `${displayText(e.label)} ${counts[i]}`).join(", ")}`);
  items.forEach((e, i) => {
    if (counts[i] <= 0 || total <= 0) return;
    const seg = add(bar, el(doc, "i", hasOwn(ELEMENT_CLASS, e.element) ? `seg ${ELEMENT_CLASS[e.element]}` : "seg"));
    seg.style.setProperty("--w", `${(counts[i] / total) * 100}%`);
  });
  const legend = add(box, el(doc, "div", "element-legend"));
  items.forEach((e, i) => {
    const cls = hasOwn(ELEMENT_CLASS, e.element) ? ELEMENT_CLASS[e.element] : "";
    add(legend, el(doc, "span", ["element-chip", cls].filter(Boolean).join(" "), `${displayText(e.label)} ${counts[i]}`));
  });
  return box;
}

function dayunStrip(doc: Document, vm: BaziViewModel): HTMLElement {
  const box = el(doc, "div", "dayun");
  const strip = add(box, el(doc, "div", "dayun-strip"));
  // It scrolls horizontally on phones, so it must be reachable and named for keyboard and screen-reader users.
  strip.setAttribute("tabindex", "0");
  strip.setAttribute("role", "region");
  strip.setAttribute("aria-label", "Đại Vận");
  const steps = (vm.lifeCycles && vm.lifeCycles.daYun) || [];
  steps.forEach((step) => {
    const chip = add(strip, el(doc, "div", "dayun-step" + (step.isCurrent ? " current" : "")));
    if (step.isCurrent) chip.setAttribute("aria-current", "step");
    add(chip, el(doc, "div", "", displayText(step.ganZhi)));
    add(chip, el(doc, "div", "", `${step.startAge}-${step.endAge} tuổi`));
  });
  add(box, el(doc, "p", "dayun-hint", "Kéo ngang để xem thêm"));
  return box;
}

export function renderBazi(doc: Document, vm: BaziViewModel, presentation: BaziChartPresentation | null): HTMLElement {
  const root = el(doc, "div", "bazi");
  const missing = PILLARS.find(({ key }) => !vm.pillars || !hasOwn(vm.pillars, key) || !vm.pillars[key]);
  if (missing) {
    add(root, el(doc, "div", "empty", `Thiếu dữ liệu trụ ${missing.label}`));
    return root;
  }
  add(root, chipsRow(doc, vm, presentation));
  add(root, pillarTable(doc, vm, presentation));
  add(root, el(doc, "h2", "", "Ngũ Hành (Can + Tàng Can)"));
  add(root, elementBar(doc, vm));
  add(root, el(doc, "h2", "", "Đại Vận"));
  add(root, dayunStrip(doc, vm));
  return root;
}
