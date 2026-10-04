import { add, disp, el, nameSource, val, type Json } from "./dom.js";

const VOID_SOURCES = ["旬空", "截路", "空亡"];

function palaceCard(doc: Document, p: Json): HTMLElement {
  const c = el(doc, "article", "palace" + (p.isSoulPalace ? " soul" : "") + (p.isBodyPalace ? " body" : ""));
  c.dataset.palaceIndex = String(p.index);
  if (p.position) {
    c.style.gridRow = String(p.position.row + 1);
    c.style.gridColumn = String(p.position.column + 1);
  }
  const top = add(c, el(doc, "div", "palace-title"));
  add(top, el(doc, "span", "", disp(p.name)));
  add(top, el(doc, "span", "", val(p.heavenlyStem) + " " + val(p.earthlyBranch)));
  const labels: string[] = [];
  if (p.isSoulPalace) labels.push("Mệnh");
  if (p.isBodyPalace) labels.push("Thân");
  if (labels.length) add(c, el(doc, "div", "changing", labels.join(" · ")));
  const voidLabels = (p.adjectiveStars || []).filter((s: Json) => VOID_SOURCES.includes(nameSource(s.name))).map((s: Json) => disp(s.name));
  if (voidLabels.length) add(c, el(doc, "div", "voidmark", voidLabels.join(" · ")));
  const stars = [...(p.majorStars || []), ...(p.minorStars || [])].map((s: Json) => disp(s.name) + (s.mutagen ? " · " + disp(s.mutagen) : "")).join(", ");
  add(c, el(doc, "div", "stars", stars || "Không có dữ liệu sao"));
  const range = p.decadal && (p.decadal.ageRange || p.decadal.range);
  if (range || p.changsheng12) {
    const foot = add(c, el(doc, "div", "decade"));
    add(foot, el(doc, "span", "", range ? "ĐV " + range[0] + "–" + range[1] : ""));
    add(foot, el(doc, "span", "", p.changsheng12 ? disp(p.changsheng12) : ""));
  }
  return c;
}

function centerPanel(doc: Document, vm: Json): HTMLElement {
  const identity = vm.identity || {};
  const c = el(doc, "article", "palace center");
  c.dataset.panel = "center";
  c.style.gridRow = "2 / span 2";
  c.style.gridColumn = "2 / span 2";
  const subject = (vm.subject && vm.subject.label) || "";
  if (subject) add(c, el(doc, "h2", "", subject));
  const dates = vm.dates || {};
  const dateLine = [dates.solar, dates.lunar].filter(Boolean).join(" · ");
  if (dateLine) add(c, el(doc, "div", "sub", dateLine));
  [["Cục", identity.fiveElementsClass], ["Mệnh chủ", identity.soulMainStar], ["Thân chủ", identity.bodyMainStar], ["Nạp Âm", identity.mingNaYin]].forEach(([k, v]) => {
    const row = add(c, el(doc, "div", "center-row"));
    add(row, el(doc, "span", "center-label", k));
    add(row, el(doc, "span", "", val(v)));
  });
  return c;
}

export function renderZiwei(doc: Document, root: HTMLElement, badge: HTMLElement, data: Json, title: (name: string, sub?: string) => void): void {
  badge.textContent = "Tử Vi";
  const vm = data.viewModel || data.rawProfile || {};
  const input = vm.input || {};
  title("Lá số Tử Vi", (vm.subject && vm.subject.label) || input.subjectName || [input.localDate, input.place].filter(Boolean).join(" · "));
  const palaces = vm.palaces || [];
  if (!palaces.length) {
    add(root, el(doc, "div", "empty", "Chưa có dữ liệu 12 cung."));
    return;
  }
  const wrap = add(root, el(doc, "div", "palaces-wrap"));
  const grid = add(wrap, el(doc, "div", "grid palaces"));
  palaces.forEach((p: Json) => add(grid, palaceCard(doc, p)));
  add(grid, centerPanel(doc, vm));
}
