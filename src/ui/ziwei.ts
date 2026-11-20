import type { ZiweiDisplayPalace, ZiweiDisplayStar, ZiweiViewModel } from "../presentation/ziwei-view-model.js";
import { add, displayText, el } from "./dom.js";
import { MUTAGEN_BADGES, PALACE_SEQUENCE } from "./tokens.js";
import { palaceRelations } from "./ziwei-relations.js";

const VOID_SOURCES = ["旬空", "截路", "空亡"];
const COMPACT_QUERY = "(max-width: 719px)";
const ABBREVIATIONS: Record<string, string> = {
  命宫: "Mệnh", 兄弟: "Huynh", 夫妻: "Phu", 子女: "Tử", 财帛: "Tài", 疾厄: "Tật",
  迁移: "Di", 仆役: "Nô", 官禄: "Quan", 田宅: "Điền", 福德: "Phúc", 父母: "Phụ",
};

type Relation = "sel" | "opp" | "tri" | "";
export interface RenderZiweiOptions {
  /** Force the phone layout (true) or the grid layout (false); by default it follows `(max-width: 719px)`. */
  compact?: boolean;
}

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
  const row = el(doc, "span", "star");
  add(row, el(doc, "span", "star-name", displayText(s.name, "Sao chưa rõ tên")));
  if (s.brightness && s.brightness.source) add(row, el(doc, "span", "star-brightness", displayText(s.brightness)));
  if (s.mutagen) add(row, mutagenBadge(doc, s.mutagen));
  return row;
}

const asList = (value: unknown): ZiweiDisplayStar[] | null => (Array.isArray(value) ? (value as ZiweiDisplayStar[]) : null);

/** Mệnh and Thân badges, only when they differ from the palace name already printed. */
function badgeLabels(p: ZiweiDisplayPalace): string[] {
  const name = displayText(p.name);
  const labels: string[] = [];
  if (p.isSoulPalace && name !== "Mệnh") labels.push("Mệnh");
  if (p.isBodyPalace && name !== "Thân") labels.push("Thân");
  return labels;
}

/** Palace body shared by grid cells, the detail card, the cluster cards and the full list. Phrasing content only, so it is valid inside a button. */
function palaceContent(doc: Document, p: ZiweiDisplayPalace, full: boolean): HTMLElement[] {
  const out: HTMLElement[] = [];
  const labels = badgeLabels(p);
  if (labels.length) out.push(el(doc, "span", "changing", labels.join(" · ")));
  const adjective = asList(p.adjectiveStars) ?? [];
  const voidLabels = adjective.filter((s) => VOID_SOURCES.includes(s.name?.source ?? "")).map((s) => displayText(s.name));
  if (voidLabels.length) out.push(el(doc, "span", "voidmark", voidLabels.join(" · ")));

  const major = asList(p.majorStars);
  const minor = asList(p.minorStars) ?? [];
  const stars = el(doc, "span", "stars");
  if (major !== null && major.length === 0 && minor.length === 0 && adjective.length === 0) {
    stars.textContent = "Không có sao";
  } else {
    // An absent majorStars list is unknown, not empty: it never claims Vô chính diệu.
    if (major !== null && major.length === 0) add(stars, el(doc, "span", "no-major", "Vô chính diệu"));
    [...(major ?? []), ...minor].forEach((s) => add(stars, starRow(doc, s)));
  }
  out.push(stars);

  const plain = adjective.filter((s) => !VOID_SOURCES.includes(s.name?.source ?? "")).map((s) => displayText(s.name, "Sao chưa rõ tên"));
  if (plain.length) out.push(el(doc, "span", "adjective-stars", plain.join(", ")));
  const range = p.decadal && p.decadal.ageRange;
  if (range || p.changsheng12) {
    const foot = el(doc, "span", "decade");
    add(foot, el(doc, "span", "", range ? `ĐV ${range[0]}–${range[1]}` : ""));
    add(foot, el(doc, "span", "", p.changsheng12 ? displayText(p.changsheng12) : ""));
    out.push(foot);
  }
  if (full && p.tieuHan && p.tieuHan.length) {
    const th = el(doc, "span", "tieuhan");
    add(th, el(doc, "span", "tieuhan-label", "Tiểu Hạn"));
    add(th, el(doc, "span", "tieuhan-ages", p.tieuHan.join(" ")));
    out.push(th);
  }
  return out;
}

