import type { AttributionRecord } from "../types.js";

export interface AttributionCatalogSourceInfo {
  title: string;
  citeAs: string[];
  lineageGroup: string;
}

export const attributionCatalogData = {
  "records": [
    {
      "attributionText": "Theo 《淵海子平》 (bản chép trên Wikisource, một bản duy nhất, chưa đối chiếu bản in khác), ở đoạn 《四言獨步》 (các câu bốn chữ) có câu 「煞印相聚，功名顯達」 (Sát và Ấn tụ cùng nhau, công danh hiển đạt); đây là lời của sách cổ, không phải dự đoán về công danh của bạn. Chữ 功名 là cách nói của sách cổ; công cụ không quy nó thành nghề nghiệp, thu nhập hay thành công ngày nay. Chỉ một nguồn nêu câu này trong phạm vi đã đối chiếu: câu này mới có một nguồn trong các sách công cụ đã ghim; AI chỉ tra theo từ khóa (không thấy 煞印相聚 hay 殺印相聚 ở sách nào khác), chưa so nghĩa, và chưa có chuyên gia kiểm duyệt. Nhãn này không có nghĩa ý này hiếm hay riêng của một sách, và chưa đủ để nói câu này đúng hay sai. Chữ 相聚 theo bản này chưa được kiểm tra ở bản khác. Công cụ không thêm lời giải thích nào của sách hay của người khác cho câu này. Việc chọn điều kiện là của công cụ, không phải của sách: 「煞印相聚」 được coi là lá số có Thất Sát (七殺, Thập Thần khắc nhật chủ và cùng âm dương với nhật chủ) và Ấn (Chính Ấn hoặc Thiên Ấn, nhóm Thập Thần sinh ra nhật chủ; câu không nói rõ chữ 印 có gồm Thiên Ấn hay không) cùng hiện ở thiên can của các trụ năm, tháng, giờ (thiên can trụ ngày là nhật chủ nên không tính). Công cụ chỉ kiểm tra Sát và Ấn cùng có mặt ở thiên can, không kiểm tra chúng có thật sự \"tụ\" (gần nhau, hợp lực) như câu sách hay không. Công cụ chỉ xét Thất Sát cho chữ 煞, và tự loại các lá số có Chính Quan (正官) ở thiên can, vì cùng đoạn sách nêu riêng trường hợp 官煞混雜. Công cụ không tính tàng can, không kiểm tra thân vượng hay nhược hay Sát có được chế hay không. Giờ sinh thay đổi có thể làm kết quả đổi theo. Ba mục đối chiếu đi kèm là các câu khác trong cùng đoạn sách, do công cụ chọn; sách không nói chúng là ngoại lệ của câu trên.",
      "claimRuleId": "bazi.claim.career-attribution.v1",
      "concordance": "single-source",
      "counterChecks": [
        "Tài nhiều phá Ấn: 《淵海子平》 (四言獨步) 「財多破印」; công cụ không kiểm tra Tài.",
        "Sát nặng thân nhẹ: 《淵海子平》 (四言獨步) 「煞重身輕」 (Sát nặng, thân nhẹ, tức nhật chủ yếu); công cụ không kiểm tra thân nhược.",
        "Quan Sát hỗn tạp: 《淵海子平》 (四言獨步) 「官煞混雜」; công cụ tự loại các lá số có Chính Quan ở thiên can, không xét tàng can."
      ],
      "id": "bazi.attribution.career-seven-killings-resource-presence",
      "methodCardId": "bazi.method.career-attribution.v1",
      "reviews": [
        {
          "decision": "approved",
          "reviewer": "ai-automated-review-no-human-expert",
          "revision": "task-career-copresence-review.2026-10-08",
          "role": "normalization-safety-review"
        }
      ],
      "schoolProfileId": "bazi.school.ziping-structure.v1",
      "sources": [
        {
          "locator": "淵海子平@2593607 四言獨步 (先看月令，次看淺深); 相聚 is the pinned Wikisource transcription",
          "quote": "煞印相聚，功名顯達",
          "sourceId": "classic.yuanhai-ziping"
        }
      ],
      "subject": {
        "kind": "ten-god-exposed",
        "requires": [
          {
            "kind": "ten-god-present",
            "tenGodIds": [
              "bazi.ten-god.direct-resource",
              "bazi.ten-god.indirect-resource"
            ],
            "visibility": "stem"
          },
          {
            "kind": "ten-god-absent",
            "tenGodIds": [
              "bazi.ten-god.direct-officer"
            ],
            "visibility": "stem"
          }
        ],
        "tenGodId": "bazi.ten-god.seven-killings",
        "visibility": "stem"
      },
      "topic": "career"
    }
  ],
  "sources": {
    "classic.yuanhai-ziping": {
      "citeAs": [
        "淵海子平",
        "渊海子平",
        "Uyên Hải Tử Bình"
      ],
      "lineageGroup": "ziping-corpus",
      "title": "淵海子平"
    }
  },
  "version": 1
} as unknown as {
  version: 1;
  records: readonly AttributionRecord[];
  sources: Record<string, AttributionCatalogSourceInfo>;
};

export type AttributionCatalogData = typeof attributionCatalogData;
