import type { ArticleContent } from "@/content/types";

export const VI_TERMS_CONTENT = {
  kind: "legal",
  meta: {
    title: "Điều khoản sử dụng",
    description: "Điều khoản sử dụng website và công cụ MCP của Inner Lens.",
  },
  heading: "Điều khoản sử dụng",
  updated: "Cập nhật 30/08/2026",
  intro: [
    "Khi truy cập website hoặc sử dụng công cụ Inner Lens, bạn đồng ý sử dụng dịch vụ theo các điều khoản dưới đây.",
  ],
  sections: [
    {
      id: "what-it-is",
      heading: "1. Inner Lens là gì",
      paragraphs: [
        "Inner Lens là công cụ tự khám phá và suy ngẫm sử dụng dữ liệu có cấu trúc từ Bát Tự, Tử Vi và Lục Hào.",
        "Inner Lens cung cấp phép tính và phần trình bày trong phạm vi chức năng đã công bố. Diễn giải truyền thống có thể được tạo bởi nền tảng như ChatGPT.",
      ],
    },
    {
      id: "what-it-is-not",
      heading: "2. Inner Lens không phải là gì",
      paragraphs: ["Inner Lens không phải:"],
      bullets: [
        "phép đánh giá khoa học",
        "dịch vụ dự đoán được bảo đảm",
        "dịch vụ y tế hoặc sức khỏe tâm thần",
        "dịch vụ pháp lý",
        "đơn vị tư vấn tài chính hoặc đầu tư",
        "dịch vụ khẩn cấp",
        "hệ thống chấm điều kiện hoặc rủi ro cho quyết định có tác động lớn",
      ],
      subsections: [
        {
          heading: "Giới hạn sử dụng",
          paragraphs: [
            "Không dùng kết quả làm căn cứ duy nhất cho một quyết định hệ trọng.",
          ],
        },
      ],
    },
    {
      id: "independent",
      heading: "3. Dịch vụ bên thứ ba độc lập",
      paragraphs: [
        "Inner Lens là dịch vụ độc lập sử dụng giao thức MCP để kết nối với các nền tảng tương thích.",
        "Inner Lens không phải OpenAI hoặc ChatGPT và không tuyên bố được OpenAI tạo ra, vận hành, tài trợ, chứng nhận hoặc bảo trợ.",
        "Việc bạn sử dụng ChatGPT vẫn tuân theo điều khoản, chính sách và điều khiển tài khoản của OpenAI.",
      ],
    },
    {
      id: "conditions",
      heading: "4. Điều kiện sử dụng",
      paragraphs: ["Bạn phải:"],
      bullets: [
        "đáp ứng yêu cầu độ tuổi của nền tảng lưu trữ và pháp luật áp dụng",
        "chỉ cung cấp thông tin mà bạn có quyền cung cấp",
        "không dùng dịch vụ cho mục đích trái pháp luật",
        "không cố ý làm quá tải, can thiệp hoặc phá vỡ dịch vụ",
        "không tìm cách vượt qua biện pháp bảo mật hoặc kiểm soát truy cập",
        "không dùng kết quả để tự động đưa ra quyết định có tác động lớn về người khác",
      ],
    },
    {
      id: "other-data",
      heading: "5. Dữ liệu cá nhân của người khác",
      paragraphs: [
        "Nếu cung cấp thông tin sinh hoặc dữ liệu khác của người khác, bạn chịu trách nhiệm bảo đảm mình có quyền hoặc sự đồng ý phù hợp.",
        "Inner Lens không được thiết kế để lập hồ sơ người khác cho việc làm, tín dụng, bảo hiểm, nhà ở, giáo dục, chăm sóc sức khỏe, thực thi pháp luật hoặc quyết định hệ trọng tương tự.",
      ],
    },
    {
      id: "accuracy",
      heading: "6. Độ chính xác và giới hạn",
      paragraphs: [
        "Chúng tôi cố gắng giữ phép tính nhất quán trong phạm vi phần triển khai và phiên bản hiện tại. Tuy nhiên:",
      ],
      bullets: [
        "dữ liệu đầu vào sai tạo kết quả sai",
        "quy ước thời gian khác nhau có thể tạo lá số khác nhau",
        "các trường phái truyền thống có thể dùng quy tắc khác nhau",
        "phần mềm có thể có lỗi",
        "diễn giải truyền thống không phải dữ kiện khoa học",
      ],
      subsections: [
        {
          heading: "Không bảo đảm toàn diện",
          paragraphs: [
            "Inner Lens không bảo đảm kết quả đúng cho mọi trường phái, mục đích hoặc tình huống.",
          ],
        },
      ],
    },
    {
      id: "agency",
      heading: "7. Quyền tự quyết của người dùng",
      paragraphs: [
        "Kết quả phải được xem là tài liệu để suy ngẫm. Bạn chịu trách nhiệm cho quyết định và hành động thực tế của mình.",
        "Không dựa hoàn toàn vào Inner Lens trong các vấn đề có thể ảnh hưởng đáng kể tới sức khỏe, tài chính, quyền lợi, an toàn hoặc người khác.",
      ],
    },
    {
      id: "availability",
      heading: "8. Khả năng cung cấp",
      paragraphs: ["Dịch vụ có thể:"],
      bullets: [
        "thay đổi",
        "được nâng cấp",
        "tạm thời không hoạt động",
        "áp dụng giới hạn tần suất",
        "ngừng một chức năng",
        "sửa quy tắc tính hoặc lỗi phần mềm",
      ],
      subsections: [
        {
          heading: "Không bảo đảm liên tục",
          paragraphs: [
            "Chúng tôi không bảo đảm dịch vụ luôn hoạt động liên tục hoặc không có lỗi.",
          ],
        },
      ],
    },
    {
      id: "intellectual-property",
      heading: "9. Sở hữu trí tuệ",
      paragraphs: [
        "Phần mềm, thương hiệu, nhận diện trực quan và nội dung dịch vụ gốc của Inner Lens thuộc chủ sở hữu tương ứng hoặc được dùng theo giấy phép áp dụng.",
        "Bạn giữ các quyền mình có đối với nội dung cung cấp.",
        "Bạn cho phép Inner Lens xử lý dữ liệu đó trong phạm vi cần thiết để đáp ứng yêu cầu hiện tại, bảo vệ dịch vụ và tuân thủ nghĩa vụ pháp lý áp dụng.",
      ],
    },
    {
      id: "third-party",
      heading: "10. Dịch vụ bên thứ ba",
      paragraphs: [
        "Một số chức năng phụ thuộc vào nền tảng lưu trữ hoặc nhà cung cấp hạ tầng. Chúng tôi không kiểm soát khả năng cung cấp, chính sách hoặc cách tài khoản hoạt động ở các dịch vụ bên thứ ba đó.",
      ],
    },
    {
      id: "disclaimer",
      heading: "11. Tuyên bố miễn trừ",
      paragraphs: [
        "Trong phạm vi pháp luật cho phép, dịch vụ được cung cấp trên cơ sở “nguyên trạng” và “sẵn có”. Chúng tôi không bảo đảm rằng:",
      ],
      bullets: [
        "diễn giải truyền thống là đúng",
        "một dự đoán sẽ xảy ra",
        "kết quả phù hợp cho mục đích chuyên môn",
        "dịch vụ sẽ luôn không có lỗi hoặc gián đoạn",
      ],
      subsections: [
        {
          heading: "Quyền bắt buộc",
          paragraphs: [
            "Các quyền bắt buộc mà pháp luật áp dụng trao cho người dùng không bị loại trừ bởi điều khoản này.",
          ],
        },
      ],
    },
    {
      id: "liability",
      heading: "12. Giới hạn trách nhiệm",
      paragraphs: [
        "Trong phạm vi pháp luật cho phép, Inner Lens không chịu trách nhiệm cho tổn thất gián tiếp, ngẫu nhiên hoặc hệ quả phát sinh từ việc dựa vào diễn giải truyền thống hay dùng dịch vụ ngoài phạm vi đã công bố.",
        "Điều khoản này không loại trừ trách nhiệm mà pháp luật không cho phép loại trừ.",
      ],
    },
    {
      id: "changes",
      heading: "13. Thay đổi điều khoản",
      paragraphs: [
        "Chúng tôi có thể cập nhật Điều khoản khi chức năng, pháp luật hoặc kiến trúc dịch vụ thay đổi. Ngày cập nhật mới nhất sẽ xuất hiện ở đầu trang.",
      ],
    },
    {
      id: "contact",
      heading: "14. Liên hệ",
      paragraphs: ["Câu hỏi về Điều khoản:"],
      links: [
        { label: "support@inner.lens.io.vn", href: "mailto:support@inner.lens.io.vn" },
      ],
    },
    {
      id: "publishing-note",
      heading: "Ghi chú xuất bản pháp lý",
      paragraphs: [
        "Tên pháp nhân hoặc chủ thể vận hành và luật điều chỉnh chưa được xác nhận trong bản yêu cầu, nên nội dung này không tự suy diễn chúng. Hãy bổ sung nếu quy trình gửi duyệt hoặc khu vực pháp lý áp dụng yêu cầu.",
      ],
    },
  ],
} satisfies ArticleContent;
