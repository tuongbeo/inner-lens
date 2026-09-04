import { parseCanonicalId, type CanonicalId } from "../../standards/canonical-id.js";

export interface ZiweiIdentityRecord {
  readonly id: CanonicalId;
  readonly kind: string;
  readonly labels: Readonly<Record<string, string>>;
  readonly aliases: Readonly<Record<string, readonly string[]>>;
}

export interface ZiweiStarIdentityRecord extends ZiweiIdentityRecord {
  readonly sourceKey: string;
  readonly sourceCategory: "major" | "minor" | "adjective";
  readonly sourceType: "major" | "soft" | "tough" | "adjective" | "flower" | "helper" | "lucun" | "tianma";
}

function identity(
  id: string,
  kind: string,
  zhHans: string,
  zhHant: string,
  vi: string,
  en: string,
  aliases: Partial<Record<"zh-Hans" | "zh-Hant" | "vi" | "en", readonly string[]>> = {},
): ZiweiIdentityRecord {
  return {
    id: parseCanonicalId(id),
    kind,
    labels: { "zh-Hans": zhHans, "zh-Hant": zhHant, vi, en },
    aliases: {
      "zh-Hans": [...(aliases["zh-Hans"] ?? [])],
      "zh-Hant": [...(aliases["zh-Hant"] ?? [])],
      vi: [...(aliases.vi ?? [])],
      en: [...(aliases.en ?? [])],
    },
  };
}

function star(
  id: string,
  sourceKey: string,
  sourceCategory: ZiweiStarIdentityRecord["sourceCategory"],
  sourceType: ZiweiStarIdentityRecord["sourceType"],
  zhHans: string,
  zhHant: string,
  vi: string,
  en: string,
): ZiweiStarIdentityRecord {
  return {
    ...identity(id, "star", zhHans, zhHant, vi, en),
    sourceKey,
    sourceCategory,
    sourceType,
  };
}

const palaces = [
  identity("ziwei.palace.life", "palace", "命宫", "命宮", "Mệnh", "Life", { en: ["soul"] }),
  identity("ziwei.palace.siblings", "palace", "兄弟", "兄弟", "Huynh Đệ", "Siblings"),
  identity("ziwei.palace.spouse", "palace", "夫妻", "夫妻", "Phu Thê", "Spouse"),
  identity("ziwei.palace.children", "palace", "子女", "子女", "Tử Nữ", "Children"),
  identity("ziwei.palace.wealth", "palace", "财帛", "財帛", "Tài Bạch", "Wealth"),
  identity("ziwei.palace.health", "palace", "疾厄", "疾厄", "Tật Ách", "Health"),
  identity("ziwei.palace.travel", "palace", "迁移", "遷移", "Thiên Di", "Travel", { en: ["surface"] }),
  identity("ziwei.palace.friends", "palace", "仆役", "僕役", "Nô Bộc", "Friends"),
  identity("ziwei.palace.career", "palace", "官禄", "官祿", "Quan Lộc", "Career"),
  identity("ziwei.palace.property", "palace", "田宅", "田宅", "Điền Trạch", "Property"),
  identity("ziwei.palace.fortune", "palace", "福德", "福德", "Phúc Đức", "Fortune", { en: ["spirit"] }),
  identity("ziwei.palace.parents", "palace", "父母", "父母", "Phụ Mẫu", "Parents"),
] as const;

