const palaceTranslations: Record<string, string> = {
  命宫: "Mệnh", 兄弟: "Huynh Đệ", 夫妻: "Phu Thê", 子女: "Tử Tức",
  财帛: "Tài Bạch", 疾厄: "Tật Ách", 迁移: "Thiên Di", 仆役: "Nô Bộc",
  官禄: "Quan Lộc", 田宅: "Điền Trạch", 福德: "Phúc Đức", 父母: "Phụ Mẫu",
};

const starTranslations: Record<string, string> = {
  紫微: "Tử Vi", 天机: "Thiên Cơ", 太阳: "Thái Dương", 武曲: "Vũ Khúc",
  天同: "Thiên Đồng", 廉贞: "Liêm Trinh", 天府: "Thiên Phủ", 太阴: "Thái Âm",
  贪狼: "Tham Lang", 巨门: "Cự Môn", 天相: "Thiên Tướng", 天梁: "Thiên Lương",
  七杀: "Thất Sát", 破军: "Phá Quân", 文昌: "Văn Xương", 文曲: "Văn Khúc",
  火星: "Hỏa Tinh", 铃星: "Linh Tinh", 左辅: "Tả Phù", 右弼: "Hữu Bật",
  // Soft/tough/special stars (in addition to the fourteen major stars above).
  天魁: "Thiên Khôi", 天钺: "Thiên Việt", 擎羊: "Kình Dương", 陀罗: "Đà La",
  地空: "Địa Không", 地劫: "Địa Kiếp", 禄存: "Lộc Tồn", 天马: "Thiên Mã",
  // Remaining adjective/decorative stars — the complete rest of the set iztro
  // can place in a natal chart, verified by sampling 1,440 charts and
  // cross-referencing iztro's own zh-CN/vi-VN locale files.
  三台: "Tam Thai", 八座: "Bát Tọa", 凤阁: "Phụng Các", 华盖: "Hoa Cái", 台辅: "Đài Phụ",
  咸池: "Hàm Trì", 天伤: "Thiên Thương", 天使: "Thiên Sứ", 天刑: "Thiên Hình", 天厨: "Thiên Trù",
  天哭: "Thiên Khốc", 天喜: "Thiên Hỷ", 天姚: "Thiên Diêu", 天官: "Thiên Quan", 天寿: "Thiên Thọ",
  天巫: "Thiên Vu", 天德: "Thiên Đức", 天才: "Thiên Tài", 天月: "Thiên Nguyệt", 天福: "Thiên Phúc",
  天空: "Thiên Không", 天虚: "Thiên Hư", 天贵: "Thiên Quý", 孤辰: "Cô Thần", 寡宿: "Quả Tú",
  封诰: "Phong Cáo", 年解: "Niên Giải", 恩光: "Ân Quang", 截路: "Triệt Lộ", 旬空: "Tuần Không",
  月德: "Nguyệt Đức", 破碎: "Phá Toái", 空亡: "Không Vong", 红鸾: "Hồng Loan", 蜚廉: "Phi Liêm",
  解神: "Giải Thần", 阴煞: "Âm Sát", 龙池: "Long Trì",
};

const brightnessTranslations: Record<string, string> = {
  庙: "Miếu", 旺: "Vượng", 得: "Đắc", 利: "Lợi", 平: "Bình", 不: "Bất", 陷: "Hãm",
};
const mutagenTranslations: Record<string, string> = { 禄: "Lộc", 权: "Quyền", 科: "Khoa", 忌: "Kỵ" };
const changshengTranslations: Record<string, string> = {
  长生: "Trường Sinh", 沐浴: "Mục Dục", 冠带: "Quan Đới", 临官: "Lâm Quan",
  帝旺: "Đế Vượng", 衰: "Suy", 病: "Bệnh", 死: "Tử", 墓: "Mộ", 绝: "Tuyệt", 胎: "Thai", 养: "Dưỡng",
};

