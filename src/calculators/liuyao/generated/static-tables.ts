import type { HexagramFact } from "../types.js";
import type { CanonicalId } from "../../../standards/canonical-id.js";
import type { SourceRef } from "../../../standards/types.js";

export interface LiuyaoStaticNajiaAssignment {
  readonly stemId: CanonicalId | null;
  readonly branchId: CanonicalId;
  readonly elementId: CanonicalId;
}

export interface LiuyaoStaticTrigramDisplay {
  readonly name: string;
  readonly chinese: string;
  readonly element: string;
}

export interface LiuyaoStaticHexagramDisplay {
  readonly name: string;
  readonly lowerTrigram: Readonly<LiuyaoStaticTrigramDisplay>;
  readonly upperTrigram: Readonly<LiuyaoStaticTrigramDisplay>;
}

export interface LiuyaoStaticTables {
  readonly sourceId: "yigram-najia-rules";
  readonly revision: "0bb53f14c1cd379afeeccaa5a3dbb8531686ffe9";
  readonly auditStatus: "upstream-unaudited-draft";
  readonly provenance: readonly Readonly<SourceRef>[];
  readonly displayByHexagramId: Readonly<Record<CanonicalId, Readonly<LiuyaoStaticHexagramDisplay>>>;
  readonly hexagrams: readonly Readonly<HexagramFact>[];
  readonly najiaByTrigram: Readonly<Record<string, readonly LiuyaoStaticNajiaAssignment[]>>;
}

function deepFreeze<T>(value: T, seen: WeakSet<object> = new WeakSet()): T {
  if (typeof value !== "object" || value === null) return value;
  const object = value as object;
  if (seen.has(object)) return value;
  seen.add(object);
  for (const child of Object.values(object)) deepFreeze(child, seen);
  return Object.freeze(value);
}

