import { add, disp, el, type Json } from "./dom.js";

const HEX_COLUMNS = ["Lục Thú", "Vạch Hào", "Nạp Giáp", "Ngũ Hành", "Lục Thân", "Trạng thái"];

function lineDescription(line: Json): string {
  return "Hào " + line.position + ", " + (line.polarity === "yang" ? "dương" : "âm") + ", " + (line.changing ? "động" : "tĩnh") + (line.isShi ? ", hào Thế" : line.isYing ? ", hào Ứng" : "") + ".";
}

function hexLineVisual(doc: Document, line: Json): HTMLElement {
  const bar = el(doc, "div", "hao-line " + line.polarity + (line.changing ? " changing" : ""));
  const yao = add(bar, el(doc, "div", "yao"));
  add(yao, el(doc, "i", "seg"));
  if (line.polarity === "yin") add(yao, el(doc, "i", "seg"));
  return bar;
}

function vachHaoCell(doc: Document, line: Json): HTMLElement {
  const td = el(doc, "td", "hao-cell");
  const bar = add(td, hexLineVisual(doc, line));
  const marker = el(doc, "span", "", line.isShi ? "Thế" : line.isYing ? "Ứng" : "");
  if (line.isShi) marker.className = "shi-marker";
  else if (line.isYing) marker.className = "ying-marker";
  if (line.isShi || line.isYing) bar.appendChild(marker);
  return td;
}

function lineRow(doc: Document, line: Json): HTMLElement {
  const row = el(doc, "tr");
  const liuShouTd = el(doc, "td", "", line.liuShou || "—");
  liuShouTd.prepend(el(doc, "span", "sr-only", lineDescription(line) + " "));
  add(row, liuShouTd);
  add(row, vachHaoCell(doc, line));
  add(row, el(doc, "td", "", disp(line.naJia.stem) + " " + disp(line.naJia.branch)));
  add(row, el(doc, "td", "", disp(line.naJia.fiveElement)));
  add(row, el(doc, "td", "", line.liuQin));
  add(row, el(doc, "td", "", line.changing ? "Động" : "Tĩnh"));
  return row;
}

function hexTable(doc: Document, vm: Json): HTMLElement {
  const table = el(doc, "table", "hex-table");
  const headRow = add(add(table, el(doc, "thead")), el(doc, "tr"));
  HEX_COLUMNS.forEach((label) => {
    const th = add(headRow, el(doc, "th", "", label)) as HTMLTableCellElement;
    th.scope = "col";
  });
  const body = add(table, el(doc, "tbody"));
  vm.lines.slice().reverse().forEach((line: Json) => add(body, lineRow(doc, line)));
  return table;
}

function changedHexShape(doc: Document, vm: Json): HTMLElement {
  const wrap = el(doc, "div", "changed-hex");
  const lines = (vm.lines || []).map((x: Json) => ({ ...x, polarity: x.changing ? (x.polarity === "yin" ? "yang" : "yin") : x.polarity, changing: false }));
  lines.slice().reverse().forEach((line: Json) => {
    const bar = add(wrap, hexLineVisual(doc, line));
    add(bar, el(doc, "span", "sr-only", "Hào " + line.position + " " + (line.polarity === "yang" ? "dương" : "âm")));
  });
  return wrap;
}

export function renderLiuyao(doc: Document, root: HTMLElement, badge: HTMLElement, data: Json, title: (name: string, sub?: string) => void): void {
  badge.textContent = "Lục Hào";
  const vm = data.viewModel || data.rawProfile || {};
  title("Quẻ Lục Hào #" + vm.primary.kingWenNumber + " " + vm.primary.nameHanViet + (vm.changed ? " → #" + vm.changed.kingWenNumber + " " + vm.changed.nameHanViet : ""), vm.question);
  add(root, el(doc, "p", "sub", "Cung: " + disp(vm.palace.trigramName) + " (" + disp(vm.palace.element) + ")"));
  if (vm.castingSummary) add(root, el(doc, "p", "sub", vm.castingSummary));
  add(root, hexTable(doc, vm));
  if (vm.changed) {
    add(root, el(doc, "h2", "", "Quẻ biến: #" + vm.changed.kingWenNumber + " " + vm.changed.nameHanViet));
    add(root, changedHexShape(doc, vm));
  }
  if (vm.hiddenSpirits && vm.hiddenSpirits.length) {
    const hs = add(root, el(doc, "p", "sub", "Phục Thần: "));
    vm.hiddenSpirits.forEach((h: Json) => add(hs, el(doc, "span", "", h.liuQin + " (" + disp(h.stem) + " " + disp(h.branch) + ") ")));
  }
}
