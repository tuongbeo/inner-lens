import {
  buildReport,
  formatReport,
  runDisplayModeProbe,
  runNetworkProbe,
  runWidgetStateProbe,
  type ProbeEnv,
} from "./client.js";
import { PROBE_NETWORK_URL } from "./protocol.js";

// Minimal structural types: the probe tsconfig has no DOM lib (it targets Workers).
type Listener = () => void;
type Element = { textContent: string | null; addEventListener(type: string, listener: Listener): void };
type Doc = { getElementById(id: string): Element | null; documentElement: { dataset: Record<string, string | undefined> } };
type Win = {
  openai?: unknown;
  innerWidth: number;
  innerHeight: number;
  devicePixelRatio: number;
  navigator: { userAgent: string };
  matchMedia?(query: string): { matches: boolean };
  fetch: typeof fetch;
  addEventListener(type: string, listener: Listener): void;
};

function main(win: Win, doc: Doc): void {
  const reportElement = doc.getElementById("probe-report");
  if (!reportElement) return;
  const extras: string[] = [];

  const env = (): ProbeEnv => ({
    innerWidth: win.innerWidth,
    innerHeight: win.innerHeight,
    devicePixelRatio: win.devicePixelRatio,
    prefersDark: win.matchMedia ? win.matchMedia("(prefers-color-scheme: dark)").matches : null,
    userAgent: win.navigator.userAgent,
  });

  const render = (): void => {
    const hostTheme = (win.openai as { theme?: unknown } | undefined)?.theme;
    const theme = hostTheme === "dark" || hostTheme === "light" ? hostTheme : env().prefersDark ? "dark" : "light";
    doc.documentElement.dataset.theme = theme;
    reportElement.textContent = [formatReport(buildReport(win.openai, env())), ...extras].join("\n");
  };

  const record = (label: string, value: unknown): void => {
    extras.push(`${label}: ${JSON.stringify(value)}`);
    render();
  };

  const bind = (id: string, action: () => Promise<void> | void): void => {
    doc.getElementById(id)?.addEventListener("click", () => { void action(); });
  };

  bind("btn-state", async () => record("setWidgetState", await runWidgetStateProbe(win.openai, Math.random().toString(36).slice(2))));
  bind("btn-fullscreen", async () => record("requestDisplayMode(fullscreen)", await runDisplayModeProbe(win.openai, "fullscreen")));
  bind("btn-inline", async () => record("requestDisplayMode(inline)", await runDisplayModeProbe(win.openai, "inline")));
  bind("btn-network", async () => record(`fetch ${PROBE_NETWORK_URL}`, await runNetworkProbe(win.fetch.bind(win), PROBE_NETWORK_URL)));
  bind("btn-refresh", render);

  win.addEventListener("openai:set_globals", render);
  render();
}

const host = globalThis as unknown as Win & { document?: Doc };
if (host.document) main(host, host.document);