const stemTranslations: Record<string, string> = {
  甲: "Giáp", 乙: "Ất", 丙: "Bính", 丁: "Đinh", 戊: "Mậu",
  己: "Kỷ", 庚: "Canh", 辛: "Tân", 壬: "Nhâm", 癸: "Quý",
};
const branchTranslations: Record<string, string> = {
  子: "Tý", 丑: "Sửu", 寅: "Dần", 卯: "Mão", 辰: "Thìn", 巳: "Tỵ",
  午: "Ngọ", 未: "Mùi", 申: "Thân", 酉: "Dậu", 戌: "Tuất", 亥: "Hợi",
};
const fiveElementsClassTranslations: Record<string, string> = {
  水二局: "Thủy Nhị Cục", 木三局: "Mộc Tam Cục", 金四局: "Kim Tứ Cục",
  土五局: "Thổ Ngũ Cục", 火六局: "Hỏa Lục Cục",
};
const naYinTranslations: Record<string, string> = {
  海中金: "Hải Trung Kim", 炉中火: "Lô Trung Hỏa", 大林木: "Đại Lâm Mộc", 路旁土: "Lộ Bàng Thổ",
  剑锋金: "Kiếm Phong Kim", 山头火: "Sơn Đầu Hỏa", 涧下水: "Giản Hạ Thủy", 城头土: "Thành Đầu Thổ",
  白蜡金: "Bạch Lạp Kim", 杨柳木: "Dương Liễu Mộc", 泉中水: "Tuyền Trung Thủy", 屋上土: "Ốc Thượng Thổ",
  霹雳火: "Tích Lịch Hỏa", 松柏木: "Tùng Bách Mộc", 长流水: "Trường Lưu Thủy", 沙中金: "Sa Trung Kim",
  山下火: "Sơn Hạ Hỏa", 平地木: "Bình Địa Mộc", 壁上土: "Bích Thượng Thổ", 金箔金: "Kim Bạc Kim",
  覆灯火: "Phú Đăng Hỏa", 天河水: "Thiên Hà Thủy", 大驿土: "Đại Dịch Thổ", 钗钏金: "Thoa Xuyến Kim",
  桑柘木: "Tang Đố Mộc", 大溪水: "Đại Khê Thủy", 沙中土: "Sa Trung Thổ", 天上火: "Thiên Thượng Hỏa",
  石榴木: "Thạch Lựu Mộc", 大海水: "Đại Hải Thủy",
};

type UnknownRecord = Record<string, unknown>;

export interface ZiweiDisplayValue {
  source: string;
  translated: string;
  isTranslated: boolean;
}

export interface ZiweiDisplayStar {
  name: ZiweiDisplayValue;
  brightness: ZiweiDisplayValue;
  mutagen?: ZiweiDisplayValue;
  type: string;
  scope: string;
}

export interface ZiweiDisplayPalace {
  index: number;
  position: { row: number; column: number };
  name: ZiweiDisplayValue;
  earthlyBranch: string;
  heavenlyStem: string;
  isBodyPalace: boolean;
  isSoulPalace: boolean;
  majorStars: ZiweiDisplayStar[];
  minorStars: ZiweiDisplayStar[];
  adjectiveStars: ZiweiDisplayStar[];
  changsheng12: ZiweiDisplayValue;
  decadal: { ageRange: [number, number]; heavenlyStem: string; earthlyBranch: string };
  tieuHan: number[];
}

export interface ZiweiViewModel extends UnknownRecord {
  kind: "ziwei-view-model";
  subject: { label: string; gender: "M" | "F" };
  dates: { solar: string; lunar: string; chinese: string };
  time: { basis: string; boundaryConvention: string; summary: string };
  identity: {
    soulPalaceBranch: string; bodyPalaceBranch: string; soulPalaceName: string;
    bodyPalaceName: string; soulMainStar: string; bodyMainStar: string; fiveElementsClass: string;
    mingNaYin: string;
  };
  palaces: ZiweiDisplayPalace[];
  yearlyMutagens: Array<{ star: string; mutagen: ZiweiDisplayValue; palace: string; earthlyBranch: string }>;
  plainText: string;
}

