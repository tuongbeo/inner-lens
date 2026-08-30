import { type Lang, layout, list, policyArticle, promptQuote } from "../layout.js";

const TITLE: Record<Lang, string> = { vi: "Methodology & Safety", en: "Methodology & Safety" };
const DESCRIPTION: Record<Lang, string> = {
  vi: "Cách Inner Lens xử lý calculation, time normalization, evidence boundary, interpretation và các giới hạn an toàn.",
  en: "How Inner Lens handles calculation, time normalization, evidence boundaries, interpretation, and safety limitations.",
};

function bodyVi(): string {
  return policyArticle(
    TITLE.vi,
    "Inner Lens không cố chứng minh Bát Tự, Tử Vi hoặc Lục Hào là scientific forecasting methods. Methodology của Inner Lens tập trung vào một câu hỏi khác:",
    [
      {
        html: promptQuote(
          "Khi người dùng lựa chọn sử dụng một traditional framework để suy ngẫm, làm thế nào để calculation, assumptions, evidence và interpretation được trình bày rõ ràng nhất có thể?",
        ),
      },
      {
        heading: "1. Deterministic calculation",
        html:
          "<p>Khi capability hỗ trợ, cùng một:</p>" +
          list(["input;", "timezone;", "time basis;", "day-boundary convention;", "calculation version"]) +
          "<p>nên tạo cùng một chart result.</p>" +
          "<p>Language model không phải nguồn sự thật cho chart calculation.</p>",
      },
      {
        heading: "2. Input confirmation",
        html:
          "<p>Inner Lens yêu cầu host làm rõ những ambiguity có khả năng làm thay đổi result.</p>" +
          "<p>Các ví dụ điển hình:</p>" +
          list([
            "<code>01/02/1991</code> chưa rõ date format;",
            "local time chưa có timezone;",
            "time gần <code>23:00–23:59</code>;",
            "solar correction có thể đổi date/time branch;",
            "sáu hào Lục Hào không rõ thứ tự;",
            "một câu hỏi Lục Hào còn quá chung.",
          ]) +
          "<p>Confirmation không biến interpretation thành “đúng”; nó chỉ giúp calculation bám đúng dữ liệu người dùng muốn sử dụng.</p>",
      },
      {
        heading: "3. Time normalization",
        html:
          "<p>Inner Lens hỗ trợ:</p>" +
          "<h3><code>civil</code></h3><p>Confirmed wall-clock time theo IANA timezone.</p>" +
          "<h3><code>local-mean-solar</code></h3><p>Civil time cộng/trừ longitude correction so với standard meridian.</p>" +
          "<h3><code>apparent-solar</code></h3><p>Local mean solar time cộng Equation of Time.</p>" +
          "<p>Time normalization là calculation layer, không phải interpretation layer.</p>" +
          "<h3>Day boundary</h3>" +
          "<p>Trong vùng nhạy cảm, Inner Lens có thể cần người dùng xác nhận convention:</p>" +
          list(["<code>civil-midnight</code>", "<code>zi-hour-start</code>"]) +
          "<p>Nếu convention tạo ra material change, response nên công bố changed fields.</p>",
      },
      {
        heading: "4. Evidence boundary",
        html:
          "<p>Một statement trong reading có thể thuộc một trong ba nhóm:</p>" +
          "<h3>Tool fact</h3><p>Có trực tiếp trong structured result.</p>" +
          "<h3>Traditional interpretation</h3><p>Một cách đọc thuộc framework truyền thống, không phải scientific finding.</p>" +
          "<h3>Reflection</h3><p>Một câu hỏi, perspective hoặc action để người dùng cân nhắc.</p>" +
          "<p>Ba nhóm này không nên được trình bày như một loại evidence duy nhất.</p>",
      },
      {
        heading: "5. Interpretation boundary",
        html:
          "<p>Inner Lens hướng host model tránh:</p>" +
          list([
            "certainty;",
            "fatalism;",
            "diagnosis;",
            "guaranteed prediction;",
            "deterministic compatibility score;",
            "claims không có trong current result;",
            "biến một traditional rule thành một scientific fact.",
          ]) +
          "<p>Ngôn ngữ phù hợp hơn:</p>" +
          list([
            "“Theo cách đọc truyền thống…”",
            "“Một khả năng để suy ngẫm là…”",
            "“Pattern này có thể gợi ý…”",
            "“Trong phạm vi framework này…”",
          ]),
      },
      {
        heading: "6. High-stakes safety",
        html:
          "<p>Không dùng Inner Lens làm căn cứ quyết định cho:</p>" +
          list([
            "medical diagnosis hoặc treatment;",
            "mental-health diagnosis;",
            "legal action;",
            "investment hoặc financial allocation;",
            "credit;",
            "insurance;",
            "employment;",
            "education admission;",
            "housing;",
            "public benefits;",
            "physical safety;",
            "emergency response.",
          ]) +
          "<p>Nếu conversation đi vào các lĩnh vực này, chart chỉ có thể được giữ ở mức reflection không quyết định; người dùng nên sử dụng nguồn chuyên môn phù hợp cho quyết định thực tế.</p>",
      },
      {
        heading: "7. Subject isolation",
        html:
          "<p>Một reading phải gắn với đúng subject.</p>" +
          "<p>Nếu conversation có nhiều chart và follow-up không rõ đang nói về ai, host nên hỏi lại subject thay vì tự nối dữ liệu.</p>" +
          "<p>Inner Lens service không được thiết kế để lấy personal context từ một người khác, prior chat hoặc saved server profile.</p>",
      },
      {
        heading: "8. Liuyao limitation",
        html:
          "<p>Current Liuyao calculation hỗ trợ:</p>" +
          list([
            "six-line structure;",
            "primary hexagram;",
            "changing lines;",
            "changed hexagram;",
            "casting-time normalization audit khi có dữ liệu.",
          ]) +
          "<p>Current scope không tự động bao gồm:</p>" +
          list(["Na Jia;", "Six Relations;", "Six Spirits;", "month/day strength;", "void branches."]) +
          "<p>Các yếu tố này chỉ nên xuất hiện khi calculation engine thực sự triển khai và trả dữ liệu tương ứng.</p>",
      },
      {
        heading: "9. Reproducibility và versioning",
        html:
          "<p>Calculation behavior có thể thay đổi khi Inner Lens sửa bug hoặc nâng cấp rule implementation.</p>" +
          "<p>Website và service nên hiển thị version để:</p>" +
          list(["test regression;", "điều tra discrepancy;", "tái lập result trong cùng version khi cần."]),
      },
      {
        heading: "10. Privacy by architecture",
        html:
          "<p>Inner Lens application được thiết kế stateless:</p>" +
          list([
            "không account;",
            "không saved chart database;",
            "không conversation-history database;",
            "không analytics profile database.",
          ]) +
          "<p>Statelessness ở server không đồng nghĩa host model không có conversation context. Host-level privacy phụ thuộc thêm vào settings và policies của nền tảng bạn đang sử dụng.</p>",
      },
      {
        heading: "Nguồn kỹ thuật cho time handling",
        html:
          list([
            'IANA Time Zone Database — <a href="https://www.iana.org/time-zones" rel="noopener">https://www.iana.org/time-zones</a>',
            'NOAA Solar Calculation references — <a href="https://gml.noaa.gov/grad/solcalc/" rel="noopener">https://gml.noaa.gov/grad/solcalc/</a>',
            'NREL Solar Position Algorithm references — <a href="https://midcdmz.nrel.gov/spa/" rel="noopener">https://midcdmz.nrel.gov/spa/</a>',
          ]) +
          "<p>Các nguồn này hỗ trợ <strong>xử lý thời gian và solar-position math</strong>, không xác nhận tính đúng đắn khoa học của Bát Tự, Tử Vi hoặc Lục Hào.</p>",
      },
    ],
  );
}

