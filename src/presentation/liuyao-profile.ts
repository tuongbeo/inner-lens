import type { LiuyaoReading } from "../calculators/liuyao/types.js";

const canonicalLabels: Record<string, string> = {
  "common.stem.jia": "甲",
  "common.stem.yi": "乙",
  "common.stem.bing": "丙",
  "common.stem.ding": "丁",
  "common.stem.wu": "戊",
  "common.stem.ji": "己",
  "common.stem.geng": "庚",
  "common.stem.xin": "辛",
  "common.stem.ren": "壬",
  "common.stem.gui": "癸",
  "common.branch.zi": "子",
  "common.branch.chou": "丑",
  "common.branch.yin": "寅",
  "common.branch.mao": "卯",
  "common.branch.chen": "辰",
  "common.branch.si": "巳",
  "common.branch.wu": "午",
  "common.branch.wei": "未",
  "common.branch.shen": "申",
  "common.branch.you": "酉",
  "common.branch.xu": "戌",
  "common.branch.hai": "亥",
  "liuyao.spirit.qinglong": "Thanh Long",
  "liuyao.spirit.zhuque": "Chu Tước",
  "liuyao.spirit.gouchen": "Câu Trần",
  "liuyao.spirit.tengshe": "Đằng Xà",
  "liuyao.spirit.baihu": "Bạch Hổ",
  "liuyao.spirit.xuanwu": "Huyền Vũ",
};

const relationLabels: Record<string, string> = {
  "liuyao.relation.official-ghost": "Quan Quỷ",
  "liuyao.relation.offspring": "Tử Tôn",
  "liuyao.relation.parents": "Phụ Mẫu",
  "liuyao.relation.siblings": "Huynh Đệ",
  "liuyao.relation.wealth": "Thê Tài",
};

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

function definitionLabel(id: string): string {
  return canonicalLabels[id] ?? id;
}

function elementLabel(id: string): string {
  return id.split(".").at(-1) ?? id;
}

function isCanonicalReading(value: unknown): value is LiuyaoReading {
  return !!value && typeof value === "object"
    && (value as { schemaVersion?: unknown }).schemaVersion === "omds.liuyao-reading.v1";
}

export function createLiuyaoPresentationProfile(
  value: unknown,
  subjectName?: string,
  castingTime?: Record<string, unknown> | null,
): Record<string, unknown> {
  if (!isCanonicalReading(value)) return value as Record<string, unknown>;
  const reading = value;
  const displayLines = reading.display.lines;
  const lines = reading.lines.map((line, index) => ({
    position: line.position,
    polarity: displayLines[index]!.polarity,
    changing: line.changing,
    naJia: {
      stem: definitionLabel(line.stemId),
      branch: definitionLabel(line.branchId),
      fiveElement: elementLabel(line.elementId),
    },
    liuQin: relationLabels[line.relationId] ?? definitionLabel(line.relationId),
    liuShou: line.spiritId === null ? null : definitionLabel(line.spiritId),
    isShi: line.roleIds.some((id) => id === "liuyao.role.world"),
    isYing: line.roleIds.some((id) => id === "liuyao.role.response"),
  }));
  const hiddenSpirits = reading.lines.flatMap((line) => line.hiddenLine === null ? [] : [{
    liuQin: relationLabels[line.hiddenLine.relationId] ?? definitionLabel(line.hiddenLine.relationId),
    stem: definitionLabel(line.hiddenLine.stemId),
    branch: definitionLabel(line.hiddenLine.branchId),
  }]);
  const ganzhiPillar = (pillar: { stemId: string; branchId: string }) => ({
    stem: definitionLabel(pillar.stemId),
    branch: definitionLabel(pillar.branchId),
  });
  // Presentation-only extras for _meta.chartPresentation; createLiuyaoViewModel never reads them.
  const ganzhi = reading.ganzhi === null ? null : {
    year: ganzhiPillar(reading.ganzhi.year),
    month: ganzhiPillar(reading.ganzhi.month),
    day: ganzhiPillar(reading.ganzhi.day),
    hour: ganzhiPillar(reading.ganzhi.hour),
    voidBranches: reading.ganzhi.voidBranchIds.map(definitionLabel),
  };
  const changedLines = reading.lines.flatMap((line) => line.changed === null ? [] : [{
    position: line.position,
    polarity: line.changed.polarityId.endsWith(".yang") ? "yang" : "yin",
    naJia: {
      stem: definitionLabel(line.changed.stemId),
      branch: definitionLabel(line.changed.branchId),
      fiveElement: elementLabel(line.changed.elementId),
    },
    liuQin: relationLabels[line.changed.relationId] ?? definitionLabel(line.changed.relationId),
  }]);
  const hiddenByLine = reading.lines.flatMap((line) => line.hiddenLine === null ? [] : [{
    position: line.position,
    liuQin: relationLabels[line.hiddenLine.relationId] ?? definitionLabel(line.hiddenLine.relationId),
    stem: definitionLabel(line.hiddenLine.stemId),
    branch: definitionLabel(line.hiddenLine.branchId),
  }]);
  const hexagram = (fact: LiuyaoReading["primary"], displayValue: LiuyaoReading["display"]["primary"]) => ({
    kingWenNumber: fact.kingWenNumber,
    nameHanViet: hexagramNamesHanViet[fact.kingWenNumber] ?? displayValue.name,
  });
  const inferredCastingTime = reading.context.castAt === undefined ? null : {
    realInstant: reading.context.castAt,
    timezone: reading.context.timezone,
  };
  return {
    subjectName: subjectName ?? reading.context.subjectName,
    question: reading.context.question,
    lines,
    primary: hexagram(reading.primary, reading.display.primary),
    changed: reading.changed === null || reading.display.changed === null
      ? null
      : hexagram(reading.changed, reading.display.changed),
    palace: {
      trigramName: reading.display.primary.lowerTrigram.name,
      element: reading.display.primary.lowerTrigram.element.toLowerCase(),
    },
    hiddenSpirits,
    ganzhi,
    changedLines,
    hiddenByLine,
    castingTime: castingTime === undefined ? inferredCastingTime : castingTime,
  };
}
