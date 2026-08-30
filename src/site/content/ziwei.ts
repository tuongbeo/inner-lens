import { type Lang, cta, layout, list, policyArticle, promptQuote } from "../layout.js";

const TITLE: Record<Lang, string> = { vi: "Tử Vi trên Inner Lens", en: "Ziwei on Inner Lens" };
const DESCRIPTION: Record<Lang, string> = {
  vi: "Lập lá số Tử Vi 12 cung từ thông tin sinh đã xác nhận, với structured chart data, visual chart và cách diễn giải có điều kiện.",
  en: "Create a complete twelve-palace Ziwei chart from confirmed birth details, with structured data, visual presentation, and conditional interpretation.",
};

function bodyVi(): string {
  return policyArticle(
    TITLE.vi,
    "<strong>Lá số trước. Diễn giải sau.</strong>",
    [
      {
        html:
          "<p>Tử Vi là một hệ thống chart truyền thống có cấu trúc phong phú. Khi language model tự dựng chart bằng prose, một lỗi nhỏ ở input hoặc calculation có thể kéo theo nhiều kết luận sai.</p>" +
          "<p>Inner Lens vì vậy ưu tiên:</p>" +
          "<p><strong>confirmed input → deterministic chart data → 12-cung presentation → conditional interpretation</strong></p>",
      },
      {
        heading: "Trước khi lập lá số",
        html:
          "<p>ChatGPT được thiết kế để xác nhận các chi tiết có thể ảnh hưởng đến chart, bao gồm:</p>" +
          list([
            "chủ thể đang được xem;",
            "ngày sinh và date format;",
            "giờ sinh địa phương;",
            "IANA timezone;",
            "giới tính nếu calculation method cần;",
            "birthplace/context cần thiết;",
            "time basis;",
            "day-boundary convention khi nằm gần vùng nhạy cảm.",
          ]) +
          "<p>Nếu một correction làm thay đổi ngày hoặc time branch, khác biệt cần được nêu trước khi chuyển sang interpretation.</p>",
      },
      {
        heading: "Lá số 12 cung",
        html:
          "<p>Inner Lens có thể tạo structured Ziwei profile và trình bày <strong>đủ 12 cung</strong>.</p>" +
          "<p>Visual chart chỉ là một presentation layer. Structured result mới là nguồn dữ liệu cho các chart facts.</p>" +
          "<p>Nếu một surface không render được visual component, hệ thống nên sử dụng text alternative thay vì bỏ qua nội dung chart.</p>",
      },
      {
        heading: "Một reading nên được trình bày thế nào?",
        html:
          "<h3>Bước 1 — Chart overview</h3>" +
          "<p>Cho người dùng thấy cấu trúc tổng thể của lá số trước.</p>" +
          "<h3>Bước 2 — Deterministic facts</h3>" +
          "<p>Nêu các dữ kiện có trực tiếp trong result, không “nhớ lại” hoặc reconstruct từ conversation khác.</p>" +
          "<h3>Bước 3 — Traditional interpretation</h3>" +
          "<p>Giải thích các cung hoặc pattern người dùng quan tâm, dùng ngôn ngữ như:</p>" +
          list(["“Theo cách đọc truyền thống…”", "“Một cách diễn giải có thể là…”", "“Trong framework này…”"]) +
          "<p>thay vì:</p>" +
          list(["“Chắc chắn bạn sẽ…”", "“Số bạn bắt buộc…”", "“Điều này chứng minh rằng…”"]) +
          "<h3>Bước 4 — Reflection</h3>" +
          "<p>Kết thúc bằng các điểm để suy ngẫm hoặc hành động trong đời sống thực, có liên hệ với evidence đã nêu.</p>",
      },
      {
        heading: "Những chủ đề thường được hỏi",
        html:
          "<p>Người dùng có thể muốn suy ngẫm về:</p>" +
          list([
            "bản thân và cách phản ứng;",
            "công việc và cách lựa chọn môi trường;",
            "tài chính ở mức reflection, không phải investment advice;",
            "quan hệ;",
            "nhịp thay đổi theo giai đoạn;",
            "các cung cụ thể trong chart.",
          ]) +
          "<p>Một chart không nên được dùng để kết luận sức khỏe, khả năng sinh sản, tuổi thọ hoặc rủi ro cá nhân như một medical fact.</p>",
      },
      {
        heading: "Những gì Inner Lens không làm",
        html: list([
          "Không tuyên bố Tử Vi là scientific assessment.",
          "Không dự đoán chắc chắn tương lai.",
          "Không chẩn đoán bệnh hoặc mental-health condition.",
          "Không quyết định nghề nghiệp, đầu tư, tín dụng hoặc vấn đề pháp lý thay người dùng.",
          "Không sử dụng chart của người khác nếu người dùng không có quyền cung cấp thông tin đó.",
          "Không dùng memory ngoài current conversation ở phía MCP service.",
        ]),
      },
      {
        heading: "Prompt gợi ý",
        html:
          promptQuote(
            "Lập lá số Tử Vi cho tôi. Hãy làm rõ date format và xác nhận đầy đủ thông tin trước khi gọi tool. Sau khi lập xong, hiển thị chart trước rồi mới diễn giải.",
          ) +
          promptQuote("Chỉ trả chart và dữ liệu có cấu trúc, không diễn giải.") +
          promptQuote(
            "Từ lá số này, phân tích các điểm liên quan đến công việc theo framework truyền thống, nhưng không dự đoán chắc chắn hay quyết định thay tôi.",
          ) +
          `<p>${cta("Mở Inner Lens trong ChatGPT", "https://chatgpt.com/")}</p>`,
      },
    ],
  );
}

