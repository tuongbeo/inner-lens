import type { AttributionRecord } from "../types.js";

export interface AttributionCatalogSourceInfo {
  title: string;
  citeAs: string[];
  lineageGroup: string;
}

export const attributionCatalogData = {
  "records": [
    {
      "attributionText": "Theo 《三命通會》, Thực Thần (食神) là nơi hội phúc lộc của mười can (十干福禄之會): sách viết quân tử (君子) gặp nó thì hiển đạt, dồi dào (豐贍); tiểu nhân (小人) gặp nó thì xoay xở mà đủ dùng (周旋給足); ở nơi phúc tụ (福聚之地) thì 「官崇祿厚」 (chức vị cao, lộc hậu), ở nơi họa tụ (禍聚之地) thì 「職卑命薄」 (chức vị thấp, mệnh bạc). Hai cặp vế (quân tử và tiểu nhân; phúc tụ và họa tụ) là hai khuôn song song, câu không nêu quan hệ giữa chúng. Đây là lời một sách cổ, không dùng để xếp người đọc vào nhóm nào và không phải dự đoán về sự nghiệp, thu nhập hay vận mệnh. Câu trích không định nghĩa 君子, 小人, 福聚, 禍聚, không nêu điều kiện của lá số tạo nên 福聚 hay 禍聚, không nêu cách xét Thực Thần theo nhật chủ, và không nói gì về việc Thực Thần lộ hay tàng can; bản ghi chỉ trích một câu, không gồm phần còn lại của mục. Phạm vi đối chiếu chỉ gồm các đoạn 《滴天髓》 đã đọc, ở đó không có câu tương ứng; điều đó không có nghĩa các sách khác không nói và cũng không cho biết câu này đúng hay sai, nên đây là quy gán của một nguồn (single-source).",
      "claimRuleId": "bazi.claim.career-attribution.v1",
      "concordance": "single-source",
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
          "revision": "task-career-single-source-review.2026-10-07",
          "role": "normalization-safety-review"
        }
      ],
      "schoolProfileId": "bazi.school.ziping-structure.v1",
      "sources": [
        {
          "locator": "三命通會 (四庫全書本)/卷05@2082207 論傷官 (論食神)",
          "quote": "食神者十干福禄之會君子得之顯逹豐贍小人得之周旋給足在福聚之地則官崇禄厚在禍聚之地則職卑命薄",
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
