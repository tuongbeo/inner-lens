import { add, disp, el, val, type Json } from "./dom.js";

function pillarColumn(doc: Document, label: string, pillar: Json): HTMLElement {
  const col = el(doc, "div", "pillar-col");
  add(col, el(doc, "h2", "", label));
  add(col, el(doc, "span", "han", disp(pillar.stem) + " " + disp(pillar.branch)));
  add(col, el(doc, "div", "hidden-stem", (pillar.hiddenStems || []).map((h: Json) => disp(h.stem) + " (" + disp(h.tenGod) + ")").join(", ") || "—"));
  add(col, el(doc, "div", "", disp(pillar.tenGod)));
  add(col, el(doc, "div", "hidden-stem", disp(pillar.naYin)));
  return col;
}

export function renderBazi(doc: Document, root: HTMLElement, badge: HTMLElement, data: Json, title: (name: string, sub?: string) => void): void {
  badge.textContent = "Bát Tự";
  const vm = data.viewModel || data.rawProfile || {};
  title("Lá số Bát Tự", vm.subject.label);
  const grid = add(root, el(doc, "div", "grid pillar-table"));
  [["Năm", vm.pillars.year], ["Tháng", vm.pillars.month], ["Ngày", vm.pillars.day], ["Giờ", vm.pillars.hour]].forEach(([k, p]) => add(grid, pillarColumn(doc, k, p)));
  const facts = add(root, el(doc, "div", "grid facts"));
  [["Nhật Chủ", disp(vm.dayMaster)], ["Tuần Không", disp(vm.voidBranches)], ["Mốc Đại Vận", val(vm.lifeCycles.begins)]].forEach(([k, v]) => {
    const card = add(facts, el(doc, "div", "card"));
    add(card, el(doc, "div", "fact-label", k));
    add(card, el(doc, "div", "", v));
  });
  add(root, el(doc, "h2", "", "Ngũ Hành (Can + Tàng Can)"));
  const elements = add(root, el(doc, "div", "elements-row"));
  (vm.fiveElements || []).forEach((e: Json) => add(elements, el(doc, "span", "element-chip", e.label + " " + val(e.count, "0"))));
  add(root, el(doc, "h2", "", "Đại Vận"));
  const strip = add(root, el(doc, "div", "dayun-strip"));
  vm.lifeCycles.daYun.forEach((step: Json) => {
    const chip = add(strip, el(doc, "div", "dayun-step" + (step.isCurrent ? " current" : "")));
    add(chip, el(doc, "div", "", disp(step.ganZhi)));
    add(chip, el(doc, "div", "", step.startAge + "-" + step.endAge + " tuổi"));
  });
}
