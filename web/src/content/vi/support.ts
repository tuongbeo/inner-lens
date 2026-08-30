import type { ArticleContent } from "@/content/types";

export const VI_SUPPORT_CONTENT = {
  kind: "article",
  meta: {
    title: "Hỗ trợ",
    description:
      "Cách xử lý lỗi, báo cáo vấn đề và liên hệ hỗ trợ Inner Lens mà không gửi dữ liệu nhạy cảm không cần thiết.",
  },
  heading: "Hỗ trợ",
  eyebrow: "Chúng tôi sẵn sàng hỗ trợ",
  sections: [
    {
      id: "before-reporting",
      heading: "Trước khi báo lỗi",
      paragraphs: [
        "Nếu Inner Lens không phản hồi như mong đợi, hãy kiểm tra:",
      ],
      bullets: [
        "Bạn đã nói rõ muốn dùng Bát Tự, Tử Vi hay Lục Hào chưa?",
        "ChatGPT đã xác nhận định dạng ngày, giờ địa phương và múi giờ IANA chưa?",
        "Nếu dùng giờ Mặt Trời, kinh độ và cơ sở thời gian đã được xác nhận chưa?",
        "Nếu nhập Lục Hào, bạn đã cung cấp đúng sáu giá trị theo thứ tự từ dưới lên chưa?",
        "Bạn có đang yêu cầu một chức năng nằm ngoài phạm vi hiện tại không?",
      ],
      subsections: [
        {
          heading: "Bắt đầu lại khi cần",
          paragraphs: [
            "Trong nhiều trường hợp, bắt đầu cuộc trò chuyện mới với dữ liệu đầu vào rõ ràng giúp loại bỏ điểm mơ hồ trong bối cảnh.",
          ],
        },
      ],
    },
    {
      id: "status",
      heading: "Kiểm tra trạng thái dịch vụ cơ bản",
      bullets: [
        "Website: https://inner.lens.io.vn/",
        "Điểm cuối MCP: https://inner.lens.io.vn/mcp",
        "Điểm kiểm tra sức khỏe: https://inner.lens.io.vn/health",
      ],
      subsections: [
        {
          heading: "Khoanh vùng lỗi",
          paragraphs: [
            "Nếu website hoạt động nhưng công cụ không chạy, lỗi có thể nằm ở kết nối, giao diện nền tảng hoặc yêu cầu MCP thay vì trang giới thiệu.",
          ],
        },
      ],
    },
    {
      id: "bug-report",
      heading: "Khi báo cáo lỗi",
      paragraphs: ["Nên gửi:"],
      bullets: [
        "thời điểm xảy ra lỗi và múi giờ",
        "phương pháp đang dùng: Bát Tự, Tử Vi hoặc Lục Hào",
        "thao tác hoặc câu lệnh tối thiểu cần để tái hiện lỗi",
        "thông báo lỗi nếu có",
        "phiên bản Inner Lens nếu được hiển thị",
        "nền tảng hoặc giao diện đang sử dụng",
        "ảnh chụp đã che dữ liệu cá nhân nếu cần",
      ],
      links: [
        { label: "support@inner.lens.io.vn", href: "mailto:support@inner.lens.io.vn" },
      ],
      subsections: [
        {
          heading: "Không gửi qua email nếu không cần",
          bullets: [
            "ngày giờ sinh đầy đủ",
            "bản ghi cuộc trò chuyện riêng tư",
            "CCCD hoặc hộ chiếu",
            "mật khẩu",
            "khóa API",
            "mã MFA",
            "thông tin thanh toán",
            "hồ sơ y tế",
            "thông tin nhạy cảm của người khác",
          ],
          paragraphs: [
            "Nếu lỗi chỉ xảy ra với một dữ liệu cụ thể, hãy dùng ví dụ giả định hoặc đã che thông tin khi có thể.",
          ],
        },
      ],
    },
    {
      id: "discrepancy",
      heading: "Tôi nhập đúng nhưng lá số có vẻ khác",
      paragraphs: ["Một số nguyên nhân có thể gồm:"],
      bullets: [
        "định dạng ngày khác",
        "múi giờ khác",
        "cách xử lý giờ mùa hè",
        "giờ dân sự so với giờ Mặt Trời",
        "kinh độ khác",
        "civil-midnight so với zi-hour-start",
        "thay đổi phiên bản tính toán",
        "trường phái truyền thống dùng quy tắc khác",
      ],
      subsections: [
        {
          heading: "Cách báo cáo sai khác",
          paragraphs: [
            "Hãy mô tả quy ước bạn kỳ vọng thay vì chỉ kết luận lá số sai.",
          ],
        },
      ],
    },
    {
      id: "delete-data",
      heading: "Tôi muốn xóa dữ liệu",
      paragraphs: [
        "Ứng dụng Inner Lens không lưu lá số, hồ sơ đã lưu hoặc lịch sử cuộc trò chuyện trong cơ sở dữ liệu của mình.",
        "Nếu vấn đề liên quan tới lịch sử cuộc trò chuyện hoặc Memory của ChatGPT, hãy dùng điều khiển dữ liệu trong ChatGPT.",
        "Nếu bạn tin rằng nhật ký kỹ thuật Inner Lens có thể chứa dữ liệu liên quan tới một sự cố cụ thể, hãy liên hệ hỗ trợ với thời điểm xảy ra và thông tin kỹ thuật tối thiểu để kiểm tra.",
      ],
    },
    {
      id: "openai-support",
      heading: "Tôi cần hỗ trợ từ OpenAI",
      paragraphs: [
        "Inner Lens là dịch vụ độc lập. Các vấn đề sau nên được xử lý qua bộ phận hỗ trợ OpenAI:",
      ],
      bullets: [
        "tài khoản ChatGPT",
        "đăng ký hoặc thanh toán",
        "ChatGPT Memory",
        "xóa cuộc trò chuyện trong ChatGPT",
        "quyền kết nối ở phía ChatGPT",
        "thực thi chính sách OpenAI",
      ],
    },
    {
      id: "safety",
      heading: "An toàn",
      paragraphs: [
        "Inner Lens không phải dịch vụ khẩn cấp hoặc tư vấn chuyên môn.",
        "Nếu vấn đề liên quan tới sức khỏe, an toàn, pháp lý hoặc tài chính thực tế, đừng trì hoãn hỗ trợ chuyên môn chỉ để chờ diễn giải lá số.",
      ],
    },
    {
      id: "contact",
      heading: "Liên hệ",
      paragraphs: [
        "Khi có thể, hãy dùng tiêu đề: [Inner Lens Support] <mô tả ngắn>.",
      ],
      links: [
        { label: "support@inner.lens.io.vn", href: "mailto:support@inner.lens.io.vn" },
      ],
    },
  ],
} satisfies ArticleContent;
