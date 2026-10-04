import type { Json } from "./dom.js";

type OpenAiHost = { toolOutput?: unknown };

export function readToolOutput(win: Window): unknown {
  const openai = (win as unknown as { openai?: OpenAiHost }).openai;
  return openai && openai.toolOutput;
}

/** Calls `listener` with the new tool output whenever the host publishes one. */
export function onToolOutput(win: Window, listener: (toolOutput: unknown) => void): void {
  win.addEventListener("openai:set_globals", (event: Event) => {
    const detail = (event as CustomEvent<Json>).detail;
    const globals = detail && detail.globals;
    if (globals && Object.prototype.hasOwnProperty.call(globals, "toolOutput")) listener(globals.toolOutput);
  });
}

/** Unwraps `structuredContent` when the host passes the full tool result. */
export function unwrapPayload(payload: unknown): Json {
  const p = payload as Json;
  return p && p.structuredContent ? p.structuredContent : p || {};
}
