import type { LiuyaoChartPresentation } from "../presentation/chart-presentation.js";
import type { LiuyaoViewModel } from "../presentation/liuyao-view-model.js";
import { add, displayText, el, labelRegionByCaption, type Json } from "./dom.js";

const PRIMARY_COLUMNS = ["Lục Thú", "Phục Thần", "Vạch Hào", "Nạp Giáp", "Ngũ Hành", "Lục Thân", "Trạng thái"];
const LEGACY_COLUMNS = PRIMARY_COLUMNS.filter((c) => c !== "Phục Thần");
const CHANGED_COLUMNS = ["Vạch Hào", "Nạp Giáp", "Ngũ Hành", "Lục Thân"];
const NONE = "—";

const isRec = (v: unknown): v is Json => v !== null && typeof v === "object" && !Array.isArray(v);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const text = (v: unknown, fallback = NONE): string => displayText(v, fallback);

function pairText(stem: unknown, branch: unknown): string {
  return `${text(stem)} ${text(branch)}`;
}

function lineDescription(line: Json): string {
  return "Hào " + text(line.position, "?") + ", " + (line.polarity === "yang" ? "dương" : "âm") + ", " + (line.changing ? "động" : "tĩnh") + (line.isShi ? ", hào Thế" : line.isYing ? ", hào Ứng" : "") + ".";
}

function hexLineVisual(doc: Document, polarity: unknown, changing: boolean): HTMLElement {
  const cls = polarity === "yang" ? "yang" : "yin";
  const bar = el(doc, "div", "hao-line " + cls + (changing ? " changing" : ""));
  const yao = add(bar, el(doc, "div", "yao"));
  add(yao, el(doc, "i", "seg"));
  if (cls === "yin") add(yao, el(doc, "i", "seg"));
  return bar;
}

function vachHaoCell(doc: Document, line: Json): HTMLElement {
  const td = el(doc, "td", "hao-cell");
  const bar = add(td, hexLineVisual(doc, line.polarity, line.changing === true));
  if (line.changing === true) {
    const dong = add(bar, el(doc, "span", "dong-marker", line.polarity === "yang" ? "○" : "×"));
    dong.setAttribute("aria-hidden", "true");
  }
  if (line.isShi) add(bar, el(doc, "span", "shi-marker", "Thế"));
  else if (line.isYing) add(bar, el(doc, "span", "ying-marker", "Ứng"));
  return td;
}

function tableShell(doc: Document, className: string, label: string, columns: string[]): { wrap: HTMLElement; body: HTMLElement } {
  const wrap = el(doc, "div", "table-scroll");
  wrap.setAttribute("role", "region");
  wrap.setAttribute("tabindex", "0");
  const table = add(wrap, el(doc, "table", className));
  labelRegionByCaption(wrap, add(table, el(doc, "caption", "sr-only", label + ", có thể cuộn ngang")));
  const headRow = add(add(table, el(doc, "thead")), el(doc, "tr"));
  columns.forEach((c) => add(headRow, el(doc, "th", "", c)).setAttribute("scope", "col"));
  return { wrap, body: add(table, el(doc, "tbody")) };
}

function hiddenFor(presentation: LiuyaoChartPresentation, position: unknown): Json | undefined {
  return arr(presentation.hiddenByLine).find((h) => isRec(h) && h.position === position) as Json | undefined;
}

function changedFor(presentation: LiuyaoChartPresentation, position: unknown): Json | undefined {
  return arr(presentation.changedLines).find((c) => isRec(c) && c.position === position) as Json | undefined;
}

function lineRow(doc: Document, line: Json, presentation: LiuyaoChartPresentation | null): HTMLElement {
  const row = el(doc, "tr");
  const naJia = isRec(line.naJia) ? line.naJia : {};
  const liuShou = el(doc, "td", "", text(line.liuShou));
  liuShou.prepend(el(doc, "span", "sr-only", lineDescription(line) + " "));
  add(row, liuShou);
  if (presentation) {
    const hidden = hiddenFor(presentation, line.position);
    add(row, el(doc, "td", "", hidden ? `${text(hidden.liuQin)} ${pairText(hidden.stem, hidden.branch)}` : NONE));
  }
  add(row, vachHaoCell(doc, line));
  add(row, el(doc, "td", "", pairText(naJia.stem, naJia.branch)));
  add(row, el(doc, "td", "", text(naJia.fiveElement)));
  add(row, el(doc, "td", "", text(line.liuQin)));
  add(row, el(doc, "td", "", line.changing ? "Động" : "Tĩnh"));
  return row;
}

function primaryTable(doc: Document, lines: Json[], presentation: LiuyaoChartPresentation | null): HTMLElement {
  const { wrap, body } = tableShell(doc, "hex-table", "Quẻ chính, các hào từ hào 6 xuống hào 1", presentation ? PRIMARY_COLUMNS : LEGACY_COLUMNS);
  lines.slice().reverse().forEach((line) => add(body, lineRow(doc, line, presentation)));
  return wrap;
}

