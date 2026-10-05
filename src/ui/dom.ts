export type Json = any;

export function el(doc: Document, tag: string, className?: string, text?: unknown): HTMLElement {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

export function add<T extends Node>(parent: Node, child: T): T {
  parent.appendChild(child);
  return child;
}

export function val(v: unknown, fallback = "—"): string {
  return v === undefined || v === null || v === "" ? fallback : String(v);
}

/** Translated display text of a `{ source, translated }` pair, else the plain value. */
export function disp(v: Json, fallback?: string): string {
  return v && typeof v === "object" && "translated" in v ? v.translated : val(v, fallback);
}

export function nameSource(v: Json): Json {
  return v && typeof v === "object" && "source" in v ? v.source : v;
}

/** Display text of a `{ source, translated }` pair or a plain value; `fallback` when absent. */
export function displayText(value: unknown, fallback = "không có"): string {
  const scalar = (v: unknown): string => (typeof v === "string" || typeof v === "number" || typeof v === "boolean") && v !== "" ? String(v) : fallback;
  // An object that is not a { source, translated } pair (or whose translation is not a scalar) never stringifies to "[object Object]".
  if (value && typeof value === "object") return "translated" in value ? scalar((value as { translated?: unknown }).translated) : fallback;
  return scalar(value);
}

let regionSeq = 0;

/** Names a focusable scroll region by its (sr-only) table caption so the label is stated once, not duplicated. */
export function labelRegionByCaption(region: HTMLElement, caption: HTMLElement): void {
  regionSeq += 1;
  caption.id = `caption-${regionSeq}`;
  region.setAttribute("aria-labelledby", caption.id);
}

/** ES2020-safe `Object.hasOwn` (esbuild does not polyfill ES2022 built-ins). */
export function hasOwn(obj: unknown, key: string): boolean {
  return obj !== null && obj !== undefined && Object.prototype.hasOwnProperty.call(obj, key);
}