const stars = [
  star("ziwei.star.zi-wei", "ziweiMaj", "major", "major", "紫微", "紫微", "Tử Vi", "Zi Wei"),
  star("ziwei.star.tian-ji", "tianjiMaj", "major", "major", "天机", "天機", "Thiên Cơ", "Tian Ji"),
  star("ziwei.star.tai-yang", "taiyangMaj", "major", "major", "太阳", "太陽", "Thái Dương", "Tai Yang"),
  star("ziwei.star.wu-qu", "wuquMaj", "major", "major", "武曲", "武曲", "Vũ Khúc", "Wu Qu"),
  star("ziwei.star.tian-tong", "tiantongMaj", "major", "major", "天同", "天同", "Thiên Đồng", "Tian Tong"),
  star("ziwei.star.lian-zhen", "lianzhenMaj", "major", "major", "廉贞", "廉貞", "Liêm Trinh", "Lian Zhen"),
  star("ziwei.star.tian-fu", "tianfuMaj", "major", "major", "天府", "天府", "Thiên Phủ", "Tian Fu"),
  star("ziwei.star.tai-yin", "taiyinMaj", "major", "major", "太阴", "太陰", "Thái Âm", "Tai Yin"),
  star("ziwei.star.tan-lang", "tanlangMaj", "major", "major", "贪狼", "貪狼", "Tham Lang", "Tan Lang"),
  star("ziwei.star.ju-men", "jumenMaj", "major", "major", "巨门", "巨門", "Cự Môn", "Ju Men"),
  star("ziwei.star.tian-xiang", "tianxiangMaj", "major", "major", "天相", "天相", "Thiên Tướng", "Tian Xiang"),
  star("ziwei.star.tian-liang", "tianliangMaj", "major", "major", "天梁", "天梁", "Thiên Lương", "Tian Liang"),
  star("ziwei.star.qi-sha", "qishaMaj", "major", "major", "七杀", "七殺", "Thất Sát", "Qi Sha"),
  star("ziwei.star.po-jun", "pojunMaj", "major", "major", "破军", "破軍", "Phá Quân", "Po Jun"),

  star("ziwei.star.zuo-fu", "zuofuMin", "minor", "soft", "左辅", "左輔", "Tả Phù", "Zuo Fu"),
  star("ziwei.star.you-bi", "youbiMin", "minor", "soft", "右弼", "右弼", "Hữu Bật", "You Bi"),
  star("ziwei.star.wen-chang", "wenchangMin", "minor", "soft", "文昌", "文昌", "Văn Xương", "Wen Chang"),
  star("ziwei.star.wen-qu", "wenquMin", "minor", "soft", "文曲", "文曲", "Văn Khúc", "Wen Qu"),
  star("ziwei.star.tian-kui", "tiankuiMin", "minor", "soft", "天魁", "天魁", "Thiên Khôi", "Tian Kui"),
  star("ziwei.star.tian-yue", "tianyueMin", "minor", "soft", "天钺", "天鉞", "Thiên Việt", "Tian Yue"),
  star("ziwei.star.lu-cun", "lucunMin", "minor", "lucun", "禄存", "祿存", "Lộc Tồn", "Lu Cun"),
  star("ziwei.star.tian-ma", "tianmaMin", "minor", "tianma", "天马", "天馬", "Thiên Mã", "Tian Ma"),
  star("ziwei.star.di-kong", "dikongMin", "minor", "tough", "地空", "地空", "Địa Không", "Di Kong"),
  star("ziwei.star.di-jie", "dijieMin", "minor", "tough", "地劫", "地劫", "Địa Kiếp", "Di Jie"),
  star("ziwei.star.huo-xing", "huoxingMin", "minor", "tough", "火星", "火星", "Hỏa Tinh", "Huo Xing"),
  star("ziwei.star.ling-xing", "lingxingMin", "minor", "tough", "铃星", "鈴星", "Linh Tinh", "Ling Xing"),
  star("ziwei.star.qing-yang", "qingyangMin", "minor", "tough", "擎羊", "擎羊", "Kình Dương", "Qing Yang"),
  star("ziwei.star.tuo-luo", "tuoluoMin", "minor", "tough", "陀罗", "陀羅", "Đà La", "Tuo Luo"),

  star("ziwei.star.hong-luan", "hongluan", "adjective", "flower", "红鸾", "紅鸞", "Hồng Loan", "Hong Luan"),
  star("ziwei.star.tian-xi", "tianxi", "adjective", "flower", "天喜", "天喜", "Thiên Hỷ", "Tian Xi"),
  star("ziwei.star.tian-yao", "tianyao", "adjective", "flower", "天姚", "天姚", "Thiên Diêu", "Tian Yao"),
  star("ziwei.star.xian-chi", "xianchi", "adjective", "flower", "咸池", "咸池", "Hàm Trì", "Xian Chi"),
  star("ziwei.star.jie-shen", "jieshen", "adjective", "helper", "解神", "解神", "Giải Thần", "Jie Shen"),
  star("ziwei.star.san-tai", "santai", "adjective", "adjective", "三台", "三台", "Tam Thai", "San Tai"),
  star("ziwei.star.ba-zuo", "bazuo", "adjective", "adjective", "八座", "八座", "Bát Tọa", "Ba Zuo"),
  star("ziwei.star.en-guang", "engguang", "adjective", "adjective", "恩光", "恩光", "Ân Quang", "En Guang"),
  star("ziwei.star.tian-gui", "tiangui", "adjective", "adjective", "天贵", "天貴", "Thiên Quý", "Tian Gui"),
  star("ziwei.star.long-chi", "longchi", "adjective", "adjective", "龙池", "龍池", "Long Trì", "Long Chi"),
  star("ziwei.star.feng-ge", "fengge", "adjective", "adjective", "凤阁", "鳳閣", "Phụng Các", "Feng Ge"),
  star("ziwei.star.tian-cai", "tiancai", "adjective", "adjective", "天才", "天才", "Thiên Tài", "Tian Cai"),
  star("ziwei.star.tian-shou", "tianshou", "adjective", "adjective", "天寿", "天壽", "Thiên Thọ", "Tian Shou"),
  star("ziwei.star.tai-fu", "taifu", "adjective", "adjective", "台辅", "台輔", "Đài Phụ", "Tai Fu"),
  star("ziwei.star.feng-gao", "fenggao", "adjective", "adjective", "封诰", "封誥", "Phong Cáo", "Feng Gao"),
  star("ziwei.star.tian-wu", "tianwu", "adjective", "adjective", "天巫", "天巫", "Thiên Vu", "Tian Wu"),
  star("ziwei.star.hua-gai", "huagai", "adjective", "adjective", "华盖", "華蓋", "Hoa Cái", "Hua Gai"),
  star("ziwei.star.tian-guan", "tianguan", "adjective", "adjective", "天官", "天官", "Thiên Quan", "Tian Guan"),
  star("ziwei.star.tian-fu-blessing", "tianfu", "adjective", "adjective", "天福", "天福", "Thiên Phúc", "Tian Fu (Adjective)"),
  star("ziwei.star.tian-chu", "tianchu", "adjective", "adjective", "天厨", "天廚", "Thiên Trù", "Tian Chu"),
  star("ziwei.star.tian-yue-moon", "tianyue", "adjective", "adjective", "天月", "天月", "Thiên Nguyệt", "Tian Yue (Adjective)"),
  star("ziwei.star.tian-de", "tiande", "adjective", "adjective", "天德", "天德", "Thiên Đức", "Tian De"),
  star("ziwei.star.yue-de", "yuede", "adjective", "adjective", "月德", "月德", "Nguyệt Đức", "Yue De"),
  star("ziwei.star.tian-kong", "tiankong", "adjective", "adjective", "天空", "天空", "Thiên Không", "Tian Kong"),
  star("ziwei.star.xun-kong", "xunkong", "adjective", "adjective", "旬空", "旬空", "Tuần Không", "Xun Kong"),
  star("ziwei.star.jie-lu", "jielu", "adjective", "adjective", "截路", "截路", "Triệt Lộ", "Jie Lu"),
  star("ziwei.star.kong-wang", "kongwang", "adjective", "adjective", "空亡", "空亡", "Không Vong", "Kong Wang"),
  star("ziwei.star.long-de", "longde", "adjective", "adjective", "龙德", "龍德", "Long Đức", "Long De"),
  star("ziwei.star.jie-kong", "jiekong", "adjective", "adjective", "截空", "截空", "Triệt Không", "Jie Kong"),
  star("ziwei.star.jie-sha", "jieshaAdj", "adjective", "adjective", "劫杀", "劫殺", "Kiếp Sát", "Jie Sha"),
  star("ziwei.star.da-hao", "dahao", "adjective", "adjective", "大耗", "大耗", "Đại Hao", "Da Hao"),
  star("ziwei.star.gu-chen", "guchen", "adjective", "adjective", "孤辰", "孤辰", "Cô Thần", "Gu Chen"),
  star("ziwei.star.gua-su", "guasu", "adjective", "adjective", "寡宿", "寡宿", "Quả Tú", "Gua Su"),
  star("ziwei.star.fei-lian", "feilian", "adjective", "adjective", "蜚廉", "蜚廉", "Phi Liêm", "Fei Lian"),
  star("ziwei.star.po-sui", "posui", "adjective", "adjective", "破碎", "破碎", "Phá Toái", "Po Sui"),
  star("ziwei.star.tian-xing", "tianxing", "adjective", "adjective", "天刑", "天刑", "Thiên Hình", "Tian Xing"),
  star("ziwei.star.yin-sha", "yinsha", "adjective", "adjective", "阴煞", "陰煞", "Âm Sát", "Yin Sha"),
  star("ziwei.star.tian-ku", "tianku", "adjective", "adjective", "天哭", "天哭", "Thiên Khốc", "Tian Ku"),
  star("ziwei.star.tian-xu", "tianxu", "adjective", "adjective", "天虚", "天虛", "Thiên Hư", "Tian Xu"),
  star("ziwei.star.tian-shi", "tianshi", "adjective", "adjective", "天使", "天使", "Thiên Sứ", "Tian Shi"),
  star("ziwei.star.tian-shang", "tianshang", "adjective", "adjective", "天伤", "天傷", "Thiên Thương", "Tian Shang"),
  star("ziwei.star.nian-jie", "nianjie", "adjective", "helper", "年解", "年解", "Niên Giải", "Nian Jie"),
] as const;

