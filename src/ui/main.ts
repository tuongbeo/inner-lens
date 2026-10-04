import { add, el, type Json } from "./dom.js";
import { onToolOutput, readToolOutput, unwrapPayload } from "./host.js";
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

function render(payload: unknown): void {
  root.replaceChildren();
  const data: Json = unwrapPayload(payload);
  const system = data.system || (data.viewModel ? "ziwei" : null);
  if (data.viewModel && data.viewModel.kind === "bazi-view-model") renderBazi(doc, root, badge, data, title);
  else if (data.viewModel && data.viewModel.kind === "liuyao-view-model") renderLiuyao(doc, root, badge, data, title);
  else if (system === "ziwei" || data.viewModel) renderZiwei(doc, root, badge, data, title);
  else if (system === "liuyao") renderLiuyao(doc, root, badge, data, title);
  else add(root, el(doc, "div", "empty", "Kết quả chưa có định dạng lá số được hỗ trợ."));
}

render(readToolOutput(window));
onToolOutput(window, render);
