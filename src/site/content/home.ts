import { type Lang, cta, layout, list } from "../layout.js";

const TITLE: Record<Lang, string> = {
  vi: "Inner Lens — Bát Tự, Tử Vi và Lục Hào để tự suy ngẫm",
  en: "Inner Lens — Bazi, Ziwei, and Liuyao for reflection",
};
const DESCRIPTION: Record<Lang, string> = {
  vi: "Khám phá Bát Tự, Tử Vi và Lục Hào qua dữ liệu có cấu trúc, cách diễn giải minh bạch và những giới hạn được nêu rõ.",
  en: "Explore Bazi, Ziwei, and Liuyao through structured chart data, transparent interpretation, and clearly stated boundaries.",
};

function bodyVi(): string {
  return (
    `<section class="hero"><div class="eyebrow">SELF-DISCOVERY, NOT CERTAINTY</div><h1>Nhìn vào bên trong, với dữ liệu rõ ràng hơn.</h1>` +
    `<p class="lead">Inner Lens đưa <strong>Bát Tự, Tử Vi và Lục Hào</strong> vào cuộc trò chuyện với ChatGPT theo một nguyên tắc đơn giản: <strong>tính toán trước, diễn giải sau</strong>.</p>` +
    `<p class="lead">Thông tin đầu vào được xác nhận trước khi lập lá số hoặc gieo quẻ. Inner Lens tạo dữ liệu có cấu trúc từ phương pháp bạn chọn; ChatGPT sử dụng dữ liệu đó để giải thích bằng ngôn ngữ có điều kiện, phân biệt rõ đâu là kết quả tính toán và đâu là cách diễn giải truyền thống.</p>` +
    `${cta("Mở Inner Lens trong ChatGPT", "https://chatgpt.com/")}${cta("Xem cách Inner Lens hoạt động", "/how-it-works", "secondary")}</section>` +
    `<section><h2>Ba lăng kính, ba cách đặt câu hỏi</h2><div class="grid"><article class="card"><h2>Bát Tự</h2><p>Xem cấu trúc Tứ Trụ từ ngày, giờ và múi giờ sinh đã được xác nhận. Inner Lens có thể cung cấp profile Bát Tự, context theo đại vận/năm và context so sánh giữa hai profile để phục vụ suy ngẫm.</p><p><strong>Không tạo “điểm hợp”, không kết luận số phận của một mối quan hệ.</strong></p><a href="/bazi">Khám phá Bát Tự →</a></article>` +
    `<article class="card"><h2>Tử Vi</h2><p>Lập lá số Tử Vi với <strong>12 cung đầy đủ</strong>, dữ liệu cấu trúc và bản trình bày trực quan. Các yếu tố được tính từ thông tin sinh đã xác nhận trước khi ChatGPT diễn giải.</p><a href="/ziwei">Khám phá Tử Vi →</a></article>` +
    `<article class="card"><h2>Lục Hào</h2><p>Tạo một quẻ mới bằng <strong>ba đồng xu ảo cho mỗi hào</strong>, hoặc nhập một quẻ sáu hào đã có. Inner Lens trả cấu trúc quẻ chính, hào động và quẻ biến trong phạm vi capability hiện tại.</p><a href="/liuyao">Khám phá Lục Hào →</a></article>` +
    `</div></section>` +
    `<section><h2>Dữ liệu trước. Diễn giải sau.</h2><div class="stack"><article class="card"><h2>01 — Xác nhận</h2><p>ChatGPT làm rõ ngày tháng dễ nhầm, ngày giờ địa phương, múi giờ, chủ thể và các quy ước thời gian có thể ảnh hưởng tới kết quả.</p></article>` +
    `<article class="card"><h2>02 — Tính toán</h2><p>Inner Lens thực hiện calculation qua MCP server và trả về dữ liệu có cấu trúc. Với Bát Tự và Tử Vi, calculation core được thiết kế deterministic trên cùng một bộ input và convention.</p></article>` +
    `<article class="card"><h2>03 — Trình bày</h2><p>Kết quả có thể được hiển thị thành chart trực quan kèm text alternative để nội dung cốt lõi không phụ thuộc vào một kiểu UI duy nhất.</p></article>` +
    `<article class="card"><h2>04 — Suy ngẫm</h2><p>ChatGPT diễn giải kết quả theo hướng có điều kiện. Chart fact và traditional interpretation phải được tách biệt thay vì trộn thành một “kết luận chắc chắn”.</p></article></div></section>` +
    `<section><h2>Inner Lens được thiết kế với giới hạn rõ ràng</h2><div class="grid"><article class="card"><h2>Không phải khoa học dự đoán</h2><p>Bát Tự, Tử Vi và Lục Hào là các hệ thống diễn giải truyền thống. Inner Lens không tuyên bố chúng đã được khoa học xác nhận để dự đoán tính cách, tương lai hay kết quả đời sống.</p></article>` +
    `<article class="card"><h2>Không quyết định thay bạn</h2><p>Không sử dụng Inner Lens làm căn cứ duy nhất cho quyết định y tế, pháp lý, tài chính, an toàn hoặc các quyết định hệ trọng khác.</p></article>` +
    `<article class="card"><h2>Không lưu hồ sơ người dùng</h2><p>Inner Lens không tạo tài khoản người dùng, không có database lưu profile, lá số hoặc conversation history. Mỗi request được xử lý độc lập ở phía dịch vụ.</p></article></div>` +
    `<p><strong>Không dùng dữ liệu để huấn luyện model.</strong> Inner Lens không vận hành model riêng để học từ nội dung bạn gửi và không sử dụng input của bạn cho quảng cáo.</p></section>` +
    `<section><h2>Khi độ chính xác phụ thuộc vào thời gian</h2>` +
    `<p>Một thay đổi nhỏ về <strong>múi giờ, kinh độ, cách hiệu chỉnh solar time hoặc quy ước ranh giới ngày</strong> có thể làm thay đổi một phần kết quả.</p>` +
    `<p>Inner Lens hỗ trợ ba time basis:</p>` +
    list([
      "<code>civil</code> — giờ dân sự đã xác nhận theo IANA timezone;",
      "<code>local-mean-solar</code> — giờ dân sự có hiệu chỉnh theo kinh độ;",
      "<code>apparent-solar</code> — local mean solar time có thêm Equation of Time.",
    ]) +
    `<p>Khi một lựa chọn có thể làm thay đổi ngày hoặc time branch, Inner Lens được thiết kế để nêu rõ sự khác biệt trước khi diễn giải.</p>` +
    `${cta("Đọc Methodology & Safety →", "/methodology", "secondary")}</section>` +
    `<section><h2>Bắt đầu bằng một câu hỏi cụ thể</h2>` +
    `<p>Ví dụ:</p>` +
    list([
      "“Lập lá số Tử Vi cho tôi và giải thích dữ kiện trước khi diễn giải.”",
      "“Tạo Bát Tự và xem context của năm 2026.”",
      "“So sánh hai Bát Tự để suy ngẫm về khác biệt, không chấm điểm mối quan hệ.”",
      "“Gieo một quẻ Lục Hào cho câu hỏi này và nói rõ giới hạn của kết quả.”",
    ]) +
    `${cta("Mở Inner Lens trong ChatGPT", "https://chatgpt.com/")}` +
    `<aside class="note"><p>Chỉ chia sẻ thông tin bạn thấy phù hợp. Nếu thông tin sinh hoặc thời gian gieo quẻ chưa rõ, hãy xác nhận trước khi tính toán.</p></aside></section>`
  );
}

