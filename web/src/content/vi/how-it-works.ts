import type { ArticleContent } from "@/content/types";

export const VI_HOW_IT_WORKS_CONTENT = {
  kind: "article",
  meta: {
    title: "Inner Lens hoạt động như thế nào",
    description:
      "Từ xác nhận dữ liệu đầu vào đến phép tính MCP, kết quả có cấu trúc, trình bày lá số và diễn giải có điều kiện.",
  },
  heading: "Inner Lens hoạt động như thế nào",
  intro: [
    "Inner Lens chia một lần đọc thành nhiều lớp trách nhiệm rõ ràng thay vì cố làm mọi việc trong một thành phần.",
  ],
  sections: [
    {
      id: "flow",
      heading: "Một cuộc trò chuyện, nhiều lớp trách nhiệm",
      codeBlock:
        "Bạn\n↓\nChatGPT làm rõ và xác nhận\n↓\nCông cụ Inner Lens qua MCP\n↓\nKiểm tra dữ liệu đầu vào\n↓\nChuẩn hóa thời gian và tính toán\n↓\nKết quả có cấu trúc\n↓\nTrình bày lá số hoặc văn bản\n↓\nChatGPT diễn giải có điều kiện\n↓\nBạn tự cân nhắc",
    },
    {
      id: "goal",
      heading: "1. Bạn bắt đầu bằng một mục tiêu",
      paragraphs: ["Ví dụ:"],
      bullets: [
        "lập Bát Tự",
        "lập Tử Vi",
        "xem bối cảnh một năm",
        "so sánh hai Bát Tự",
        "gieo một quẻ Lục Hào",
        "tính một quẻ sáu hào đã có",
      ],
      subsections: [
        {
          heading: "Giữ đúng phạm vi",
          paragraphs: [
            "Câu hỏi càng cụ thể thì cuộc trò chuyện càng dễ giữ đúng phạm vi.",
          ],
        },
      ],
    },
    {
      id: "clarify",
      heading: "2. ChatGPT làm rõ điểm mơ hồ",
      paragraphs: [
        "Không gọi công cụ chỉ vì dữ liệu có vẻ đã đủ. Các điểm có thể cần xác nhận gồm:",
      ],
      bullets: [
        "định dạng ngày",
        "ngày và giờ địa phương",
        "múi giờ",
        "chủ thể",
        "giới tính nếu phép tính yêu cầu",
        "cơ sở thời gian",
        "kinh độ cho chế độ giờ Mặt Trời",
        "quy ước ranh giới ngày",
        "thứ tự sáu hào Lục Hào",
        "một câu hỏi Lục Hào cụ thể",
      ],
    },
    {
      id: "mcp",
      heading: "3. Inner Lens nhận dữ liệu đầu vào qua MCP",
      paragraphs: [
        "Inner Lens là dịch vụ MCP từ xa. Dữ liệu gửi cho công cụ được kiểm tra trước khi tính toán.",
        "Dịch vụ hiện không cần:",
      ],
      bullets: [
        "tài khoản người dùng Inner Lens",
        "mật khẩu",
        "thông tin thẻ thanh toán",
        "khóa OpenAI API của người dùng",
        "cơ sở dữ liệu hồ sơ người dùng",
      ],
    },
    {
      id: "time-normalization",
      heading: "4. Chuẩn hóa thời gian được xử lý riêng",
      paragraphs: [
        "Với lá số phụ thuộc thời gian, Inner Lens tách chuẩn hóa thời gian khỏi AI. Hệ thống có thể:",
      ],
      bullets: [
        "xử lý quy tắc múi giờ IANA",
        "xử lý giờ mùa hè theo dữ liệu múi giờ",
        "dùng civil",
        "điều chỉnh local-mean-solar theo kinh độ",
        "bổ sung Equation of Time cho apparent-solar",
        "ghi nhận độ nhạy với ranh giới ngày",
      ],
      subsections: [
        {
          heading: "Không thay đổi âm thầm",
          paragraphs: [
            "Nếu một quy ước làm thay đổi trường dữ liệu quan trọng, thay đổi đó phải được công bố thay vì âm thầm đổi lá số.",
          ],
        },
      ],
    },
    {
      id: "structured-result",
      heading: "5. Phép tính trả kết quả có cấu trúc",
      paragraphs: ["Kết quả có cấu trúc là nguồn cho:"],
      bullets: [
        "dữ kiện lá số",
        "hiển thị lá số",
        "các công cụ bối cảnh tiếp theo",
        "diễn giải trong cuộc trò chuyện",
      ],
      subsections: [
        {
          heading: "Không dựng lại từ trí nhớ",
          paragraphs: [
            "AI không được dựng lại lá số thô từ trí nhớ hoặc từ cuộc trò chuyện khác.",
          ],
        },
      ],
    },
    {
      id: "presentation",
      heading: "6. Lá số được trình bày độc lập với suy luận",
      paragraphs: [
        "Inner Lens hỗ trợ trình bày lá số trực quan và nội dung thay thế dạng văn bản. Cách này giúp người dùng kiểm tra cấu trúc trước phần diễn giải, đồng thời bảo đảm giới hạn giao diện hoặc khả năng tiếp cận không làm mất thông tin cốt lõi.",
      ],
    },
    {
      id: "interpretation",
      heading: "7. ChatGPT diễn giải",
      paragraphs: [
        "Inner Lens không vận hành mô hình ngôn ngữ riêng để viết dự đoán. ChatGPT sử dụng kết quả có cấu trúc để tạo phần giải thích.",
        "Câu trả lời đúng nguyên tắc phải phân biệt bằng chứng từ công cụ với diễn giải truyền thống và giữ cách diễn đạt có điều kiện.",
      ],
    },
    {
      id: "follow-ups",
      heading: "8. Phần tiếp theo dùng kết quả trong cuộc trò chuyện hiện tại",
      paragraphs: [
        "Một hồ sơ Bát Tự thô vừa tạo có thể được chuyển tiếp cho:",
      ],
      bullets: [
        "bối cảnh chu kỳ đời sống",
        "bối cảnh năm",
        "cấu trúc tương hợp",
      ],
      subsections: [
        {
          heading: "Máy chủ không lưu hồ sơ",
          paragraphs: [
            "Cách này giảm nhu cầu đoán lại lá số. Máy chủ Inner Lens không lưu hồ sơ để lấy lại trong cuộc trò chuyện sau.",
          ],
        },
      ],
    },
    {
      id: "memory",
      heading: "Trí nhớ của nền tảng và máy chủ không lưu trạng thái là hai việc khác nhau",
      paragraphs: [
        "Inner Lens không có cơ sở dữ liệu hồ sơ ở máy chủ. Tuy nhiên, máy chủ MCP không thể tự thay đổi Memory cấp tài khoản hoặc cách ChatGPT dùng bối cảnh.",
        "Nếu cần tách biệt ở cấp nền tảng, hãy dùng các điều khiển ChatGPT cung cấp, chẳng hạn Temporary Chat hoặc cài đặt Memory phù hợp.",
      ],
    },
    {
      id: "principle",
      heading: "Nguyên tắc cuối cùng",
      quotes: [
        "Inner Lens chịu trách nhiệm cho phép tính có cấu trúc trong phạm vi hỗ trợ. ChatGPT chịu trách nhiệm trình bày và diễn giải. Người dùng giữ quyền quyết định.",
      ],
    },
  ],
} satisfies ArticleContent;
