import { Solar } from "lunar-typescript";

import type { CalculationRequest, CalculatorPort, LiuyaoCalculationResult, LiuyaoLine, LiuyaoLineValue } from "../core/contracts.js";
import { branchElement, generates, overcomes, type FiveElement } from "./ganzhi-elements.js";
import { normalizeSolarTime, parseLocalDateTime } from "../time/solar-time-normalizer.js";
import { buildBoundarySensitivity } from "../time/traditional-boundary.js";

/** `element` uses the lowercase `FiveElement` vocabulary shared with ganzhi-elements.ts. */
const trigrams = {
  "111": { name: "Qian", chinese: "乾", element: "metal" },
  "110": { name: "Dui", chinese: "兌", element: "metal" },
  "101": { name: "Li", chinese: "離", element: "fire" },
  "100": { name: "Zhen", chinese: "震", element: "wood" },
  "011": { name: "Xun", chinese: "巽", element: "wood" },
  "010": { name: "Kan", chinese: "坎", element: "water" },
  "001": { name: "Gen", chinese: "艮", element: "earth" },
  "000": { name: "Kun", chinese: "坤", element: "earth" },
} as const satisfies Record<string, { name: string; chinese: string; element: FiveElement }>;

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

const hexagramNamesHanViet = [
  "",
  "Thuần Càn", "Thuần Khôn", "Thủy Lôi Truân", "Sơn Thủy Mông", "Thủy Thiên Nhu", "Thiên Thủy Tụng",
  "Địa Thủy Sư", "Thủy Địa Tỷ", "Phong Thiên Tiểu Súc", "Thiên Trạch Lý", "Địa Thiên Thái", "Thiên Địa Bĩ",
  "Thiên Hỏa Đồng Nhân", "Hỏa Thiên Đại Hữu", "Địa Sơn Khiêm", "Lôi Địa Dự", "Trạch Lôi Tùy", "Sơn Phong Cổ",
  "Địa Trạch Lâm", "Phong Địa Quán", "Hỏa Lôi Phệ Hạp", "Sơn Hỏa Bí", "Sơn Địa Bác", "Địa Lôi Phục",
  "Thiên Lôi Vô Vọng", "Sơn Thiên Đại Súc", "Sơn Lôi Di", "Trạch Phong Đại Quá", "Thuần Khảm", "Thuần Ly",
  "Trạch Sơn Hàm", "Lôi Phong Hằng", "Thiên Sơn Độn", "Lôi Thiên Đại Tráng", "Hỏa Địa Tấn", "Địa Hỏa Minh Di",
  "Phong Hỏa Gia Nhân", "Hỏa Trạch Khuê", "Thủy Sơn Kiển", "Lôi Thủy Giải", "Sơn Trạch Tổn", "Phong Lôi Ích",
  "Trạch Thiên Quải", "Thiên Phong Cấu", "Trạch Địa Tụy", "Địa Phong Thăng", "Trạch Thủy Khốn", "Thủy Phong Tỉnh",
  "Trạch Hỏa Cách", "Hỏa Phong Đỉnh", "Thuần Chấn", "Thuần Cấn", "Phong Sơn Tiệm", "Lôi Trạch Quy Muội",
  "Lôi Hỏa Phong", "Hỏa Sơn Lữ", "Thuần Tốn", "Thuần Đoài", "Phong Thủy Hoán", "Thủy Trạch Tiết",
  "Phong Trạch Trung Phu", "Lôi Sơn Tiểu Quá", "Thủy Hỏa Ký Tế", "Hỏa Thủy Vị Tế",
] as const;

/**
 * Nạp Giáp: each trigram's fixed stem/branch assignment, transcribed from
 * https://blog.csdn.net/qq_42971998/article/details/135358040 and
 * https://k.sina.cn/article_7137219189_1a969527500100gxbl.html, and
 * cross-checked against the standard mnemonic 乾金甲壬 坤土乙癸 震木庚
 * 巽木辛 坎水戊 离火己 艮土丙 兑金丁. `inner`/`outer` are ordered
 * bottom-to-top, matching this file's existing bit convention (position 1
 * = bits[0]).
 */