const adjectiveStarCorpora = {
  default: [
    "ziwei.star.hong-luan", "ziwei.star.tian-xi", "ziwei.star.tian-yao", "ziwei.star.xian-chi",
    "ziwei.star.jie-shen", "ziwei.star.san-tai", "ziwei.star.ba-zuo", "ziwei.star.en-guang",
    "ziwei.star.tian-gui", "ziwei.star.long-chi", "ziwei.star.feng-ge", "ziwei.star.tian-cai",
    "ziwei.star.tian-shou", "ziwei.star.tai-fu", "ziwei.star.feng-gao", "ziwei.star.tian-wu",
    "ziwei.star.hua-gai", "ziwei.star.tian-guan", "ziwei.star.tian-fu-blessing", "ziwei.star.tian-chu",
    "ziwei.star.tian-yue-moon", "ziwei.star.tian-de", "ziwei.star.yue-de", "ziwei.star.tian-kong",
    "ziwei.star.xun-kong", "ziwei.star.jie-lu", "ziwei.star.kong-wang", "ziwei.star.gu-chen",
    "ziwei.star.gua-su", "ziwei.star.fei-lian", "ziwei.star.po-sui", "ziwei.star.tian-xing",
    "ziwei.star.yin-sha", "ziwei.star.tian-ku", "ziwei.star.tian-xu", "ziwei.star.tian-shi",
    "ziwei.star.tian-shang", "ziwei.star.nian-jie",
  ].map(parseCanonicalId),
  zhongzhou: [
    "ziwei.star.hong-luan", "ziwei.star.tian-xi", "ziwei.star.tian-yao", "ziwei.star.xian-chi",
    "ziwei.star.jie-shen", "ziwei.star.san-tai", "ziwei.star.ba-zuo", "ziwei.star.en-guang",
    "ziwei.star.tian-gui", "ziwei.star.long-chi", "ziwei.star.feng-ge", "ziwei.star.tian-cai",
    "ziwei.star.tian-shou", "ziwei.star.tai-fu", "ziwei.star.feng-gao", "ziwei.star.tian-wu",
    "ziwei.star.hua-gai", "ziwei.star.tian-guan", "ziwei.star.tian-fu-blessing", "ziwei.star.tian-chu",
    "ziwei.star.tian-yue-moon", "ziwei.star.tian-de", "ziwei.star.yue-de", "ziwei.star.tian-kong",
    "ziwei.star.xun-kong", "ziwei.star.long-de", "ziwei.star.jie-kong", "ziwei.star.jie-sha",
    "ziwei.star.da-hao", "ziwei.star.gu-chen", "ziwei.star.gua-su", "ziwei.star.fei-lian",
    "ziwei.star.po-sui", "ziwei.star.tian-xing", "ziwei.star.yin-sha", "ziwei.star.tian-ku",
    "ziwei.star.tian-xu", "ziwei.star.tian-shi", "ziwei.star.tian-shang", "ziwei.star.nian-jie",
  ].map(parseCanonicalId),
} as const;

