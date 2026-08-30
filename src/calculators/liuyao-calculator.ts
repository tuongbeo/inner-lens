import type { CalculationRequest, CalculatorPort, LiuyaoLineValue } from "../core/contracts.js";
import { parseCanonicalId } from "../standards/canonical-id.js";
import type { HexagramFact, LiuyaoLineFact, LiuyaoReading } from "./liuyao/types.js";

const trigrams = {
  "111": { slug: "qian", name: "Qian", chinese: "乾", element: "metal" },
  "110": { slug: "dui", name: "Dui", chinese: "兌", element: "metal" },
  "101": { slug: "li", name: "Li", chinese: "離", element: "fire" },
  "100": { slug: "zhen", name: "Zhen", chinese: "震", element: "wood" },
  "011": { slug: "xun", name: "Xun", chinese: "巽", element: "wood" },
  "010": { slug: "kan", name: "Kan", chinese: "坎", element: "water" },
  "001": { slug: "gen", name: "Gen", chinese: "艮", element: "earth" },
  "000": { slug: "kun", name: "Kun", chinese: "坤", element: "earth" },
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

const generationMasks = ["000000", "100000", "110000", "111000", "111100", "111110", "111010", "000010"] as const;
const generationSlugs = ["pure", "first", "second", "third", "fourth", "fifth", "wandering-soul", "returning-soul"] as const;
const worldLines = [6, 1, 2, 3, 4, 5, 4, 3] as const;
const responseLines = [3, 4, 5, 6, 1, 2, 1, 6] as const;

function xorBits(left: string, right: string): string {
  return [...left].map((bit, index) => bit === right[index] ? "0" : "1").join("");
}

function palaceFacts(bits: string) {
  for (const palaceBits of order) {
    const base = `${palaceBits}${palaceBits}`;
    const generationIndex = generationMasks.findIndex((mask) => xorBits(base, mask) === bits);
    if (generationIndex >= 0) {
      const palace = trigrams[palaceBits];
      return {
        palaceId: parseCanonicalId(`liuyao.palace.${palace.slug}`),
        palaceElementId: parseCanonicalId(`common.element.${palace.element}`),
        generationId: parseCanonicalId(`liuyao.generation.${generationSlugs[generationIndex]}`),
        worldLine: worldLines[generationIndex],
        responseLine: responseLines[generationIndex],
      };
    }
  }
  throw new Error(`Unable to derive Liuyao palace facts for ${bits}.`);
}

function describeHexagram(bits: string): { fact: HexagramFact; display: Record<string, unknown> } {
  const lowerBits = bits.slice(0, 3) as keyof typeof trigrams;
  const upperBits = bits.slice(3) as keyof typeof trigrams;
  const upperIndex = order.indexOf(upperBits);
  const lowerIndex = order.indexOf(lowerBits);
  const kingWenNumber = kingWen[upperIndex][lowerIndex];
  return {
    fact: {
      id: parseCanonicalId(`liuyao.hexagram.${String(kingWenNumber).padStart(2, "0")}`),
      kingWenNumber,
      binary: bits,
      lowerTrigramId: parseCanonicalId(`liuyao.trigram.${trigrams[lowerBits].slug}`),
      upperTrigramId: parseCanonicalId(`liuyao.trigram.${trigrams[upperBits].slug}`),
      ...palaceFacts(bits),
    },
    display: {
      name: hexagramNames[kingWenNumber],
      lowerTrigram: trigrams[lowerBits],
      upperTrigram: trigrams[upperBits],
    },
  };
}

const unassignedStemId = parseCanonicalId("common.stem.unassigned");
const unassignedBranchId = parseCanonicalId("common.branch.unassigned");
const unassignedElementId = parseCanonicalId("common.element.unassigned");
const unassignedRelationId = parseCanonicalId("liuyao.relation.unassigned");
const unassignedSpiritId = parseCanonicalId("liuyao.spirit.unassigned");

function lineFacts(values: CalculationRequest & { system: "liuyao" }, primary: HexagramFact): LiuyaoLineFact[] {
  return values.liuyao.lines.map((value: LiuyaoLineValue, index) => {
    const position = (index + 1) as LiuyaoLineFact["position"];
    const roleIds = [];
    if (position === primary.worldLine) roleIds.push(parseCanonicalId("liuyao.role.world"));
    if (position === primary.responseLine) roleIds.push(parseCanonicalId("liuyao.role.response"));
    return {
      position,
      value,
      polarityId: parseCanonicalId(`liuyao.polarity.${value === 7 || value === 9 ? "yang" : "yin"}`),
      changing: value === 6 || value === 9,
      stemId: unassignedStemId,
      branchId: unassignedBranchId,
      elementId: unassignedElementId,
      relationId: unassignedRelationId,
      spiritId: unassignedSpiritId,
      roleIds,
      stateIds: [],
      hiddenLine: null,
    };
  });
}

/** Deterministic, interpretation-free conversion of six coin-method line values. */
export class LiuyaoCalculator implements CalculatorPort {
  async calculate(request: CalculationRequest): Promise<LiuyaoReading> {
    if (request.system !== "liuyao" || !request.liuyao) throw new Error("Six Liuyao line values are required.");
    const values = request.liuyao.lines;
    if (values.length !== 6 || values.some((value) => ![6, 7, 8, 9].includes(value))) {
      throw new Error("Liuyao lines must contain exactly six values (6, 7, 8, or 9), bottom line first.");
    }
    const primaryBits = values.map((value) => value === 7 || value === 9 ? "1" : "0").join("");
    const changedBits = values.map((value) => value === 6 ? "1" : value === 9 ? "0" : value === 7 ? "1" : "0").join("");
    const changingLines = values.flatMap((value, index) => value === 6 || value === 9 ? [index + 1] : []);

    const primary = describeHexagram(primaryBits);
    const changed = changingLines.length ? describeHexagram(changedBits) : null;
    const context = Object.fromEntries(Object.entries({
      question: request.liuyao.question,
      castAt: request.liuyao.castAt,
      timezone: request.liuyao.timezone,
    }).filter(([, value]) => value !== undefined));

    const result: LiuyaoReading = {
      system: "liuyao",
      schemaVersion: "omds.liuyao-reading.v1",
      schoolProfileId: parseCanonicalId("liuyao.school.jingfang-zengshan.v1"),
      lineOrder: "bottom-to-top",
      primary: primary.fact,
      changed: changed?.fact ?? null,
      lines: lineFacts(request, primary.fact),
      ganzhi: null,
      provenance: [],
      context,
      display: {
        changingLines,
        primary: primary.display,
        changed: changed?.display ?? null,
      },
      assumptions: [
        "Lines are supplied and returned from bottom to top.",
        "Values use the three-coin convention: 6 old yin, 7 young yang, 8 young yin, and 9 old yang.",
        "The calculation is structural and does not provide a prediction or certainty claim.",
      ],
    };
    return result;
  }
}
