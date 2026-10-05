import { add, el, type Json } from "./dom.js";
import { applyTheme, readHostSnapshot, unwrapPayload } from "./host.js";
import { resolveChartPayload } from "./payload.js";
import { renderBazi } from "./bazi.js";
import { renderLiuyao } from "./liuyao.js";
import { renderZiwei } from "./ziwei.js";
import type { BaziChartPresentation, LiuyaoChartPresentation } from "../presentation/chart-presentation.js";
import type { BaziViewModel } from "../presentation/bazi-view-model.js";
import type { LiuyaoViewModel } from "../presentation/liuyao-view-model.js";
import type { ZiweiViewModel } from "../presentation/ziwei-view-model.js";

const doc = document;
const root = doc.getElementById("root") as HTMLElement;
const badge = doc.getElementById("system") as HTMLElement;

function logRenderError(error: unknown): void {
  if (typeof console !== "undefined" && typeof console.error === "function") console.error("chart-app: render failed", error);
}

const scalarText = (v: unknown): string => (typeof v === "string" || typeof v === "number" ? String(v) : "");

/** "#N Name" from whichever parts exist; empty when neither does. */
function hexLabel(hex: Json): string {
  const h = hex && typeof hex === "object" ? hex : {};
  const n = scalarText(h.kingWenNumber);
  return [n ? "#" + n : "", scalarText(h.nameHanViet)].filter(Boolean).join(" ");
}

function title(name: string, sub?: string): void {
  const h = el(doc, "div");
  add(h, el(doc, "h1", "", name));
  if (sub) add(h, el(doc, "p", "sub", sub));
  add(root, h);
}

function renderZiweiPage(viewModel: unknown): void {
  badge.textContent = "Tử Vi";
  const vm = (viewModel && typeof viewModel === "object" ? viewModel : {}) as Json;
  const input = vm.input || {};
  title("Lá số Tử Vi", (vm.subject && vm.subject.label) || input.subjectName || [input.localDate, input.place].filter(Boolean).join(" · "));
  const palaces = Array.isArray(vm.palaces) ? vm.palaces.filter((p: unknown) => p !== null && typeof p === "object") : [];
  if (!palaces.length) {
    add(root, el(doc, "div", "empty", "Chưa có dữ liệu 12 cung."));
    return;
  }
  add(root, renderZiwei(doc, { ...vm, palaces } as ZiweiViewModel));
}

function renderBaziPage(viewModel: unknown, presentation: unknown): void {
  badge.textContent = "Bát Tự";
  const vm = viewModel as BaziViewModel;
  title("Lá số Bát Tự", vm.subject?.label);
  add(root, renderBazi(doc, vm, presentation as BaziChartPresentation | null));
}

function renderLiuyaoPage(viewModel: unknown, presentation: unknown): void {
  badge.textContent = "Lục Hào";
  const vm = (viewModel && typeof viewModel === "object" ? viewModel : {}) as Json;
  const primary = vm.primary || {};
  const changed = vm.changed;
  const changedLabel = changed ? hexLabel(changed) : "";
  title(
    [["Quẻ Lục Hào", hexLabel(primary)].filter(Boolean).join(" "), changedLabel].filter(Boolean).join(" → "),
    typeof vm.question === "string" ? vm.question : undefined,
  );
  add(root, renderLiuyao(doc, vm as LiuyaoViewModel, presentation as LiuyaoChartPresentation | null));
}

function themeFor(snapshot: ReturnType<typeof readHostSnapshot>): void {
  const prefersDark = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)").matches : null;
  applyTheme(doc, snapshot, prefersDark);
}

let lastRendered: { structured: unknown; meta: unknown; key: string } | null = null;

function inputsKey(snapshot: ReturnType<typeof readHostSnapshot>): string {
  try {
    return JSON.stringify([snapshot.structured ?? null, snapshot.meta ?? null]);
  } catch {
    return "";
  }
}

function render(): void {
  const snapshot = readHostSnapshot((window as unknown as { openai?: unknown }).openai);
  themeFor(snapshot);
  lastRendered = { structured: snapshot.structured, meta: snapshot.meta, key: inputsKey(snapshot) };
  root.replaceChildren();
  try {
    const { system, viewModel, presentation } = resolveChartPayload(snapshot);
    const data: Json = unwrapPayload(snapshot.structured);
    const kind = data.viewModel && data.viewModel.kind;
    if (kind === "bazi-view-model") renderBaziPage(viewModel, presentation);
    else if (kind === "liuyao-view-model") renderLiuyaoPage(viewModel, presentation);
    else if (system === "ziwei" || data.viewModel) renderZiweiPage(viewModel);
    else if (system === "liuyao") renderLiuyaoPage(viewModel, presentation);
    else add(root, el(doc, "div", "empty", "Kết quả chưa có định dạng lá số được hỗ trợ."));
  } catch (error) {
    logRenderError(error);
    root.replaceChildren();
    add(root, el(doc, "div", "empty", "Kết quả chưa có định dạng lá số được hỗ trợ."));
  }
}

render();

/** Theme always updates; the chart is rebuilt (and re-announced by the live region) only when its inputs changed. */
function onSetGlobals(event: Event): void {
  const snapshot = readHostSnapshot((window as unknown as { openai?: unknown }).openai);
  themeFor(snapshot);
  const detail = (event as CustomEvent<Json>).detail;
  const globals = detail && typeof detail === "object" ? detail.globals : undefined;
  const carriesInputs = globals && typeof globals === "object"
    && (Object.prototype.hasOwnProperty.call(globals, "toolOutput") || Object.prototype.hasOwnProperty.call(globals, "toolResponseMetadata"));
  if (!carriesInputs) return;
  if (lastRendered && snapshot.structured === lastRendered.structured && snapshot.meta === lastRendered.meta) return;
  const key = inputsKey(snapshot);
  if (lastRendered && key !== "" && key === lastRendered.key) {
    lastRendered = { structured: snapshot.structured, meta: snapshot.meta, key };
    return;
  }
  render();
}

window.addEventListener("openai:set_globals", onSetGlobals);
