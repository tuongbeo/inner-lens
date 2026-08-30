import type { ArticleContent } from "@/content/types";

export const VI_ZIWEI_CONTENT = {
  kind: "method",
  meta: {
    title: "Tử Vi trên Inner Lens",
    description:
      "Lập lá số Tử Vi 12 cung từ thông tin sinh đã xác nhận, với dữ liệu có cấu trúc, trình bày trực quan và diễn giải có điều kiện.",
  },
  heading: "Tử Vi trên Inner Lens",
  eyebrow: "Lá số trước. Diễn giải sau.",
  intro: [
    "Tử Vi là hệ thống lá số truyền thống có cấu trúc phong phú. Khi AI tự dựng lá số bằng văn xuôi, một lỗi nhỏ ở dữ liệu đầu vào hoặc phép tính có thể kéo theo nhiều kết luận sai.",
    "Inner Lens ưu tiên dữ liệu đầu vào đã xác nhận → dữ liệu lá số cho cùng kết quả với cùng quy ước → trình bày 12 cung → diễn giải có điều kiện.",
  ],
  sections: [
    {
      id: "preparation",
      heading: "Trước khi lập lá số",
      paragraphs: [
        "ChatGPT được thiết kế để xác nhận các chi tiết có thể ảnh hưởng đến lá số:",
      ],
      bullets: [
        "chủ thể đang được xem",
        "ngày sinh và định dạng ngày",
        "giờ sinh địa phương",
        "múi giờ IANA",
        "giới tính nếu phương pháp tính yêu cầu",
        "nơi sinh hoặc bối cảnh cần thiết",
        "cơ sở thời gian",
        "quy ước ranh giới ngày khi nằm gần vùng nhạy cảm",
      ],
      subsections: [
        {
          heading: "Công bố khác biệt",
          paragraphs: [
            "Nếu một hiệu chỉnh làm thay đổi ngày hoặc giờ địa chi, khác biệt phải được nêu trước khi diễn giải.",
          ],
        },
      ],
    },
    {
      id: "twelve-palaces",
      heading: "Lá số 12 cung",
      paragraphs: [
        "Inner Lens có thể tạo hồ sơ Tử Vi có cấu trúc và trình bày đủ 12 cung.",
        "Lá số trực quan chỉ là một lớp trình bày. Kết quả có cấu trúc mới là nguồn cho các dữ kiện lá số.",
        "Nếu một giao diện không hiển thị được thành phần trực quan, hệ thống phải dùng nội dung thay thế dạng văn bản thay vì bỏ qua nội dung lá số.",
      ],
    },
    {
      id: "reading",
      heading: "Một lần đọc nên được trình bày thế nào?",
      subsections: [
        {
          heading: "Bước 1 — Tổng quan lá số",
          paragraphs: ["Cho người dùng thấy cấu trúc tổng thể trước khi diễn giải."],
        },
        {
          heading: "Bước 2 — Dữ kiện được tính",
          paragraphs: [
            "Nêu các dữ kiện trực tiếp có trong kết quả, không nhớ lại hoặc dựng lại từ cuộc trò chuyện khác.",
          ],
        },
        {
          heading: "Bước 3 — Diễn giải truyền thống",
          paragraphs: [
            "Giải thích các cung hoặc mẫu hình người dùng quan tâm bằng ngôn ngữ như “Theo cách đọc truyền thống…”, “Một cách diễn giải có thể là…” hoặc “Trong khuôn khổ này…”.",
            "Không dùng các khẳng định như “Chắc chắn bạn sẽ…”, “Số bạn bắt buộc…” hoặc “Điều này chứng minh rằng…”.",
          ],
        },
        {
          heading: "Bước 4 — Suy ngẫm",
          paragraphs: [
            "Kết thúc bằng các điểm để suy ngẫm hoặc hành động trong đời sống thực, có liên hệ với bằng chứng đã nêu.",
          ],
        },
      ],
    },
    {
      id: "common-topics",
      heading: "Những chủ đề thường được hỏi",
      bullets: [
        "bản thân và cách phản ứng",
        "công việc và cách lựa chọn môi trường",
        "tài chính ở mức suy ngẫm, không phải tư vấn đầu tư",
        "quan hệ",
        "nhịp thay đổi theo giai đoạn",
        "các cung cụ thể trong lá số",
      ],
      paragraphs: [
        "Không dùng lá số để kết luận sức khỏe, khả năng sinh sản, tuổi thọ hoặc rủi ro cá nhân như một dữ kiện y tế.",
      ],
    },
    {
      id: "boundaries",
      heading: "Những gì Inner Lens không làm",
      bullets: [
        "Không tuyên bố Tử Vi là một phép đánh giá khoa học.",
        "Không dự đoán chắc chắn tương lai.",
        "Không chẩn đoán bệnh hoặc tình trạng sức khỏe tâm thần.",
        "Không quyết định nghề nghiệp, đầu tư, tín dụng hoặc vấn đề pháp lý thay người dùng.",
        "Không sử dụng lá số của người khác nếu người dùng không có quyền cung cấp thông tin đó.",
        "Dịch vụ MCP không dùng trí nhớ ngoài cuộc trò chuyện hiện tại.",
      ],
    },
    {
      id: "prompts",
      heading: "Câu lệnh gợi ý",
      quotes: [
        "Lập lá số Tử Vi cho tôi. Hãy làm rõ định dạng ngày và xác nhận đầy đủ thông tin trước khi gọi công cụ. Sau khi lập xong, hiển thị lá số trước rồi mới diễn giải.",
        "Chỉ trả lá số và dữ liệu có cấu trúc, không diễn giải.",
        "Từ lá số này, phân tích các điểm liên quan đến công việc theo khuôn khổ truyền thống, nhưng không dự đoán chắc chắn hay quyết định thay tôi.",
      ],
      links: [{ label: "Mở Inner Lens trong ChatGPT", href: "https://chatgpt.com/" }],
    },
  ],
} satisfies ArticleContent;