function bodyEn(): string {
  return policyArticle(
    TITLE.en,
    "Inner Lens does not attempt to prove that Bazi, Ziwei, or Liuyao are scientific forecasting methods. Its methodology focuses on a different question:",
    [
      {
        html: promptQuote(
          "If a user chooses to use a traditional framework for reflection, how can calculation, assumptions, evidence, and interpretation be made as explicit as possible?",
        ),
      },
      {
        heading: "1. Deterministic calculation",
        html:
          "<p>Where the capability supports it, the same:</p>" +
          list(["input;", "timezone;", "time basis;", "day-boundary convention;", "calculation version"]) +
          "<p>should produce the same chart result.</p>" +
          "<p>The language model is not the source of truth for chart calculation.</p>",
      },
      {
        heading: "2. Input confirmation",
        html:
          "<p>Inner Lens asks the host to resolve ambiguities that could materially change the result.</p>" +
          "<p>Common examples include:</p>" +
          list([
            "<code>01/02/1991</code> with an unclear date format;",
            "local time without a timezone;",
            "a time near <code>23:00–23:59</code>;",
            "solar correction that could change the date or time branch;",
            "a Liuyao cast with unclear line order;",
            "a Liuyao question that is too broad.",
          ]) +
          "<p>Confirmation does not make an interpretation “true.” It only helps ensure that the calculation uses the details the user intended.</p>",
      },
      {
        heading: "3. Time normalization",
        html:
          "<p>Inner Lens supports:</p>" +
          "<h3><code>civil</code></h3><p>Confirmed wall-clock time under an IANA timezone.</p>" +
          "<h3><code>local-mean-solar</code></h3><p>Civil time adjusted for longitude relative to the standard meridian.</p>" +
          "<h3><code>apparent-solar</code></h3><p>Local mean solar time plus the Equation of Time.</p>" +
          "<p>Time normalization is a calculation layer, not an interpretation layer.</p>" +
          "<h3>Day boundary</h3>" +
          "<p>Near sensitive boundaries, Inner Lens may ask the user to confirm a convention:</p>" +
          list(["<code>civil-midnight</code>", "<code>zi-hour-start</code>"]) +
          "<p>If that convention creates a material change, the response should disclose the changed fields.</p>",
      },
      {
        heading: "4. Evidence boundary",
        html:
          "<p>A statement in a reading can belong to one of three categories:</p>" +
          "<h3>Tool fact</h3><p>Directly present in the structured result.</p>" +
          "<h3>Traditional interpretation</h3><p>A reading within a traditional framework, not a scientific finding.</p>" +
          "<h3>Reflection</h3><p>A question, perspective, or action for the user to consider.</p>" +
          "<p>These categories should not be presented as though they carry the same type of evidence.</p>",
      },
      {
        heading: "5. Interpretation boundary",
        html:
          "<p>Inner Lens guides the host model away from:</p>" +
          list([
            "certainty;",
            "fatalism;",
            "diagnosis;",
            "guaranteed prediction;",
            "deterministic compatibility scores;",
            "claims absent from the current result;",
            "presenting a traditional rule as scientific fact.",
          ]) +
          "<p>More appropriate language includes:</p>" +
          list([
            "“In a traditional reading…”",
            "“One possibility to reflect on is…”",
            "“This pattern may suggest…”",
            "“Within this framework…”",
          ]),
      },
      {
        heading: "6. High-stakes safety",
        html:
          "<p>Do not use Inner Lens as decision support for:</p>" +
          list([
            "medical diagnosis or treatment;",
            "mental-health diagnosis;",
            "legal action;",
            "investment or financial allocation;",
            "credit;",
            "insurance;",
            "employment;",
            "education admission;",
            "housing;",
            "public benefits;",
            "physical safety;",
            "emergency response.",
          ]) +
          "<p>If a conversation enters one of these domains, chart content should remain non-decisional reflection. Real-world decisions should use appropriate professional or authoritative sources.</p>",
      },
      {
        heading: "7. Subject isolation",
        html:
          "<p>A reading should remain attached to the correct subject.</p>" +
          "<p>If multiple charts exist in one conversation and a follow-up does not identify the subject, the host should clarify rather than silently combining data.</p>" +
          "<p>The Inner Lens service is not designed to retrieve personal context from another person, a prior chat, or a stored server-side profile.</p>",
      },
      {
        heading: "8. Liuyao limitation",
        html:
          "<p>The current Liuyao calculation supports:</p>" +
          list([
            "six-line structure;",
            "primary hexagram;",
            "changing lines;",
            "changed hexagram;",
            "casting-time normalization audit when available.",
          ]) +
          "<p>The current scope does not automatically include:</p>" +
          list(["Na Jia;", "Six Relations;", "Six Spirits;", "month/day strength;", "void branches."]) +
          "<p>These features should appear only when the calculation engine actually implements and returns them.</p>",
      },
      {
        heading: "9. Reproducibility and versioning",
        html:
          "<p>Calculation behavior may change when Inner Lens fixes bugs or updates rule implementations.</p>" +
          "<p>The website and service should expose a version so that the team can:</p>" +
          list(["run regression tests;", "investigate discrepancies;", "reproduce a result under the same version when needed."]),
      },
      {
        heading: "10. Privacy by architecture",
        html:
          "<p>The Inner Lens application is designed to be stateless:</p>" +
          list([
            "no account;",
            "no saved-chart database;",
            "no conversation-history database;",
            "no analytics-profile database.",
          ]) +
          "<p>Server statelessness does not mean the host model has no conversation context. Host-level privacy also depends on the settings and policies of the platform you use.</p>",
      },
      {
        heading: "Technical references for time handling",
        html:
          list([
            'IANA Time Zone Database — <a href="https://www.iana.org/time-zones" rel="noopener">https://www.iana.org/time-zones</a>',
            'NOAA Solar Calculation references — <a href="https://gml.noaa.gov/grad/solcalc/" rel="noopener">https://gml.noaa.gov/grad/solcalc/</a>',
            'NREL Solar Position Algorithm references — <a href="https://midcdmz.nrel.gov/spa/" rel="noopener">https://midcdmz.nrel.gov/spa/</a>',
          ]) +
          "<p>These references support <strong>time handling and solar-position mathematics</strong>. They do not scientifically validate Bazi, Ziwei, or Liuyao.</p>",
      },
    ],
  );
}

export function renderMethodologyPage(lang: Lang): string {
  const body = lang === "vi" ? bodyVi() : bodyEn();
  return layout(lang, "/methodology", TITLE[lang], DESCRIPTION[lang], body);
}
