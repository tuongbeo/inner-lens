import { type Lang, layout, list, orderedList, policyArticle, promptQuote } from "../layout.js";

const TITLE: Record<Lang, string> = { vi: "Inner Lens hoạt động như thế nào", en: "How Inner Lens works" };
const DESCRIPTION: Record<Lang, string> = {
  vi: "Từ việc xác nhận input đến MCP calculation, structured result, chart presentation và conditional interpretation.",
  en: "From input confirmation to MCP calculation, structured results, chart presentation, and conditional interpretation.",
};

function bodyVi(): string {
  return policyArticle(
    TITLE.vi,
    undefined,
    [
      {
        heading: "Một conversation, nhiều lớp trách nhiệm",
        html:
          "<p>Inner Lens không cố gắng làm tất cả mọi việc trong một component.</p>" +
          "<p>Luồng cơ bản:</p>" +
          "<pre>Bạn\n↓\nChatGPT làm rõ và xác nhận\n↓\nInner Lens MCP tool\n↓\nInput validation\n↓\nTime normalization + calculation\n↓\nStructured result\n↓\nChart / text presentation\n↓\nChatGPT diễn giải có điều kiện\n↓\nBạn tự cân nhắc</pre>",
      },
      {
        heading: "1. Bạn bắt đầu bằng một mục tiêu",
        html:
          "<p>Ví dụ:</p>" +
          list([
            "lập Bát Tự;",
            "lập Tử Vi;",
            "xem context một năm;",
            "so sánh hai Bát Tự;",
            "gieo một quẻ Lục Hào;",
            "tính một quẻ sáu hào đã có.",
          ]) +
          "<p>Câu hỏi càng cụ thể thì conversation càng dễ giữ đúng scope.</p>",
      },
      {
        heading: "2. ChatGPT làm rõ ambiguity",
        html:
          "<p>Một tool call không nên xảy ra chỉ vì “có vẻ đủ dữ liệu”.</p>" +
          "<p>Các điểm có thể cần xác nhận:</p>" +
          list([
            "date format;",
            "local date/time;",
            "timezone;",
            "subject;",
            "gender nếu calculation yêu cầu;",
            "time basis;",
            "longitude cho solar-time mode;",
            "day-boundary convention;",
            "thứ tự sáu hào Lục Hào;",
            "một câu hỏi Lục Hào cụ thể.",
          ]),
      },
      {
        heading: "3. Inner Lens nhận input qua MCP",
        html:
          "<p>Inner Lens là một remote MCP service. Tool input được validate trước khi calculation.</p>" +
          "<p>Service hiện không cần:</p>" +
          list([
            "Inner Lens user account;",
            "password;",
            "payment card;",
            "một OpenAI API key của người dùng;",
            "một database profile của người dùng.",
          ]),
      },
      {
        heading: "4. Time normalization được xử lý riêng",
        html:
          "<p>Đối với chart phụ thuộc thời gian, Inner Lens tách time normalization khỏi language model.</p>" +
          "<p>Hệ thống có thể:</p>" +
          list([
            "resolve IANA timezone semantics;",
            "xử lý DST theo timezone data;",
            "dùng civil time;",
            "điều chỉnh local mean solar time theo longitude;",
            "bổ sung Equation of Time cho apparent solar time;",
            "ghi nhận boundary sensitivity.",
          ]) +
          "<p>Nếu convention thay đổi một field quan trọng, sự thay đổi đó cần được công bố thay vì âm thầm thay chart.</p>",
      },
      {
        heading: "5. Calculation trả structured result",
        html:
          "<p>Structured result là nguồn cho:</p>" +
          list(["chart facts;", "chart rendering;", "follow-up context tools;", "interpretation trong conversation."]) +
          "<p>Language model không nên reconstruct raw chart từ trí nhớ hoặc từ một conversation khác.</p>",
      },
      {
        heading: "6. Chart được trình bày độc lập với reasoning",
        html:
          "<p>Inner Lens hỗ trợ visual chart presentation và text alternative.</p>" +
          "<p>Điều này tạo hai lợi ích:</p>" +
          orderedList([
            "người dùng có thể kiểm tra cấu trúc chart trước phần prose;",
            "accessibility hoặc UI limitation không làm mất thông tin cốt lõi.",
          ]),
      },
      {
        heading: "7. ChatGPT diễn giải",
        html:
          "<p>Inner Lens không vận hành một LLM riêng để viết prediction.</p>" +
          "<p>Host model sử dụng structured result để tạo phần giải thích. Một response đúng nguyên tắc phải phân biệt:</p>" +
          "<p><strong>Tool evidence</strong><br>với<br><strong>Traditional interpretation</strong></p>" +
          "<p>và giữ cách diễn đạt conditional.</p>",
      },
      {
        heading: "8. Follow-up dùng result trong conversation hiện tại",
        html:
          "<p>Một Bazi raw profile vừa tạo có thể được chuyển tiếp cho:</p>" +
          list(["life-cycle context;", "annual context;", "compatibility structure."]) +
          "<p>Cách này giảm nhu cầu “đoán lại” chart.</p>" +
          "<p>Inner Lens server không lưu profile để lấy lại ở conversation sau.</p>",
      },
      {
        heading: "Host memory và server statelessness là hai việc khác nhau",
        html:
          "<p>Inner Lens không có server-side profile database.</p>" +
          "<p>Tuy nhiên, MCP server không thể tự thay đổi account-level Memory hoặc context behavior của ChatGPT. Nếu bạn cần isolation ở host level, hãy sử dụng các control do ChatGPT cung cấp, ví dụ Temporary Chat hoặc Memory settings phù hợp.</p>",
      },
      {
        heading: "Nguyên tắc cuối cùng",
        html: promptQuote(
          "<strong>Inner Lens chịu trách nhiệm cho structured calculation trong capability của nó. ChatGPT chịu trách nhiệm trình bày và diễn giải. Người dùng giữ quyền quyết định.</strong>",
        ),
      },
    ],
  );
}