const brightness = [
  identity("ziwei.brightness.miao", "brightness", "庙", "廟", "Miếu", "Miao"),
  identity("ziwei.brightness.wang", "brightness", "旺", "旺", "Vượng", "Wang"),
  identity("ziwei.brightness.de", "brightness", "得", "得", "Đắc", "De"),
  identity("ziwei.brightness.li", "brightness", "利", "利", "Lợi", "Li"),
  identity("ziwei.brightness.ping", "brightness", "平", "平", "Bình", "Ping"),
  identity("ziwei.brightness.bu", "brightness", "不", "不", "Bất", "Bu"),
  identity("ziwei.brightness.xian", "brightness", "陷", "陷", "Hạn", "Xian"),
] as const;

const transformations = [
  identity("ziwei.transformation.lu", "transformation", "禄", "祿", "Lộc", "Lu"),
  identity("ziwei.transformation.quan", "transformation", "权", "權", "Quyền", "Quan"),
  identity("ziwei.transformation.ke", "transformation", "科", "科", "Khoa", "Ke"),
  identity("ziwei.transformation.ji", "transformation", "忌", "忌", "Kỵ", "Ji"),
] as const;

const starTypes = [
  identity("ziwei.star-type.major", "star-type", "主星", "主星", "Chính Tinh", "Major"),
  identity("ziwei.star-type.minor-soft", "star-type", "辅星-吉", "輔星-吉", "Phụ Tinh-Cát", "Minor soft"),
  identity("ziwei.star-type.minor-tough", "star-type", "辅星-煞", "輔星-煞", "Phụ Tinh-Sát", "Minor tough"),
  identity("ziwei.star-type.minor-lucun", "star-type", "辅星-禄存", "輔星-祿存", "Phụ Tinh-Lộc Tồn", "Minor Lucun"),
  identity("ziwei.star-type.minor-tianma", "star-type", "辅星-天马", "輔星-天馬", "Phụ Tinh-Thiên Mã", "Minor Tianma"),
  identity("ziwei.star-type.adjective-adjective", "star-type", "杂耀", "雜曜", "Tạp Diệu", "Adjective"),
  identity("ziwei.star-type.adjective-flower", "star-type", "杂耀-桃花", "雜曜-桃花", "Tạp Diệu-Đào Hoa", "Adjective flower"),
  identity("ziwei.star-type.adjective-helper", "star-type", "杂耀-解神", "雜曜-解神", "Tạp Diệu-Giải", "Adjective helper"),
] as const;

