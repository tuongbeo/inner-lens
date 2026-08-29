import { type Lang, layout, list, orderedList, policyArticle } from "../layout.js";

const TITLE: Record<Lang, string> = { vi: "Về Inner Lens", en: "About Inner Lens" };
const DESCRIPTION: Record<Lang, string> = {
  vi: "Vì sao Inner Lens tách calculation khỏi interpretation và đặt giới hạn rõ ràng cho các hệ thống Bát Tự, Tử Vi và Lục Hào.",
  en: "Why Inner Lens separates calculation from interpretation and sets clear boundaries around Bazi, Ziwei, and Liuyao.",
};

function bodyVi(): string {
  return policyArticle(
    TITLE.vi,
    '<strong>Một công cụ để suy ngẫm, không phải một cỗ máy tiên đoán</strong><br>Inner Lens được xây dựng để giải quyết một vấn đề rất cụ thể: khi các hệ thống truyền thống như <strong>Bát Tự, Tử Vi và Lục Hào</strong> được đưa vào một cuộc trò chuyện với AI, calculation, assumption và interpretation rất dễ bị trộn lẫn.' +
      "<p>Inner Lens tách chúng thành các lớp rõ ràng:</p>" +
      orderedList([
        "Thông tin do người dùng xác nhận",
        "Dữ liệu được calculation engine tạo ra",
        "Traditional interpretation do ChatGPT diễn giải",
        "Reflection/action do người dùng tự cân nhắc",
      ]) +
      "<p>Mục tiêu không phải làm cho một hệ thống truyền thống trở thành “khoa học”, mà là làm cho quá trình sử dụng nó <strong>minh bạch hơn, nhất quán hơn và ít tạo cảm giác chắc chắn giả hơn</strong>.</p>",
    [
      {
        heading: "Nguyên tắc thiết kế",
        html:
          "<h3>Calculation không nên được model tự đoán</h3>" +
          "<p>Những dữ kiện có thể được tính từ calendar, timezone, time convention hoặc chart rules nên đến từ calculation tool thay vì để language model tự dựng lại.</p>" +
          "<h3>Interpretation phải chỉ ra nó là interpretation</h3>" +
          "<p>Một traditional rule hoặc cách đọc chart không nên được trình bày giống như một sự thật khoa học hay một kết quả đã được kiểm chứng thực nghiệm.</p>" +
          "<h3>Ambiguity phải được xử lý trước tool call</h3>" +
          "<p><code>01/02/1991</code> có thể được hiểu theo nhiều date format. <code>23:30</code> có thể nằm ở một vùng nhạy cảm với day-boundary convention. Một birthplace không nên tự động bị chuyển thành longitude nếu người dùng chưa xác nhận.</p>" +
          "<p>Inner Lens ưu tiên hỏi và xác nhận trước khi calculation.</p>" +
          "<h3>Context phải có ranh giới</h3>" +
          "<p>Inner Lens được thiết kế để sử dụng <strong>thông tin và kết quả Inner Lens trong conversation hiện tại</strong> cho mỗi reading. Dịch vụ không có user profile database và không dựa vào saved profile ở phía server.</p>",
      },
      {
        heading: "Inner Lens hoạt động ở đâu?",
        html:
          "<p>Inner Lens là một dịch vụ độc lập kết nối với compatible host qua <strong>Model Context Protocol (MCP)</strong>.</p>" +
          "<p>Trong ChatGPT, host có thể:</p>" +
          list(["làm rõ và xác nhận input", "gọi Inner Lens tool", "nhận structured result", "hiển thị chart", "diễn giải result theo conversation"]) +
          "<p>Inner Lens không phải là OpenAI hoặc ChatGPT và không tuyên bố được OpenAI tạo ra, vận hành, tài trợ hoặc chứng nhận.</p>",
      },
      {
        heading: "Capability hiện tại",
        html:
          "<h3>Bát Tự</h3>" +
          list([
            "Personal Bazi profile",
            "Civil / local mean solar / apparent solar time basis",
            "Day-boundary sensitivity",
            "Active decade and annual context",
            "Two-profile structural comparison context",
            "Visual chart presentation",
          ]) +
          "<h3>Tử Vi</h3>" +
          list(["Personal Ziwei profile", "Complete 12-palace chart", "Structured chart data", "Accessible visual/text presentation", "Time and boundary confirmation flow"]) +
          "<h3>Lục Hào</h3>" +
          list([
            "New three-coin virtual cast",
            "Existing six-line cast input",
            "Primary hexagram",
            "Changing lines",
            "Changed hexagram",
            "Casting-time normalization audit when provided",
          ]) +
          "<p>Capability hiện tại <strong>không nên bị mô tả rộng hơn implementation thực tế</strong>. Các calendrical Liuyao feature như Na Jia, Six Relations, Six Spirits, month/day strength hoặc void branches không được xem là đã có nếu calculation engine chưa cung cấp chúng.</p>",
      },
      {
        heading: "Không có “fate score”",
        html:
          "<p>Inner Lens không tạo một con số để nói:</p>" +
          list([
            "một người “tốt” hay “xấu”",
            "hai người “hợp bao nhiêu phần trăm”",
            "một năm chắc chắn tốt hay xấu",
            "một sự kiện chắc chắn sẽ xảy ra",
            "một quyết định có nên được thực hiện chỉ vì chart",
          ]) +
          "<p>Một hệ thống reflection hữu ích hơn khi nó giữ được <strong>context, uncertainty và quyền quyết định của người dùng</strong>.</p>",
      },
      {
        heading: "Một sản phẩm stateless",
        html:
          "<p>Inner Lens không yêu cầu account riêng và không có application database lưu:</p>" +
          list(["birth profile", "chart history", "casting history", "conversation history", "user analytics profile"]) +
          "<p>Dữ liệu cần thiết được xử lý để trả kết quả cho request hiện tại. Infrastructure provider có thể xử lý technical metadata cần thiết để vận hành và bảo vệ dịch vụ; xem Privacy Policy để biết chi tiết.</p>",
      },
      {
        heading: "Tuyên bố phạm vi",
        html:
          "<p>Inner Lens không phải:</p>" +
          list([
            "scientific personality assessment",
            "mental-health assessment",
            "diagnostic tool",
            "medical, legal or financial adviser",
            "employment, credit, insurance, housing or education decision system",
            "emergency service",
            "guaranteed forecasting service",
          ]) +
          "<p>Nó là một <strong>structured reflection tool</strong> cho những người muốn tiếp cận các hệ thống truyền thống với cách trình bày rõ ràng hơn về dữ kiện, diễn giải và giới hạn.</p>",
      },
    ],
  );
}