function record(value: unknown, label: string): UnknownRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`Invalid Ziwei profile: ${label} is missing.`);
  return value as UnknownRecord;
}
function string(value: unknown, label: string) {
  if (typeof value !== "string" || !value.trim()) throw new Error(`Invalid Ziwei profile: ${label} is missing.`);
  return value;
}
function optionalString(value: unknown) { return typeof value === "string" ? value : ""; }
function translated(source: string, dictionary: Record<string, string>): ZiweiDisplayValue {
  const value = dictionary[source];
  return { source, translated: value ?? source, isTranslated: value !== undefined };
}
function star(value: unknown): ZiweiDisplayStar {
  const item = record(value, "star");
  const name = string(item.name, "star name");
  const brightness = optionalString(item.brightness);
  const mutagen = optionalString(item.mutagen);
  return {
    name: translated(name, starTranslations), brightness: translated(brightness, brightnessTranslations),
    ...(mutagen ? { mutagen: translated(mutagen, mutagenTranslations) } : {}),
    type: optionalString(item.type), scope: optionalString(item.scope),
  };
}
function decadalOf(value: unknown): { ageRange: [number, number]; heavenlyStem: string; earthlyBranch: string } {
  const item = value && typeof value === "object" && !Array.isArray(value) ? (value as UnknownRecord) : {};
  const range = Array.isArray(item.range) && item.range.length === 2 ? (item.range as [number, number]) : ([0, 0] as [number, number]);
  const stem = optionalString(item.heavenlyStem);
  const branch = optionalString(item.earthlyBranch);
  return { ageRange: range, heavenlyStem: stemTranslations[stem] ?? stem, earthlyBranch: branchTranslations[branch] ?? branch };
}

const gridPositions = [
  [3, 0], [2, 0], [1, 0], [0, 0], [0, 1], [0, 2],
  [0, 3], [1, 3], [2, 3], [3, 3], [3, 2], [3, 1],
] as const;

export function isZiweiViewModel(value: unknown): value is ZiweiViewModel {
  return !!value && typeof value === "object" && (value as { kind?: unknown }).kind === "ziwei-view-model";
}

