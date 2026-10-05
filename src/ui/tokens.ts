export const ELEMENT_CLASS: Record<"wood" | "fire" | "earth" | "metal" | "water", string> = {
  wood: "el-wood",
  fire: "el-fire",
  earth: "el-earth",
  metal: "el-metal",
  water: "el-water",
};

export const MUTAGEN_BADGES: Record<"禄" | "权" | "科" | "忌", { key: "loc" | "quyen" | "khoa" | "ky"; label: string; symbol: string }> = {
  禄: { key: "loc", label: "Lộc", symbol: "●" },
  权: { key: "quyen", label: "Quyền", symbol: "▲" },
  科: { key: "khoa", label: "Khoa", symbol: "◆" },
  忌: { key: "ky", label: "Kỵ", symbol: "■" },
};

export const PALACE_SEQUENCE: readonly string[] = [
  "命宫", "兄弟", "夫妻", "子女", "财帛", "疾厄", "迁移", "仆役", "官禄", "田宅", "福德", "父母",
];
