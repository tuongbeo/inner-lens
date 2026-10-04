import { add, el, type Json } from "./dom.js";
import { applyTheme, readHostSnapshot, unwrapPayload } from "./host.js";
import { resolveChartPayload } from "./payload.js";
import { renderBazi } from "./bazi.js";
import { renderLiuyao } from "./liuyao.js";
import { renderZiwei } from "./ziwei.js";

const doc = document;
const root = doc.getElementById("root") as HTMLElement;
const badge = doc.getElementById("system") as HTMLElement;

function title(name: string, sub?: string): void {
  const h = el(doc, "div");
  add(h, el(doc, "h1", "", name));
  if (sub) add(h, el(doc, "p", "sub", sub));
  add(root, h);
}

function render(): void {
  const snapshot = readHostSnapshot((window as unknown as { openai?: unknown }).openai);
  const prefersDark = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)").matches : null;
  applyTheme(doc, snapshot, prefersDark);
  const { system } = resolveChartPayload(snapshot);
  root.replaceChildren();
  const data: Json = unwrapPayload(snapshot.structured);
  const kind = data.viewModel && data.viewModel.kind;
  if (kind === "bazi-view-model") renderBazi(doc, root, badge, data, title);
  else if (kind === "liuyao-view-model") renderLiuyao(doc, root, badge, data, title);
  else if (system === "ziwei" || data.viewModel) renderZiwei(doc, root, badge, data, title);
  else if (system === "liuyao") renderLiuyao(doc, root, badge, data, title);
  else add(root, el(doc, "div", "empty", "Kết quả chưa có định dạng lá số được hỗ trợ."));
}

render();
window.addEventListener("openai:set_globals", render);
