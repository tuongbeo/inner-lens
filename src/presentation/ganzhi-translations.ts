import type { FiveElement } from "../calculators/ganzhi-elements.js";

export interface DisplayValue { source: string; translated: string; isTranslated: boolean }

/** Ngũ Hành display names, shared by the Bazi element tally and the Liuyao palace/line elements. */
export const fiveElementTranslations: Record<FiveElement, string> = {
  wood: "Mộc", fire: "Hỏa", earth: "Thổ", metal: "Kim", water: "Thủy",
};

/** Fixed display order for Ngũ Hành (sinh cycle: Mộc → Hỏa → Thổ → Kim → Thủy). */
export const fiveElementOrder: FiveElement[] = ["wood", "fire", "earth", "metal", "water"];

export const stemTranslations: Record<string, string> = {
  甲: "Giáp", 乙: "Ất", 丙: "Bính", 丁: "Đinh", 戊: "Mậu",
  己: "Kỷ", 庚: "Canh", 辛: "Tân", 壬: "Nhâm", 癸: "Quý",
};

export const branchTranslations: Record<string, string> = {
  子: "Tý", 丑: "Sửu", 寅: "Dần", 卯: "Mão", 辰: "Thìn", 巳: "Tỵ",
  午: "Ngọ", 未: "Mùi", 申: "Thân", 酉: "Dậu", 戌: "Tuất", 亥: "Hợi",
};

export const naYinTranslations: Record<string, string> = {
  海中金: "Hải Trung Kim", 炉中火: "Lô Trung Hỏa", 大林木: "Đại Lâm Mộc", 路旁土: "Lộ Bàng Thổ",
  剑锋金: "Kiếm Phong Kim", 山头火: "Sơn Đầu Hỏa", 涧下水: "Giản Hạ Thủy", 城头土: "Thành Đầu Thổ",
  白蜡金: "Bạch Lạp Kim", 杨柳木: "Dương Liễu Mộc", 泉中水: "Tuyền Trung Thủy", 屋上土: "Ốc Thượng Thổ",
  霹雳火: "Tích Lịch Hỏa", 松柏木: "Tùng Bách Mộc", 长流水: "Trường Lưu Thủy", 沙中金: "Sa Trung Kim",
  山下火: "Sơn Hạ Hỏa", 平地木: "Bình Địa Mộc", 壁上土: "Bích Thượng Thổ", 金箔金: "Kim Bạc Kim",
  覆灯火: "Phú Đăng Hỏa", 天河水: "Thiên Hà Thủy", 大驿土: "Đại Dịch Thổ", 钗钏金: "Thoa Xuyến Kim",
  桑柘木: "Tang Đố Mộc", 大溪水: "Đại Khê Thủy", 沙中土: "Sa Trung Thổ", 天上火: "Thiên Thượng Hỏa",
  石榴木: "Thạch Lựu Mộc", 大海水: "Đại Hải Thủy",
};

export function translateValue(source: string, dictionary: Record<string, string>): DisplayValue {
  const value = dictionary[source];
  return { source, translated: value ?? source, isTranslated: value !== undefined };
}

export function translateGanZhi(ganZhi: string): DisplayValue {
  const stem = ganZhi.slice(0, 1);
  const branch = ganZhi.slice(1);
  const stemKnown = stem in stemTranslations;
  const branchKnown = branch in branchTranslations;
  const translated = `${stemTranslations[stem] ?? stem} ${branchTranslations[branch] ?? branch}`;
  return { source: ganZhi, translated, isTranslated: stemKnown && branchKnown };
}

/** For a two-branch pair like Tuần Không's "午未" — both characters are Earthly Branches, not a stem+branch pair. */
export function translateBranchPair(branches: string): DisplayValue {
  const first = branches.slice(0, 1);
  const second = branches.slice(1);
  const firstKnown = first in branchTranslations;
  const secondKnown = second in branchTranslations;
  const translated = `${branchTranslations[first] ?? first} ${branchTranslations[second] ?? second}`;
  return { source: branches, translated, isTranslated: firstKnown && secondKnown };
}
