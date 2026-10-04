// Pure collectors for the probe widget. Never touches window/document: the DOM
// wiring lives in client-main.ts, and all output is plain strings.

export type ProbeEnv = {
  innerWidth: number;
  innerHeight: number;
  devicePixelRatio: number;
  prefersDark: boolean | null;
  userAgent: string;
};

export type ChannelReport = {
  present: boolean;
  serializedLength: number;
  marker?: string;
  topKeys: string[];
};

export type ProbeReport = {
  openaiPresent: boolean;
  apiSurface: Record<string, string>;
  toolOutput: ChannelReport;
  metadata: ChannelReport;
  widgetState: { present: boolean; serializedLength: number };
  globals: { theme: unknown; displayMode: unknown; maxHeight: unknown; safeArea: unknown; locale: unknown };
  env: ProbeEnv;
};

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

function serializedLength(value: unknown): number {
  try {
    return JSON.stringify(value)?.length ?? -1;
  } catch {
    return -1;
  }
}

function keysOf(value: unknown): string[] {
  try {
    return isObject(value) ? Object.keys(value) : [];
  } catch {
    return [];
  }
}

function readMarker(value: unknown): string | undefined {
  try {
    return isObject(value) && typeof value.marker === "string" ? value.marker : undefined;
  } catch {
    return undefined;
  }
}

function channelOf(value: unknown): ChannelReport {
  if (value === undefined || value === null) return { present: false, serializedLength: 0, topKeys: [] };
  const marker = readMarker(value);
  return {
    present: true,
    serializedLength: serializedLength(value),
    ...(marker === undefined ? {} : { marker }),
    topKeys: keysOf(value),
  };
}

function read(source: unknown, key: string): unknown {
  try {
    return isObject(source) ? source[key] : undefined;
  } catch {
    return undefined;
  }
}

export function buildReport(openai: unknown, env: ProbeEnv): ProbeReport {
  const apiSurface: Record<string, string> = {};
  for (const key of keysOf(openai)) apiSurface[key] = typeof read(openai, key);
  const state = read(openai, "widgetState");
  return {
    openaiPresent: isObject(openai),
    apiSurface,
    toolOutput: channelOf(read(openai, "toolOutput")),
    metadata: channelOf(read(openai, "toolResponseMetadata")),
    widgetState: {
      present: state !== undefined && state !== null,
      serializedLength: state === undefined || state === null ? 0 : serializedLength(state),
    },
    globals: {
      theme: read(openai, "theme"),
      displayMode: read(openai, "displayMode"),
      maxHeight: read(openai, "maxHeight"),
      safeArea: read(openai, "safeArea"),
      locale: read(openai, "locale"),
    },
    env,
  };
}

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));
const isThenable = (value: unknown): value is PromiseLike<unknown> => isObject(value) && typeof value.then === "function";

export async function runWidgetStateProbe(
  openai: unknown,
  nonce: string,
): Promise<{ ok: boolean; sync: boolean; readBack: unknown; error?: string }> {
  const setter = read(openai, "setWidgetState");
  if (typeof setter !== "function") return { ok: false, sync: false, readBack: undefined, error: "setWidgetState unavailable" };
  try {
    const returned = setter.call(openai, { nonce, at: new Date().toISOString() });
    const sync = !isThenable(returned);
    if (!sync) await returned;
    return { ok: true, sync, readBack: read(openai, "widgetState") };
  } catch (error) {
    return { ok: false, sync: false, readBack: undefined, error: messageOf(error) };
  }
}

export async function runDisplayModeProbe(
  openai: unknown,
  mode: "fullscreen" | "inline",
): Promise<{ ok: boolean; granted?: string; error?: string }> {
  const request = read(openai, "requestDisplayMode");
  if (typeof request !== "function") return { ok: false, error: "requestDisplayMode unavailable" };
  try {
    const result = await request.call(openai, { mode });
    const granted = read(result, "mode");
    return typeof granted === "string" ? { ok: true, granted } : { ok: true };
  } catch (error) {
    return { ok: false, error: messageOf(error) };
  }
}

export async function runNetworkProbe(fetchImpl: typeof fetch, url: string): Promise<{ blocked: boolean; detail: string }> {
  try {
    const response = await fetchImpl(url, { mode: "no-cors" });
    return { blocked: false, detail: `reachable, status ${response.status}` };
  } catch (error) {
    return { blocked: true, detail: messageOf(error) };
  }
}

function channelLines(label: string, channel: ChannelReport): string[] {
  return [
    `${label}.present: ${channel.present}`,
    `${label}.marker: ${channel.marker ?? "(none)"}`,
    `${label}.serializedLength: ${channel.serializedLength}`,
    `${label}.topKeys: ${channel.topKeys.join(",") || "(none)"}`,
  ];
}

const show = (value: unknown): string => {
  if (value === undefined) return "(absent)";
  const length = serializedLength(value);
  return length === -1 ? "(unserializable)" : JSON.stringify(value);
};

export function formatReport(report: ProbeReport): string {
  const lines = [`window.openai: ${report.openaiPresent ? "present" : "absent"}`];
  lines.push(`api: ${Object.entries(report.apiSurface).map(([key, type]) => `${key}=${type}`).join(" ") || "(none)"}`);
  lines.push(...channelLines("toolOutput", report.toolOutput), ...channelLines("metadata", report.metadata));
  lines.push(`widgetState: present=${report.widgetState.present} length=${report.widgetState.serializedLength}`);
  for (const [key, value] of Object.entries(report.globals)) lines.push(`${key}: ${show(value)}`);
  lines.push(
    `viewport: ${report.env.innerWidth}x${report.env.innerHeight} dpr=${report.env.devicePixelRatio}`,
    `prefersDark: ${report.env.prefersDark}`,
    `userAgent: ${report.env.userAgent}`,
  );
  return lines.join("\n");
}