const naJiaTable: Record<string, { inner: [string, string, string]; outer: [string, string, string] }> = {
  "111": { inner: ["甲子", "甲寅", "甲辰"], outer: ["壬午", "壬申", "壬戌"] }, // Qian/Càn
  "010": { inner: ["戊寅", "戊辰", "戊午"], outer: ["戊申", "戊戌", "戊子"] }, // Kan/Khảm
  "001": { inner: ["丙辰", "丙午", "丙申"], outer: ["丙戌", "丙子", "丙寅"] }, // Gen/Cấn
  "100": { inner: ["庚子", "庚寅", "庚辰"], outer: ["庚午", "庚申", "庚戌"] }, // Zhen/Chấn
  "000": { inner: ["乙未", "乙巳", "乙卯"], outer: ["癸丑", "癸亥", "癸酉"] }, // Kun/Khôn
  "011": { inner: ["辛丑", "辛亥", "辛酉"], outer: ["辛未", "辛巳", "辛卯"] }, // Xun/Tốn
  "101": { inner: ["己卯", "己丑", "己亥"], outer: ["己酉", "己未", "己巳"] }, // Li/Ly
  "110": { inner: ["丁巳", "丁卯", "丁丑"], outer: ["丁亥", "丁酉", "丁未"] }, // Dui/Đoài
};

function naJiaOf(bits: string, linePosition: number): { stem: string; branch: string; fiveElement: FiveElement } {
  const lowerBits = bits.slice(0, 3);
  const upperBits = bits.slice(3);
  const isLower = linePosition <= 3;
  const trigramBits = isLower ? lowerBits : upperBits;
  const index = isLower ? linePosition - 1 : linePosition - 4;
  const ganZhi = (isLower ? naJiaTable[trigramBits].inner : naJiaTable[trigramBits].outer)[index];
  const stem = ganZhi.slice(0, 1);
  const branch = ganZhi.slice(1);
  return { stem, branch, fiveElement: branchElement(branch) };
}

const sixBeastsOrder = ["Thanh Long", "Chu Tước", "Câu Trần", "Đằng Xà", "Bạch Hổ", "Huyền Vũ"] as const;
const sixBeastStartByStem: Record<string, number> = {
  "甲": 0, "乙": 0, "丙": 1, "丁": 1, "戊": 2, "己": 3, "庚": 4, "辛": 4, "壬": 5, "癸": 5,
};

/**
 * Lục Thú (六獸): the six spirits assigned per line based on the casting
 * day's Heavenly Stem, cycling upward from a fixed starting creature per
 * stem-pair (甲乙起青龍, 丙丁起朱雀, 戊起勾陳, 己起螣蛇, 庚辛起白虎,
 * 壬癸起玄武). Source: 卜筮正宗 via quanxue.cn.
 */
function liuShouOf(dayStem: string, linePosition: number): string {
  const start = sixBeastStartByStem[dayStem];
  return sixBeastsOrder[(start + linePosition - 1) % 6];
}

/**
 * Derives the casting day's Heavenly Stem from the file's already-normalized
 * casting time, reusing the same solar-time and day-boundary normalization
 * used elsewhere in this codebase (see bazi-calculator.ts). Returns null
 * when no casting time was supplied — Lục Thú is gracefully omitted rather
 * than guessed.
 */
function castingDayStem(normalizedCastingTime: { timeAudit: { corrected: { year: number; month: number; day: number; hour: number; minute: number; second: number } }; dayBoundaryConvention: string } | null): string | null {
  if (!normalizedCastingTime) return null;
  const { corrected } = normalizedCastingTime.timeAudit;
  const eightChar = Solar.fromYmdHms(corrected.year, corrected.month, corrected.day, corrected.hour, corrected.minute, corrected.second).getLunar().getEightChar();
  eightChar.setSect(normalizedCastingTime.dayBoundaryConvention === "zi-hour-start" ? 1 : 2);
  return eightChar.getDayGan();
}

