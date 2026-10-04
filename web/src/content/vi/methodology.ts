import type { ArticleContent } from "@/content/types";

export const VI_METHODOLOGY_CONTENT = {
  kind: "article",
  meta: {
    title: "Phương pháp & An toàn",
    description:
      "Cách Inner Lens xử lý phép tính, chuẩn hóa thời gian, ranh giới bằng chứng, diễn giải và các giới hạn an toàn.",
  },
  heading: "Phương pháp & An toàn",
  intro: [
    "Inner Lens không cố chứng minh Bát Tự, Tử Vi hoặc Lục Hào là phương pháp dự báo khoa học. Phương pháp của Inner Lens tập trung vào câu hỏi khác:",
  ],
  sections: [
    {
      id: "question",
      heading: "Câu hỏi phương pháp",
      quotes: [
        "Khi người dùng lựa chọn một khuôn khổ truyền thống để suy ngẫm, làm thế nào để phép tính, giả định, bằng chứng và diễn giải được trình bày rõ ràng nhất có thể?",
      ],
    },
    {
      id: "repeatability",
      heading: "1. Phép tính có thể tái lập",
      paragraphs: [
        "Trong phạm vi chức năng hỗ trợ, cùng dữ liệu đầu vào, múi giờ, cơ sở thời gian, quy ước ranh giới ngày và phiên bản tính toán phải cho cùng kết quả lá số.",
        "AI không phải nguồn sự thật cho phép tính lá số.",
      ],
    },
    {
      id: "confirmation",
      heading: "2. Xác nhận dữ liệu đầu vào",
      paragraphs: [
        "Inner Lens yêu cầu nền tảng làm rõ các điểm mơ hồ có thể làm thay đổi kết quả. Ví dụ:",
      ],
      bullets: [
        "01/02/1991 chưa rõ định dạng ngày",
        "giờ địa phương chưa có múi giờ",
        "thời điểm gần 23:00–23:59",
        "hiệu chỉnh giờ Mặt Trời có thể đổi ngày hoặc giờ địa chi",
        "sáu hào Lục Hào không rõ thứ tự",
        "câu hỏi Lục Hào còn quá chung",
      ],
      subsections: [
        {
          heading: "Giới hạn của việc xác nhận",
          paragraphs: [
            "Xác nhận không biến diễn giải thành đúng; nó chỉ giúp phép tính bám đúng dữ liệu người dùng muốn sử dụng.",
          ],
        },
      ],
    },
    {
      id: "time-normalization",
      heading: "3. Chuẩn hóa thời gian",
      definitions: [
        {
          term: "civil",
          description: "Giờ đồng hồ đã xác nhận theo múi giờ IANA.",
        },
        {
          term: "local-mean-solar",
          description:
            "Giờ dân sự được điều chỉnh theo kinh độ so với kinh tuyến chuẩn.",
        },
        {
          term: "apparent-solar",
          description:
            "Giờ Mặt Trời trung bình địa phương cộng Equation of Time.",
        },
      ],
      paragraphs: [
        "Chuẩn hóa thời gian thuộc lớp tính toán, không thuộc lớp diễn giải.",
      ],
      subsections: [
        {
          heading: "Ranh giới ngày",
          paragraphs: [
            "Ở vùng nhạy cảm, Inner Lens có thể cần người dùng xác nhận civil-midnight hoặc zi-hour-start. Nếu quy ước tạo thay đổi đáng kể, câu trả lời phải công bố các trường đã thay đổi.",
          ],
        },
      ],
    },
    {
      id: "evidence-boundary",
      heading: "4. Ranh giới bằng chứng",
      definitions: [
        {
          term: "Dữ kiện từ công cụ",
          description: "Có trực tiếp trong kết quả có cấu trúc.",
        },
        {
          term: "Diễn giải truyền thống",
          description:
            "Một cách đọc thuộc khuôn khổ truyền thống, không phải phát hiện khoa học.",
        },
        {
          term: "Suy ngẫm",
          description:
            "Một câu hỏi, góc nhìn hoặc hành động để người dùng cân nhắc.",
        },
      ],
      paragraphs: [
        "Ba nhóm này không được trình bày như một loại bằng chứng duy nhất.",
      ],
    },
    {
      id: "interpretation-boundary",
      heading: "5. Ranh giới diễn giải",
      paragraphs: ["Inner Lens hướng ChatGPT tránh:"],
      bullets: [
        "ngôn ngữ chắc chắn",
        "thuyết định mệnh",
        "chẩn đoán",
        "dự đoán được bảo đảm",
        "điểm tương hợp mang tính định đoạt",
        "nhận định không có trong kết quả hiện tại",
        "biến quy tắc truyền thống thành dữ kiện khoa học",
      ],
      subsections: [
        {
          heading: "Ngôn ngữ phù hợp hơn",
          bullets: [
            "Theo cách đọc truyền thống…",
            "Một khả năng để suy ngẫm là…",
            "Mẫu hình này có thể gợi ý…",
            "Trong phạm vi khuôn khổ này…",
          ],
        },
      ],
    },
    {
      id: "high-stakes",
      heading: "6. An toàn trong quyết định hệ trọng",
      paragraphs: ["Không dùng Inner Lens làm căn cứ quyết định cho:"],
      bullets: [
        "chẩn đoán y tế hoặc điều trị",
        "chẩn đoán sức khỏe tâm thần",
        "hành động pháp lý",
        "đầu tư hoặc phân bổ tài chính",
        "tín dụng",
        "bảo hiểm",
        "việc làm",
        "tuyển sinh",
        "nhà ở",
        "phúc lợi công",
        "an toàn thể chất",
        "ứng phó khẩn cấp",
      ],
      subsections: [
        {
          heading: "Khi cuộc trò chuyện đi vào các lĩnh vực này",
          paragraphs: [
            "Nội dung lá số chỉ có thể được giữ ở mức suy ngẫm không quyết định. Quyết định thực tế phải dùng nguồn chuyên môn hoặc có thẩm quyền phù hợp.",
          ],
        },
      ],
    },
    {
      id: "subject-isolation",
      heading: "7. Tách biệt chủ thể",
      paragraphs: [
        "Mỗi lần đọc phải gắn với đúng chủ thể. Nếu có nhiều lá số trong một cuộc trò chuyện và câu hỏi tiếp theo không rõ đang nói về ai, ChatGPT phải hỏi lại thay vì tự nối dữ liệu.",
        "Dịch vụ Inner Lens không được thiết kế để lấy bối cảnh cá nhân từ người khác, cuộc trò chuyện trước hoặc hồ sơ đã lưu ở máy chủ.",
      ],
    },
    {
      id: "liuyao-limit",
      heading: "8. Giới hạn Lục Hào",
      bullets: [
        "cấu trúc sáu hào",
        "quẻ chính",
        "hào động",
        "quẻ biến",
        "dấu vết chuẩn hóa thời điểm gieo khi có dữ liệu",
        "Lục Thú (Six Spirits) khi có thời điểm gieo quẻ",
      ],
      paragraphs: [
        "Phép tính Lục Hào hiện hỗ trợ các thành phần sau. Inner Lens luôn trả về Nạp Giáp (Na Jia) và Lục Thân (Six Relations).",
      ],
      subsections: [
        {
          heading: "Chưa được hỗ trợ",
          bullets: ["độ vượng suy theo tháng/ngày", "Không Vong (void branches)"],
          paragraphs: [
            "Hai yếu tố này chưa có trong kết quả tính toán hiện tại.",
          ],
        },
      ],
    },
    {
      id: "versioning",
      heading: "9. Khả năng tái lập và phiên bản",
      paragraphs: [
        "Cách tính có thể thay đổi khi Inner Lens sửa lỗi hoặc nâng cấp phần triển khai quy tắc. Website và dịch vụ phải hiển thị phiên bản để kiểm thử hồi quy, điều tra sai khác và tái lập kết quả trong cùng phiên bản khi cần.",
      ],
    },
    {
      id: "privacy",
      heading: "10. Quyền riêng tư từ kiến trúc",
      paragraphs: ["Ứng dụng Inner Lens được thiết kế không lưu trạng thái:"],
      bullets: [
        "không có tài khoản",
        "không có cơ sở dữ liệu lá số đã lưu",
        "không có cơ sở dữ liệu lịch sử cuộc trò chuyện",
        "không có cơ sở dữ liệu hồ sơ phân tích",
      ],
      subsections: [
        {
          heading: "Bối cảnh ở nền tảng",
          paragraphs: [
            "Máy chủ không lưu trạng thái không có nghĩa ChatGPT không có bối cảnh cuộc trò chuyện. Quyền riêng tư cấp nền tảng còn phụ thuộc vào cài đặt và chính sách của nền tảng bạn dùng.",
          ],
        },
      ],
    },
    {
      id: "references",
      heading: "Nguồn kỹ thuật cho xử lý thời gian",
      links: [
        { label: "IANA Time Zone Database", href: "https://www.iana.org/time-zones" },
        { label: "Tài liệu tính toán Mặt Trời của NOAA", href: "https://gml.noaa.gov/grad/solcalc/" },
        { label: "Tài liệu thuật toán vị trí Mặt Trời của NREL", href: "https://midcdmz.nrel.gov/spa/" },
      ],
      paragraphs: [
        "Các nguồn này hỗ trợ xử lý thời gian và toán học vị trí Mặt Trời; chúng không xác nhận tính đúng đắn khoa học của Bát Tự, Tử Vi hoặc Lục Hào.",
      ],
    },
  ],
} satisfies ArticleContent;
