import type { ArticleContent } from "@/content/types";

export const VI_PRIVACY_CONTENT = {
  kind: "legal",
  meta: {
    title: "Chính sách quyền riêng tư",
    description:
      "Cách Inner Lens xử lý dữ liệu khi cung cấp website và công cụ MCP.",
  },
  heading: "Chính sách quyền riêng tư",
  updated: "Cập nhật 30/08/2026",
  intro: [
    "Chính sách này mô tả cách Inner Lens xử lý dữ liệu khi bạn truy cập website hoặc sử dụng các công cụ Inner Lens qua một nền tảng tương thích như ChatGPT.",
  ],
  sections: [
    {
      id: "scope",
      heading: "1. Phạm vi",
      paragraphs: ["Chính sách áp dụng cho:"],
      bullets: [
        "website inner.lens.io.vn",
        "dịch vụ MCP của Inner Lens",
        "dữ liệu gửi tới công cụ Inner Lens để tính toán hoặc tạo phần trình bày",
      ],
      subsections: [
        {
          heading: "Nền tảng lưu trữ",
          paragraphs: [
            "Việc ChatGPT hoặc nền tảng khác xử lý cuộc trò chuyện của bạn tuân theo chính sách, cài đặt và điều khoản riêng của nền tảng đó.",
          ],
        },
      ],
    },
    {
      id: "data-processed",
      heading: "2. Dữ liệu Inner Lens có thể xử lý",
      paragraphs: ["Tùy luồng sử dụng, Inner Lens có thể nhận:"],
      bullets: [
        "nội dung câu hỏi hoặc câu lệnh suy ngẫm cần thiết cho công cụ",
        "ngày và giờ sinh",
        "ngày và giờ gieo quẻ",
        "giới tính khi phương pháp tính yêu cầu",
        "múi giờ IANA",
        "tên nơi sinh hoặc nơi gieo quẻ",
        "kinh độ khi người dùng chọn cơ sở giờ Mặt Trời cần kinh độ",
        "sáu giá trị hào của quẻ Lục Hào có sẵn",
        "đối tượng lá số có cấu trúc đã tạo trước đó trong cùng cuộc trò chuyện để tính tiếp hoặc hiển thị",
        "phiên bản và siêu dữ liệu kỹ thuật cần thiết để vận hành dịch vụ",
      ],
    },
    {
      id: "not-required",
      heading: "3. Dữ liệu chúng tôi không yêu cầu cho dịch vụ",
      paragraphs: [
        "Inner Lens không yêu cầu các dữ liệu sau cho phép tính hiện tại:",
      ],
      bullets: [
        "thông tin thẻ thanh toán",
        "thông tin đăng nhập ngân hàng",
        "mật khẩu",
        "mã MFA",
        "số định danh do cơ quan nhà nước cấp",
        "số hộ chiếu",
        "mã số thuế",
        "hồ sơ y tế",
        "chẩn đoán sức khỏe",
        "mẫu sinh trắc học",
      ],
      subsections: [
        {
          heading: "Không gửi dữ liệu không cần thiết",
          paragraphs: [
            "Nếu cuộc trò chuyện chứa các dữ liệu này, không gửi chúng cho Inner Lens trừ khi một chức năng tương lai thật sự cần và có chính sách riêng. Chức năng hiện tại không cần chúng.",
          ],
        },
      ],
    },
    {
      id: "purposes",
      heading: "4. Mục đích xử lý",
      paragraphs: ["Inner Lens sử dụng dữ liệu đầu vào để:"],
      bullets: [
        "kiểm tra yêu cầu",
        "chuẩn hóa thời gian khi cần",
        "tính dữ liệu Bát Tự, Tử Vi hoặc Lục Hào trong phạm vi hiện tại",
        "tạo lá số hoặc phần trình bày dạng văn bản",
        "tạo bối cảnh có cấu trúc tiếp theo từ kết quả đã có",
        "bảo vệ, chẩn đoán và duy trì độ tin cậy của dịch vụ",
      ],
      subsections: [
        {
          heading: "Inner Lens không dùng dữ liệu của bạn để",
          bullets: [
            "bán dữ liệu",
            "chạy quảng cáo nhắm mục tiêu",
            "xây dựng hồ sơ quảng cáo",
            "huấn luyện mô hình học máy của Inner Lens",
            "quyết định điều kiện tín dụng, việc làm, bảo hiểm, nhà ở, giáo dục hoặc phúc lợi công",
          ],
        },
      ],
    },
    {
      id: "storage",
      heading: "5. Lưu trữ và kiến trúc không lưu trạng thái",
      paragraphs: [
        "Ứng dụng Inner Lens không có cơ sở dữ liệu tài khoản người dùng và không lưu:",
      ],
      bullets: [
        "hồ sơ người dùng",
        "hồ sơ sinh",
        "lá số đã lưu",
        "lịch sử gieo quẻ",
        "lịch sử cuộc trò chuyện",
        "hồ sơ phân tích",
      ],
      subsections: [
        {
          heading: "Nhật ký kỹ thuật",
          paragraphs: [
            "Mỗi yêu cầu công cụ được xử lý để trả kết quả cho chính yêu cầu đó. Hạ tầng vận hành có thể tạo nhật ký kỹ thuật giới hạn hoặc siêu dữ liệu bảo mật.",
            "Inner Lens được thiết kế để không cố ý ghi toàn bộ nội dung gửi cho công cụ vào nhật ký ứng dụng. Nhật ký kỹ thuật, nếu có, được giữ theo cấu hình vận hành, nhu cầu bảo mật và độ tin cậy, cùng nghĩa vụ pháp lý áp dụng.",
          ],
        },
      ],
    },
    {
      id: "infrastructure",
      heading: "6. Hạ tầng và bên thứ ba",
      paragraphs: [
        "Inner Lens sử dụng Cloudflare trong hạ tầng cung cấp dịch vụ. Dữ liệu yêu cầu có thể đi qua hệ thống của nhà cung cấp hạ tầng để định tuyến, bảo mật và thực thi.",
        "Nếu bạn dùng Inner Lens trong ChatGPT, OpenAI xử lý cuộc trò chuyện và dữ liệu cấp nền tảng theo chính sách cùng cài đặt tài khoản của OpenAI. Inner Lens không kiểm soát ChatGPT Memory hoặc điều khiển dữ liệu cấp tài khoản.",
      ],
    },
    {
      id: "geocoding",
      heading: "7. Không suy ra vị trí ngầm",
      paragraphs: [
        "Inner Lens không cần tự động chuyển nơi sinh thành vị trí chính xác cho mọi yêu cầu.",
        "Nếu phép tính cần kinh độ cho một cơ sở giờ Mặt Trời, người dùng hoặc nền tảng phải cung cấp hay xác nhận kinh độ liên quan, thay vì để Inner Lens âm thầm suy ra vị trí chính xác từ địa danh.",
      ],
    },
    {
      id: "other-people",
      heading: "8. Dữ liệu của người khác",
      paragraphs: [
        "Chỉ cung cấp dữ liệu cá nhân của người khác khi bạn có quyền hoặc sự đồng ý phù hợp.",
        "Không dùng Inner Lens để thu thập, suy đoán hoặc đánh giá đặc điểm nhạy cảm của người khác cho quyết định hệ trọng.",
      ],
    },
    {
      id: "security",
      heading: "9. Bảo mật",
      paragraphs: [
        "Dịch vụ chính thức sử dụng HTTPS.",
        "Chúng tôi áp dụng các biện pháp kỹ thuật và vận hành hợp lý để giảm truy cập trái phép, lạm dụng và rò rỉ. Tuy nhiên, không hệ thống Internet nào có thể được bảo đảm an toàn tuyệt đối.",
      ],
    },
    {
      id: "rights",
      heading: "10. Quyền và yêu cầu về dữ liệu",
      paragraphs: [
        "Vì Inner Lens không duy trì tài khoản hoặc kho hồ sơ người dùng đã lưu, thông thường chúng tôi không có hồ sơ đã lưu để xuất hoặc xóa.",
        "Bạn có thể liên hệ để hỏi loại dữ liệu Inner Lens xử lý, báo cáo lo ngại về quyền riêng tư, yêu cầu xem xét nhật ký kỹ thuật liên quan tới sự cố cụ thể, hoặc gửi yêu cầu thực hiện quyền dữ liệu theo luật áp dụng.",
        "Để quản lý lịch sử cuộc trò chuyện, Memory hoặc dữ liệu do ChatGPT lưu, hãy dùng các điều khiển OpenAI cung cấp.",
      ],
      links: [
        { label: "support@inner.lens.io.vn", href: "mailto:support@inner.lens.io.vn" },
      ],
    },
    {
      id: "children",
      heading: "11. Trẻ em",
      paragraphs: [
        "Inner Lens không hướng tới trẻ em dưới 13 tuổi.",
        "Người dùng cũng phải đáp ứng yêu cầu về độ tuổi của nền tảng lưu trữ và pháp luật áp dụng tại nơi mình sinh sống.",
      ],
    },
    {
      id: "changes",
      heading: "12. Thay đổi chính sách",
      paragraphs: [
        "Chúng tôi có thể cập nhật Chính sách quyền riêng tư khi chức năng, hạ tầng hoặc yêu cầu pháp lý thay đổi. Ngày cập nhật mới nhất sẽ xuất hiện ở đầu trang.",
      ],
    },
    {
      id: "contact",
      heading: "13. Liên hệ",
      paragraphs: ["Câu hỏi về quyền riêng tư và báo cáo bảo mật:"],
      links: [
        { label: "support@inner.lens.io.vn", href: "mailto:support@inner.lens.io.vn" },
      ],
    },
  ],
} satisfies ArticleContent;