/** 生我者父母, 我生者子孙, 比和者兄弟, 我克者妻财, 克我者官鬼 — palace element is "我" (self). */
function liuQinOf(palaceElement: FiveElement, lineElement: FiveElement): string {
  if (lineElement === palaceElement) return "Huynh Đệ";
  if (generates(lineElement) === palaceElement) return "Phụ Mẫu";
  if (generates(palaceElement) === lineElement) return "Tử Tôn";
  if (overcomes(palaceElement) === lineElement) return "Thê Tài";
  return "Quan Quỷ";
}

const allLiuQin = ["Phụ Mẫu", "Huynh Đệ", "Tử Tôn", "Thê Tài", "Quan Quỷ"] as const;

/**
 * Phục Thần (伏神): when a Lục Thân category has no visible line in the cast
 * hexagram, its stem/branch is looked up from the corresponding line of the
 * hexagram's palace's own pure (doubled-trigram) hexagram — the "hidden"
 * position it would occupy if this were the palace's home hexagram.
 */
function hiddenSpiritsOf(palaceTrigramBits: string, palaceElement: FiveElement, presentLiuQin: Set<string>) {
  const pureBits = palaceTrigramBits + palaceTrigramBits;
  const missing = allLiuQin.filter((type) => !presentLiuQin.has(type));
  const found: Array<{ liuQin: string; stem: string; branch: string }> = [];
  for (const type of missing) {
    for (let position = 1; position <= 6; position++) {
      const naJia = naJiaOf(pureBits, position);
      if (liuQinOf(palaceElement, naJia.fiveElement) === type) {
        found.push({ liuQin: type, stem: naJia.stem, branch: naJia.branch });
        break;
      }
    }
  }
  return found;
}

const shiPositionByStep = [6, 1, 2, 3, 4, 5, 4, 3] as const; // bổn cung, 1-5 thế, du hồn, quy hồn

function flipLine(bits: string, position: number): string {
  const chars = bits.split("");
  chars[position - 1] = chars[position - 1] === "1" ? "0" : "1";
  return chars.join("");
}

function palaceMembersOf(pureTrigramBits: string): Array<{ bits: string; step: number }> {
  const home = pureTrigramBits + pureTrigramBits;
  const steps = [home];
  for (let line = 1; line <= 5; line++) steps.push(flipLine(steps[steps.length - 1], line));
  const wandering = flipLine(steps[5], 4);
  const homeLower = home.slice(0, 3);
  const returning = homeLower + wandering.slice(3);
  return [...steps, wandering, returning].map((bits, step) => ({ bits, step }));
}

/**
 * Bát Cung (八宮) palace membership: for each of the 8 pure/doubled-trigram
 * hexagrams, the classical line-flip sequence (1,2,3,4,5, then wandering
 * soul 游魂 re-flip of line 4, then return soul 歸魂 reverting the lower
 * trigram) produces exactly 8 members per palace × 8 palaces = all 64
 * hexagrams, each with a fixed Thế (world) line position by generation
 * step. Source: https://2743.com/archives/12537 and
 * https://zhuanlan.zhihu.com/p/633430632.
 */
export const palaceLookup = new Map<string, { palaceTrigramBits: string; element: FiveElement; step: number; shiPosition: number; yingPosition: number }>();
for (const trigramBits of order) {
  const element = trigrams[trigramBits as keyof typeof trigrams].element;
  for (const { bits, step } of palaceMembersOf(trigramBits)) {
    const shiPosition = shiPositionByStep[step];
    const yingPosition = shiPosition > 3 ? shiPosition - 3 : shiPosition + 3;
    palaceLookup.set(bits, { palaceTrigramBits: trigramBits, element, step, shiPosition, yingPosition });
  }
}

function describeHexagram(bits: string) {
  const lowerBits = bits.slice(0, 3) as keyof typeof trigrams;
  const upperBits = bits.slice(3) as keyof typeof trigrams;
  const upperIndex = order.indexOf(upperBits);
  const lowerIndex = order.indexOf(lowerBits);
  const kingWenNumber = kingWen[upperIndex][lowerIndex];
  return {
    kingWenNumber,
    name: hexagramNames[kingWenNumber],
    nameHanViet: hexagramNamesHanViet[kingWenNumber],
    binary: bits,
    lowerTrigram: trigrams[lowerBits],
    upperTrigram: trigrams[upperBits],
  };
}