function bodyEn(): string {
  return policyArticle(
    TITLE.en,
    undefined,
    [
      {
        heading: "One conversation, multiple layers of responsibility",
        html:
          "<p>Inner Lens does not try to do everything inside one component.</p>" +
          "<p>The basic flow is:</p>" +
          "<pre>You\n↓\nChatGPT clarifies and confirms\n↓\nInner Lens MCP tool\n↓\nInput validation\n↓\nTime normalization + calculation\n↓\nStructured result\n↓\nChart / text presentation\n↓\nChatGPT gives a conditional interpretation\n↓\nYou decide what it means for you</pre>",
      },
      {
        heading: "1. Start with a goal",
        html:
          "<p>For example:</p>" +
          list([
            "create a Bazi profile;",
            "create a Ziwei chart;",
            "explore annual context;",
            "compare two Bazi profiles;",
            "create a Liuyao cast;",
            "calculate an existing six-line cast.",
          ]) +
          "<p>A more concrete question makes it easier to keep the conversation within scope.</p>",
      },
      {
        heading: "2. ChatGPT resolves ambiguity",
        html:
          "<p>A tool call should not happen merely because the input “looks complete.”</p>" +
          "<p>Details that may require confirmation include:</p>" +
          list([
            "date format;",
            "local date/time;",
            "timezone;",
            "subject;",
            "gender when required by the calculation;",
            "time basis;",
            "longitude for solar-time modes;",
            "day-boundary convention;",
            "Liuyao line order;",
            "one concrete Liuyao question.",
          ]),
      },
      {
        heading: "3. Inner Lens receives input through MCP",
        html:
          "<p>Inner Lens is a remote MCP service. Tool inputs are validated before calculation.</p>" +
          "<p>The service currently does not require:</p>" +
          list([
            "an Inner Lens user account;",
            "a password;",
            "payment-card details;",
            "a user's OpenAI API key;",
            "a stored user-profile database.",
          ]),
      },
      {
        heading: "4. Time normalization is handled separately",
        html:
          "<p>For time-sensitive charts, Inner Lens keeps time normalization out of the language model.</p>" +
          "<p>The system can:</p>" +
          list([
            "resolve IANA timezone semantics;",
            "account for DST through timezone data;",
            "use civil time;",
            "adjust local mean solar time for longitude;",
            "add the Equation of Time for apparent solar time;",
            "record boundary sensitivity.",
          ]) +
          "<p>If a convention changes a material field, that change should be disclosed instead of silently changing the chart.</p>",
      },
      {
        heading: "5. Calculation returns a structured result",
        html:
          "<p>The structured result becomes the source for:</p>" +
          list(["chart facts;", "chart rendering;", "follow-up context tools;", "interpretation inside the conversation."]) +
          "<p>The language model should not reconstruct a raw chart from memory or from another conversation.</p>",
      },
      {
        heading: "6. Chart presentation is separate from reasoning",
        html:
          "<p>Inner Lens supports visual chart presentation and a text alternative.</p>" +
          "<p>This provides two benefits:</p>" +
          orderedList([
            "users can inspect chart structure before prose interpretation;",
            "accessibility or UI limitations do not remove the core information.",
          ]),
      },
      {
        heading: "7. ChatGPT interprets",
        html:
          "<p>Inner Lens does not operate a separate LLM to write predictions.</p>" +
          "<p>The host model uses the structured result to explain the chart. A response that follows the product principles should distinguish:</p>" +
          "<p><strong>Tool evidence</strong><br>from<br><strong>Traditional interpretation</strong></p>" +
          "<p>and keep interpretive language conditional.</p>",
      },
      {
        heading: "8. Follow-ups reuse the current conversation result",
        html:
          "<p>A Bazi raw profile created in the current conversation can be passed to:</p>" +
          list(["life-cycle context;", "annual context;", "compatibility structure."]) +
          "<p>This reduces the need to “guess the chart again.”</p>" +
          "<p>The Inner Lens server does not save that profile for retrieval in a later conversation.</p>",
      },
      {
        heading: "Host memory and server statelessness are different things",
        html:
          "<p>Inner Lens has no server-side profile database.</p>" +
          "<p>However, an MCP server cannot change account-level Memory or context behavior in ChatGPT. If you need host-level isolation, use the controls available in ChatGPT, such as Temporary Chat or appropriate Memory settings.</p>",
      },
      {
        heading: "The core principle",
        html: promptQuote(
          "<strong>Inner Lens is responsible for structured calculation within its supported capability. ChatGPT is responsible for presentation and interpretation. You keep the decision.</strong>",
        ),
      },
    ],
  );
}

export function renderHowItWorksPage(lang: Lang): string {
  const body = lang === "vi" ? bodyVi() : bodyEn();
  return layout(lang, "/how-it-works", TITLE[lang], DESCRIPTION[lang], body);
}
