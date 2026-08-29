import { describe, expect, it } from "vitest";
import { branchElement, generates, overcomes, stemElement } from "../src/calculators/ganzhi-elements.js";

describe("ganzhi-elements", () => {
  it("maps every stem and branch to its five element", () => {
    expect(stemElement("甲")).toBe("wood");
    expect(stemElement("庚")).toBe("metal");
    expect(branchElement("子")).toBe("water");
    expect(branchElement("辰")).toBe("earth");
  });

  it("computes the generating and overcoming cycles", () => {
    expect(generates("wood")).toBe("fire");
    expect(generates("water")).toBe("wood");
    expect(overcomes("wood")).toBe("earth");
    expect(overcomes("metal")).toBe("wood");
  });
});