/** Deterministic, interpretation-free conversion of six coin-method line values. */
export class LiuyaoCalculator implements CalculatorPort {
  async calculate(request: CalculationRequest): Promise<LiuyaoCalculationResult> {
    if (request.system !== "liuyao" || !request.liuyao) throw new Error("Six Liuyao line values are required.");
    const values = request.liuyao.lines;
    if (values.length !== 6 || values.some((value) => ![6, 7, 8, 9].includes(value))) {
      throw new Error("Liuyao lines must contain exactly six values (6, 7, 8, or 9), bottom line first.");
    }
    const primaryBits = values.map((value) => value === 7 || value === 9 ? "1" : "0").join("");
    const palaceInfo = palaceLookup.get(primaryBits)!;
    const palaceTrigram = trigrams[palaceInfo.palaceTrigramBits as keyof typeof trigrams];
    const changedBits = values.map((value) => value === 6 ? "1" : value === 9 ? "0" : value === 7 ? "1" : "0").join("");
    const changingLines = values.flatMap((value, index) => value === 6 || value === 9 ? [index + 1] : []);
    const castingTime = request.liuyao.castingTime;
    const normalizedCastingTimeBase = castingTime ? (() => {
      const dayBoundaryConvention = castingTime.dayBoundaryConvention ?? "civil-midnight";
      const timeAudit = normalizeSolarTime({
        civilDateTime: parseLocalDateTime(castingTime.localDateTime),
        timezone: castingTime.timezone,
        longitude: castingTime.longitude,
        timeBasis: castingTime.timeBasis ?? "civil",
        repeatedTimeDisambiguation: castingTime.repeatedTimeDisambiguation,
      });
      return {
        timeAudit,
        dayBoundaryConvention,
        boundarySensitivity: buildBoundarySensitivity(timeAudit, dayBoundaryConvention),
      };
    })() : null;
    // The casting day's stem is the one calendrical feature this calculator derives
    // from the normalized casting time, so it is exactly what the flag reports.
    const dayStem = castingDayStem(normalizedCastingTimeBase);
    const normalizedCastingTime = normalizedCastingTimeBase
      ? { ...normalizedCastingTimeBase, calendricalFeaturesApplied: dayStem !== null }
      : null;
    const lines = values.map((value: LiuyaoLineValue, index): LiuyaoLine => {
      const naJia = naJiaOf(primaryBits, index + 1);
      return {
        position: index + 1,
        value,
        polarity: value === 7 || value === 9 ? "yang" : "yin",
        changing: value === 6 || value === 9,
        naJia,
        isShi: index + 1 === palaceInfo.shiPosition,
        isYing: index + 1 === palaceInfo.yingPosition,
        liuQin: liuQinOf(palaceInfo.element, naJia.fiveElement),
        liuShou: dayStem ? liuShouOf(dayStem, index + 1) : null,
      };
    });
    const presentLiuQin = new Set(lines.map((line) => line.liuQin));
    const hiddenSpirits = hiddenSpiritsOf(palaceInfo.palaceTrigramBits, palaceInfo.element, presentLiuQin);

    return {
      system: "liuyao",
      rawProfile: {
        subjectName: request.liuyao.subjectName,
        question: request.liuyao.question,
        lineOrder: "bottom-to-top",
        lines,
        changingLines,
        primary: describeHexagram(primaryBits),
        changed: changingLines.length ? describeHexagram(changedBits) : null,
        castingTime: normalizedCastingTime,
        palace: { trigramName: palaceTrigram.name, element: palaceTrigram.element },
        hiddenSpirits,
      },
      assumptions: [
        "Lines are supplied and returned from bottom to top.",
        "Values use the three-coin convention: 6 old yin, 7 young yang, 8 young yin, and 9 old yang.",
        "The calculation is structural and does not provide a prediction or certainty claim.",
        normalizedCastingTime
          ? "Casting time is normalized and used to derive Lục Thú (day-stem dependent); month/day strength and void branches are not calculated."
          : "No casting time was supplied; Lục Thú (day-stem dependent) is not calculated.",
      ],
    };
  }
}
