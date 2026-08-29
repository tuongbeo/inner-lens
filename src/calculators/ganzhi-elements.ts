export type FiveElement = "wood" | "fire" | "earth" | "metal" | "water";

const stemElements: Record<string, FiveElement> = {
  "甲": "wood", "乙": "wood", "丙": "fire", "丁": "fire", "戊": "earth",
  "己": "earth", "庚": "metal", "辛": "metal", "壬": "water", "癸": "water",
};

const branchElements: Record<string, FiveElement> = {
  "子": "water", "丑": "earth", "寅": "wood", "卯": "wood", "辰": "earth", "巳": "fire",
  "午": "fire", "未": "earth", "申": "metal", "酉": "metal", "戌": "earth", "亥": "water",
};

const generatesMap: Record<FiveElement, FiveElement> = {
  wood: "fire", fire: "earth", earth: "metal", metal: "water", water: "wood",
};

const overcomesMap: Record<FiveElement, FiveElement> = {
  wood: "earth", earth: "water", water: "fire", fire: "metal", metal: "wood",
};

export function stemElement(stem: string): FiveElement {
  const element = stemElements[stem];
  if (!element) throw new Error(`Unknown Heavenly Stem: ${stem}`);
  return element;
}

export function branchElement(branch: string): FiveElement {
  const element = branchElements[branch];
  if (!element) throw new Error(`Unknown Earthly Branch: ${branch}`);
  return element;
}

export function generates(element: FiveElement): FiveElement { return generatesMap[element]; }
export function overcomes(element: FiveElement): FiveElement { return overcomesMap[element]; }
