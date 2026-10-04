import { describe, expect, it } from "vitest";

import {
  buildReport,
  formatReport,
  runDisplayModeProbe,
  runNetworkProbe,
  runWidgetStateProbe,
  type ProbeEnv,
} from "./client.js";

const env: ProbeEnv = { innerWidth: 390, innerHeight: 600, devicePixelRatio: 3, prefersDark: false, userAgent: "test" };

const fullOpenai = () => ({
  toolOutput: { marker: "S-1", filler: "x".repeat(100) },
  toolResponseMetadata: { marker: "M-1" },
  widgetState: null,
  theme: "dark",
  displayMode: "inline",
  maxHeight: 480,
  safeArea: { insets: { top: 0 } },
  locale: "vi-VN",
  callTool() {},
  setWidgetState() {},
});

describe("buildReport", () => {
  it("tolerates a missing window.openai", () => {
    const report = buildReport(undefined, env);
    expect(report.openaiPresent).toBe(false);
    expect(report.apiSurface).toEqual({});
  });

  it("records the API surface and both channels", () => {
    const report = buildReport(fullOpenai(), env);
    expect(report.openaiPresent).toBe(true);
    expect(report.apiSurface.callTool).toBe("function");
    expect(report.apiSurface.theme).toBe("string");
    expect(report.toolOutput.marker).toBe("S-1");
    expect(report.metadata.marker).toBe("M-1");
    expect(report.globals.theme).toBe("dark");
    expect(report.toolOutput.serializedLength).toBeGreaterThan(100);
  });

  it("reports an absent metadata channel", () => {
    const { toolResponseMetadata: _omitted, ...withoutMetadata } = fullOpenai();
    const report = buildReport(withoutMetadata, env);
    expect(report.metadata.present).toBe(false);
  });

  it("survives circular and throwing payloads", () => {
    const circular: Record<string, unknown> = { marker: "S-2" };
    circular.self = circular;
    const report = buildReport({ ...fullOpenai(), toolOutput: circular }, env);
    expect(report.toolOutput.serializedLength).toBe(-1);
    expect(report.toolOutput.topKeys).toEqual(["marker", "self"]);
    const hostile = new Proxy({}, { ownKeys() { throw new Error("no keys"); } });
    expect(() => buildReport({ ...fullOpenai(), toolResponseMetadata: hostile }, env)).not.toThrow();
  });
});

describe("runWidgetStateProbe", () => {
  it("handles sync, promise, throwing, and missing setters", async () => {
    const store: { widgetState?: unknown; setWidgetState: (value: unknown) => unknown } = {
      setWidgetState(value) { this.widgetState = value; },
    };
    const sync = await runWidgetStateProbe(store, "nonce-123");
    expect(sync).toMatchObject({ ok: true, sync: true });
    expect(JSON.stringify(sync.readBack)).toContain("nonce-123");

    const promised: { widgetState?: unknown; setWidgetState: (value: unknown) => unknown } = {
      setWidgetState(value) { return Promise.resolve().then(() => { this.widgetState = value; }); },
    };
    expect(await runWidgetStateProbe(promised, "n")).toMatchObject({ ok: true, sync: false });

    const throwing = { setWidgetState() { throw new Error("boom"); } };
    expect(await runWidgetStateProbe(throwing, "n")).toMatchObject({ ok: false, error: "boom" });

    expect(await runWidgetStateProbe({}, "n")).toMatchObject({ ok: false, error: "setWidgetState unavailable" });
  });
});

describe("runDisplayModeProbe", () => {
  it("handles granted, rejected, and missing", async () => {
    const granted = { requestDisplayMode: async ({ mode }: { mode: string }) => ({ mode }) };
    expect(await runDisplayModeProbe(granted, "fullscreen")).toEqual({ ok: true, granted: "fullscreen" });

    const rejected = { requestDisplayMode: async () => { throw new Error("denied"); } };
    expect(await runDisplayModeProbe(rejected, "inline")).toMatchObject({ ok: false, error: "denied" });

    expect(await runDisplayModeProbe({}, "fullscreen")).toEqual({ ok: false, error: "requestDisplayMode unavailable" });
  });
});

describe("runNetworkProbe", () => {
  it("distinguishes blocked from reachable", async () => {
    const blocked = await runNetworkProbe((async () => { throw new TypeError("Failed to fetch"); }) as typeof fetch, "https://x.test/");
    expect(blocked.blocked).toBe(true);
    const reachable = await runNetworkProbe((async () => ({ status: 200 })) as unknown as typeof fetch, "https://x.test/");
    expect(reachable.blocked).toBe(false);
    expect(reachable.detail).toContain("200");
  });
});

describe("formatReport", () => {
  it("is stable and mentions absence", () => {
    expect(formatReport(buildReport(undefined, env))).toContain("window.openai: absent");
    const text = formatReport(buildReport(fullOpenai(), env));
    expect(text).toContain("toolOutput.marker: S-1");
    expect(text).toContain("metadata.marker: M-1");
  });

  it("distinguishes absent globals from unserializable ones", () => {
    const absent = formatReport(buildReport(undefined, env));
    expect(absent).toContain("theme: (absent)");
    expect(absent).not.toContain("(unserializable)");
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    expect(formatReport(buildReport({ safeArea: circular }, env))).toContain("safeArea: (unserializable)");
  });
});
