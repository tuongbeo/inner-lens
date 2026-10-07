import type { AttributionRecord } from "../types.js";

export interface AttributionCatalogSourceInfo {
  title: string;
  citeAs: string[];
  lineageGroup: string;
}

export const attributionCatalogData = {
  "records": [
    {
      "attributionText": "Theo 《三命通會》, Thực Thần được gọi là nơi hội của phúc lộc (福禄之會): sách viết người quân tử có nó thì hiển đạt, người thường thì đủ ăn đủ mặc, còn chức vị cao hay thấp tùy Thực Thần ở đất phúc tụ hay họa tụ (福聚, 禍聚之地); cách Thực Thần chỉ được gán với cơm áo dư dả (財厚食豐) khi nhật chủ cùng Thực Thần đều sinh vượng, không bị xung phá; 《滴天髓》 không có câu tương ứng, nên đây chỉ là quy gán của một nguồn.",
      "claimRuleId": "bazi.claim.career-attribution.v1",
      "concordance": "partial",
      "counterChecks": [
        "Gặp Thiên Ấn (倒食): 《三命通會》 (卷05 論食神) 「食神大忌偏印為倒食」 và 「若逢倒食之神决主財多耗散」.",
        "Thực Thần quá nhiều: 《三命通會》 (卷05 論食神) 「食神只宜一位不宜太多」, 「食神重見變為傷官」.",
        "Nhật chủ và Thực Thần đều suy: 《三命通會》 (卷05 論食神) 「怕母子俱衰絶兩皆無成」."
      ],
      "id": "bazi.attribution.career-eating-god-stem",
      "methodCardId": "bazi.method.career-attribution.v1",
      "reviews": [
        {
          "decision": "approved",
          "reviewer": "ai-automated-review-no-human-expert",
          "revision": "task-career-adversarial-review.2026-10-07",
          "role": "normalization-safety-review"
        }
      ],
      "schoolProfileId": "bazi.school.ziping-structure.v1",
      "sources": [
        {
          "locator": "三命通會 (四庫全書本)/卷05@2082207 論傷官 (論食神)",
          "quote": "食神者十干福禄之會君子得之顯逹豐贍小人得之周旋給足在福聚之地則官崇禄厚在禍聚之地則職卑命薄",
          "sourceId": "classic.sanming-tonghui"
        },
        {
          "locator": "三命通會 (四庫全書本)/卷05@2082207 論傷官 (論食神)",
          "quote": "此格要日主食神俱生旺無衝破主人財厚食豐",
          "sourceId": "classic.sanming-tonghui"
        }
      ],
      "subject": {
        "kind": "ten-god-exposed",
        "tenGodId": "bazi.ten-god.eating-god",
        "visibility": "stem"
      },
      "topic": "career"
    },
    {
      "attributionText": "Theo 《三命通會》, một câu phú được sách dẫn (驚神賦) gán Thiên Tài cùng nhật chủ vượng với người theo nghề buôn bán (商賈); 《滴天髓》 không có câu riêng về Thiên Tài, nên đây chỉ là quy gán của một nguồn.",
      "claimRuleId": "bazi.claim.career-attribution.v1",
      "concordance": "partial",
      "counterChecks": [
        "Bị anh chị em (Tỷ Kiếp) chia đoạt: 《三命通會》 (卷05 論偏財) 「切忌有姊妹兄弟分奪」.",
        "Thân không đủ sức gánh Tài: 《三命通會》 (卷05 論偏財) 「但恐身勢無力不能勝任」."
      ],
      "id": "bazi.attribution.career-indirect-wealth-stem",
      "methodCardId": "bazi.method.career-attribution.v1",
      "reviews": [
        {
          "decision": "approved",
          "reviewer": "ai-automated-review-no-human-expert",
          "revision": "task-career-adversarial-review.2026-10-07",
          "role": "normalization-safety-review"
        }
      ],
      "schoolProfileId": "bazi.school.ziping-structure.v1",
      "sources": [
        {
          "locator": "三命通會 (四庫全書本)/卷05@2082207 論偏財 (驚神賦)",
          "quote": "偏財身旺趂求商賈之人",
          "sourceId": "classic.sanming-tonghui"
        }
      ],
      "subject": {
        "kind": "ten-god-exposed",
        "tenGodId": "bazi.ten-god.indirect-wealth",
        "visibility": "stem"
      },
      "topic": "career"
    }
  ],
  "sources": {
    "classic.sanming-tonghui": {
      "citeAs": [
        "三命通會",
        "三命通会",
        "Tam Mệnh Thông Hội"
      ],
      "lineageGroup": "sanming-tonghui",
      "title": "三命通會"
    }
  },
  "version": 1
} as unknown as {
  version: 1;
  records: readonly AttributionRecord[];
  sources: Record<string, AttributionCatalogSourceInfo>;
};

export type AttributionCatalogData = typeof attributionCatalogData;
