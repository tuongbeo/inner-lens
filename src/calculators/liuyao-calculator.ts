import type { CalculationRequest, CalculatorPort, LiuyaoLineValue } from "../core/contracts.js";
import { parseCanonicalId } from "../standards/canonical-id.js";
import type {
  LiuyaoHexagramDisplay,
  LiuyaoLineDisplay,
  LiuyaoRequestContext,
  LiuyaoTransitionalEnvelope,
} from "./liuyao/types.js";

const trigrams = {
  "111": { name: "Qian", chinese: "乾", element: "Metal" },
  "110": { name: "Dui", chinese: "兌", element: "Metal" },
  "101": { name: "Li", chinese: "離", element: "Fire" },
  "100": { name: "Zhen", chinese: "震", element: "Wood" },
  "011": { name: "Xun", chinese: "巽", element: "Wood" },
  "010": { name: "Kan", chinese: "坎", element: "Water" },
  "001": { name: "Gen", chinese: "艮", element: "Earth" },
  "000": { name: "Kun", chinese: "坤", element: "Earth" },
} as const;

const order = ["111", "110", "101", "100", "011", "010", "001", "000"] as const;
const kingWen = [
  [1, 10, 13, 25, 44, 6, 33, 12], [43, 58, 49, 17, 28, 47, 31, 45],
  [14, 38, 30, 21, 50, 64, 56, 35], [34, 54, 55, 51, 32, 40, 62, 16],
  [9, 61, 37, 42, 57, 59, 53, 20], [5, 60, 63, 3, 48, 29, 39, 8],
  [26, 41, 22, 27, 18, 4, 52, 23], [11, 19, 36, 24, 46, 7, 15, 2],
] as const;

const hexagramNames = [
  "", "The Creative", "The Receptive", "Difficulty at the Beginning", "Youthful Folly", "Waiting", "Conflict", "The Army", "Holding Together",
  "Small Taming", "Treading", "Peace", "Standstill", "Fellowship", "Great Possession", "Modesty", "Enthusiasm", "Following", "Work on the Decayed",
  "Approach", "Contemplation", "Biting Through", "Grace", "Splitting Apart", "Return", "Innocence", "Great Taming", "Nourishment", "Great Exceeding",
  "The Abysmal", "The Clinging", "Influence", "Duration", "Retreat", "Great Power", "Progress", "Darkening of the Light", "The Family", "Opposition",
  "Obstruction", "Deliverance", "Decrease", "Increase", "Breakthrough", "Coming to Meet", "Gathering Together", "Pushing Upward", "Oppression", "The Well",
  "Revolution", "The Cauldron", "The Arousing", "Keeping Still", "Development", "The Marrying Maiden", "Abundance", "The Wanderer", "The Gentle",
  "The Joyous", "Dispersion", "Limitation", "Inner Truth", "Small Exceeding", "After Completion", "Before Completion",
] as const;

function describeHexagram(bits: string): LiuyaoHexagramDisplay {
  const lowerBits = bits.slice(0, 3) as keyof typeof trigrams;
  const upperBits = bits.slice(3) as keyof typeof trigrams;
  const upperIndex = order.indexOf(upperBits);
  const lowerIndex = order.indexOf(lowerBits);
  const kingWenNumber = kingWen[upperIndex][lowerIndex];
  return {
    kingWenNumber,
    name: hexagramNames[kingWenNumber],
    binary: bits,
    lowerTrigram: trigrams[lowerBits],
    upperTrigram: trigrams[upperBits],
  };
}

function lineDisplay(values: readonly LiuyaoLineValue[]): LiuyaoLineDisplay[] {
  return values.map((value, index) => {
    const position = (index + 1) as LiuyaoLineDisplay["position"];
    return {
      position,
      value,
      polarity: value === 7 || value === 9 ? "yang" : "yin",
      changing: value === 6 || value === 9,
    };
  });
}

/** Deterministic, interpretation-free conversion of six coin-method line values. */
export class LiuyaoCalculator implements CalculatorPort {
  async calculate(request: CalculationRequest): Promise<LiuyaoTransitionalEnvelope> {
    if (request.system !== "liuyao" || !request.liuyao) throw new Error("Six Liuyao line values are required.");
    const values = request.liuyao.lines;
    if (values.length !== 6 || values.some((value) => ![6, 7, 8, 9].includes(value))) {
      throw new Error("Liuyao lines must contain exactly six values (6, 7, 8, or 9), bottom line first.");
    }
    const primaryBits = values.map((value) => value === 7 || value === 9 ? "1" : "0").join("");
    const changedBits = values.map((value) => value === 6 ? "1" : value === 9 ? "0" : value === 7 ? "1" : "0").join("");
    const changingLines = values.flatMap((value, index) =>
      value === 6 || value === 9 ? [(index + 1) as LiuyaoLineDisplay["position"]] : []
    );

    const primary = describeHexagram(primaryBits);
    const changed = changingLines.length ? describeHexagram(changedBits) : null;
    const context: LiuyaoRequestContext = {};
    if (request.liuyao.question !== undefined) context.question = request.liuyao.question;
    if (request.liuyao.castAt !== undefined) context.castAt = request.liuyao.castAt;
    if (request.liuyao.timezone !== undefined) context.timezone = request.liuyao.timezone;

    return {
      system: "liuyao",
      schemaVersion: "omds.liuyao-reading.v1",
      schoolProfileId: parseCanonicalId("liuyao.school.jingfang-zengshan.v1"),
      lineOrder: "bottom-to-top",
      provenance: [],
      context,
      display: {
        lines: lineDisplay(values),
        changingLines,
        primary,
        changed,
      },
      assumptions: [
        "Lines are supplied and returned from bottom to top.",
        "Values use the three-coin convention: 6 old yin, 7 young yang, 8 young yin, and 9 old yang.",
        "The calculation is structural and does not provide a prediction or certainty claim.",
      ],
    };
  }
}