function bodyEn(): string {
  return policyArticle(
    TITLE.en,
    "<strong>A tool for reflection, not a prediction machine</strong><br>Inner Lens was built around a specific problem: when traditional systems such as <strong>Bazi, Ziwei, and Liuyao</strong> are brought into an AI conversation, calculation, assumptions, and interpretation can easily become mixed together." +
      "<p>Inner Lens separates them into distinct layers:</p>" +
      orderedList([
        "Details confirmed by the user",
        "Data produced by the calculation engine",
        "Traditional interpretation explained by ChatGPT",
        "Reflection or action considered by the user",
      ]) +
      "<p>The goal is not to turn a traditional system into “science.” The goal is to make the experience <strong>more transparent, more consistent, and less likely to create false certainty</strong>.</p>",
    [
      {
        heading: "Design principles",
        html:
          "<h3>The model should not improvise calculations</h3>" +
          "<p>Facts that can be derived from calendar rules, timezone handling, time conventions, or chart logic should come from a calculation tool rather than being reconstructed by a language model.</p>" +
          "<h3>Interpretation should identify itself as interpretation</h3>" +
          "<p>A traditional rule or chart reading should not be presented as though it were a scientific fact or an empirically validated conclusion.</p>" +
          "<h3>Ambiguity should be resolved before a tool call</h3>" +
          "<p><code>01/02/1991</code> can be interpreted under different date formats. <code>23:30</code> may sit near a day-boundary convention. A birthplace should not silently become a longitude without confirmation.</p>" +
          "<p>Inner Lens is designed to clarify and confirm before calculating.</p>" +
          "<h3>Context needs boundaries</h3>" +
          "<p>Inner Lens is designed to use <strong>details and Inner Lens results from the current conversation</strong> for each reading. The service has no user-profile database and does not rely on a stored server-side profile.</p>",
      },
      {
        heading: "Where does Inner Lens run?",
        html:
          "<p>Inner Lens is an independent service that connects to a compatible host through the <strong>Model Context Protocol (MCP)</strong>.</p>" +
          "<p>Inside ChatGPT, the host can:</p>" +
          list(["clarify and confirm inputs", "call an Inner Lens tool", "receive a structured result", "display a chart", "interpret the result in the conversation"]) +
          "<p>Inner Lens is not OpenAI or ChatGPT and does not claim to be created, operated, sponsored, certified, or endorsed by OpenAI.</p>",
      },
      {
        heading: "Current capabilities",
        html:
          "<h3>Bazi</h3>" +
          list([
            "Personal Bazi profile",
            "Civil / local mean solar / apparent solar time basis",
            "Day-boundary sensitivity",
            "Active-decade and annual context",
            "Two-profile structural comparison context",
            "Visual chart presentation",
          ]) +
          "<h3>Ziwei</h3>" +
          list(["Personal Ziwei profile", "Complete 12-palace chart", "Structured chart data", "Accessible visual/text presentation", "Time and boundary confirmation flow"]) +
          "<h3>Liuyao</h3>" +
          list([
            "New three-coin virtual cast",
            "Existing six-line cast input",
            "Primary hexagram",
            "Changing lines",
            "Changed hexagram",
            "Casting-time normalization audit when provided",
          ]) +
          "<p>Current capability <strong>should not be described more broadly than the implementation</strong>. Calendrical Liuyao features such as Na Jia, Six Relations, Six Spirits, month/day strength, or void branches should not be represented as available unless the calculation engine actually supplies them.</p>",
      },
      {
        heading: "No “fate score”",
        html:
          "<p>Inner Lens does not generate a number that says:</p>" +
          list([
            "a person is objectively “good” or “bad”",
            "two people are “X% compatible”",
            "a year will certainly be good or bad",
            "an event will certainly happen",
            "a decision should be made solely because of a chart",
          ]) +
          "<p>A reflection system is more useful when it preserves <strong>context, uncertainty, and user agency</strong>.</p>",
      },
      {
        heading: "A stateless product",
        html:
          "<p>Inner Lens does not require a separate account and has no application database storing:</p>" +
          list(["birth profiles", "chart history", "casting history", "conversation history", "user analytics profiles"]) +
          "<p>Required data is processed to return the result for the current request. Infrastructure providers may process technical metadata necessary to operate and protect the service; see the Privacy Policy for details.</p>",
      },
      {
        heading: "Scope statement",
        html:
          "<p>Inner Lens is not a:</p>" +
          list([
            "scientific personality assessment",
            "mental-health assessment",
            "diagnostic tool",
            "medical, legal, or financial adviser",
            "employment, credit, insurance, housing, or education decision system",
            "emergency service",
            "guaranteed forecasting service",
          ]) +
          "<p>It is a <strong>structured reflection tool</strong> for people who want to engage with traditional systems while keeping chart facts, interpretation, and limitations explicit.</p>",
      },
    ],
  );
}

export function renderAboutPage(lang: Lang): string {
  const body = lang === "vi" ? bodyVi() : bodyEn();
  return layout(lang, "/about", TITLE[lang], DESCRIPTION[lang], body);
}