function bodyEn(): string {
  return policyArticle(
    TITLE.en,
    "<strong>Chart first. Interpretation second.</strong>",
    [
      {
        html:
          "<p>Ziwei is a traditional chart system with a rich structure. When a language model reconstructs the chart directly in prose, a small input or calculation error can propagate into many incorrect conclusions.</p>" +
          "<p>Inner Lens therefore prioritizes:</p>" +
          "<p><strong>confirmed input → deterministic chart data → twelve-palace presentation → conditional interpretation</strong></p>",
      },
      {
        heading: "Before the chart is calculated",
        html:
          "<p>ChatGPT is designed to confirm details that can affect the chart, including:</p>" +
          list([
            "the subject being read;",
            "birth date and date format;",
            "local birth time;",
            "IANA timezone;",
            "gender when required by the calculation method;",
            "relevant birthplace/context;",
            "time basis;",
            "day-boundary convention near sensitive boundaries.",
          ]) +
          "<p>If a correction changes the date or time branch, that difference should be disclosed before interpretation.</p>",
      },
      {
        heading: "The twelve-palace chart",
        html:
          "<p>Inner Lens can produce a structured Ziwei profile and present a <strong>complete twelve-palace chart</strong>.</p>" +
          "<p>The visual chart is a presentation layer. The structured result remains the source for chart facts.</p>" +
          "<p>If a surface cannot render the visual component, the system should use a text alternative rather than silently omitting the chart.</p>",
      },
      {
        heading: "How should a reading be presented?",
        html:
          "<h3>Step 1 — Chart overview</h3>" +
          "<p>Let the user see the overall structure before interpretation.</p>" +
          "<h3>Step 2 — Deterministic facts</h3>" +
          "<p>State facts that are directly present in the result. Do not reconstruct them from memory or another conversation.</p>" +
          "<h3>Step 3 — Traditional interpretation</h3>" +
          "<p>Explain the palaces or patterns relevant to the user, with language such as:</p>" +
          list(["“In a traditional reading…”", "“One possible interpretation is…”", "“Within this framework…”"]) +
          "<p>rather than:</p>" +
          list(["“You will definitely…”", "“Your fate requires…”", "“This proves that…”"]) +
          "<h3>Step 4 — Reflection</h3>" +
          "<p>End with grounded points for reflection or real-world action tied to the evidence already discussed.</p>",
      },
      {
        heading: "Common areas of reflection",
        html:
          "<p>Users may want to explore:</p>" +
          list([
            "self-understanding and response patterns;",
            "work and preferred environments;",
            "finances as reflection, not investment advice;",
            "relationships;",
            "changing themes across periods;",
            "specific palaces in the chart.",
          ]) +
          "<p>A chart should not be used to establish health status, fertility, life expectancy, or personal risk as a medical fact.</p>",
      },
      {
        heading: "What Inner Lens does not do",
        html: list([
          "It does not claim that Ziwei is a scientific assessment.",
          "It does not guarantee future outcomes.",
          "It does not diagnose medical or mental-health conditions.",
          "It does not make career, investment, credit, or legal decisions for the user.",
          "It should not use another person's chart details unless the user has the right to provide them.",
          "The MCP service does not rely on memory outside the current conversation.",
        ]),
      },
      {
        heading: "Suggested prompts",
        html:
          promptQuote(
            "Create my Ziwei chart. Clarify the date format and confirm all required details before calling the tool. Show the chart before interpreting it.",
          ) +
          promptQuote("Return only the chart and structured data, with no interpretation.") +
          promptQuote(
            "From this chart, explore themes related to work using the traditional framework, but do not guarantee outcomes or make decisions for me.",
          ) +
          `<p>${cta("Open Inner Lens in ChatGPT", "https://chatgpt.com/")}</p>`,
      },
    ],
  );
}

export function renderZiweiPage(lang: Lang): string {
  const body = lang === "vi" ? bodyVi() : bodyEn();
  return layout(lang, "/ziwei", TITLE[lang], DESCRIPTION[lang], body);
}
