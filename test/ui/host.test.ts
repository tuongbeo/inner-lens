import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { applyTheme, readHostSnapshot } from "../../src/ui/host.js";

describe("readHostSnapshot", () => {
  it("returns empty fields for undefined", () => {
    expect(readHostSnapshot(undefined)).toEqual({ structured: undefined, meta: undefined, theme: null });
  });
  it("reads toolOutput, toolResponseMetadata and theme", () => {
    expect(readHostSnapshot({ toolOutput: { a: 1 }, toolResponseMetadata: { b: 2 }, theme: "dark" })).toEqual({
      structured: { a: 1 },
      meta: { b: 2 },
      theme: "dark",
    });
  });
  it("rejects unknown themes", () => {
    expect(readHostSnapshot({ theme: "purple" }).theme).toBeNull();
  });
  it("does not throw when property reads throw", () => {
    const hostile = new Proxy({}, { get() { throw new Error("boom"); } });
    expect(readHostSnapshot(hostile)).toEqual({ structured: undefined, meta: undefined, theme: null });
  });
});

describe("applyTheme", () => {
  const doc = () => new JSDOM("<!doctype html><html><body></body></html>").window.document;
  it("uses the host theme when present", () => {
    const d = doc();
    applyTheme(d, { structured: undefined, meta: undefined, theme: "dark" }, false);
    expect(d.documentElement.getAttribute("data-theme")).toBe("dark");
  });
  it("falls back to prefers-color-scheme", () => {
    const d = doc();
    applyTheme(d, { structured: undefined, meta: undefined, theme: null }, true);
    expect(d.documentElement.getAttribute("data-theme")).toBe("dark");
    applyTheme(d, { structured: undefined, meta: undefined, theme: null }, null);
    expect(d.documentElement.getAttribute("data-theme")).toBe("light");
  });
});
