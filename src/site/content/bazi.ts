import { type Lang, cta, layout, list, orderedList, policyArticle, promptQuote } from "../layout.js";

const TITLE: Record<Lang, string> = { vi: "Bát Tự trên Inner Lens", en: "Bazi on Inner Lens" };
const DESCRIPTION: Record<Lang, string> = {
  vi: "Lập Bát Tự từ thông tin sinh đã xác nhận, xem context theo thời gian và so sánh cấu trúc giữa hai profile mà không chấm điểm định mệnh.",
  en: "Create a Bazi profile from confirmed birth details, explore time context, and compare two profiles without deterministic fate scoring.",
};

function bodyVi(): string {
  return policyArticle(
    TITLE.vi,
    "<strong>Một cấu trúc để quan sát, không phải bản án về tương lai</strong>",
    [
      {
        html:
          "<p>Bát Tự — thường được gọi là Four Pillars — sử dụng thông tin ngày và giờ sinh để tạo một cấu trúc gồm các trụ thời gian và các mối quan hệ truyền thống giữa chúng.</p>" +
          "<p>Inner Lens tập trung vào hai việc:</p>" +
          orderedList([
            "<strong>tính chart data nhất quán từ input và convention đã xác nhận</strong>;",
            "<strong>giữ traditional interpretation tách khỏi deterministic chart facts</strong>.",
          ]),
      },
      {
        heading: "Inner Lens cần những gì?",
        html:
          "<p>Tùy time basis bạn chọn, ChatGPT có thể cần xác nhận:</p>" +
          list([
            "ngày sinh;",
            "giờ sinh địa phương;",
            "calendar convention nếu có liên quan;",
            "giới tính nếu calculation method cần;",
            "IANA timezone;",
            "birthplace label;",
            "longitude nếu bạn chủ động chọn solar-time correction;",
            "day-boundary convention nếu thời điểm nằm gần vùng có thể làm thay đổi ngày hoặc time branch.",
          ]) +
          "<p>Không phải mọi request đều cần longitude. Với <code>civil</code> time, confirmed local time và IANA timezone thường là nền tảng chính.</p>",
      },
      {
        heading: "Ba time basis",
        html:
          "<h3>Civil time</h3><p>Dùng wall-clock time đã xác nhận trong IANA timezone tương ứng.</p>" +
          "<h3>Local mean solar time</h3><p>Điều chỉnh civil time theo longitude so với standard meridian.</p>" +
          "<h3>Apparent solar time</h3><p>Bổ sung Equation of Time lên local mean solar time.</p>" +
          "<p>Inner Lens không tự quyết định solar correction “đúng hơn” cho mọi trường phái. Nếu correction tạo ra material change, khác biệt cần được nêu ra để người dùng biết convention nào đang được dùng.</p>",
      },
      {
        heading: "Bạn có thể làm gì với Bát Tự?",
        html:
          "<h3>Lập personal profile</h3>" +
          "<p>Tạo Bazi raw profile từ birth details đã xác nhận và sử dụng structured result làm nguồn cho phần giải thích tiếp theo.</p>" +
          "<h3>Xem context theo năm và đại vận</h3>" +
          "<p>Sau khi profile đã được tính trong conversation hiện tại, Inner Lens có thể trả active-decade và annual-pillar context để ChatGPT thảo luận theo hướng reflection.</p>" +
          "<p>Đây là <strong>context truyền thống</strong>, không phải xác suất thống kê về việc một sự kiện sẽ xảy ra.</p>" +
          "<h3>So sánh hai profile</h3>" +
          "<p>Inner Lens có thể so sánh một số cấu trúc giữa hai Bazi profile đã được tính và xác nhận trong cùng conversation.</p>" +
          "<p>Mục tiêu là làm rõ các điểm để thảo luận, <strong>không tạo compatibility score và không quyết định chất lượng của một mối quan hệ</strong>.</p>",
      },
      {
        heading: "Cách đọc kết quả",
        html:
          "<p>Một response tốt nên có ba lớp:</p>" +
          "<h3>1. Chart facts</h3>" +
          "<p>Ví dụ: pillar, branch, element hoặc structural relation thực sự có trong structured result.</p>" +
          "<h3>2. Traditional interpretation</h3>" +
          "<p>Giải thích một rule hoặc một cách đọc thuộc hệ thống truyền thống và nói rõ đây là interpretation.</p>" +
          "<h3>3. Reflection</h3>" +
          "<p>Chuyển interpretation thành câu hỏi hoặc góc nhìn để người dùng cân nhắc trong thực tế.</p>" +
          "<p>Nếu một claim không có chart evidence hoặc nằm ngoài calculation scope, nó không nên được trình bày như dữ kiện.</p>",
      },
      {
        heading: "Những gì Inner Lens không làm",
        html: list([
          "Không dự đoán chắc chắn bạn sẽ giàu, nghèo, kết hôn, ly hôn hoặc gặp một sự kiện cụ thể.",
          "Không dùng Bát Tự để đưa ra quyết định đầu tư, chẩn đoán sức khỏe hoặc quyết định pháp lý.",
          "Không xếp hạng con người bằng chart.",
          "Không tạo compatibility/fate score.",
          "Không dùng một profile từ conversation khác ở phía server.",
          "Không coi traditional interpretation là kết luận khoa học.",
        ]),
      },
      {
        heading: "Prompt gợi ý",
        html:
          promptQuote(
            "Lập Bát Tự cho tôi. Trước tiên hãy xác nhận toàn bộ ngày, giờ, múi giờ và convention cần thiết; sau đó trình bày chart facts trước khi diễn giải.",
          ) +
          promptQuote(
            "Dùng Bát Tự vừa lập để xem context của năm 2026. Phân biệt rõ dữ liệu từ tool và traditional interpretation.",
          ) +
          promptQuote(
            "So sánh hai Bát Tự này để tìm các điểm đáng suy ngẫm. Không chấm điểm độ hợp và không kết luận tương lai của mối quan hệ.",
          ) +
          `<p>${cta("Mở Inner Lens trong ChatGPT", "https://chatgpt.com/")}</p>`,
      },
    ],
  );
}