const generatedLiuyaoStaticTables = {
  "auditStatus": "upstream-unaudited-draft",
  "displayByHexagramId": {
    "liuyao.hexagram.01": {
      "lowerTrigram": {
        "chinese": "乾",
        "element": "Metal",
        "name": "Qian"
      },
      "name": "Heaven",
      "upperTrigram": {
        "chinese": "乾",
        "element": "Metal",
        "name": "Qian"
      }
    },
    "liuyao.hexagram.02": {
      "lowerTrigram": {
        "chinese": "坤",
        "element": "Earth",
        "name": "Kun"
      },
      "name": "Earth",
      "upperTrigram": {
        "chinese": "坤",
        "element": "Earth",
        "name": "Kun"
      }
    },
    "liuyao.hexagram.03": {
      "lowerTrigram": {
        "chinese": "震",
        "element": "Wood",
        "name": "Zhen"
      },
      "name": "Sprouting",
      "upperTrigram": {
        "chinese": "坎",
        "element": "Water",
        "name": "Kan"
      }
    },
    "liuyao.hexagram.04": {
      "lowerTrigram": {
        "chinese": "坎",
        "element": "Water",
        "name": "Kan"
      },
      "name": "Youthful Folly",
      "upperTrigram": {
        "chinese": "艮",
        "element": "Earth",
        "name": "Gen"
      }
    },
    "liuyao.hexagram.05": {
      "lowerTrigram": {
        "chinese": "乾",
        "element": "Metal",
        "name": "Qian"
      },
      "name": "Waiting",
      "upperTrigram": {
        "chinese": "坎",
        "element": "Water",
        "name": "Kan"
      }
    },
    "liuyao.hexagram.06": {
      "lowerTrigram": {
        "chinese": "坎",
        "element": "Water",
        "name": "Kan"
      },
      "name": "Conflict",
      "upperTrigram": {
        "chinese": "乾",
        "element": "Metal",
        "name": "Qian"
      }
    },
    "liuyao.hexagram.07": {
      "lowerTrigram": {
        "chinese": "坎",
        "element": "Water",
        "name": "Kan"
      },
      "name": "Army",
      "upperTrigram": {
        "chinese": "坤",
        "element": "Earth",
        "name": "Kun"
      }
    },
    "liuyao.hexagram.08": {
      "lowerTrigram": {
        "chinese": "坤",
        "element": "Earth",
        "name": "Kun"
      },
      "name": "Holding Together",
      "upperTrigram": {
        "chinese": "坎",
        "element": "Water",
        "name": "Kan"
      }
    },
    "liuyao.hexagram.09": {
      "lowerTrigram": {
        "chinese": "乾",
        "element": "Metal",
        "name": "Qian"
      },
      "name": "Small Accumulation",
      "upperTrigram": {
        "chinese": "巽",
        "element": "Wood",
        "name": "Xun"
      }
    },
    "liuyao.hexagram.10": {
      "lowerTrigram": {
        "chinese": "兌",
        "element": "Metal",
        "name": "Dui"
      },
      "name": "Treading",
      "upperTrigram": {
        "chinese": "乾",
        "element": "Metal",
        "name": "Qian"
      }
    },
    "liuyao.hexagram.11": {
      "lowerTrigram": {
        "chinese": "乾",
        "element": "Metal",
        "name": "Qian"
      },
      "name": "Peace",
      "upperTrigram": {
        "chinese": "坤",
        "element": "Earth",
        "name": "Kun"
      }
    },
    "liuyao.hexagram.12": {
      "lowerTrigram": {
        "chinese": "坤",
        "element": "Earth",
        "name": "Kun"
      },
      "name": "Standstill",
      "upperTrigram": {
        "chinese": "乾",
        "element": "Metal",
        "name": "Qian"
      }
    },
    "liuyao.hexagram.13": {
      "lowerTrigram": {
        "chinese": "離",
        "element": "Fire",
        "name": "Li"
      },
      "name": "Fellowship",
      "upperTrigram": {
        "chinese": "乾",
        "element": "Metal",
        "name": "Qian"
      }
    },
    "liuyao.hexagram.14": {
      "lowerTrigram": {
        "chinese": "乾",
        "element": "Metal",
        "name": "Qian"
      },
      "name": "Great Possession",
      "upperTrigram": {
        "chinese": "離",
        "element": "Fire",
        "name": "Li"
      }
    },
    "liuyao.hexagram.15": {
      "lowerTrigram": {
        "chinese": "艮",
        "element": "Earth",
        "name": "Gen"
      },
      "name": "Modesty",
      "upperTrigram": {
        "chinese": "坤",
        "element": "Earth",
        "name": "Kun"
      }
    },
    "liuyao.hexagram.16": {
      "lowerTrigram": {
        "chinese": "坤",
        "element": "Earth",
        "name": "Kun"
      },
      "name": "Enthusiasm",
      "upperTrigram": {
        "chinese": "震",
        "element": "Wood",
        "name": "Zhen"
      }
    },
    "liuyao.hexagram.17": {
      "lowerTrigram": {
        "chinese": "震",
        "element": "Wood",
        "name": "Zhen"
      },
      "name": "Following",
      "upperTrigram": {
        "chinese": "兌",
        "element": "Metal",
        "name": "Dui"
      }
    },
    "liuyao.hexagram.18": {
      "lowerTrigram": {
        "chinese": "巽",
        "element": "Wood",
        "name": "Xun"
      },
      "name": "Corruption",
      "upperTrigram": {
        "chinese": "艮",
        "element": "Earth",
        "name": "Gen"
      }
    },
    "liuyao.hexagram.19": {
      "lowerTrigram": {
        "chinese": "兌",
        "element": "Metal",
        "name": "Dui"
      },
      "name": "Approach",
      "upperTrigram": {
        "chinese": "坤",
        "element": "Earth",
        "name": "Kun"
      }
    },
    "liuyao.hexagram.20": {
      "lowerTrigram": {
        "chinese": "坤",
        "element": "Earth",
        "name": "Kun"
      },
      "name": "Contemplation",
      "upperTrigram": {
        "chinese": "巽",
        "element": "Wood",
        "name": "Xun"
      }
    },
    "liuyao.hexagram.21": {
      "lowerTrigram": {
        "chinese": "震",
        "element": "Wood",
        "name": "Zhen"
      },
      "name": "Biting Through",
      "upperTrigram": {
        "chinese": "離",
        "element": "Fire",
        "name": "Li"
      }
    },
    "liuyao.hexagram.22": {
      "lowerTrigram": {
        "chinese": "離",
        "element": "Fire",
        "name": "Li"
      },
      "name": "Grace",
      "upperTrigram": {
        "chinese": "艮",
        "element": "Earth",
        "name": "Gen"
      }
    },
    "liuyao.hexagram.23": {
      "lowerTrigram": {
        "chinese": "坤",
        "element": "Earth",
        "name": "Kun"
      },
      "name": "Stripping Away",
      "upperTrigram": {
        "chinese": "艮",
        "element": "Earth",
        "name": "Gen"
      }
    },
    "liuyao.hexagram.24": {
      "lowerTrigram": {
        "chinese": "震",
        "element": "Wood",
        "name": "Zhen"
      },
      "name": "Return",
      "upperTrigram": {
        "chinese": "坤",
        "element": "Earth",
        "name": "Kun"
      }
    },
    "liuyao.hexagram.25": {
      "lowerTrigram": {
        "chinese": "震",
        "element": "Wood",
        "name": "Zhen"
      },
      "name": "No Embroiling",
      "upperTrigram": {
        "chinese": "乾",
        "element": "Metal",
        "name": "Qian"
      }
    },
    "liuyao.hexagram.26": {
      "lowerTrigram": {
        "chinese": "乾",
        "element": "Metal",
        "name": "Qian"
      },
      "name": "Great Restraint",
      "upperTrigram": {
        "chinese": "艮",
        "element": "Earth",
        "name": "Gen"
      }
    },
    "liuyao.hexagram.27": {
      "lowerTrigram": {
        "chinese": "震",
        "element": "Wood",
        "name": "Zhen"
      },
      "name": "Nourishment",
      "upperTrigram": {
        "chinese": "艮",
        "element": "Earth",
        "name": "Gen"
      }
    },
    "liuyao.hexagram.28": {
      "lowerTrigram": {
        "chinese": "巽",
        "element": "Wood",
        "name": "Xun"
      },
      "name": "Great Exceeding",
      "upperTrigram": {
        "chinese": "兌",
        "element": "Metal",
        "name": "Dui"
      }
    },
    "liuyao.hexagram.29": {
      "lowerTrigram": {
        "chinese": "坎",
        "element": "Water",
        "name": "Kan"
      },
      "name": "Abyss",
      "upperTrigram": {
        "chinese": "坎",
        "element": "Water",
        "name": "Kan"
      }
    },
    "liuyao.hexagram.30": {
      "lowerTrigram": {
        "chinese": "離",
        "element": "Fire",
        "name": "Li"
      },
      "name": "Fire",
      "upperTrigram": {
        "chinese": "離",
        "element": "Fire",
        "name": "Li"
      }
    },
    "liuyao.hexagram.31": {
      "lowerTrigram": {
        "chinese": "艮",
        "element": "Earth",
        "name": "Gen"
      },
      "name": "Mutual Influence",
      "upperTrigram": {
        "chinese": "兌",
        "element": "Metal",
        "name": "Dui"
      }
    },
    "liuyao.hexagram.32": {
      "lowerTrigram": {
        "chinese": "巽",
        "element": "Wood",
        "name": "Xun"
      },
      "name": "Duration",
      "upperTrigram": {
        "chinese": "震",
        "element": "Wood",
        "name": "Zhen"
      }
    },
    "liuyao.hexagram.33": {
      "lowerTrigram": {
        "chinese": "艮",
        "element": "Earth",
        "name": "Gen"
      },
      "name": "Retreat",
      "upperTrigram": {
        "chinese": "乾",
        "element": "Metal",
        "name": "Qian"
      }
    },
    "liuyao.hexagram.34": {
      "lowerTrigram": {
        "chinese": "乾",
        "element": "Metal",
        "name": "Qian"
      },
      "name": "Great Power",
      "upperTrigram": {
        "chinese": "震",
        "element": "Wood",
        "name": "Zhen"
      }
    },
    "liuyao.hexagram.35": {
      "lowerTrigram": {
        "chinese": "坤",
        "element": "Earth",
        "name": "Kun"
      },
      "name": "Progress",
      "upperTrigram": {
        "chinese": "離",
        "element": "Fire",
        "name": "Li"
      }
    },
    "liuyao.hexagram.36": {
      "lowerTrigram": {
        "chinese": "離",
        "element": "Fire",
        "name": "Li"
      },
      "name": "Darkening Light",
      "upperTrigram": {
        "chinese": "坤",
        "element": "Earth",
        "name": "Kun"
      }
    },
    "liuyao.hexagram.37": {
      "lowerTrigram": {
        "chinese": "離",
        "element": "Fire",
        "name": "Li"
      },
      "name": "Family",
      "upperTrigram": {
        "chinese": "巽",
        "element": "Wood",
        "name": "Xun"
      }
    },
    "liuyao.hexagram.38": {
      "lowerTrigram": {
        "chinese": "兌",
        "element": "Metal",
        "name": "Dui"
      },
      "name": "Opposition",
      "upperTrigram": {
        "chinese": "離",
        "element": "Fire",
        "name": "Li"
      }
    },
    "liuyao.hexagram.39": {
      "lowerTrigram": {
        "chinese": "艮",
        "element": "Earth",
        "name": "Gen"
      },
      "name": "Obstruction",
      "upperTrigram": {
        "chinese": "坎",
        "element": "Water",
        "name": "Kan"
      }
    },
    "liuyao.hexagram.40": {
      "lowerTrigram": {
        "chinese": "坎",
        "element": "Water",
        "name": "Kan"
      },
      "name": "Deliverance",
      "upperTrigram": {
        "chinese": "震",
        "element": "Wood",
        "name": "Zhen"
      }
    },
    "liuyao.hexagram.41": {
      "lowerTrigram": {
        "chinese": "兌",
        "element": "Metal",
        "name": "Dui"
      },
      "name": "Decrease",
      "upperTrigram": {
        "chinese": "艮",
        "element": "Earth",
        "name": "Gen"
      }
    },
    "liuyao.hexagram.42": {
      "lowerTrigram": {
        "chinese": "震",
        "element": "Wood",
        "name": "Zhen"
      },
      "name": "Increase",
      "upperTrigram": {
        "chinese": "巽",
        "element": "Wood",
        "name": "Xun"
      }
    },
    "liuyao.hexagram.43": {
      "lowerTrigram": {
        "chinese": "乾",
        "element": "Metal",
        "name": "Qian"
      },
      "name": "Breakthrough",
      "upperTrigram": {
        "chinese": "兌",
        "element": "Metal",
        "name": "Dui"
      }
    },
    "liuyao.hexagram.44": {
      "lowerTrigram": {
        "chinese": "巽",
        "element": "Wood",
        "name": "Xun"
      },
      "name": "Encounter",
      "upperTrigram": {
        "chinese": "乾",
        "element": "Metal",
        "name": "Qian"
      }
    },
    "liuyao.hexagram.45": {
      "lowerTrigram": {
        "chinese": "坤",
        "element": "Earth",
        "name": "Kun"
      },
      "name": "Gathering",
      "upperTrigram": {
        "chinese": "兌",
        "element": "Metal",
        "name": "Dui"
      }
    },
    "liuyao.hexagram.46": {
      "lowerTrigram": {
        "chinese": "巽",
        "element": "Wood",
        "name": "Xun"
      },
      "name": "Pushing Upward",
      "upperTrigram": {
        "chinese": "坤",
        "element": "Earth",
        "name": "Kun"
      }
    },
    "liuyao.hexagram.47": {
      "lowerTrigram": {
        "chinese": "坎",
        "element": "Water",
        "name": "Kan"
      },
      "name": "Oppression",
      "upperTrigram": {
        "chinese": "兌",
        "element": "Metal",
        "name": "Dui"
      }
    },
    "liuyao.hexagram.48": {
      "lowerTrigram": {
        "chinese": "巽",
        "element": "Wood",
        "name": "Xun"
      },
      "name": "Well",
      "upperTrigram": {
        "chinese": "坎",
        "element": "Water",
        "name": "Kan"
      }
    },
    "liuyao.hexagram.49": {
      "lowerTrigram": {
        "chinese": "離",
        "element": "Fire",
        "name": "Li"
      },
      "name": "Revolution",
      "upperTrigram": {
        "chinese": "兌",
        "element": "Metal",
        "name": "Dui"
      }
    },
    "liuyao.hexagram.50": {
      "lowerTrigram": {
        "chinese": "巽",
        "element": "Wood",
        "name": "Xun"
      },
      "name": "Cauldron",
      "upperTrigram": {
        "chinese": "離",
        "element": "Fire",
        "name": "Li"
      }
    },
    "liuyao.hexagram.51": {
      "lowerTrigram": {
        "chinese": "震",
        "element": "Wood",
        "name": "Zhen"
      },
      "name": "Thunder",
      "upperTrigram": {
        "chinese": "震",
        "element": "Wood",
        "name": "Zhen"
      }
    },
    "liuyao.hexagram.52": {
      "lowerTrigram": {
        "chinese": "艮",
        "element": "Earth",
        "name": "Gen"
      },
      "name": "Mountain",
      "upperTrigram": {
        "chinese": "艮",
        "element": "Earth",
        "name": "Gen"
      }
    },
    "liuyao.hexagram.53": {
      "lowerTrigram": {
        "chinese": "艮",
        "element": "Earth",
        "name": "Gen"
      },
      "name": "Gradual Progress",
      "upperTrigram": {
        "chinese": "巽",
        "element": "Wood",
        "name": "Xun"
      }
    },
    "liuyao.hexagram.54": {
      "lowerTrigram": {
        "chinese": "兌",
        "element": "Metal",
        "name": "Dui"
      },
      "name": "Marrying Maiden",
      "upperTrigram": {
        "chinese": "震",
        "element": "Wood",
        "name": "Zhen"
      }
    },
    "liuyao.hexagram.55": {
      "lowerTrigram": {
        "chinese": "離",
        "element": "Fire",
        "name": "Li"
      },
      "name": "Abundance",
      "upperTrigram": {
        "chinese": "震",
        "element": "Wood",
        "name": "Zhen"
      }
    },
    "liuyao.hexagram.56": {
      "lowerTrigram": {
        "chinese": "艮",
        "element": "Earth",
        "name": "Gen"
      },
      "name": "Wanderer",
      "upperTrigram": {
        "chinese": "離",
        "element": "Fire",
        "name": "Li"
      }
    },
    "liuyao.hexagram.57": {
      "lowerTrigram": {
        "chinese": "巽",
        "element": "Wood",
        "name": "Xun"
      },
      "name": "Wind",
      "upperTrigram": {
        "chinese": "巽",
        "element": "Wood",
        "name": "Xun"
      }
    },
    "liuyao.hexagram.58": {
      "lowerTrigram": {
        "chinese": "兌",
        "element": "Metal",
        "name": "Dui"
      },
      "name": "Lake",
      "upperTrigram": {
        "chinese": "兌",
        "element": "Metal",
        "name": "Dui"
      }
    },
    "liuyao.hexagram.59": {
      "lowerTrigram": {
        "chinese": "坎",
        "element": "Water",
        "name": "Kan"
      },
      "name": "Dispersion",
      "upperTrigram": {
        "chinese": "巽",
        "element": "Wood",
        "name": "Xun"
      }
    },
    "liuyao.hexagram.60": {
      "lowerTrigram": {
        "chinese": "兌",
        "element": "Metal",
        "name": "Dui"
      },
      "name": "Limitation",
      "upperTrigram": {
        "chinese": "坎",
        "element": "Water",
        "name": "Kan"
      }
    },
    "liuyao.hexagram.61": {
      "lowerTrigram": {
        "chinese": "兌",
        "element": "Metal",
        "name": "Dui"
      },
      "name": "Inner Truth",
      "upperTrigram": {
        "chinese": "巽",
        "element": "Wood",
        "name": "Xun"
      }
    },
    "liuyao.hexagram.62": {
      "lowerTrigram": {
        "chinese": "艮",
        "element": "Earth",
        "name": "Gen"
      },
      "name": "Small Exceeding",
      "upperTrigram": {
        "chinese": "震",
        "element": "Wood",
        "name": "Zhen"
      }
    },
    "liuyao.hexagram.63": {
      "lowerTrigram": {
        "chinese": "離",
        "element": "Fire",
        "name": "Li"
      },
      "name": "After Completion",
      "upperTrigram": {
        "chinese": "坎",
        "element": "Water",
        "name": "Kan"
      }
    },
    "liuyao.hexagram.64": {
      "lowerTrigram": {
        "chinese": "坎",
        "element": "Water",
        "name": "Kan"
      },
      "name": "Before Completion",
      "upperTrigram": {
        "chinese": "離",
        "element": "Fire",
        "name": "Li"
      }
    }
  },
  "hexagrams": [
    {
      "binary": "111111",
      "generationId": "liuyao.generation.native",
      "id": "liuyao.hexagram.01",
      "kingWenNumber": 1,
      "lowerTrigramId": "liuyao.trigram.qian",
      "palaceElementId": "common.element.metal",
      "palaceId": "liuyao.palace.qian",
      "responseLine": 3,
      "upperTrigramId": "liuyao.trigram.qian",
      "worldLine": 6
    },
    {
      "binary": "000000",
      "generationId": "liuyao.generation.native",
      "id": "liuyao.hexagram.02",
      "kingWenNumber": 2,
      "lowerTrigramId": "liuyao.trigram.kun",
      "palaceElementId": "common.element.earth",
      "palaceId": "liuyao.palace.kun",
      "responseLine": 3,
      "upperTrigramId": "liuyao.trigram.kun",
      "worldLine": 6
    },
    {
      "binary": "100010",
      "generationId": "liuyao.generation.second-generation",
      "id": "liuyao.hexagram.03",
      "kingWenNumber": 3,
      "lowerTrigramId": "liuyao.trigram.zhen",
      "palaceElementId": "common.element.water",
      "palaceId": "liuyao.palace.kan",
      "responseLine": 5,
      "upperTrigramId": "liuyao.trigram.kan",
      "worldLine": 2
    },
    {
      "binary": "010001",
      "generationId": "liuyao.generation.fourth-generation",
      "id": "liuyao.hexagram.04",
      "kingWenNumber": 4,
      "lowerTrigramId": "liuyao.trigram.kan",
      "palaceElementId": "common.element.fire",
      "palaceId": "liuyao.palace.li",
      "responseLine": 1,
      "upperTrigramId": "liuyao.trigram.gen",
      "worldLine": 4
    },
    {
      "binary": "111010",
      "generationId": "liuyao.generation.wandering-soul",
      "id": "liuyao.hexagram.05",
      "kingWenNumber": 5,
      "lowerTrigramId": "liuyao.trigram.qian",
      "palaceElementId": "common.element.earth",
      "palaceId": "liuyao.palace.kun",
      "responseLine": 1,
      "upperTrigramId": "liuyao.trigram.kan",
      "worldLine": 4
    },
    {
      "binary": "010111",
      "generationId": "liuyao.generation.wandering-soul",
      "id": "liuyao.hexagram.06",
      "kingWenNumber": 6,
      "lowerTrigramId": "liuyao.trigram.kan",
      "palaceElementId": "common.element.fire",
      "palaceId": "liuyao.palace.li",
      "responseLine": 1,
      "upperTrigramId": "liuyao.trigram.qian",
      "worldLine": 4
    },
    {
      "binary": "010000",
      "generationId": "liuyao.generation.returning-soul",
      "id": "liuyao.hexagram.07",
      "kingWenNumber": 7,
      "lowerTrigramId": "liuyao.trigram.kan",
      "palaceElementId": "common.element.water",
      "palaceId": "liuyao.palace.kan",
      "responseLine": 6,
      "upperTrigramId": "liuyao.trigram.kun",
      "worldLine": 3
    },
    {
      "binary": "000010",
      "generationId": "liuyao.generation.returning-soul",
      "id": "liuyao.hexagram.08",
      "kingWenNumber": 8,
      "lowerTrigramId": "liuyao.trigram.kun",
      "palaceElementId": "common.element.earth",
      "palaceId": "liuyao.palace.kun",
      "responseLine": 6,
      "upperTrigramId": "liuyao.trigram.kan",
      "worldLine": 3
    },
    {
      "binary": "111011",
      "generationId": "liuyao.generation.first-generation",
      "id": "liuyao.hexagram.09",
      "kingWenNumber": 9,
      "lowerTrigramId": "liuyao.trigram.qian",
      "palaceElementId": "common.element.wood",
      "palaceId": "liuyao.palace.xun",
      "responseLine": 4,
      "upperTrigramId": "liuyao.trigram.xun",
      "worldLine": 1
    },
    {
      "binary": "110111",
      "generationId": "liuyao.generation.fifth-generation",
      "id": "liuyao.hexagram.10",
      "kingWenNumber": 10,
      "lowerTrigramId": "liuyao.trigram.dui",
      "palaceElementId": "common.element.earth",
      "palaceId": "liuyao.palace.gen",
      "responseLine": 2,
      "upperTrigramId": "liuyao.trigram.qian",
      "worldLine": 5
    },
    {
      "binary": "111000",
      "generationId": "liuyao.generation.third-generation",
      "id": "liuyao.hexagram.11",
      "kingWenNumber": 11,
      "lowerTrigramId": "liuyao.trigram.qian",
      "palaceElementId": "common.element.earth",
      "palaceId": "liuyao.palace.kun",
      "responseLine": 6,
      "upperTrigramId": "liuyao.trigram.kun",
      "worldLine": 3
    },
    {
      "binary": "000111",
      "generationId": "liuyao.generation.third-generation",
      "id": "liuyao.hexagram.12",
      "kingWenNumber": 12,
      "lowerTrigramId": "liuyao.trigram.kun",
      "palaceElementId": "common.element.metal",
      "palaceId": "liuyao.palace.qian",
      "responseLine": 6,
      "upperTrigramId": "liuyao.trigram.qian",
      "worldLine": 3
    },
    {
      "binary": "101111",
      "generationId": "liuyao.generation.returning-soul",
      "id": "liuyao.hexagram.13",
      "kingWenNumber": 13,
      "lowerTrigramId": "liuyao.trigram.li",
      "palaceElementId": "common.element.fire",
      "palaceId": "liuyao.palace.li",
      "responseLine": 6,
      "upperTrigramId": "liuyao.trigram.qian",
      "worldLine": 3
    },
    {
      "binary": "111101",
      "generationId": "liuyao.generation.returning-soul",
      "id": "liuyao.hexagram.14",
      "kingWenNumber": 14,
      "lowerTrigramId": "liuyao.trigram.qian",
      "palaceElementId": "common.element.metal",
      "palaceId": "liuyao.palace.qian",
      "responseLine": 6,
      "upperTrigramId": "liuyao.trigram.li",
      "worldLine": 3
    },
    {
      "binary": "001000",
      "generationId": "liuyao.generation.fifth-generation",
      "id": "liuyao.hexagram.15",
      "kingWenNumber": 15,
      "lowerTrigramId": "liuyao.trigram.gen",
      "palaceElementId": "common.element.metal",
      "palaceId": "liuyao.palace.dui",
      "responseLine": 2,
      "upperTrigramId": "liuyao.trigram.kun",
      "worldLine": 5
    },
    {
      "binary": "000100",
      "generationId": "liuyao.generation.first-generation",
      "id": "liuyao.hexagram.16",
      "kingWenNumber": 16,
      "lowerTrigramId": "liuyao.trigram.kun",
      "palaceElementId": "common.element.wood",
      "palaceId": "liuyao.palace.zhen",
      "responseLine": 4,
      "upperTrigramId": "liuyao.trigram.zhen",
      "worldLine": 1
    },
    {
      "binary": "100110",
      "generationId": "liuyao.generation.returning-soul",
      "id": "liuyao.hexagram.17",
      "kingWenNumber": 17,
      "lowerTrigramId": "liuyao.trigram.zhen",
      "palaceElementId": "common.element.wood",
      "palaceId": "liuyao.palace.zhen",
      "responseLine": 6,
      "upperTrigramId": "liuyao.trigram.dui",
      "worldLine": 3
    },
    {
      "binary": "011001",
      "generationId": "liuyao.generation.returning-soul",
      "id": "liuyao.hexagram.18",
      "kingWenNumber": 18,
      "lowerTrigramId": "liuyao.trigram.xun",
      "palaceElementId": "common.element.wood",
      "palaceId": "liuyao.palace.xun",
      "responseLine": 6,
      "upperTrigramId": "liuyao.trigram.gen",
      "worldLine": 3
    },
    {
      "binary": "110000",
      "generationId": "liuyao.generation.second-generation",
      "id": "liuyao.hexagram.19",
      "kingWenNumber": 19,
      "lowerTrigramId": "liuyao.trigram.dui",
      "palaceElementId": "common.element.earth",
      "palaceId": "liuyao.palace.kun",
      "responseLine": 5,
      "upperTrigramId": "liuyao.trigram.kun",
      "worldLine": 2
    },
    {
      "binary": "000011",
      "generationId": "liuyao.generation.fourth-generation",
      "id": "liuyao.hexagram.20",
      "kingWenNumber": 20,
      "lowerTrigramId": "liuyao.trigram.kun",
      "palaceElementId": "common.element.metal",
      "palaceId": "liuyao.palace.qian",
      "responseLine": 1,
      "upperTrigramId": "liuyao.trigram.xun",
      "worldLine": 4
    },
    {
      "binary": "100101",
      "generationId": "liuyao.generation.fifth-generation",
      "id": "liuyao.hexagram.21",
      "kingWenNumber": 21,
      "lowerTrigramId": "liuyao.trigram.zhen",
      "palaceElementId": "common.element.wood",
      "palaceId": "liuyao.palace.xun",
      "responseLine": 2,
      "upperTrigramId": "liuyao.trigram.li",
      "worldLine": 5
    },
    {
      "binary": "101001",
      "generationId": "liuyao.generation.first-generation",
      "id": "liuyao.hexagram.22",
      "kingWenNumber": 22,
      "lowerTrigramId": "liuyao.trigram.li",
      "palaceElementId": "common.element.earth",
      "palaceId": "liuyao.palace.gen",
      "responseLine": 4,
      "upperTrigramId": "liuyao.trigram.gen",
      "worldLine": 1
    },
    {
      "binary": "000001",
      "generationId": "liuyao.generation.fifth-generation",
      "id": "liuyao.hexagram.23",
      "kingWenNumber": 23,
      "lowerTrigramId": "liuyao.trigram.kun",
      "palaceElementId": "common.element.metal",
      "palaceId": "liuyao.palace.qian",
      "responseLine": 2,
      "upperTrigramId": "liuyao.trigram.gen",
      "worldLine": 5
    },
    {
      "binary": "100000",
      "generationId": "liuyao.generation.first-generation",
      "id": "liuyao.hexagram.24",
      "kingWenNumber": 24,
      "lowerTrigramId": "liuyao.trigram.zhen",
      "palaceElementId": "common.element.earth",
      "palaceId": "liuyao.palace.kun",
      "responseLine": 4,
      "upperTrigramId": "liuyao.trigram.kun",
      "worldLine": 1
    },
    {
      "binary": "100111",
      "generationId": "liuyao.generation.fourth-generation",
      "id": "liuyao.hexagram.25",
      "kingWenNumber": 25,
      "lowerTrigramId": "liuyao.trigram.zhen",
      "palaceElementId": "common.element.wood",
      "palaceId": "liuyao.palace.xun",
      "responseLine": 1,
      "upperTrigramId": "liuyao.trigram.qian",
      "worldLine": 4
    },
    {
      "binary": "111001",
      "generationId": "liuyao.generation.second-generation",
      "id": "liuyao.hexagram.26",
      "kingWenNumber": 26,
      "lowerTrigramId": "liuyao.trigram.qian",
      "palaceElementId": "common.element.earth",
      "palaceId": "liuyao.palace.gen",
      "responseLine": 5,
      "upperTrigramId": "liuyao.trigram.gen",
      "worldLine": 2
    },
    {
      "binary": "100001",
      "generationId": "liuyao.generation.wandering-soul",
      "id": "liuyao.hexagram.27",
      "kingWenNumber": 27,
      "lowerTrigramId": "liuyao.trigram.zhen",
      "palaceElementId": "common.element.wood",
      "palaceId": "liuyao.palace.xun",
      "responseLine": 1,
      "upperTrigramId": "liuyao.trigram.gen",
      "worldLine": 4
    },
    {
      "binary": "011110",
      "generationId": "liuyao.generation.wandering-soul",
      "id": "liuyao.hexagram.28",
      "kingWenNumber": 28,
      "lowerTrigramId": "liuyao.trigram.xun",
      "palaceElementId": "common.element.wood",
      "palaceId": "liuyao.palace.zhen",
      "responseLine": 1,
      "upperTrigramId": "liuyao.trigram.dui",
      "worldLine": 4
    },
    {
      "binary": "010010",
      "generationId": "liuyao.generation.native",
      "id": "liuyao.hexagram.29",
      "kingWenNumber": 29,
      "lowerTrigramId": "liuyao.trigram.kan",
      "palaceElementId": "common.element.water",
      "palaceId": "liuyao.palace.kan",
      "responseLine": 3,
      "upperTrigramId": "liuyao.trigram.kan",
      "worldLine": 6
    },
    {
      "binary": "101101",
      "generationId": "liuyao.generation.native",
      "id": "liuyao.hexagram.30",
      "kingWenNumber": 30,
      "lowerTrigramId": "liuyao.trigram.li",
      "palaceElementId": "common.element.fire",
      "palaceId": "liuyao.palace.li",
      "responseLine": 3,
      "upperTrigramId": "liuyao.trigram.li",
      "worldLine": 6
    },
    {
      "binary": "001110",
      "generationId": "liuyao.generation.third-generation",
      "id": "liuyao.hexagram.31",
      "kingWenNumber": 31,
      "lowerTrigramId": "liuyao.trigram.gen",
      "palaceElementId": "common.element.metal",
      "palaceId": "liuyao.palace.dui",
      "responseLine": 6,
      "upperTrigramId": "liuyao.trigram.dui",
      "worldLine": 3
    },
    {
      "binary": "011100",
      "generationId": "liuyao.generation.third-generation",
      "id": "liuyao.hexagram.32",
      "kingWenNumber": 32,
      "lowerTrigramId": "liuyao.trigram.xun",
      "palaceElementId": "common.element.wood",
      "palaceId": "liuyao.palace.zhen",
      "responseLine": 6,
      "upperTrigramId": "liuyao.trigram.zhen",
      "worldLine": 3
    },
    {
      "binary": "001111",
      "generationId": "liuyao.generation.second-generation",
      "id": "liuyao.hexagram.33",
      "kingWenNumber": 33,
      "lowerTrigramId": "liuyao.trigram.gen",
      "palaceElementId": "common.element.metal",
      "palaceId": "liuyao.palace.qian",
      "responseLine": 5,
      "upperTrigramId": "liuyao.trigram.qian",
      "worldLine": 2
    },
    {
      "binary": "111100",
      "generationId": "liuyao.generation.fourth-generation",
      "id": "liuyao.hexagram.34",
      "kingWenNumber": 34,
      "lowerTrigramId": "liuyao.trigram.qian",
      "palaceElementId": "common.element.earth",
      "palaceId": "liuyao.palace.kun",
      "responseLine": 1,
      "upperTrigramId": "liuyao.trigram.zhen",
      "worldLine": 4
    },
    {
      "binary": "000101",
      "generationId": "liuyao.generation.wandering-soul",
      "id": "liuyao.hexagram.35",
      "kingWenNumber": 35,
      "lowerTrigramId": "liuyao.trigram.kun",
      "palaceElementId": "common.element.metal",
      "palaceId": "liuyao.palace.qian",
      "responseLine": 1,
      "upperTrigramId": "liuyao.trigram.li",
      "worldLine": 4
    },
    {
      "binary": "101000",
      "generationId": "liuyao.generation.wandering-soul",
      "id": "liuyao.hexagram.36",
      "kingWenNumber": 36,
      "lowerTrigramId": "liuyao.trigram.li",
      "palaceElementId": "common.element.water",
      "palaceId": "liuyao.palace.kan",
      "responseLine": 1,
      "upperTrigramId": "liuyao.trigram.kun",
      "worldLine": 4
    },
    {
      "binary": "101011",
      "generationId": "liuyao.generation.second-generation",
      "id": "liuyao.hexagram.37",
      "kingWenNumber": 37,
      "lowerTrigramId": "liuyao.trigram.li",
      "palaceElementId": "common.element.wood",
      "palaceId": "liuyao.palace.xun",
      "responseLine": 5,
      "upperTrigramId": "liuyao.trigram.xun",
      "worldLine": 2
    },
    {
      "binary": "110101",
      "generationId": "liuyao.generation.fourth-generation",
      "id": "liuyao.hexagram.38",
      "kingWenNumber": 38,
      "lowerTrigramId": "liuyao.trigram.dui",
      "palaceElementId": "common.element.earth",
      "palaceId": "liuyao.palace.gen",
      "responseLine": 1,
      "upperTrigramId": "liuyao.trigram.li",
      "worldLine": 4
    },
    {
      "binary": "001010",
      "generationId": "liuyao.generation.fourth-generation",
      "id": "liuyao.hexagram.39",
      "kingWenNumber": 39,
      "lowerTrigramId": "liuyao.trigram.gen",
      "palaceElementId": "common.element.metal",
      "palaceId": "liuyao.palace.dui",
      "responseLine": 1,
      "upperTrigramId": "liuyao.trigram.kan",
      "worldLine": 4
    },
    {
      "binary": "010100",
      "generationId": "liuyao.generation.second-generation",
      "id": "liuyao.hexagram.40",
      "kingWenNumber": 40,
      "lowerTrigramId": "liuyao.trigram.kan",
      "palaceElementId": "common.element.wood",
      "palaceId": "liuyao.palace.zhen",
      "responseLine": 5,
      "upperTrigramId": "liuyao.trigram.zhen",
      "worldLine": 2
    },
    {
      "binary": "110001",
      "generationId": "liuyao.generation.third-generation",
      "id": "liuyao.hexagram.41",
      "kingWenNumber": 41,
      "lowerTrigramId": "liuyao.trigram.dui",
      "palaceElementId": "common.element.earth",
      "palaceId": "liuyao.palace.gen",
      "responseLine": 6,
      "upperTrigramId": "liuyao.trigram.gen",
      "worldLine": 3
    },
    {
      "binary": "100011",
      "generationId": "liuyao.generation.third-generation",
      "id": "liuyao.hexagram.42",
      "kingWenNumber": 42,
      "lowerTrigramId": "liuyao.trigram.zhen",
      "palaceElementId": "common.element.wood",
      "palaceId": "liuyao.palace.xun",
      "responseLine": 6,
      "upperTrigramId": "liuyao.trigram.xun",
      "worldLine": 3
    },
    {
      "binary": "111110",
      "generationId": "liuyao.generation.fifth-generation",
      "id": "liuyao.hexagram.43",
      "kingWenNumber": 43,
      "lowerTrigramId": "liuyao.trigram.qian",
      "palaceElementId": "common.element.earth",
      "palaceId": "liuyao.palace.kun",
      "responseLine": 2,
      "upperTrigramId": "liuyao.trigram.dui",
      "worldLine": 5
    },
    {
      "binary": "011111",
      "generationId": "liuyao.generation.first-generation",
      "id": "liuyao.hexagram.44",
      "kingWenNumber": 44,
      "lowerTrigramId": "liuyao.trigram.xun",
      "palaceElementId": "common.element.metal",
      "palaceId": "liuyao.palace.qian",
      "responseLine": 4,
      "upperTrigramId": "liuyao.trigram.qian",
      "worldLine": 1
    },
    {
      "binary": "000110",
      "generationId": "liuyao.generation.second-generation",
      "id": "liuyao.hexagram.45",
      "kingWenNumber": 45,
      "lowerTrigramId": "liuyao.trigram.kun",
      "palaceElementId": "common.element.metal",
      "palaceId": "liuyao.palace.dui",
      "responseLine": 5,
      "upperTrigramId": "liuyao.trigram.dui",
      "worldLine": 2
    },
    {
      "binary": "011000",
      "generationId": "liuyao.generation.fourth-generation",
      "id": "liuyao.hexagram.46",
      "kingWenNumber": 46,
      "lowerTrigramId": "liuyao.trigram.xun",
      "palaceElementId": "common.element.wood",
      "palaceId": "liuyao.palace.zhen",
      "responseLine": 1,
      "upperTrigramId": "liuyao.trigram.kun",
      "worldLine": 4
    },
    {
      "binary": "010110",
      "generationId": "liuyao.generation.first-generation",
      "id": "liuyao.hexagram.47",
      "kingWenNumber": 47,
      "lowerTrigramId": "liuyao.trigram.kan",
      "palaceElementId": "common.element.metal",
      "palaceId": "liuyao.palace.dui",
      "responseLine": 4,
      "upperTrigramId": "liuyao.trigram.dui",
      "worldLine": 1
    },
    {
      "binary": "011010",
      "generationId": "liuyao.generation.fifth-generation",
      "id": "liuyao.hexagram.48",
      "kingWenNumber": 48,
      "lowerTrigramId": "liuyao.trigram.xun",
      "palaceElementId": "common.element.wood",
      "palaceId": "liuyao.palace.zhen",
      "responseLine": 2,
      "upperTrigramId": "liuyao.trigram.kan",
      "worldLine": 5
    },
    {
      "binary": "101110",
      "generationId": "liuyao.generation.fourth-generation",
      "id": "liuyao.hexagram.49",
      "kingWenNumber": 49,
      "lowerTrigramId": "liuyao.trigram.li",
      "palaceElementId": "common.element.water",
      "palaceId": "liuyao.palace.kan",
      "responseLine": 1,
      "upperTrigramId": "liuyao.trigram.dui",
      "worldLine": 4
    },
    {
      "binary": "011101",
      "generationId": "liuyao.generation.second-generation",
      "id": "liuyao.hexagram.50",
      "kingWenNumber": 50,
      "lowerTrigramId": "liuyao.trigram.xun",
      "palaceElementId": "common.element.fire",
      "palaceId": "liuyao.palace.li",
      "responseLine": 5,
      "upperTrigramId": "liuyao.trigram.li",
      "worldLine": 2
    },
    {
      "binary": "100100",
      "generationId": "liuyao.generation.native",
      "id": "liuyao.hexagram.51",
      "kingWenNumber": 51,
      "lowerTrigramId": "liuyao.trigram.zhen",
      "palaceElementId": "common.element.wood",
      "palaceId": "liuyao.palace.zhen",
      "responseLine": 3,
      "upperTrigramId": "liuyao.trigram.zhen",
      "worldLine": 6
    },
    {
      "binary": "001001",
      "generationId": "liuyao.generation.native",
      "id": "liuyao.hexagram.52",
      "kingWenNumber": 52,
      "lowerTrigramId": "liuyao.trigram.gen",
      "palaceElementId": "common.element.earth",
      "palaceId": "liuyao.palace.gen",
      "responseLine": 3,
      "upperTrigramId": "liuyao.trigram.gen",
      "worldLine": 6
    },
    {
      "binary": "001011",
      "generationId": "liuyao.generation.returning-soul",
      "id": "liuyao.hexagram.53",
      "kingWenNumber": 53,
      "lowerTrigramId": "liuyao.trigram.gen",
      "palaceElementId": "common.element.earth",
      "palaceId": "liuyao.palace.gen",
      "responseLine": 6,
      "upperTrigramId": "liuyao.trigram.xun",
      "worldLine": 3
    },
    {
      "binary": "110100",
      "generationId": "liuyao.generation.returning-soul",
      "id": "liuyao.hexagram.54",
      "kingWenNumber": 54,
      "lowerTrigramId": "liuyao.trigram.dui",
      "palaceElementId": "common.element.metal",
      "palaceId": "liuyao.palace.dui",
      "responseLine": 6,
      "upperTrigramId": "liuyao.trigram.zhen",
      "worldLine": 3
    },
    {
      "binary": "101100",
      "generationId": "liuyao.generation.fifth-generation",
      "id": "liuyao.hexagram.55",
      "kingWenNumber": 55,
      "lowerTrigramId": "liuyao.trigram.li",
      "palaceElementId": "common.element.water",
      "palaceId": "liuyao.palace.kan",
      "responseLine": 2,
      "upperTrigramId": "liuyao.trigram.zhen",
      "worldLine": 5
    },
    {
      "binary": "001101",
      "generationId": "liuyao.generation.first-generation",
      "id": "liuyao.hexagram.56",
      "kingWenNumber": 56,
      "lowerTrigramId": "liuyao.trigram.gen",
      "palaceElementId": "common.element.fire",
      "palaceId": "liuyao.palace.li",
      "responseLine": 4,
      "upperTrigramId": "liuyao.trigram.li",
      "worldLine": 1
    },
    {
      "binary": "011011",
      "generationId": "liuyao.generation.native",
      "id": "liuyao.hexagram.57",
      "kingWenNumber": 57,
      "lowerTrigramId": "liuyao.trigram.xun",
      "palaceElementId": "common.element.wood",
      "palaceId": "liuyao.palace.xun",
      "responseLine": 3,
      "upperTrigramId": "liuyao.trigram.xun",
      "worldLine": 6
    },
    {
      "binary": "110110",
      "generationId": "liuyao.generation.native",
      "id": "liuyao.hexagram.58",
      "kingWenNumber": 58,
      "lowerTrigramId": "liuyao.trigram.dui",
      "palaceElementId": "common.element.metal",
      "palaceId": "liuyao.palace.dui",
      "responseLine": 3,
      "upperTrigramId": "liuyao.trigram.dui",
      "worldLine": 6
    },
    {
      "binary": "010011",
      "generationId": "liuyao.generation.fifth-generation",
      "id": "liuyao.hexagram.59",
      "kingWenNumber": 59,
      "lowerTrigramId": "liuyao.trigram.kan",
      "palaceElementId": "common.element.fire",
      "palaceId": "liuyao.palace.li",
      "responseLine": 2,
      "upperTrigramId": "liuyao.trigram.xun",
      "worldLine": 5
    },
    {
      "binary": "110010",
      "generationId": "liuyao.generation.first-generation",
      "id": "liuyao.hexagram.60",
      "kingWenNumber": 60,
      "lowerTrigramId": "liuyao.trigram.dui",
      "palaceElementId": "common.element.water",
      "palaceId": "liuyao.palace.kan",
      "responseLine": 4,
      "upperTrigramId": "liuyao.trigram.kan",
      "worldLine": 1
    },
    {
      "binary": "110011",
      "generationId": "liuyao.generation.wandering-soul",
      "id": "liuyao.hexagram.61",
      "kingWenNumber": 61,
      "lowerTrigramId": "liuyao.trigram.dui",
      "palaceElementId": "common.element.earth",
      "palaceId": "liuyao.palace.gen",
      "responseLine": 1,
      "upperTrigramId": "liuyao.trigram.xun",
      "worldLine": 4
    },
    {
      "binary": "001100",
      "generationId": "liuyao.generation.wandering-soul",
      "id": "liuyao.hexagram.62",
      "kingWenNumber": 62,
      "lowerTrigramId": "liuyao.trigram.gen",
      "palaceElementId": "common.element.metal",
      "palaceId": "liuyao.palace.dui",
      "responseLine": 1,
      "upperTrigramId": "liuyao.trigram.zhen",
      "worldLine": 4
    },
    {
      "binary": "101010",
      "generationId": "liuyao.generation.third-generation",
      "id": "liuyao.hexagram.63",
      "kingWenNumber": 63,
      "lowerTrigramId": "liuyao.trigram.li",
      "palaceElementId": "common.element.water",
      "palaceId": "liuyao.palace.kan",
      "responseLine": 6,
      "upperTrigramId": "liuyao.trigram.kan",
      "worldLine": 3
    },
    {
      "binary": "010101",
      "generationId": "liuyao.generation.third-generation",
      "id": "liuyao.hexagram.64",
      "kingWenNumber": 64,
      "lowerTrigramId": "liuyao.trigram.kan",
      "palaceElementId": "common.element.fire",
      "palaceId": "liuyao.palace.li",
      "responseLine": 6,
      "upperTrigramId": "liuyao.trigram.li",
      "worldLine": 3
    }
  ],
  "najiaByTrigram": {
    "liuyao.trigram.dui": [
      {
        "branchId": "common.branch.si",
        "elementId": "common.element.fire",
        "stemId": null
      },
      {
        "branchId": "common.branch.mao",
        "elementId": "common.element.wood",
        "stemId": null
      },
      {
        "branchId": "common.branch.chou",
        "elementId": "common.element.earth",
        "stemId": null
      },
      {
        "branchId": "common.branch.hai",
        "elementId": "common.element.water",
        "stemId": null
      },
      {
        "branchId": "common.branch.you",
        "elementId": "common.element.metal",
        "stemId": null
      },
      {
        "branchId": "common.branch.wei",
        "elementId": "common.element.earth",
        "stemId": null
      }
    ],
    "liuyao.trigram.gen": [
      {
        "branchId": "common.branch.chen",
        "elementId": "common.element.earth",
        "stemId": null
      },
      {
        "branchId": "common.branch.wu",
        "elementId": "common.element.fire",
        "stemId": null
      },
      {
        "branchId": "common.branch.shen",
        "elementId": "common.element.metal",
        "stemId": null
      },
      {
        "branchId": "common.branch.xu",
        "elementId": "common.element.earth",
        "stemId": null
      },
      {
        "branchId": "common.branch.zi",
        "elementId": "common.element.water",
        "stemId": null
      },
      {
        "branchId": "common.branch.yin",
        "elementId": "common.element.wood",
        "stemId": null
      }
    ],
    "liuyao.trigram.kan": [
      {
        "branchId": "common.branch.yin",
        "elementId": "common.element.wood",
        "stemId": null
      },
      {
        "branchId": "common.branch.chen",
        "elementId": "common.element.earth",
        "stemId": null
      },
      {
        "branchId": "common.branch.wu",
        "elementId": "common.element.fire",
        "stemId": null
      },
      {
        "branchId": "common.branch.shen",
        "elementId": "common.element.metal",
        "stemId": null
      },
      {
        "branchId": "common.branch.xu",
        "elementId": "common.element.earth",
        "stemId": null
      },
      {
        "branchId": "common.branch.zi",
        "elementId": "common.element.water",
        "stemId": null
      }
    ],
    "liuyao.trigram.kun": [
      {
        "branchId": "common.branch.wei",
        "elementId": "common.element.earth",
        "stemId": null
      },
      {
        "branchId": "common.branch.si",
        "elementId": "common.element.fire",
        "stemId": null
      },
      {
        "branchId": "common.branch.mao",
        "elementId": "common.element.wood",
        "stemId": null
      },
      {
        "branchId": "common.branch.chou",
        "elementId": "common.element.earth",
        "stemId": null
      },
      {
        "branchId": "common.branch.hai",
        "elementId": "common.element.water",
        "stemId": null
      },
      {
        "branchId": "common.branch.you",
        "elementId": "common.element.metal",
        "stemId": null
      }
    ],
    "liuyao.trigram.li": [
      {
        "branchId": "common.branch.mao",
        "elementId": "common.element.wood",
        "stemId": null
      },
      {
        "branchId": "common.branch.chou",
        "elementId": "common.element.earth",
        "stemId": null
      },
      {
        "branchId": "common.branch.hai",
        "elementId": "common.element.water",
        "stemId": null
      },
      {
        "branchId": "common.branch.you",
        "elementId": "common.element.metal",
        "stemId": null
      },
      {
        "branchId": "common.branch.wei",
        "elementId": "common.element.earth",
        "stemId": null
      },
      {
        "branchId": "common.branch.si",
        "elementId": "common.element.fire",
        "stemId": null
      }
    ],
    "liuyao.trigram.qian": [
      {
        "branchId": "common.branch.zi",
        "elementId": "common.element.water",
        "stemId": null
      },
      {
        "branchId": "common.branch.yin",
        "elementId": "common.element.wood",
        "stemId": null
      },
      {
        "branchId": "common.branch.chen",
        "elementId": "common.element.earth",
        "stemId": null
      },
      {
        "branchId": "common.branch.wu",
        "elementId": "common.element.fire",
        "stemId": null
      },
      {
        "branchId": "common.branch.shen",
        "elementId": "common.element.metal",
        "stemId": null
      },
      {
        "branchId": "common.branch.xu",
        "elementId": "common.element.earth",
        "stemId": null
      }
    ],
    "liuyao.trigram.xun": [
      {
        "branchId": "common.branch.chou",
        "elementId": "common.element.earth",
        "stemId": null
      },
      {
        "branchId": "common.branch.hai",
        "elementId": "common.element.water",
        "stemId": null
      },
      {
        "branchId": "common.branch.you",
        "elementId": "common.element.metal",
        "stemId": null
      },
      {
        "branchId": "common.branch.wei",
        "elementId": "common.element.earth",
        "stemId": null
      },
      {
        "branchId": "common.branch.si",
        "elementId": "common.element.fire",
        "stemId": null
      },
      {
        "branchId": "common.branch.mao",
        "elementId": "common.element.wood",
        "stemId": null
      }
    ],
    "liuyao.trigram.zhen": [
      {
        "branchId": "common.branch.zi",
        "elementId": "common.element.water",
        "stemId": null
      },
      {
        "branchId": "common.branch.yin",
        "elementId": "common.element.wood",
        "stemId": null
      },
      {
        "branchId": "common.branch.chen",
        "elementId": "common.element.earth",
        "stemId": null
      },
      {
        "branchId": "common.branch.wu",
        "elementId": "common.element.fire",
        "stemId": null
      },
      {
        "branchId": "common.branch.shen",
        "elementId": "common.element.metal",
        "stemId": null
      },
      {
        "branchId": "common.branch.xu",
        "elementId": "common.element.earth",
        "stemId": null
      }
    ]
  },
  "provenance": [
    {
      "locator": "tables.json",
      "note": "Pinned unaudited YiGram machine tables for palace, generation, Shi/Ying, branches, elements, and relations; heavenly stems are absent and remain null.",
      "revision": "0bb53f14c1cd379afeeccaa5a3dbb8531686ffe9",
      "sourceId": "yigram-najia-rules"
    },
    {
      "locator": "rules/najia-branches.md:Najia branch assignment; Earthly branch → element",
      "note": "Pinned human-reviewable Najia branch and branch-element tables; heavenly stems are not published.",
      "revision": "0bb53f14c1cd379afeeccaa5a3dbb8531686ffe9",
      "sourceId": "yigram-najia-rules"
    },
    {
      "locator": "rules/palace-and-generation.md:KW 1-64; Generation index → shi / ying",
      "note": "Pinned supplemental source for all King Wen Chinese/English display identities, pure-trigram names, bottom-up binaries, palace/generation assignments, and Shi/Ying positions.",
      "revision": "0bb53f14c1cd379afeeccaa5a3dbb8531686ffe9",
      "sourceId": "yigram-najia-rules"
    }
  ],
  "revision": "0bb53f14c1cd379afeeccaa5a3dbb8531686ffe9",
  "sourceId": "yigram-najia-rules"
} as unknown as LiuyaoStaticTables;

export const liuyaoStaticTables = deepFreeze(generatedLiuyaoStaticTables);