const scopes = [
  identity("ziwei.star-scope.natal", "star-scope", "本命", "本命", "Bản Mệnh", "Origin"),
  identity("ziwei.star-scope.decadal", "star-scope", "大限", "大限", "Đại Hạn", "Decadal"),
  identity("ziwei.star-scope.yearly", "star-scope", "流年", "流年", "Lưu Niên", "Yearly"),
  identity("ziwei.star-scope.monthly", "star-scope", "流月", "流月", "Lưu Nguyệt", "Monthly"),
  identity("ziwei.star-scope.daily", "star-scope", "流日", "流日", "Lưu Nhật", "Daily"),
  identity("ziwei.star-scope.hourly", "star-scope", "流时", "流時", "Lưu Thời", "Hourly"),
] as const;

const palaceRelations = [
  identity("ziwei.palace-relation.opposite", "palace-relation", "对宫", "對宮", "Đối Cung", "Opposite"),
  identity("ziwei.palace-relation.trine", "palace-relation", "三方", "三方", "Tam Phương", "Trine"),
] as const;

/**
 * Age conventions Task 3 (`src/calculators/ziwei/age-convention.ts`) resolves against. Only one
 * is implemented today: nominal (虚岁) age, bumped at each Lunar New Year, grounded in iztro's own
 * already-in-production `ageDivide: "normal"` behavior (see `age-convention.ts`'s module
 * docstring for the full grounding investigation, including why this diverges from
 * `conformance/ziwei-temporal/approved-cases.json`'s independent-oracle `cycle-boundary` fixture,
 * which assumed an unconfirmed birthday-anniversary convention instead).
 */