function bodyEn(): string {
  return policyArticle(
    TITLE.en,
    "<strong>A structure to observe, not a verdict on the future</strong>",
    [
      {
        html:
          "<p>Bazi — often called the Four Pillars — uses birth date and time information to construct a traditional time-based chart and relationships among its components.</p>" +
          "<p>Inner Lens focuses on two things:</p>" +
          orderedList([
            "<strong>calculating chart data consistently from confirmed inputs and conventions</strong>;",
            "<strong>keeping traditional interpretation separate from deterministic chart facts</strong>.",
          ]),
      },
      {
        heading: "What does Inner Lens need?",
        html:
          "<p>Depending on the time basis you choose, ChatGPT may need to confirm:</p>" +
          list([
            "birth date;",
            "local birth time;",
            "calendar convention when relevant;",
            "gender when required by the calculation method;",
            "IANA timezone;",
            "birthplace label;",
            "longitude if you explicitly choose solar-time correction;",
            "day-boundary convention when the time is close to a boundary that could change the date or time branch.",
          ]) +
          "<p>Not every request needs longitude. With <code>civil</code> time, confirmed local time and an IANA timezone are normally the primary inputs.</p>",
      },
      {
        heading: "Three time bases",
        html:
          "<h3>Civil time</h3><p>Uses the confirmed wall-clock time under the relevant IANA timezone.</p>" +
          "<h3>Local mean solar time</h3><p>Adjusts civil time for longitude relative to the standard meridian.</p>" +
          "<h3>Apparent solar time</h3><p>Adds the Equation of Time to local mean solar time.</p>" +
          "<p>Inner Lens does not assume that one solar correction is universally “more correct” across all traditions. If a correction creates a material chart change, that difference should be disclosed so the user knows which convention is being used.</p>",
      },
      {
        heading: "What can you do with Bazi?",
        html:
          "<h3>Create a personal profile</h3>" +
          "<p>Generate a Bazi raw profile from confirmed birth details and use the structured result as the source for later explanation.</p>" +
          "<h3>Explore annual and decade context</h3>" +
          "<p>After a profile has been calculated in the current conversation, Inner Lens can return active-decade and annual-pillar context for reflective discussion.</p>" +
          "<p>This is <strong>traditional context</strong>, not a statistical probability that an event will occur.</p>" +
          "<h3>Compare two profiles</h3>" +
          "<p>Inner Lens can compare selected structures between two Bazi profiles that were both calculated and confirmed in the same conversation.</p>" +
          "<p>The goal is to surface points for discussion, <strong>not to generate a compatibility score or determine the quality of a relationship</strong>.</p>",
      },
      {
        heading: "How to read the result",
        html:
          "<p>A strong response should have three layers:</p>" +
          "<h3>1. Chart facts</h3>" +
          "<p>For example, a pillar, branch, element, or structural relationship that actually appears in the structured result.</p>" +
          "<h3>2. Traditional interpretation</h3>" +
          "<p>An explanation of a traditional rule or reading, clearly labeled as interpretation.</p>" +
          "<h3>3. Reflection</h3>" +
          "<p>A question or perspective the user can consider in real life.</p>" +
          "<p>If a claim is not supported by chart evidence or lies outside the calculation scope, it should not be presented as a fact.</p>",
      },
      {
        heading: "What Inner Lens does not do",
        html: list([
          "It does not guarantee that you will become rich, poor, marry, divorce, or experience a specific event.",
          "It does not use Bazi to make investment decisions, diagnose health conditions, or give legal direction.",
          "It does not rank people by chart.",
          "It does not create a compatibility or fate score.",
          "It does not use a server-side profile from another conversation.",
          "It does not present traditional interpretation as scientific conclusion.",
        ]),
      },
      {
        heading: "Suggested prompts",
        html:
          promptQuote(
            "Create my Bazi profile. First confirm the complete date, time, timezone, and any relevant convention; then show chart facts before interpretation.",
          ) +
          promptQuote(
            "Use the Bazi profile we just created to explore the context for 2026. Keep tool data and traditional interpretation clearly separated.",
          ) +
          promptQuote(
            "Compare these two Bazi profiles for points worth reflecting on. Do not rate compatibility or determine the future of the relationship.",
          ) +
          `<p>${cta("Open Inner Lens in ChatGPT", "https://chatgpt.com/")}</p>`,
      },
    ],
  );
}

export function renderBaziPage(lang: Lang): string {
  const body = lang === "vi" ? bodyVi() : bodyEn();
  return layout(lang, "/bazi", TITLE[lang], DESCRIPTION[lang], body);
}
