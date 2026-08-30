import type { LandingContent } from "@/content/types";

export const VI_HOME_CONTENT = {
  kind: "landing",
  meta: {
    title: "Inner Lens — Bát Tự, Tử Vi và Lục Hào để tự suy ngẫm",
    description:
      "Khám phá Bát Tự, Tử Vi và Lục Hào qua dữ liệu có cấu trúc, cách diễn giải minh bạch và những giới hạn được nêu rõ.",
  },
  eyebrow: "TỰ KHÁM PHÁ, KHÔNG KHẲNG ĐỊNH SỐ PHẬN",
  heading: "Nhìn vào bên trong, với dữ liệu rõ ràng hơn.",
  intro: [
    "Inner Lens đưa Bát Tự, Tử Vi và Lục Hào vào cuộc trò chuyện với ChatGPT theo một nguyên tắc đơn giản: tính toán trước, diễn giải sau.",
    "Thông tin đầu vào được xác nhận trước khi lập lá số hoặc gieo quẻ. Inner Lens tạo dữ liệu có cấu trúc từ phương pháp bạn chọn; ChatGPT dùng dữ liệu đó để giải thích bằng ngôn ngữ có điều kiện, phân biệt kết quả tính toán với diễn giải truyền thống.",
  ],
  primaryCta: { label: "Mở Inner Lens trong ChatGPT", href: "https://chatgpt.com/" },
  secondaryCta: { label: "Đọc Phương pháp & An toàn", href: "/methodology" },
  methodsHeading: "Ba lăng kính, ba cách đặt câu hỏi",
  methods: [
    {
      pageKey: "bazi",
      title: "Bát Tự",
      body: "Xem cấu trúc Tứ Trụ từ ngày, giờ và múi giờ sinh đã được xác nhận. Inner Lens có thể cung cấp lá số Bát Tự, bối cảnh theo đại vận và năm, cùng bối cảnh so sánh giữa hai lá số để phục vụ suy ngẫm.",
      boundary:
        "Không chấm điểm mức độ tương hợp và không kết luận số phận của một mối quan hệ.",
      linkLabel: "Khám phá Bát Tự",
    },
    {
      pageKey: "ziwei",
      title: "Tử Vi",
      body: "Lập lá số Tử Vi với đầy đủ 12 cung, dữ liệu có cấu trúc và bản trình bày trực quan. Các yếu tố được tính từ thông tin sinh đã xác nhận trước khi ChatGPT diễn giải.",
      linkLabel: "Khám phá Tử Vi",
    },
    {
      pageKey: "liuyao",
      title: "Lục Hào",
      body: "Tạo một quẻ mới bằng ba đồng xu ảo cho mỗi hào, hoặc nhập một quẻ sáu hào đã có. Inner Lens trả về quẻ chính, hào động và quẻ biến trong phạm vi hiện được hỗ trợ.",
      linkLabel: "Khám phá Lục Hào",
    },
  ],
  workflowHeading: "Dữ liệu trước. Diễn giải sau.",
  workflow: [
    {
      number: "01",
      title: "Xác nhận",
      body: "ChatGPT làm rõ ngày tháng dễ nhầm, ngày giờ địa phương, múi giờ, chủ thể và các quy ước thời gian có thể ảnh hưởng tới kết quả.",
    },
    {
      number: "02",
      title: "Tính toán",
      body: "Inner Lens thực hiện phép tính qua máy chủ MCP và trả về dữ liệu có cấu trúc. Với Bát Tự và Tử Vi, cùng một bộ dữ liệu đầu vào và quy ước đã xác nhận sẽ cho cùng một kết quả tính toán.",
    },
    {
      number: "03",
      title: "Trình bày",
      body: "Kết quả có thể được hiển thị thành lá số trực quan kèm nội dung thay thế dạng văn bản, để thông tin cốt lõi không phụ thuộc vào một kiểu giao diện duy nhất.",
    },
    {
      number: "04",
      title: "Suy ngẫm",
      body: "ChatGPT giải thích kết quả bằng ngôn ngữ có điều kiện. Dữ kiện từ lá số và diễn giải truyền thống luôn được trình bày thành hai lớp riêng.",
    },
  ],
  boundariesHeading: "Inner Lens được thiết kế với giới hạn rõ ràng",
  boundaries: [
    {
      title: "Không phải khoa học dự đoán",
      body: "Bát Tự, Tử Vi và Lục Hào là các hệ thống diễn giải truyền thống. Inner Lens không tuyên bố chúng đã được khoa học xác nhận để dự đoán tính cách, tương lai hay kết quả đời sống.",
    },
    {
      title: "Không quyết định thay bạn",
      body: "Không sử dụng Inner Lens làm căn cứ duy nhất cho quyết định y tế, pháp lý, tài chính, an toàn hoặc các quyết định hệ trọng khác.",
    },
    {
      title: "Không lưu hồ sơ người dùng",
      body: "Inner Lens không tạo tài khoản người dùng và không có cơ sở dữ liệu ứng dụng để lưu hồ sơ, lá số hay lịch sử cuộc trò chuyện. Mỗi yêu cầu được dịch vụ xử lý độc lập.",
    },
  ],
  privacyStatement:
    "Inner Lens không vận hành mô hình riêng để học từ nội dung bạn gửi, không dùng dữ liệu đầu vào để huấn luyện mô hình và không dùng dữ liệu đó cho quảng cáo.",
  timeHeading: "Khi độ chính xác phụ thuộc vào thời gian",
  timeIntro:
    "Một thay đổi nhỏ về múi giờ, kinh độ, cách hiệu chỉnh giờ Mặt Trời hoặc quy ước ranh giới ngày có thể làm thay đổi một phần kết quả.",
  timeBases: [
    { code: "civil", body: "Giờ dân sự đã xác nhận theo múi giờ IANA." },
    {
      code: "local-mean-solar",
      body: "Giờ dân sự được hiệu chỉnh theo kinh độ so với kinh tuyến chuẩn.",
    },
    {
      code: "apparent-solar",
      body: "Giờ Mặt Trời trung bình địa phương có thêm hiệu chỉnh Equation of Time.",
    },
  ],
  timeBoundary:
    "Khi một quy ước có thể làm thay đổi ngày hoặc giờ địa chi, Inner Lens nêu rõ sự khác biệt trước khi diễn giải.",
  finalHeading: "Bắt đầu bằng một câu hỏi cụ thể",
  examples: [
    "Lập lá số Tử Vi cho tôi và giải thích dữ kiện trước khi diễn giải.",
    "Tạo Bát Tự và xem bối cảnh của năm 2026.",
    "So sánh hai Bát Tự để suy ngẫm về khác biệt, không chấm điểm mối quan hệ.",
    "Gieo một quẻ Lục Hào cho câu hỏi này và nói rõ giới hạn của kết quả.",
  ],
  sharingNote:
    "Chỉ chia sẻ thông tin bạn thấy phù hợp. Nếu thông tin sinh hoặc thời gian gieo quẻ chưa rõ, hãy xác nhận trước khi tính toán.",
} satisfies LandingContent;