const ageConventions = [
  identity(
    "ziwei.age-convention.zhongzhou-nominal-decade.v1",
    "age-convention",
    "虚岁大限",
    "虛歲大限",
    "Đại Hạn theo tuổi mụ",
    "Nominal-age decade",
  ),
] as const;

function deepFreeze<T>(value: T, seen: WeakSet<object> = new WeakSet()): T {
  if (typeof value !== "object" || value === null) return value;
  if (seen.has(value)) return value;
  seen.add(value);
  for (const child of Object.values(value)) deepFreeze(child, seen);
  return Object.freeze(value);
}

export const ziweiStaticTables = deepFreeze({
  sourceLock: {
    sourceId: "iztro",
    version: "2.5.8",
    resolved: "https://registry.npmjs.org/iztro/-/iztro-2.5.8.tgz",
    integrity: "sha512-kgyyvxdSEvgJxi6zvHpvzGbXZLGXCdhTHYK2Pe/sRdBIQ7RfCArvupmg2ChUMQCSQGomW7XCI0gWwUuKJwPENg==",
    npmGitHead: null,
    tag: "2.5.8",
    tagRevision: "9d39f1743bf31c2b3c635c9b9556215d9c90ee2c",
    relationship: "The npm artifact has no gitHead metadata. Emitted source-map contents were byte-compared with Git tag 2.5.8 after newline normalization; the erased tag-only general.ts type source and the shipped npm declaration are locked separately.",
    verifiedTagSourceSha256: {
      "src/data/types/general.ts": "db3015c93d9fc16fea8de2878a4402f5303e2c46f5b87ae6fdbf43ab64289191",
    },
    verifiedNpmFileSha256: {
      "lib/data/types/general.d.ts": "5b659191190c77b6a3ee980e38ea5b7c0b35628197c1bef30e27d39cb12f3fe6",
    },
    declaredUnions: {
      starTypes: ["major", "soft", "tough", "adjective", "flower", "helper", "lucun", "tianma"],
      scopes: ["origin", "decadal", "yearly", "monthly", "daily", "hourly"],
    },
    verifiedSourceSha256: {
      "src/data/constants.ts": "e2411f73c7ea438b5186f2a3ef29fa54587ab78e25620b5a52b409ce9244043a",
      "src/data/stars.ts": "87d2fdbb4501db7b6aa054237cba4de38210e7b3dbd97e849ce1936c0f735b95",
      "src/data/heavenlyStems.ts": "f50a96b4fda42f834b2ff7aea36533a38bd5bcee94b74d5ecc1deb22ee07279c",
      "src/i18n/locales/zh-CN/star.ts": "cb82069097bf3a0d2d358ef49bb6c2c9e9e12e36e73b334c56c88fcad9454814",
      "src/i18n/locales/zh-TW/star.ts": "319a90e1752e45cf7da911d41e7ccf35b9defb8cec0e39294ef9f4a86b10f062",
      "src/i18n/locales/vi-VN/star.ts": "5733ac862f38dc80af54e84321af04794381c976cd2946eeea12a92fe74cfb04",
      "src/i18n/locales/en-US/star.ts": "0174f22cf41927e994e7c04e02ae4dc98016dae42d69ef68d2428d4c0591934b",
      "src/i18n/locales/zh-CN/palace.ts": "667558d1a58e5a5a705603a6b2627133e4fca66c9e1e74b3b97428474376ab05",
      "src/i18n/locales/zh-TW/palace.ts": "2a0a68d803f94c4d7dec19bfe1fea71ea79958286285b2afa785e5848c155ec3",
      "src/i18n/locales/vi-VN/palace.ts": "dbf02a4d805f58bea4ba2ed7fd05c03f704cdf0d66dc6042b0cd99b06be3372d",
      "src/i18n/locales/en-US/palace.ts": "f2d02754171622c2d4e090cad9756cd4f2f838f7b3e5887f7c7e012303fca6dc",
      "src/i18n/locales/zh-CN/brightness.ts": "60e7482aeab0c2889151866848c0ce74cd341635345c1e8e2700c4f15f89e968",
      "src/i18n/locales/zh-TW/brightness.ts": "4bfa22a8d5be7b44ac5ee390f2c66b78cfaa3a0880c70ca70eafcf3fc576aebf",
      "src/i18n/locales/vi-VN/brightness.ts": "c971fb698bbe0f316f18b98892a5c2c3e0e7d3312d7909f66bf9a523d59b1208",
      "src/i18n/locales/en-US/brightness.ts": "cb2dbac204df1c2e35808d5c13c7ec10913edd72f4fcbde0bf34f077e5f81a9c",
      "src/i18n/locales/zh-CN/mutagen.ts": "d5ee20069607d71c9773ec0bfb6401c4a36e47cbc29bb19c21268e1e9f9e10eb",
      "src/i18n/locales/zh-TW/mutagen.ts": "394359aca7bd93efc40bfbd9facfa3d9256845f11a92605959d37ca39f647044",
      "src/i18n/locales/vi-VN/mutagen.ts": "405a4efae2bfd2cb3cdbc73934b37625ec8f90c16c8ed28353c16fb902775643",
      "src/i18n/locales/en-US/mutagen.ts": "c8306a9f2cb2e73ad280cea15908446df99b5729020faccd38e58425eae1d172",
      "src/star/majorStar.ts": "1bb69864538458df73871f62fd826e1180ba9a33a8db89da3e7d4983dbe418a2",
      "src/star/minorStar.ts": "0145876ffd2ce68ff3fc3fa3d797ee0f222dd468eae78ac54a2f07a4aec429ff",
      "src/star/adjectiveStar.ts": "be0e7afce2ffb75155e92116add91e4e59fd91b796ebff870b40e0dfb19eb02e",
      "src/astro/astro.ts": "6395b69223bcd321557ea1744d56fc231883035768f338b8e8b4394f0a3b100a",
      "src/astro/palace.ts": "a9c6d8444d5edcd241068f5bd83fed3aa38a57b206cebb221f86b8d4057b5273",
      "src/astro/FunctionalSurpalaces.ts": "37b84d0f2c895fcd53c9a795c17d83743160ac4c099888691e04167f0eb8f0da",
    },
  },
  fixtureSweep: {
    algorithms: ["default", "zhongzhou"],
    startYear: 1984,
    years: 60,
    solarMonth: 8,
    solarDay: 15,
    uniqueAnnualGanzhi: 60,
    timeIndices: 13,
    genders: 2,
    charts: 3_120,
  },
  palaces,
  stars,
  adjectiveStarCorpora,
  brightness,
  transformations,
  starTypes,
  scopes,
  palaceRelations,
  ageConventions,
});
