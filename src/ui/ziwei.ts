import type { ZiweiDisplayPalace, ZiweiDisplayStar, ZiweiViewModel } from "../presentation/ziwei-view-model.js";
import { add, displayText, el } from "./dom.js";
import { MUTAGEN_BADGES, PALACE_SEQUENCE } from "./tokens.js";

const VOID_SOURCES = ["旬空", "截路", "空亡"];

function mutagenBadge(doc: Document, mutagen: { source: string; translated: string }, text?: string, ariaDetail?: string): HTMLElement {
  const known = (MUTAGEN_BADGES as Record<string, (typeof MUTAGEN_BADGES)[keyof typeof MUTAGEN_BADGES] | undefined>)[mutagen.source];
  const label = displayText(mutagen);
  if (!known) return el(doc, "span", "mutagen", text ?? label);
  const badge = el(doc, "span", "mutagen", `${known.symbol} ${text ?? label}`);
  badge.dataset.mutagen = known.key;
  badge.setAttribute("aria-label", ariaDetail ? `Hóa ${known.label}: ${ariaDetail}` : `Hóa ${known.label}`);
  return badge;
}

function starRow(doc: Document, s: ZiweiDisplayStar): HTMLElement {
  const row = el(doc, "div", "star");
  add(row, el(doc, "span", "star-name", displayText(s.name, "Sao chưa rõ tên")));
  if (s.brightness && s.brightness.source) add(row, el(doc, "span", "star-brightness", displayText(s.brightness)));
  if (s.mutagen) add(row, mutagenBadge(doc, s.mutagen));
  return row;
}

function palaceCard(doc: Document, p: ZiweiDisplayPalace): HTMLElement {
  const c = el(doc, "article", "palace" + (p.isSoulPalace ? " soul" : "") + (p.isBodyPalace ? " body" : ""));
  c.dataset.palaceIndex = String(p.index);
  if (p.position) {
    c.style.setProperty("--row", String(p.position.row + 1));
    c.style.setProperty("--col", String(p.position.column + 1));
  }
  const top = add(c, el(doc, "div", "palace-title"));
  add(top, el(doc, "span", "", displayText(p.name)));
  add(top, el(doc, "span", "", `${displayText(p.heavenlyStem)} ${displayText(p.earthlyBranch)}`));
  const labels: string[] = [];
  if (p.isSoulPalace) labels.push("Mệnh");
  if (p.isBodyPalace) labels.push("Thân");
  if (labels.length) add(c, el(doc, "div", "changing", labels.join(" · ")));
  const adjective = p.adjectiveStars || [];
  const voidLabels = adjective.filter((s) => VOID_SOURCES.includes(s.name?.source ?? "")).map((s) => displayText(s.name));
  if (voidLabels.length) add(c, el(doc, "div", "voidmark", voidLabels.join(" · ")));
  const stars = add(c, el(doc, "div", "stars"));
  const listed = [...(p.majorStars || []), ...(p.minorStars || [])];
  if (listed.length) listed.forEach((s) => add(stars, starRow(doc, s)));
  else stars.textContent = "Không có dữ liệu sao";
  const plain = adjective.filter((s) => !VOID_SOURCES.includes(s.name?.source ?? "")).map((s) => displayText(s.name, "Sao chưa rõ tên"));
  if (plain.length) add(c, el(doc, "div", "adjective-stars", plain.join(", ")));
  const range = p.decadal && p.decadal.ageRange;
  if (range || p.changsheng12) {
    const foot = add(c, el(doc, "div", "decade"));
    add(foot, el(doc, "span", "", range ? `ĐV ${range[0]}–${range[1]}` : ""));
    add(foot, el(doc, "span", "", p.changsheng12 ? displayText(p.changsheng12) : ""));
  }
  if (p.tieuHan && p.tieuHan.length) {
    const th = add(c, el(doc, "div", "tieuhan"));
    add(th, el(doc, "span", "tieuhan-label", "Tiểu Hạn"));
    add(th, el(doc, "span", "tieuhan-ages", p.tieuHan.join(" ")));
  }
  return c;
}

function centerPanel(doc: Document, vm: ZiweiViewModel): HTMLElement {
  const identity: Partial<ZiweiViewModel["identity"]> = vm.identity ?? {};
  const c = el(doc, "article", "palace center");
  c.dataset.panel = "center";
  c.style.setProperty("--row", "2 / span 2");
  c.style.setProperty("--col", "2 / span 2");
  const subject = vm.subject && vm.subject.label;
  if (subject) add(c, el(doc, "h2", "", subject));
  // Legacy payloads lack lunarVi: show only the solar date, never the Han `lunar` string.
  const dateLine = [vm.dates && vm.dates.solar, vm.dates && typeof vm.dates.lunarVi === "string" ? vm.dates.lunarVi : ""].filter(Boolean).join(" · ");
  if (dateLine) add(c, el(doc, "div", "sub", dateLine));
  const rows: Array<[string, string | undefined]> = [
    ["Cục", identity.fiveElementsClass],
    ["Mệnh chủ", identity.soulMainStar],
    ["Thân chủ", identity.bodyMainStar],
    ["Nạp Âm", identity.mingNaYin],
  ];
  rows.forEach(([k, v]) => {
    const row = add(c, el(doc, "div", "center-row"));
    add(row, el(doc, "span", "center-label", k));
    add(row, el(doc, "span", "", displayText(v, "—")));
  });
  return c;
}

function orderRank(p: ZiweiDisplayPalace): number {
  const i = PALACE_SEQUENCE.indexOf(p.name?.source ?? "");
  return i === -1 ? PALACE_SEQUENCE.length + p.index : i;
}

export function renderZiwei(doc: Document, vm: ZiweiViewModel): HTMLElement {
  const wrap = el(doc, "div", "palaces-wrap");
  const grid = add(wrap, el(doc, "div", "grid palaces"));
  add(grid, centerPanel(doc, vm));
  // Skip malformed (non-object) palace entries instead of throwing on them.
  const palaces = (Array.isArray(vm.palaces) ? vm.palaces : []).filter((p) => p !== null && typeof p === "object");
  palaces.sort((a, b) => orderRank(a) - orderRank(b)).forEach((p) => add(grid, palaceCard(doc, p)));
  // Payloads created before starName/palaceName existed cannot be labelled; skip those items.
  const yearly = (vm.yearlyMutagens || []).filter((m) => m && (m.starName as unknown) !== undefined && (m.starName as unknown) !== null && (m.starName as unknown) !== "");
  if (yearly.length) {
    const strip = add(wrap, el(doc, "div", "birth-mutagens"));
    strip.setAttribute("role", "group");
    strip.setAttribute("aria-label", "Tứ Hóa năm sinh");
    add(strip, el(doc, "span", "birth-mutagens-label", "Tứ Hóa năm sinh"));
    yearly.forEach((m) => {
      add(strip, mutagenBadge(doc, m.mutagen, `${displayText(m.mutagen)}: ${displayText(m.starName)} (${displayText(m.palaceName)})`, `${displayText(m.starName)} (${displayText(m.palaceName)})`));
    });
  }
  return wrap;
}