function bodyEn(): string {
  return (
    `<section class="hero"><div class="eyebrow">SELF-DISCOVERY, NOT CERTAINTY</div><h1>Look within, with clearer data.</h1>` +
    `<p class="lead">Inner Lens brings <strong>Bazi, Ziwei, and Liuyao</strong> into conversations with ChatGPT around one simple principle: <strong>calculate first, interpret second</strong>.</p>` +
    `<p class="lead">Inputs are confirmed before a chart is calculated or a cast is created. Inner Lens produces structured data from the method you choose; ChatGPT can then explain that data in conditional language, keeping calculated chart facts separate from traditional interpretation.</p>` +
    `${cta("Open Inner Lens in ChatGPT", "https://chatgpt.com/")}${cta("See how Inner Lens works", "/en/how-it-works", "secondary")}</section>` +
    `<section><h2>Three lenses, three ways to ask</h2><div class="grid"><article class="card"><h2>Bazi</h2><p>Explore the Four Pillars structure derived from confirmed birth date, time, and timezone details. Inner Lens can provide a Bazi profile, decade/year context, and comparison context between two profiles for reflective discussion.</p><p><strong>It does not generate a “compatibility score” or determine the fate of a relationship.</strong></p><a href="/en/bazi">Explore Bazi →</a></article>` +
    `<article class="card"><h2>Ziwei</h2><p>Create a Ziwei chart with a <strong>complete twelve-palace structure</strong>, structured chart data, and a visual presentation. Chart elements are calculated from confirmed birth details before ChatGPT interprets them.</p><a href="/en/ziwei">Explore Ziwei →</a></article>` +
    `<article class="card"><h2>Liuyao</h2><p>Create a new cast using <strong>three virtual coins per line</strong>, or provide an existing six-line cast. Inner Lens returns the primary hexagram, changing lines, and changed hexagram within the currently supported calculation scope.</p><a href="/en/liuyao">Explore Liuyao →</a></article>` +
    `</div></section>` +
    `<section><h2>Data first. Interpretation second.</h2><div class="stack"><article class="card"><h2>01 — Confirm</h2><p>ChatGPT clarifies ambiguous dates, local date and time, timezone, subject, and any time conventions that could materially affect the result.</p></article>` +
    `<article class="card"><h2>02 — Calculate</h2><p>Inner Lens performs the calculation through its MCP server and returns structured data. For Bazi and Ziwei, the calculation core is designed to be deterministic for the same confirmed inputs and conventions.</p></article>` +
    `<article class="card"><h2>03 — Present</h2><p>Results can be rendered as a visual chart with a text alternative so the core information does not depend on one presentation surface.</p></article>` +
    `<article class="card"><h2>04 — Reflect</h2><p>ChatGPT explains the result conditionally. Calculated chart facts and traditional interpretation should remain distinct rather than being blended into a claim of certainty.</p></article></div></section>` +
    `<section><h2>Inner Lens is intentionally bounded</h2><div class="grid"><article class="card"><h2>Not predictive science</h2><p>Bazi, Ziwei, and Liuyao are traditional interpretive systems. Inner Lens does not claim that they are scientifically validated methods for predicting personality, future events, or life outcomes.</p></article>` +
    `<article class="card"><h2>Not a decision-maker</h2><p>Do not use Inner Lens as the sole basis for medical, legal, financial, safety, or other consequential decisions.</p></article>` +
    `<article class="card"><h2>No stored user profiles</h2><p>Inner Lens does not create user accounts and has no application database for saved profiles, charts, or conversation history. Each request is handled independently by the service.</p></article></div>` +
    `<p><strong>No model training on your inputs.</strong> Inner Lens does not operate a model that learns from your submitted content and does not use your inputs for advertising.</p></section>` +
    `<section><h2>When time precision matters</h2>` +
    `<p>A small change in <strong>timezone, longitude, solar-time correction, or day-boundary convention</strong> can change part of a chart.</p>` +
    `<p>Inner Lens supports three time bases:</p>` +
    list([
      "<code>civil</code> — confirmed civil time under an IANA timezone;",
      "<code>local-mean-solar</code> — civil time adjusted for longitude;",
      "<code>apparent-solar</code> — local mean solar time plus the Equation of Time.",
    ]) +
    `<p>When a convention can change the date or time branch, Inner Lens is designed to disclose the difference before interpretation.</p>` +
    `${cta("Read Methodology & Safety →", "/en/methodology", "secondary")}</section>` +
    `<section><h2>Start with a specific question</h2>` +
    `<p>Examples:</p>` +
    list([
      "“Create my Ziwei chart and explain the chart facts before interpreting them.”",
      "“Create my Bazi profile and show the context for 2026.”",
      "“Compare two Bazi profiles for reflection without rating the relationship.”",
      "“Create a Liuyao cast for this question and explain the limits of the result.”",
    ]) +
    `${cta("Open Inner Lens in ChatGPT", "https://chatgpt.com/")}` +
    `<aside class="note"><p>Share only information you are comfortable providing. If birth details or casting time are unclear, confirm them before calculation.</p></aside></section>`
  );
}

export function renderHomePage(lang: Lang): string {
  const body = lang === "vi" ? bodyVi() : bodyEn();
  return layout(lang, "", TITLE[lang], DESCRIPTION[lang], body);
}
