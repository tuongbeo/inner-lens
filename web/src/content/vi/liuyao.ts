import type { ArticleContent } from "@/content/types";

export const VI_LIUYAO_CONTENT = {
  kind: "method",
  meta: {
    title: "Lục Hào trên Inner Lens",
    description:
      "Gieo quẻ Lục Hào bằng ba đồng xu ảo hoặc nhập sáu hào có sẵn, với phạm vi tính toán được công bố rõ.",
  },
  heading: "Lục Hào trên Inner Lens",
  eyebrow: "Một câu hỏi. Sáu hào. Phạm vi rõ ràng.",
  intro: [
    "Lục Hào thường bắt đầu từ một câu hỏi cụ thể và một quẻ sáu hào.",
    "Inner Lens hỗ trợ gieo quẻ mới bằng ba đồng xu ảo cho từng hào, hoặc nhập quẻ đã có bằng sáu giá trị theo thứ tự từ hào dưới lên hào trên.",
  ],
  sections: [
    {
      id: "new-cast",
      heading: "Gieo quẻ mới",
      paragraphs: ["Trước khi gieo, ChatGPT nên làm rõ:"],
      bullets: [
        "câu hỏi cụ thể",
        "chủ thể hoặc tình huống đang hỏi",
        "khoảng thời gian nếu câu hỏi cần",
        "thời điểm gieo theo giờ địa phương",
        "múi giờ IANA",
        "địa điểm hoặc bối cảnh gieo cần thiết",
        "kinh độ nếu người dùng chọn apparent-solar",
      ],
      subsections: [
        {
          heading: "Xác nhận trước khi gieo",
          paragraphs: [
            "Chỉ sau khi các dữ kiện cần thiết được xác nhận, Inner Lens mới tạo quẻ.",
          ],
        },
      ],
    },
    {
      id: "three-coin",
      heading: "Quy ước ba đồng xu",
      paragraphs: ["Mỗi hào được tạo từ ba đồng xu ảo độc lập theo quy ước:"],
      definitions: [
        { term: "6", description: "lão âm, hào âm động" },
        { term: "7", description: "thiếu dương, hào dương tĩnh" },
        { term: "8", description: "thiếu âm, hào âm tĩnh" },
        { term: "9", description: "lão dương, hào dương động" },
      ],
      subsections: [
        {
          heading: "Thứ tự và tính ngẫu nhiên",
          paragraphs: [
            "Sáu hào được xếp từ dưới lên trên. Với quẻ mới, Inner Lens dùng nguồn ngẫu nhiên của môi trường chạy để tung đồng xu, không để AI tự nghĩ ra sáu giá trị.",
          ],
        },
      ],
    },
    {
      id: "existing-cast",
      heading: "Nếu bạn đã có quẻ",
      paragraphs: [
        "Bạn có thể cung cấp đúng sáu giá trị 6/7/8/9 theo thứ tự từ dưới lên. Inner Lens giữ nguyên các giá trị và tính:",
      ],
      bullets: ["quẻ chính", "hào động", "quẻ biến"],
      subsections: [
        {
          heading: "Khi thiếu thời điểm gieo",
          paragraphs: [
            "Nếu không còn thời điểm gieo của quẻ lịch sử, kết quả có thể chỉ dừng ở cấu trúc quẻ.",
          ],
        },
      ],
    },
    {
      id: "scope",
      heading: "Phạm vi chức năng hiện tại",
      paragraphs: [
        "Inner Lens luôn trả về Nạp Giáp (Na Jia) và Lục Thân (Six Relations) trong kết quả có cấu trúc.",
        "Lục Thú (Six Spirits) chỉ được trả về khi có thời điểm gieo quẻ.",
      ],
      subsections: [
        {
          heading: "Phạm vi chưa hỗ trợ",
          bullets: ["độ vượng suy theo tháng/ngày", "Không Vong (void branches)"],
          paragraphs: [
            "Một câu trả lời trông đầy đủ nhưng chứa dữ liệu do AI tự bịa kém đáng tin hơn câu trả lời nói rõ giới hạn tính toán.",
          ],
        },
      ],
    },
    {
      id: "interpretation",
      heading: "Cách diễn giải",
      paragraphs: ["Sau khi có quẻ, ChatGPT có thể thảo luận:"],
      bullets: [
        "quẻ chính",
        "hào động",
        "quẻ biến",
        "sự khác biệt giữa trạng thái ban đầu và trạng thái biến đổi",
        "câu hỏi suy ngẫm liên quan tới vấn đề người dùng đang cân nhắc",
      ],
      subsections: [
        {
          heading: "Ngôn ngữ có điều kiện",
          paragraphs: [
            "Cách diễn giải phải giữ tính có điều kiện, không biến quẻ thành lời bảo đảm.",
          ],
        },
      ],
    },
    {
      id: "boundaries",
      heading: "Không dùng Lục Hào để",
      bullets: [
        "bảo đảm kết quả đầu tư",
        "quyết định điều trị y tế",
        "kết luận một người phạm tội hoặc nói dối",
        "đánh giá khả năng tuyển dụng, tín dụng, bảo hiểm hoặc quyền lợi",
        "thay thế tư vấn chuyên môn",
        "khẳng định chắc chắn về sự kiện tương lai",
      ],
    },
    {
      id: "prompts",
      heading: "Câu lệnh gợi ý",
      quotes: [
        "Gieo một quẻ Lục Hào cho câu hỏi này. Trước khi gieo, hãy giúp tôi làm câu hỏi đủ cụ thể và xác nhận thời điểm gieo.",
        "Tôi đã có sáu hào: 7, 8, 9, 7, 6, 8 từ dưới lên. Hãy giữ nguyên dữ liệu và tính quẻ chính, hào động, quẻ biến.",
        "Giải thích quẻ này như một khuôn khổ để suy ngẫm. Đừng trình bày kết quả như một dự đoán chắc chắn.",
      ],
      links: [{ label: "Mở Inner Lens trong ChatGPT", href: "https://chatgpt.com/" }],
    },
  ],
} satisfies ArticleContent;