/** Convert calculator output to complete display-only data, rejecting partial charts. */
export function createZiweiViewModel(rawProfile: unknown): ZiweiViewModel {
  const raw = record(rawProfile, "rawProfile");
  const input = record(raw.input, "input");
  const dates = record(raw.dates, "dates");
  const identityRaw = record(raw.identity, "identity");
  const soulBranch = string(identityRaw.soulPalaceBranch, "Mệnh branch");
  const bodyBranch = string(identityRaw.bodyPalaceBranch, "Thân branch");
  if (!Array.isArray(raw.palaces) || raw.palaces.length !== 12) throw new Error("Invalid Ziwei profile: exactly 12 palaces are required.");
  const seen = new Set<number>();
  const palaces = raw.palaces.map((value, order): ZiweiDisplayPalace => {
    const item = record(value, "palace");
    if (!Number.isInteger(item.index) || (item.index as number) < 0 || (item.index as number) > 11 || seen.has(item.index as number)) {
      throw new Error("Invalid Ziwei profile: palace indices must be unique integers from 0 to 11.");
    }
    const index = item.index as number;
    seen.add(index);
    const stars = (key: string) => {
      if (!Array.isArray(item[key])) throw new Error(`Invalid Ziwei profile: ${key} is missing.`);
      return item[key].map(star);
    };
    const position = gridPositions[index] ?? gridPositions[order]!;
    return {
      index, position: { row: position[0], column: position[1] },
      name: translated(string(item.name, "palace name"), palaceTranslations),
      earthlyBranch: branchTranslations[string(item.earthlyBranch, "earthly branch")] ?? string(item.earthlyBranch, "earthly branch"),
      heavenlyStem: stemTranslations[optionalString(item.heavenlyStem)] ?? optionalString(item.heavenlyStem),
      // The adapter's branch identities are authoritative; older iztro versions
      // do not consistently expose isSoulPalace on each palace.
      isBodyPalace: item.isBodyPalace === true || item.earthlyBranch === bodyBranch,
      isSoulPalace: item.isSoulPalace === true || item.earthlyBranch === soulBranch,
      majorStars: stars("majorStars"), minorStars: stars("minorStars"), adjectiveStars: stars("adjectiveStars"),
      changsheng12: translated(optionalString(item.changsheng12), changshengTranslations),
      decadal: decadalOf(item.decadal),
      tieuHan: Array.isArray(item.ages) ? (item.ages as number[]) : [],
    };
  }).sort((a, b) => a.index - b.index);
  if (palaces.filter((palace) => palace.isBodyPalace).length !== 1 || palaces.filter((palace) => palace.isSoulPalace).length !== 1) {
    throw new Error("Invalid Ziwei profile: exactly one Mệnh palace and one Thân palace are required.");
  }
  const gender = input.gender;
  if (gender !== "M" && gender !== "F") throw new Error("Invalid Ziwei profile: gender is missing.");
  const subjectLabel = optionalString(input.subjectName).trim() || "Đương số chưa nêu tên";
  const identity = {
    soulPalaceBranch: soulBranch,
    bodyPalaceBranch: bodyBranch,
    soulPalaceName: string(identityRaw.soulPalaceName, "Mệnh palace"),
    bodyPalaceName: string(identityRaw.bodyPalaceName, "Thân palace"),
    soulMainStar: starTranslations[string(identityRaw.soulMainStar, "Mệnh chủ")] ?? string(identityRaw.soulMainStar, "Mệnh chủ"),
    bodyMainStar: starTranslations[string(identityRaw.bodyMainStar, "Thân chủ")] ?? string(identityRaw.bodyMainStar, "Thân chủ"),
    fiveElementsClass: fiveElementsClassTranslations[string(identityRaw.fiveElementsClass, "cục")] ?? string(identityRaw.fiveElementsClass, "cục"),
    mingNaYin: naYinTranslations[optionalString(identityRaw.mingNaYin)] ?? optionalString(identityRaw.mingNaYin),
  };
  const timeBasis = string(input.timeBasis, "time basis");
  const boundary = string(input.dayBoundaryConvention, "boundary convention");
  const dateValues = { solar: string(dates.solar, "solar date"), lunar: string(dates.lunar, "lunar date"), chinese: string(dates.chinese, "Chinese date") };
  const yearlyMutagens = Array.isArray(raw.yearlyMutagens) ? raw.yearlyMutagens.map((value) => {
    const item = record(value, "yearly mutagen");
    return { star: string(item.star, "mutagen star"), mutagen: translated(string(item.mutagen, "mutagen"), mutagenTranslations), palace: string(item.palace, "mutagen palace"), earthlyBranch: string(item.earthlyBranch, "mutagen branch") };
  }) : [];
  const summary = `${timeBasis}; ${boundary}`;
  const palaceText = palaces.map((palace) => {
    const allStars = [...palace.majorStars, ...palace.minorStars, ...palace.adjectiveStars];
    const details = allStars.map((item) => `${item.name.translated}${item.brightness.source ? ` (${item.brightness.translated})` : ""}${item.mutagen ? ` [${item.mutagen.translated}]` : ""}`).join(", ");
    return `${palace.index + 1}. ${palace.name.translated} (${palace.heavenlyStem} ${palace.earthlyBranch})${palace.isSoulPalace ? " [MỆNH]" : ""}${palace.isBodyPalace ? " [THÂN]" : ""}: ${details || "Không có sao hiển thị"} — Đại Vận ${palace.decadal.ageRange[0]}–${palace.decadal.ageRange[1]} (${palace.decadal.heavenlyStem} ${palace.decadal.earthlyBranch}), Trường Sinh: ${palace.changsheng12.translated}, Tiểu Hạn: ${palace.tieuHan.join(", ")}`;
  });
  const plainText = [`Lá số Tử Vi của ${subjectLabel} (${gender})`, `Dương lịch: ${dateValues.solar}; Âm lịch: ${dateValues.lunar}; Can Chi: ${dateValues.chinese}`, `Thời gian: ${summary}`, `Cục: ${identity.fiveElementsClass}; Mệnh chủ: ${identity.soulMainStar}; Thân chủ: ${identity.bodyMainStar}; Nạp Âm: ${identity.mingNaYin}`, ...palaceText].join("\n");
  return { kind: "ziwei-view-model", subject: { label: subjectLabel, gender }, dates: dateValues, time: { basis: timeBasis, boundaryConvention: boundary, summary }, identity, palaces, yearlyMutagens, plainText };
}
