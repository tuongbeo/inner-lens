import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { displayText, el, hasOwn } from "../../src/ui/dom.js";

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
  it("displayText never stringifies an object to [object Object]", () => {
    expect(displayText({ nested: 1 })).toBe("không có");
    expect(displayText({ nested: 1 }, "—")).toBe("—");
    expect(displayText({ source: "a", translated: { x: 1 } }, "—")).toBe("—");
    expect(displayText({ source: "a", translated: "" }, "—")).toBe("—");
    expect(displayText(0)).toBe("0");
  });
});

describe("hasOwn", () => {
  it("is an own-property check that tolerates null and ignores the prototype chain", () => {
    expect(hasOwn({ a: 1 }, "a")).toBe(true);
    expect(hasOwn({ a: 1 }, "toString")).toBe(false);
    expect(hasOwn(Object.create({ a: 1 }), "a")).toBe(false);
    expect(hasOwn(null, "a")).toBe(false);
    expect(hasOwn(undefined, "a")).toBe(false);
  });
});
