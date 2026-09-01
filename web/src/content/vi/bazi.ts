import type { ArticleContent } from "@/content/types";

export const VI_BAZI_CONTENT = {
  kind: "method",
  meta: {
    title: "Bát Tự trên Inner Lens",
    description:
      "Lập Bát Tự từ thông tin sinh đã xác nhận, xem bối cảnh theo thời gian và so sánh cấu trúc giữa hai lá số mà không chấm điểm định mệnh.",
  },
  heading: "Bát Tự trên Inner Lens",
  eyebrow: "Một cấu trúc để quan sát, không phải bản án về tương lai",
  intro: [
    "Bát Tự — thường được gọi là Four Pillars — sử dụng ngày và giờ sinh để tạo cấu trúc gồm các trụ thời gian và quan hệ truyền thống giữa chúng.",
    "Inner Lens tập trung vào việc tính dữ liệu lá số nhất quán từ dữ liệu đầu vào và quy ước đã xác nhận, đồng thời giữ diễn giải truyền thống tách khỏi dữ kiện được tính.",
  ],
  sections: [
    {
      id: "required-details",
      heading: "Inner Lens cần những gì?",
      paragraphs: ["Tùy cơ sở thời gian bạn chọn, ChatGPT có thể cần xác nhận:"],
      bullets: [
        "ngày sinh",
        "giờ sinh địa phương",
        "quy ước lịch nếu có liên quan",
        "giới tính nếu phương pháp tính yêu cầu",
        "múi giờ IANA",
        "tên nơi sinh",
        "kinh độ nếu bạn chủ động chọn hiệu chỉnh giờ Mặt Trời",
        "quy ước ranh giới ngày nếu thời điểm có thể làm thay đổi ngày hoặc giờ địa chi",
      ],
      subsections: [
        {
          heading: "Khi nào cần kinh độ",
          paragraphs: [
            "Không phải mọi yêu cầu đều cần kinh độ. Với civil, giờ địa phương đã xác nhận và múi giờ IANA thường là nền tảng chính.",
          ],
        },
      ],
    },
    {
      id: "time-bases",
      heading: "Ba cơ sở thời gian",
      definitions: [
        {
          term: "civil",
          description: "Dùng giờ đồng hồ đã xác nhận trong múi giờ IANA tương ứng.",
        },
        {
          term: "local-mean-solar",
          description:
            "Điều chỉnh giờ dân sự theo kinh độ so với kinh tuyến chuẩn.",
        },
        {
          term: "apparent-solar",
          description:
            "Bổ sung Equation of Time vào giờ Mặt Trời trung bình địa phương.",
        },
      ],
      paragraphs: [
        "Inner Lens không tự quyết định một cách hiệu chỉnh giờ Mặt Trời là đúng hơn cho mọi trường phái. Nếu hiệu chỉnh tạo thay đổi đáng kể, khác biệt phải được nêu để người dùng biết quy ước đang dùng.",
      ],
    },
    {
      id: "functions",
      heading: "Bạn có thể làm gì với Bát Tự?",
      subsections: [
        {
          heading: "Lập lá số cá nhân",
          paragraphs: [
            "Tạo hồ sơ Bát Tự thô từ thông tin sinh đã xác nhận và dùng kết quả có cấu trúc làm nguồn cho phần giải thích tiếp theo.",
          ],
        },
        {
          heading: "Xem bối cảnh theo năm và đại vận",
          paragraphs: [
            "Sau khi lá số được tính trong cuộc trò chuyện hiện tại, Inner Lens có thể trả bối cảnh đại vận đang hoạt động và trụ năm để ChatGPT thảo luận theo hướng suy ngẫm.",
            "Đây là bối cảnh truyền thống, không phải xác suất thống kê rằng một sự kiện sẽ xảy ra.",
          ],
        },
        {
          heading: "So sánh hai lá số",
          paragraphs: [
            "Inner Lens có thể so sánh một số cấu trúc giữa hai lá số Bát Tự đã được tính và xác nhận trong cùng cuộc trò chuyện.",
            "Mục tiêu là làm rõ điểm để thảo luận, không quyết định chất lượng hoặc tương lai của một mối quan hệ.",
          ],
        },
      ],
    },
    {
      id: "reading",
      heading: "Cách đọc kết quả",
      subsections: [
        {
          heading: "1. Dữ kiện lá số",
          paragraphs: [
            "Ví dụ: trụ, chi, ngũ hành hoặc quan hệ cấu trúc thực sự có trong kết quả có cấu trúc.",
          ],
        },
        {
          heading: "2. Diễn giải truyền thống",
          paragraphs: [
            "Giải thích một quy tắc hoặc cách đọc thuộc hệ thống truyền thống và nói rõ đây là diễn giải.",
          ],
        },
        {
          heading: "3. Suy ngẫm",
          paragraphs: [
            "Chuyển diễn giải thành câu hỏi hoặc góc nhìn để người dùng cân nhắc trong thực tế.",
            "Nếu một nhận định không có bằng chứng từ lá số hoặc nằm ngoài phạm vi tính toán, không trình bày nó như dữ kiện.",
          ],
        },
      ],
    },
    {
      id: "boundaries",
      heading: "Những gì Inner Lens không làm",
      bullets: [
        "Không dự đoán chắc chắn bạn sẽ giàu, nghèo, kết hôn, ly hôn hoặc gặp một sự kiện cụ thể.",
        "Không dùng Bát Tự để đưa ra quyết định đầu tư, chẩn đoán sức khỏe hoặc quyết định pháp lý.",
        "Không xếp hạng con người bằng lá số.",
        "Không tạo điểm tương hợp hoặc điểm định mệnh.",
        "Không dùng hồ sơ từ cuộc trò chuyện khác ở phía máy chủ.",
        "Không coi diễn giải truyền thống là kết luận khoa học.",
      ],
    },
    {
      id: "prompts",
      heading: "Câu lệnh gợi ý",
      quotes: [
        "Lập Bát Tự cho tôi. Trước tiên hãy xác nhận toàn bộ ngày, giờ, múi giờ và quy ước cần thiết; sau đó trình bày dữ kiện lá số trước khi diễn giải.",
        "Dùng Bát Tự vừa lập để xem bối cảnh của năm 2026. Phân biệt rõ dữ liệu từ công cụ và diễn giải truyền thống.",
        "So sánh hai Bát Tự này để tìm các điểm đáng suy ngẫm. Không chấm điểm mức độ tương hợp và không kết luận tương lai của mối quan hệ.",
      ],
      links: [{ label: "Mở Inner Lens trong ChatGPT", href: "https://chatgpt.com/" }],
    },
  ],
} satisfies ArticleContent;
