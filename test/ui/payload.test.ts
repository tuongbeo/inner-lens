import { describe, expect, it } from "vitest";
import type { HostSnapshot } from "../../src/ui/host.js";
import { resolveChartPayload } from "../../src/ui/payload.js";

const snap = (structured: unknown, meta?: unknown): HostSnapshot => ({ structured, meta, theme: null });

describe("resolveChartPayload", () => {
  const vm = { kind: "bazi-view-model" };
  it("resolves system and presentation when schema and system match", () => {
    const r = resolveChartPayload(snap({ viewModel: vm }, { chartPresentation: { schemaVersion: 1, system: "bazi" } }));
    expect(r.system).toBe("bazi");
    expect(r.viewModel).toBe(vm);
    expect(r.presentation).toEqual({ schemaVersion: 1, system: "bazi" });
  });
  it.each([
    ["missing meta", undefined],
    ["null meta", null],
    ["schemaVersion 2", { chartPresentation: { schemaVersion: 2, system: "bazi" } }],
    ["system mismatch", { chartPresentation: { schemaVersion: 1, system: "ziwei" } }],
  ])("presentation is null for %s but viewModel is kept", (_n, meta) => {
    const r = resolveChartPayload(snap({ viewModel: vm }, meta));
    expect(r.presentation).toBeNull();
    expect(r.viewModel).toBe(vm);
    expect(r.system).toBe("bazi");
  });
  it("system is null when nothing identifies one", () => {
    expect(resolveChartPayload(snap({ viewModel: { kind: "other" } })).system).toBeNull();
    expect(resolveChartPayload(snap({})).system).toBeNull();
    expect(resolveChartPayload(snap(undefined))).toEqual({ system: null, viewModel: null, presentation: null });
  });
  it("falls back to data.system and rawProfile", () => {
    const raw = { palaces: [] };
    const r = resolveChartPayload(snap({ system: "ziwei", rawProfile: raw }));
    expect(r.system).toBe("ziwei");
    expect(r.viewModel).toBe(raw);
  });
  it("unwraps a structuredContent wrapper", () => {
    const r = resolveChartPayload(snap({ structuredContent: { viewModel: { kind: "liuyao-view-model" } } }));
    expect(r.system).toBe("liuyao");
  });
});