function changedBox(doc: Document, vm: Json): HTMLElement {
  const box = el(doc, "div", "changed-box");
  add(box, el(doc, "h2", "", "Quẻ biến: #" + text(vm.changed.kingWenNumber, "?") + " " + text(vm.changed.nameHanViet)));
  return box;
}

/** Changed hexagram: only moving lines carry their own Nạp Giáp / Lục Thân; resting lines are never filled from the primary. */
function changedTable(doc: Document, vm: Json, lines: Json[], presentation: LiuyaoChartPresentation): HTMLElement {
  const box = changedBox(doc, vm);
  const label = "Quẻ biến: #" + text(vm.changed.kingWenNumber, "?") + " " + text(vm.changed.nameHanViet);
  const { wrap, body } = tableShell(doc, "hex-table changed", label, CHANGED_COLUMNS);
  add(box, wrap);
  lines.slice().reverse().forEach((line) => {
    const moving = line.changing === true;
    // Ruling 2: only a moving primary line may carry changed-line facts, even if a stale _meta lists more.
    const moved = moving ? changedFor(presentation, line.position) : undefined;
    const row = add(body, el(doc, "tr"));
    const polarity = moving ? (line.polarity === "yang" ? "yin" : "yang") : line.polarity;
    const vach = add(row, el(doc, "td", "hao-cell"));
    add(vach, hexLineVisual(doc, polarity, false));
    add(vach, el(doc, "span", "sr-only", "Hào " + text(line.position, "?") + " " + (polarity === "yang" ? "dương" : "âm") + (moving ? ", đã đổi" : ", không đổi")));
    if (moved && isRec(moved.naJia)) {
      add(row, el(doc, "td", "", pairText(moved.naJia.stem, moved.naJia.branch)));
      add(row, el(doc, "td", "", text(moved.naJia.fiveElement)));
      add(row, el(doc, "td", "", text(moved.liuQin)));
    } else {
      [0, 1, 2].forEach(() => add(row, el(doc, "td", "", NONE)));
    }
  });
  add(box, el(doc, "p", "sub changed-note", "Chỉ hào động mới có Nạp Giáp và Lục Thân ở quẻ biến; hào tĩnh để “—”."));
  return box;
}

/** Fallback shape-only view of the changed hexagram when no presentation data is available. */
function changedHexShape(doc: Document, lines: Json[]): HTMLElement {
  const wrap = el(doc, "div", "changed-hex");
  lines.slice().reverse().forEach((line) => {
    const polarity = line.changing ? (line.polarity === "yin" ? "yang" : "yin") : line.polarity;
    const bar = add(wrap, hexLineVisual(doc, polarity, false));
    add(bar, el(doc, "span", "sr-only", "Hào " + text(line.position, "?") + " " + (polarity === "yang" ? "dương" : "âm")));
  });
  return wrap;
}

function castingHeader(doc: Document, header: Json): HTMLElement {
  const box = el(doc, "dl", "casting-header");
  const voids = arr(header.voidBranches).map((b) => text(b)).join(", ");
  [["Năm", header.year], ["Nguyệt", header.month], ["Nhật", header.day], ["Giờ", header.hour], ["Tuần Không", voids || null]].forEach(([k, v]) => {
    if (v === undefined || v === null || v === "") return;
    const item = add(box, el(doc, "div", "casting-item"));
    add(item, el(doc, "dt", "fact-label", k as string));
    add(item, el(doc, "dd", "", text(v)));
  });
  return box;
}

export function renderLiuyao(doc: Document, vm: LiuyaoViewModel, presentation: LiuyaoChartPresentation | null): HTMLElement {
  const root = el(doc, "div", "liuyao");
  const data: Json = isRec(vm) ? vm : {};
  const pres = isRec(presentation) ? presentation : null;
  if (isRec(data.palace)) add(root, el(doc, "p", "sub", "Cung: " + text(data.palace.trigramName) + " (" + text(data.palace.element) + ")"));
  const summary = text(data.castingSummary, "");
  if (summary) add(root, el(doc, "p", "sub", summary));
  if (pres && isRec(pres.header)) add(root, castingHeader(doc, pres.header));

  const lines = arr(data.lines).filter(isRec) as Json[];
  if (lines.length !== 6) {
    add(root, el(doc, "div", "empty", `Thiếu dữ liệu hào: cần đủ 6 hào, hiện có ${lines.length}.`));
    return root;
  }

  const tables = add(root, el(doc, "div", "hex-tables"));
  add(tables, primaryTable(doc, lines, pres));
  if (isRec(data.changed)) {
    if (pres) add(tables, changedTable(doc, data, lines, pres));
    else add(add(tables, changedBox(doc, data)), changedHexShape(doc, lines));
  }
  if (!pres) {
    const hidden = arr(data.hiddenSpirits).filter(isRec) as Json[];
    if (hidden.length) {
      const hs = add(root, el(doc, "p", "sub", "Phục Thần: "));
      hidden.forEach((h) => add(hs, el(doc, "span", "", text(h.liuQin) + " (" + pairText(h.stem, h.branch) + ") ")));
    }
  }
  return root;
}
