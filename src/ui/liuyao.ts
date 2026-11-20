import type { LiuyaoChartPresentation } from "../presentation/chart-presentation.js";
import type { LiuyaoViewModel } from "../presentation/liuyao-view-model.js";
import { add, displayText, el, type Json } from "./dom.js";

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

/** Whole-hexagram figure, top line first. The changed figure flips only the moving lines. */
function hexFigure(doc: Document, lines: Json[], changedFigure: boolean): HTMLElement {
  const fig = el(doc, "span", "hexfig");
  lines.slice().reverse().forEach((line) => {
    const moving = line.changing === true;
    const polarity = changedFigure && moving ? (line.polarity === "yang" ? "yin" : "yang") : line.polarity;
    const row = add(fig, el(doc, "span", "hexfig-line " + (polarity === "yang" ? "yang" : "yin") + (!changedFigure && moving ? " mv" : "")));
    add(row, el(doc, "i", ""));
    if (polarity !== "yang") add(row, el(doc, "i", ""));
  });
  return fig;
}

function hexUnit(doc: Document, hex: Json, label: string, lines: Json[] | null, changedFigure: boolean): HTMLElement {
  const unit = el(doc, "div", "hx");
  if (lines) add(unit, hexFigure(doc, lines, changedFigure));
  const body = add(unit, el(doc, "div", "hx-text"));
  const heading = [typeof hex.kingWenNumber === "number" || typeof hex.kingWenNumber === "string" ? `#${hex.kingWenNumber}` : "", text(hex.nameHanViet, "")].filter(Boolean).join(" ");
  add(body, el(doc, "b", "", heading || NONE));
  add(body, el(doc, "span", "hx-sub", label));
  return unit;
}

function hexHeader(doc: Document, data: Json, lines: Json[]): HTMLElement | null {
  const primary = isRec(data.primary) ? data.primary : null;
  const changed = isRec(data.changed) ? data.changed : null;
  if (!primary && !changed) return null;
  const figures = lines.length === 6 ? lines : null;
  const box = el(doc, "div", "hexes");
  if (primary) {
    const palace = isRec(data.palace) ? ` · Cung ${text(data.palace.trigramName)} (${text(data.palace.element)})` : "";
    add(box, hexUnit(doc, primary, "Quẻ chủ" + palace, figures, false));
  }
  if (primary && changed) add(box, el(doc, "span", "arrow", "→")).setAttribute("aria-hidden", "true");
  if (changed) add(box, hexUnit(doc, changed, "Quẻ biến", figures, true));
  return box;
}

const CAST_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/;

/** GMT offset label for a local time in an IANA zone, e.g. "GMT+7"; empty when it cannot be derived. */
function gmtOffsetLabel(timezone: string, localDateTime: string): string {
  try {
    const instant = new Date(`${localDateTime}Z`);
    if (Number.isNaN(instant.getTime())) return "";
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: timezone, timeZoneName: "shortOffset" } as Intl.DateTimeFormatOptions).formatToParts(instant);
    return parts.find((p) => p.type === "timeZoneName")?.value ?? "";
  } catch {
    return "";
  }
}

function castLabel(cast: unknown): string {
  if (!isRec(cast) || typeof cast.localDateTime !== "string") return "";
  const m = CAST_PATTERN.exec(cast.localDateTime);
  if (!m) return "";
  const offset = typeof cast.timezone === "string" ? gmtOffsetLabel(cast.timezone, cast.localDateTime) : "";
  return `${m[4]}:${m[5]} · ${m[3]}/${m[2]}/${m[1]}${offset ? ` (${offset})` : ""}`;
}

/** "HH:mm" from an ISO local time, with the date appended only when it differs from `referenceDate`. */
function correctedLabel(cast: Json): string {
  const m = typeof cast.correctedLocalDateTime === "string" ? CAST_PATTERN.exec(cast.correctedLocalDateTime) : null;
  if (!m) return "";
  const sameDay = typeof cast.localDateTime === "string" && cast.localDateTime.slice(0, 10) === `${m[1]}-${m[2]}-${m[3]}`;
  return sameDay ? `${m[4]}:${m[5]}` : `${m[4]}:${m[5]} · ${m[3]}/${m[2]}/${m[1]}`;
}

