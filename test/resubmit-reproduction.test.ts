import { expect, test } from "vitest";
import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";

test("manual six-line calculation succeeds without casting time", async () => {
  const result = await new LiuyaoCalculator().calculate({ system: "liuyao", liuyao: { lines: [7,8,9,7,8,6] } });
  expect(result.lines).toHaveLength(6);
  expect(result.lines.filter(line => line.changing).map(line => line.position)).toEqual([3,6]);
  expect(result.lines.every(line => line.spiritId === null)).toBe(true);
});