/** `hideTag` marks the visible relation tag decorative where an sr-only sentence already states the relation. */
function titleRow(doc: Document, p: ZiweiDisplayPalace, relationTag: string, hideTag = false): HTMLElement {
  const top = el(doc, "span", "palace-title");
  const name = add(top, el(doc, "span", "", displayText(p.name)));
  if (relationTag) {
    const tag = add(name, el(doc, "span", "rel-tag", ` · ${relationTag}`));
    if (hideTag) tag.setAttribute("aria-hidden", "true");
  }
  add(top, el(doc, "span", "", `${displayText(p.heavenlyStem)} ${displayText(p.earthlyBranch)}`));
  return top;
}

function centerPanel(doc: Document, vm: ZiweiViewModel, compact: boolean): HTMLElement {
  const identity: Partial<ZiweiViewModel["identity"]> = vm.identity ?? {};
  const c = el(doc, "article", "palace center");
  c.dataset.panel = "center";
  c.style.setProperty("--row", "2 / span 2");
  c.style.setProperty("--col", "2 / span 2");
  const subject = vm.subject && vm.subject.label;
  if (subject) add(c, el(doc, "h2", "", subject));
  if (!compact) {
    // Legacy payloads lack lunarVi: show only the solar date, never the Han `lunar` string.
    const dateLine = [vm.dates && vm.dates.solar, vm.dates && typeof vm.dates.lunarVi === "string" ? vm.dates.lunarVi : ""].filter(Boolean).join(" · ");
    if (dateLine) add(c, el(doc, "div", "sub", dateLine));
  }
  const rows: Array<[string, string | undefined]> = [
    ["Cục", identity.fiveElementsClass],
    ["Mệnh chủ", identity.soulMainStar],
    ["Thân chủ", identity.bodyMainStar],
    ...(compact ? [] : [["Nạp Âm", identity.mingNaYin] as [string, string | undefined]]),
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

function yearlyStrip(doc: Document, vm: ZiweiViewModel): HTMLElement | null {
  // Payloads created before starName/palaceName existed cannot be labelled; skip those items.
  const yearly = (vm.yearlyMutagens || []).filter((m) => m && (m.starName as unknown) !== undefined && (m.starName as unknown) !== null && (m.starName as unknown) !== "");
  if (!yearly.length) return null;
  const strip = el(doc, "div", "birth-mutagens");
  strip.setAttribute("role", "group");
  strip.setAttribute("aria-label", "Tứ Hóa năm sinh");
  add(strip, el(doc, "span", "birth-mutagens-label", "Tứ Hóa năm sinh"));
  yearly.forEach((m) => {
    add(strip, mutagenBadge(doc, m.mutagen, `${displayText(m.mutagen)}: ${displayText(m.starName)} (${displayText(m.palaceName)})`, `${displayText(m.starName)} (${displayText(m.palaceName)})`));
  });
  return strip;
}

export function renderZiwei(doc: Document, vm: ZiweiViewModel, options: RenderZiweiOptions = {}): HTMLElement {
  // The status region outlives every repaint; the rebuilt chart below it goes quiet after the first interaction.
  const outer = el(doc, "div", "palaces-wrap");
  const status = add(outer, el(doc, "div", "sr-only"));
  status.setAttribute("role", "status");
  const wrap = add(outer, el(doc, "div", "palaces-body"));
  // Skip malformed (non-object) palace entries instead of throwing on them.
  const palaces = (Array.isArray(vm.palaces) ? vm.palaces : []).filter((p) => p !== null && typeof p === "object");
  const inOrder = [...palaces].sort((a, b) => orderRank(a) - orderRank(b));
  const byIndex = new Map(palaces.map((p) => [p.index, p] as const));
  let selected: number | undefined = (palaces.find((p) => p.isSoulPalace) ?? palaces[0])?.index;

  const media = options.compact === undefined && typeof doc.defaultView?.matchMedia === "function" ? doc.defaultView.matchMedia(COMPACT_QUERY) : null;
  // Without matchMedia the frame width decides, so a phone never gets the grid by default.
  const isCompact = () => options.compact ?? media?.matches ?? ((doc.defaultView?.innerWidth ?? Infinity) < 720);

  function relationsOf(index: number | undefined): { opposite?: number; trines: number[] } {
    try {
      return index === undefined ? { trines: [] } : palaceRelations(index);
    } catch {
      return { trines: [] };
    }
  }
  function relationOf(index: number): Relation {
    const r = relationsOf(selected);
    if (index === selected) return "sel";
    if (index === r.opposite) return "opp";
    return r.trines.includes(index) ? "tri" : "";
  }
  const relationText = (rel: Relation) => (rel === "opp" ? "Đối cung" : rel === "tri" ? "Tam hợp" : "");

  function announce(index: number): void {
    const r = relationsOf(index);
    status.textContent = `Cung đang chọn: ${nameOfIndex(index)}. Đối cung: ${nameOfIndex(r.opposite)}. Tam hợp: ${r.trines.map(nameOfIndex).join(", ")}.`;
  }

  function select(index: number): void {
    selected = index;
    // A polite live region would otherwise re-read the whole rebuilt chart after every tap.
    wrap.setAttribute("aria-live", "off");
    announce(index);
    paint();
    const next = wrap.querySelector(`[data-palace-index="${index}"]`) as HTMLElement | null;
    if (next && typeof next.focus === "function") next.focus({ preventScroll: true });
  }

  function cellShell(p: ZiweiDisplayPalace, className: string): HTMLButtonElement {
    const rel = relationOf(p.index);
    const cell = el(doc, "button", ["palace", "palace-cell", className, p.isSoulPalace ? "soul" : "", p.isBodyPalace ? "body" : "", rel].filter(Boolean).join(" ")) as HTMLButtonElement;
    cell.type = "button";
    cell.dataset.palaceIndex = String(p.index);
    cell.setAttribute("aria-pressed", String(p.index === selected));
    if (p.position) {
      cell.style.setProperty("--row", String(p.position.row + 1));
      cell.style.setProperty("--col", String(p.position.column + 1));
    }
    if (relationText(rel)) add(cell, el(doc, "span", "sr-only", `${relationText(rel)} của cung đang chọn. `));
    cell.addEventListener("click", () => select(p.index));
    return cell;
  }

  function gridCell(p: ZiweiDisplayPalace): HTMLElement {
    const cell = cellShell(p, "grid-cell");
    add(cell, titleRow(doc, p, relationText(relationOf(p.index)), true));
    palaceContent(doc, p, false).forEach((n) => add(cell, n));
    return cell;
  }

  function mapCell(p: ZiweiDisplayPalace): HTMLElement {
    const cell = cellShell(p, "map-cell");
    const top = add(cell, el(doc, "span", "nm"));
    // Mệnh and Thân are told apart by text, not by a frame that could be mistaken for the selection.
    add(top, el(doc, "span", "", `${ABBREVIATIONS[p.name?.source ?? ""] ?? displayText(p.name)}${badgeLabels(p).includes("Thân") ? " · Thân" : ""}`));
    add(top, el(doc, "span", "map-branch", displayText(p.earthlyBranch)));
    const major = asList(p.majorStars);
    const names = (major ?? []).map((s) => displayText(s.name, "Sao chưa rõ tên"));
    const ms = add(cell, el(doc, "span", "ms"));
    if (names.length) ms.textContent = names.slice(0, 2).join(", ") + (names.length > 2 ? ` +${names.length - 2}` : "");
    else if (major !== null) add(ms, el(doc, "span", "no-major", "Vô chính diệu"));
    return cell;
  }

  function nameOfIndex(index: number | undefined): string {
    const p = index === undefined ? undefined : byIndex.get(index);
    return p ? displayText(p.name) : "";
  }

  function detail(p: ZiweiDisplayPalace): HTMLElement {
    const section = el(doc, "section", "card palace-detail");
    const h = add(section, el(doc, "h2", ""));
    h.textContent = displayText(p.name);
    add(h, el(doc, "small", "detail-sub", ` ${displayText(p.heavenlyStem)} ${displayText(p.earthlyBranch)} · đang chọn`));
    const body = add(section, el(doc, "div", "palace-body"));
    palaceContent(doc, p, true).forEach((n) => add(body, n));
    const r = relationsOf(p.index);
    add(section, el(doc, "p", "rel", `Đối cung: ${nameOfIndex(r.opposite)} · Tam hợp: ${r.trines.map(nameOfIndex).join(", ")}`));
    return section;
  }

  function cluster(p: ZiweiDisplayPalace): HTMLElement {
    const section = el(doc, "section", "tam-phuong");
    add(section, el(doc, "h2", "", `Tam phương tứ chính của ${displayText(p.name)}`));
    add(section, el(doc, "p", "note", "Cung đang chọn cùng đối cung và hai cung tam hợp: nhóm cung thường được đọc cùng nhau."));
    const r = relationsOf(p.index);
    const members = [r.opposite, ...r.trines].filter((i): i is number => i !== undefined);
    members.forEach((i) => {
      const member = byIndex.get(i);
      if (!member) return;
      const rel: Relation = i === r.opposite ? "opp" : "tri";
      const card = add(section, el(doc, "article", `palace cluster-card ${rel}`));
      card.dataset.clusterIndex = String(i);
      add(card, titleRow(doc, member, relationText(rel)));
      palaceContent(doc, member, false).forEach((n) => add(card, n));
    });
    return section;
  }

  function allPalaces(): HTMLElement {
    const box = el(doc, "details", "all-palaces");
    add(box, el(doc, "summary", "", "Xem cả 12 cung"));
    inOrder.forEach((p) => {
      const entry = add(box, el(doc, "details", "palace-entry"));
      entry.dataset.allIndex = String(p.index);
      const summary = add(entry, el(doc, "summary", ""));
      add(summary, el(doc, "span", "", `${displayText(p.name)} ${displayText(p.heavenlyStem)} ${displayText(p.earthlyBranch)}`));
      const major = asList(p.majorStars);
      add(summary, el(doc, "span", "entry-major", major === null ? "" : major.length ? major.map((s) => displayText(s.name, "Sao chưa rõ tên")).join(", ") : "Vô chính diệu"));
      const body = add(entry, el(doc, "div", "palace-body"));
      palaceContent(doc, p, true).forEach((n) => add(body, n));
    });
    return box;
  }

  function paint(): void {
    // A repaint must not lose what the user opened or where the keyboard focus was.
    const hadFocus = !!doc.activeElement && wrap.contains(doc.activeElement);
    const listOpen = (wrap.querySelector("details.all-palaces") as HTMLDetailsElement | null)?.open === true;
    const openEntries = new Set(Array.from(wrap.querySelectorAll("details.palace-entry")).filter((e) => (e as HTMLDetailsElement).open).map((e) => (e as HTMLElement).dataset.allIndex));
    wrap.replaceChildren();
    const compact = isCompact();
    const current = selected === undefined ? undefined : byIndex.get(selected);
    const legend = el(doc, "div", "legend");
    ["Cung đang chọn", "Đối cung", "Tam hợp"].forEach((text, i) => add(legend, el(doc, "span", `legend-item legend-${["sel", "opp", "tri"][i]}`, text)));
    if (compact) {
      const sub = [vm.dates && vm.dates.solar, vm.dates && typeof vm.dates.lunarVi === "string" ? vm.dates.lunarVi : ""].filter(Boolean).join(" · ");
      if (sub) add(wrap, el(doc, "div", "sub", sub));
      const map = add(wrap, el(doc, "div", "grid palaces minimap"));
      add(map, centerPanel(doc, vm, true));
      palaces.forEach((p) => add(map, mapCell(p)));
      add(wrap, legend);
    } else {
      add(wrap, legend);
      const grid = add(wrap, el(doc, "div", "grid palaces"));
      add(grid, centerPanel(doc, vm, false));
      palaces.forEach((p) => add(grid, gridCell(p)));
    }
    if (current) {
      add(wrap, detail(current));
      if (compact) {
        add(wrap, cluster(current));
        const list = add(wrap, allPalaces()) as HTMLDetailsElement;
        list.open = listOpen;
        list.querySelectorAll("details.palace-entry").forEach((entry) => {
          (entry as HTMLDetailsElement).open = openEntries.has((entry as HTMLElement).dataset.allIndex);
        });
      }
    }
    const strip = yearlyStrip(doc, vm);
    if (strip) add(wrap, strip);
    if (hadFocus && selected !== undefined) {
      const cell = wrap.querySelector(`[data-palace-index="${selected}"]`) as HTMLElement | null;
      if (cell) cell.focus({ preventScroll: true });
    }
  }

  if (media && typeof media.addEventListener === "function") {
    // A widget that was replaced is detached; its listener removes itself instead of repainting a dead tree.
    const onChange = (): void => {
      if (!outer.isConnected) {
        media.removeEventListener("change", onChange);
        return;
      }
      paint();
    };
    media.addEventListener("change", onChange);
  }
  paint();
  return outer;
}
