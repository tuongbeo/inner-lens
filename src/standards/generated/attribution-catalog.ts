import type { AttributionRecord } from "../types.js";

export interface AttributionCatalogSourceInfo {
  title: string;
  citeAs: string[];
  lineageGroup: string;
}

export const attributionCatalogData = {
  "records": [
    {
      "attributionText": "Theo 《三命通會》, sách ghi 「驚神賦云」 một câu phú: Thiên Tài (偏財), thân vượng (身旺), mưu cầu nơi giới buôn bán (商賈之人, người làm nghề buôn). Đây là lời một sách cổ, không dùng làm kết luận về nghề nghiệp hay thu nhập thực tế của người này. Câu trích không nêu tiêu chí xác định 身旺, không nói mức độ, không nêu ngoại lệ, không nói Thiên Tài xét theo can hay trụ nào, và không nói gì về việc Thiên Tài lộ hay tàng can. Một nguồn ở đây là sách 《三命通會》 đang dẫn 驚神賦; phạm vi đối chiếu chỉ gồm các đoạn 《滴天髓》 đã đọc, ở đó không có câu tương ứng; điều đó không có nghĩa các sách khác không nói và cũng không cho biết câu này đúng hay sai (single-source).",
      "claimRuleId": "bazi.claim.career-attribution.v1",
      "concordance": "single-source",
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
          "revision": "task-career-single-source-review.2026-10-07",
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
      "lineageGroup": "ziping-corpus",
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
