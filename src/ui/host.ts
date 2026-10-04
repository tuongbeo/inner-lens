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

export type HostTheme = "light" | "dark";

export interface HostSnapshot {
  structured: unknown;
  meta: unknown;
  theme: HostTheme | null;
}

function safeGet(source: unknown, key: string): unknown {
  try {
    return source !== null && typeof source === "object" ? (source as Record<string, unknown>)[key] : undefined;
  } catch {
    return undefined;
  }
}

/** Reads the host globals defensively; never throws on unexpected input. */
export function readHostSnapshot(openai: unknown): HostSnapshot {
  const theme = safeGet(openai, "theme");
  return {
    structured: safeGet(openai, "toolOutput"),
    meta: safeGet(openai, "toolResponseMetadata"),
    theme: theme === "light" || theme === "dark" ? theme : null,
  };
}

/** Host theme wins; otherwise the media-query preference; otherwise light. */
export function applyTheme(doc: Document, snapshot: HostSnapshot, prefersDark: boolean | null): void {
  const theme: HostTheme = snapshot.theme ?? (prefersDark ? "dark" : "light");
  doc.documentElement.setAttribute("data-theme", theme);
}