function traditionalLabel(value: unknown): string {
  const m = typeof value === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

function chipsRow(doc: Document, data: Json, header: Json | null): HTMLElement | null {
  const row = el(doc, "div", "chips");
  const chip = (label: string, value: string): void => {
    const c = add(row, el(doc, "span", "chip"));
    if (label) add(c, el(doc, "span", "chip-label", `${label} `));
    add(c, el(doc, "b", "", value));
  };
  const cast = castLabel(data.cast);
  if (cast) {
    chip("Gieo lúc", cast);
    const corrected = isRec(data.cast) ? correctedLabel(data.cast) : "";
    if (corrected) chip("Giờ mặt trời", corrected);
    const traditional = isRec(data.cast) ? traditionalLabel(data.cast.traditionalDate) : "";
    if (traditional) chip("Ngày truyền thống", traditional);
  } else {
    // Payloads from before the structured cast time carry only the preformatted summary.
    const summary = text(data.castingSummary, "");
    if (summary) chip("", summary);
  }
  if (header) {
    const voids = arr(header.voidBranches).map((b) => text(b)).join(", ");
    [["Năm", header.year], ["Tháng", header.month], ["Ngày", header.day], ["Giờ", header.hour], ["Tuần Không", voids || null]].forEach(([k, v]) => {
      if (v === undefined || v === null || v === "") return;
      chip(k as string, text(v));
    });
  }
  return row.childElementCount ? row : null;
}

function hiddenFor(presentation: LiuyaoChartPresentation, position: unknown): Json | undefined {
  return arr(presentation.hiddenByLine).find((h) => isRec(h) && h.position === position) as Json | undefined;
}

function changedFor(presentation: LiuyaoChartPresentation, position: unknown): Json | undefined {
  return arr(presentation.changedLines).find((c) => isRec(c) && c.position === position) as Json | undefined;
}

function lineRow(doc: Document, line: Json, presentation: LiuyaoChartPresentation | null, showHidden: boolean): HTMLElement {
  const row = el(doc, "tr");
  const naJia = isRec(line.naJia) ? line.naJia : {};
  const liuShou = el(doc, "td", "", text(line.liuShou));
  liuShou.prepend(el(doc, "span", "sr-only", lineDescription(line) + " "));
  add(row, liuShou);
  if (showHidden && presentation) {
    const hidden = hiddenFor(presentation, line.position);
    add(row, el(doc, "td", "", hidden ? `${text(hidden.liuQin)} ${pairText(hidden.stem, hidden.branch)}` : NONE));
  }
  const hao = add(row, el(doc, "td", "hao-cell"));
  add(hao, hexLineVisual(doc, line.polarity, line.changing === true));
  add(row, el(doc, "td", "", text(line.liuQin)));
  add(row, el(doc, "td", "", pairText(naJia.stem, naJia.branch)));
  add(row, el(doc, "td", "", text(naJia.fiveElement)));
  const state = add(row, el(doc, "td", "state"));
  if (line.isShi) add(state, el(doc, "span", "so", "Thế"));
  else if (line.isYing) add(state, el(doc, "span", "so", "Ứng"));
  if (line.changing === true) add(state, el(doc, "span", "mvb", "Động"));
  return row;
}

function lineTable(doc: Document, lines: Json[], presentation: LiuyaoChartPresentation | null): HTMLElement {
  const showHidden = !!presentation && lines.some((line) => hiddenFor(presentation, line.position));
  const columns = ["Lục Thú", ...(showHidden ? ["Phục Thần"] : []), "Hào", "Lục Thân", "Can Chi", "Hành", "Thế/Động"];
  const table = el(doc, "table", "hex-table");
  add(table, el(doc, "caption", "sr-only", "Quẻ chủ, các hào từ hào 6 xuống hào 1"));
  const headRow = add(add(table, el(doc, "thead")), el(doc, "tr"));
  columns.forEach((c) => add(headRow, el(doc, "th", "", c)).setAttribute("scope", "col"));
  const body = add(table, el(doc, "tbody"));
  lines.slice().reverse().forEach((line) => add(body, lineRow(doc, line, presentation, showHidden)));
  return table;
}

/** Only a moving primary line may carry changed-line facts, even if a stale _meta lists more. */
function movingLines(doc: Document, lines: Json[], presentation: LiuyaoChartPresentation): HTMLElement | null {
  const moving = lines.filter((line) => line.changing === true).slice().reverse();
  if (!moving.length) return null;
  const section = el(doc, "section", "moving-lines");
  add(section, el(doc, "h3", "", "Hào động biến thành"));
  moving.forEach((line) => {
    const changed = changedFor(presentation, line.position);
    const naJia = isRec(line.naJia) ? line.naJia : {};
    const card = add(section, el(doc, "div", "card moving-card"));
    card.dataset.position = String(line.position);
    const beast = text(line.liuShou, "");
    card.append(`Hào ${text(line.position, "?")}${beast ? ` (${beast})` : ""}: `);
    add(card, el(doc, "b", "", `${text(line.liuQin)} ${pairText(naJia.stem, naJia.branch)}`));
    card.append(" → ");
    add(card, el(doc, "b", "", changed && isRec(changed.naJia) ? `${text(changed.liuQin)} ${pairText(changed.naJia.stem, changed.naJia.branch)}` : NONE));
  });
  add(section, el(doc, "p", "note changed-note", "Chỉ hào động có Nạp Giáp và Lục Thân ở quẻ biến."));
  return section;
}

export function renderLiuyao(doc: Document, vm: LiuyaoViewModel, presentation: LiuyaoChartPresentation | null): HTMLElement {
  const root = el(doc, "div", "liuyao");
  const data: Json = isRec(vm) ? vm : {};
  const pres = isRec(presentation) ? presentation : null;
  const lines = arr(data.lines).filter(isRec) as Json[];

  const hexes = hexHeader(doc, data, lines);
  if (hexes) add(root, hexes);
  const chips = chipsRow(doc, data, pres && isRec(pres.header) ? pres.header : null);
  if (chips) add(root, chips);

  if (lines.length !== 6) {
    add(root, el(doc, "div", "empty", `Thiếu dữ liệu hào: cần đủ 6 hào, hiện có ${lines.length}.`));
    return root;
  }

  const tables = add(root, el(doc, "div", "hex-tables"));
  add(tables, lineTable(doc, lines, pres));
  const moving = pres ? movingLines(doc, lines, pres) : null;
  if (moving) add(tables, moving);
  if (!pres) {
    const hidden = arr(data.hiddenSpirits).filter(isRec) as Json[];
    if (hidden.length) {
      const hs = add(root, el(doc, "p", "sub", "Phục Thần: "));
      hidden.forEach((h) => add(hs, el(doc, "span", "", text(h.liuQin) + " (" + pairText(h.stem, h.branch) + ") ")));
    }
  }
  return root;
}
