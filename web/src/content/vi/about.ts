import type { ArticleContent } from "@/content/types";

export const VI_ABOUT_CONTENT = {
  kind: "article",
  meta: {
    title: "Về Inner Lens",
    description:
      "Vì sao Inner Lens tách phép tính khỏi diễn giải và đặt giới hạn rõ ràng cho Bát Tự, Tử Vi và Lục Hào.",
  },
  heading: "Về Inner Lens",
  eyebrow: "Một công cụ để suy ngẫm, không phải cỗ máy tiên đoán",
  intro: [
    "Inner Lens được xây dựng để giải quyết một vấn đề cụ thể: khi Bát Tự, Tử Vi và Lục Hào được đưa vào cuộc trò chuyện với AI, phép tính, giả định và diễn giải rất dễ bị trộn lẫn.",
    "Inner Lens tách rõ thông tin do người dùng xác nhận, dữ liệu do bộ máy tính toán tạo ra, diễn giải truyền thống do ChatGPT trình bày, và suy ngẫm hoặc hành động do người dùng tự cân nhắc.",
    "Mục tiêu không phải biến một hệ thống truyền thống thành khoa học, mà là làm cho quá trình sử dụng minh bạch, nhất quán và ít tạo cảm giác chắc chắn giả hơn.",
  ],
  sections: [
    {
      id: "design-principles",
      heading: "Nguyên tắc thiết kế",
      subsections: [
        {
          heading: "Không để AI tự đoán phép tính",
          paragraphs: [
            "Các dữ kiện có thể suy ra từ lịch, múi giờ, quy ước thời gian hoặc quy tắc lập lá số phải đến từ công cụ tính toán, không phải do AI tự dựng lại.",
          ],
        },
        {
          heading: "Diễn giải phải được nhận diện là diễn giải",
          paragraphs: [
            "Một quy tắc truyền thống hoặc cách đọc lá số không được trình bày như sự thật khoa học hay kết luận đã được kiểm chứng thực nghiệm.",
          ],
        },
        {
          heading: "Điểm mơ hồ phải được giải quyết trước khi gọi công cụ",
          paragraphs: [
            "01/02/1991 có thể được hiểu theo nhiều định dạng ngày. 23:30 có thể nằm gần ranh giới ngày. Nơi sinh không được tự động chuyển thành kinh độ khi người dùng chưa xác nhận.",
            "Inner Lens ưu tiên hỏi và xác nhận trước khi tính toán.",
          ],
        },
        {
          heading: "Bối cảnh phải có ranh giới",
          paragraphs: [
            "Mỗi lần đọc chỉ sử dụng thông tin và kết quả Inner Lens trong cuộc trò chuyện hiện tại. Dịch vụ không có cơ sở dữ liệu hồ sơ người dùng và không dựa vào hồ sơ đã lưu ở máy chủ.",
          ],
        },
      ],
    },
    {
      id: "where-it-runs",
      heading: "Inner Lens hoạt động ở đâu?",
      paragraphs: [
        "Inner Lens là dịch vụ độc lập kết nối với máy chủ tương thích qua giao thức MCP.",
        "Trong ChatGPT, máy chủ có thể:",
      ],
      bullets: [
        "làm rõ và xác nhận dữ liệu đầu vào",
        "gọi công cụ Inner Lens",
        "nhận kết quả có cấu trúc",
        "hiển thị lá số",
        "diễn giải kết quả trong cuộc trò chuyện",
      ],
      subsections: [
        {
          heading: "Quan hệ với OpenAI",
          paragraphs: [
            "Inner Lens không phải OpenAI hoặc ChatGPT và không tuyên bố được OpenAI tạo ra, vận hành, tài trợ, chứng nhận hoặc bảo trợ.",
          ],
        },
      ],
    },
    {
      id: "current-functions",
      heading: "Chức năng hiện tại",
      subsections: [
        {
          heading: "Bát Tự",
          bullets: [
            "Hồ sơ Bát Tự cá nhân",
            "Các cơ sở thời gian civil, local-mean-solar và apparent-solar",
            "Độ nhạy với ranh giới ngày",
            "Bối cảnh đại vận đang hoạt động và bối cảnh năm",
            "Bối cảnh so sánh cấu trúc giữa hai lá số",
            "Trình bày lá số trực quan",
          ],
        },
        {
          heading: "Tử Vi",
          bullets: [
            "Lá số Tử Vi cá nhân",
            "Đầy đủ 12 cung",
            "Dữ liệu lá số có cấu trúc",
            "Trình bày trực quan và văn bản dễ tiếp cận",
            "Luồng xác nhận thời gian và ranh giới ngày",
          ],
        },
        {
          heading: "Lục Hào",
          bullets: [
            "Gieo quẻ mới bằng ba đồng xu ảo",
            "Nhập quẻ sáu hào có sẵn",
            "Quẻ chính",
            "Hào động",
            "Quẻ biến",
            "Dấu vết chuẩn hóa thời điểm gieo khi có dữ liệu",
          ],
          paragraphs: [
            "Không mô tả chức năng rộng hơn phần đã triển khai. Kết quả Lục Hào luôn trả về Nạp Giáp (Na Jia) và Lục Thân (Six Relations); Lục Thú (Six Spirits) chỉ có khi thời điểm gieo được cung cấp. Độ vượng suy theo tháng/ngày và Không Vong (void branches) vẫn ngoài phạm vi hiện tại.",
          ],
        },
      ],
    },
    {
      id: "no-fate-score",
      heading: "Không có “fate score”",
      paragraphs: ["Inner Lens không tạo một con số để nói:"],
      bullets: [
        "một người tốt hay xấu",
        "hai người tương hợp bao nhiêu phần trăm",
        "một năm chắc chắn tốt hay xấu",
        "một sự kiện chắc chắn sẽ xảy ra",
        "một quyết định phải được thực hiện chỉ vì lá số",
      ],
      subsections: [
        {
          heading: "Quyền tự quyết",
          paragraphs: [
            "Một hệ thống suy ngẫm hữu ích hơn khi giữ được bối cảnh, sự không chắc chắn và quyền quyết định của người dùng.",
          ],
        },
      ],
    },
    {
      id: "stateless",
      heading: "Một sản phẩm không lưu trạng thái",
      paragraphs: [
        "Inner Lens không yêu cầu tài khoản riêng và không có cơ sở dữ liệu ứng dụng lưu:",
      ],
      bullets: [
        "hồ sơ sinh",
        "lịch sử lá số",
        "lịch sử gieo quẻ",
        "lịch sử cuộc trò chuyện",
        "hồ sơ phân tích người dùng",
      ],
      subsections: [
        {
          heading: "Xử lý yêu cầu",
          paragraphs: [
            "Dữ liệu cần thiết được xử lý để trả kết quả cho yêu cầu hiện tại. Nhà cung cấp hạ tầng có thể xử lý siêu dữ liệu kỹ thuật cần thiết để vận hành và bảo vệ dịch vụ; xem Chính sách quyền riêng tư để biết chi tiết.",
          ],
        },
      ],
    },
    {
      id: "scope",
      heading: "Tuyên bố phạm vi",
      paragraphs: ["Inner Lens không phải:"],
      bullets: [
        "đánh giá tính cách có cơ sở khoa học",
        "đánh giá sức khỏe tâm thần",
        "công cụ chẩn đoán",
        "đơn vị tư vấn y tế, pháp lý hoặc tài chính",
        "hệ thống quyết định việc làm, tín dụng, bảo hiểm, nhà ở hoặc giáo dục",
        "dịch vụ khẩn cấp",
        "dịch vụ dự báo được bảo đảm",
      ],
      subsections: [
        {
          heading: "Mục đích",
          paragraphs: [
            "Đây là công cụ suy ngẫm có cấu trúc cho người muốn tiếp cận các hệ thống truyền thống với ranh giới rõ hơn giữa dữ kiện lá số, diễn giải và giới hạn.",
          ],
        },
      ],
    },
  ],
} satisfies ArticleContent;
