import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { displayText, el } from "../../src/ui/dom.js";

describe("dom helpers", () => {
  it("el never parses markup", () => {
    const doc = new JSDOM("<!doctype html><body></body>").window.document;
    const s = "<img src=x onerror=alert(1)>";
    const p = el(doc, "p", "x", s);
    expect(p.children.length).toBe(0);
    expect(p.textContent).toBe(s);
  });
  it("displayText handles DisplayValue, strings and absence", () => {
    expect(displayText({ source: "甲", translated: "Giáp", isTranslated: true })).toBe("Giáp");
    expect(displayText("abc")).toBe("abc");
    expect(displayText(undefined)).toBe("không có");
    expect(displayText(null, "x")).toBe("x");
  });
});
