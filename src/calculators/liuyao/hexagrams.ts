import type { LiuyaoLineValue } from "../../core/contracts.js";
import { liuyaoStaticTables } from "./generated/static-tables.js";
import type { HexagramFact } from "./types.js";

const hexagramByBinary = new Map(
  liuyaoStaticTables.hexagrams.map((hexagram) => [hexagram.binary, hexagram] as const),
);

function primaryBit(value: LiuyaoLineValue): "0" | "1" {
  return value === 7 || value === 9 ? "1" : "0";
}

function changedBit(value: LiuyaoLineValue): "0" | "1" {
  if (value === 6) return "1";
  if (value === 9) return "0";
  return primaryBit(value);
}

function factForBinary(binary: string): HexagramFact {
  const fact = hexagramByBinary.get(binary);
  if (!fact) throw new Error(`Unknown Liuyao hexagram binary: ${binary}`);
  return { ...fact };
}

/** Resolve primary and, when applicable, changed hexagrams from bottom-to-top lines. */
export function deriveHexagrams(lines: readonly LiuyaoLineValue[]): {
  primary: HexagramFact;
  changed: HexagramFact | null;
} {
  if (lines.length !== 6) {
    throw new Error("Liuyao hexagram derivation requires exactly six bottom-to-top lines.");
  }

  const primaryBinary = lines.map(primaryBit).join("");
  const hasMovingLine = lines.some((value) => value === 6 || value === 9);

  return {
    primary: factForBinary(primaryBinary),
    changed: hasMovingLine ? factForBinary(lines.map(changedBit).join("")) : null,
  };
}
