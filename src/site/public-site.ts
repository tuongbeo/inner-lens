import { SERVICE_VERSION } from "../version.js";

const CONTACT = "support@inner.lens.io.vn";
const SITE = "https://inner.lens.io.vn";

const styles = `
:root{color-scheme:dark;--ink:#f7f2e8;--muted:#c9c2b5;--accent:#f0b35b;--line:#ffffff1f;--card:#181c20cc}*{box-sizing:border-box}body{margin:0;background:#0e1215;color:var(--ink);font:16px/1.65 ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}body:before{content:"";position:fixed;inset:0;z-index:-1;background:radial-gradient(circle at 15% 10%,#5f3929 0,transparent 35%),radial-gradient(circle at 85% 15%,#214c4a 0,transparent 32%),linear-gradient(145deg,#11161a,#080a0c)}a{color:var(--accent)}.wrap{width:min(1080px,calc(100% - 40px));margin:auto}nav{display:flex;align-items:center;justify-content:space-between;padding:24px 0}.brand{display:flex;align-items:center;gap:12px;color:var(--ink);font-weight:700;text-decoration:none}.mark{display:grid;place-items:center;width:38px;height:38px;border:1px solid #f0b35b88;border-radius:50%;color:var(--accent);font-family:serif;font-size:22px}.links{display:flex;align-items:center;gap:20px;flex-wrap:wrap}.links a{color:var(--muted);text-decoration:none}.links a.lang{color:var(--ink);border:1px solid var(--line);border-radius:999px;padding:3px 10px;font-size:.8rem;font-weight:700}main{padding:70px 0 90px}.hero{max-width:800px}.eyebrow{color:var(--accent);font-size:.78rem;font-weight:800;letter-spacing:.16em;text-transform:uppercase}h1{font:clamp(3rem,8vw,6.6rem)/.95 Georgia,serif;letter-spacing:-.055em;margin:.25em 0}h2{font:2rem/1.2 Georgia,serif;margin:0 0 14px}p{color:var(--muted)}.lead{font-size:clamp(1.1rem,2.2vw,1.4rem);max-width:680px}.cta{display:inline-block;margin-top:18px;padding:13px 20px;border-radius:999px;background:var(--accent);color:#21170e;text-decoration:none;font-weight:800}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:72px}.card{padding:28px;border:1px solid var(--line);border-radius:20px;background:var(--card);backdrop-filter:blur(12px)}.card b{color:var(--accent)}.note{margin-top:56px;padding:24px 28px;border-left:3px solid var(--accent);background:#ffffff0a}footer{padding:30px 0;border-top:1px solid var(--line);color:var(--muted);font-size:.9rem}.policy{max-width:760px}.policy h1{font-size:clamp(2.7rem,7vw,4.8rem)}.policy h2{margin-top:42px}.policy li{color:var(--muted);margin:.45em 0}@media(max-width:760px){.grid{grid-template-columns:1fr}.links{gap:12px;font-size:.9rem}main{padding-top:40px}}
`;

type Lang = "vi" | "en";

const NAV_TEXT: Record<Lang, { about: string; privacy: string; terms: string; support: string; switchLabel: string }> = {
  vi: { about: "Giới thiệu", privacy: "Quyền riêng tư", terms: "Điều khoản", support: "Hỗ trợ", switchLabel: "EN" },
  en: { about: "About", privacy: "Privacy", terms: "Terms", support: "Support", switchLabel: "VI" },
};

const FOOTER_TAGLINE: Record<Lang, string> = {
  vi: "Công cụ suy ngẫm, không phải dịch vụ dự đoán.",
  en: "A reflection tool, not a prediction service.",
};

function homeHref(lang: Lang) {
  return lang === "en" ? "/en" : "/";
}

function langPath(lang: Lang, path: string) {
  const p = lang === "en" ? "/en" : "";
  return path === "" ? (p || "/") : `${p}${path}`;
}

function switchHref(lang: Lang, path: string) {
  const other: Lang = lang === "en" ? "vi" : "en";
  return langPath(other, path);
}

function layout(lang: Lang, path: string, title: string, description: string, content: string) {
  const t = NAV_TEXT[lang];
  const viURL = path === "" ? `${SITE}/` : `${SITE}${path}`;
  const enURL = path === "" ? `${SITE}/en` : `${SITE}/en${path}`;
  const canonical = lang === "vi" ? viURL : enURL;
  const home = homeHref(lang);
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Inner Lens</title><meta name="description" content="${description}"><meta property="og:title" content="${title} · Inner Lens"><meta property="og:description" content="${description}"><meta property="og:type" content="website"><meta property="og:url" content="${canonical}"><link rel="canonical" href="${canonical}"><link rel="alternate" hreflang="vi" href="${viURL}"><link rel="alternate" hreflang="en" href="${enURL}"><link rel="alternate" hreflang="x-default" href="${viURL}"><style>${styles}</style></head><body><div class="wrap"><nav><a class="brand" href="${home}"><span class="mark" aria-hidden="true">內</span>Inner Lens</a><div class="links"><a href="${home}#about">${t.about}</a><a href="${langPath(lang, "/privacy")}">${t.privacy}</a><a href="${langPath(lang, "/terms")}">${t.terms}</a><a href="${langPath(lang, "/support")}">${t.support}</a><a class="lang" href="${switchHref(lang, path)}" rel="alternate" hreflang="${lang === "en" ? "vi" : "en"}">${t.switchLabel}</a></div></nav><main>${content}</main><footer>© 2026 Inner Lens · ${lang === "en" ? "Version" : "Phiên bản"} ${SERVICE_VERSION} · ${FOOTER_TAGLINE[lang]}</footer></div></body></html>`;
}

const home_vi = layout(
  "vi",
  "",
  "Hiểu mình qua những lăng kính cổ truyền",
  "Inner Lens đưa dữ liệu Bát Tự, Tử Vi và Lục Hào có cấu trúc vào cuộc trò chuyện suy ngẫm cùng ChatGPT.",
  `<section class="hero"><div class="eyebrow">Self-discovery, not certainty</div><h1>Nhìn vào bên trong.</h1><p class="lead">Inner Lens giúp bạn khám phá những câu hỏi về bản thân qua dữ liệu có cấu trúc từ Bát Tự, Tử Vi và Lục Hào — với ngôn ngữ thận trọng, minh bạch và không đưa ra lời tiên đoán.</p><a class="cta" href="https://chatgpt.com/" rel="noopener">Mở ChatGPT</a></section><section class="grid" id="about"><article class="card"><b>01 · Có căn cứ</b><h2>Dữ liệu trước, diễn giải sau</h2><p>Các lá số được tính toán nhất quán. ChatGPT phân biệt rõ dữ kiện từ công cụ với cách diễn giải truyền thống.</p></article><article class="card"><b>02 · Riêng tư</b><h2>Không lưu hồ sơ</h2><p>Dịch vụ không có tài khoản, cơ sở dữ liệu hay lịch sử. Mỗi yêu cầu được xử lý độc lập.</p></article><article class="card"><b>03 · Có giới hạn</b><h2>Suy ngẫm, không quyết định thay bạn</h2><p>Kết quả không phải sự thật khoa học, dự đoán chắc chắn, hay lời khuyên y tế, pháp lý hoặc tài chính.</p></article></section><aside class="note"><strong>Trước khi bắt đầu</strong><p>ChatGPT sẽ yêu cầu bạn xác nhận ngày, giờ, múi giờ và các chi tiết cần thiết trước khi lập lá số. Chỉ chia sẻ thông tin bạn thấy thoải mái.</p></aside>`,
);

const home_en = layout(
  "en",
  "",
  "Understand yourself through traditional lenses",
  "Inner Lens brings structured Bazi, Ziwei, and Liuyao chart data into a reflective conversation with ChatGPT.",
  `<section class="hero"><div class="eyebrow">Self-discovery, not certainty</div><h1>Look within.</h1><p class="lead">Inner Lens helps you explore questions about yourself through structured Bazi, Ziwei, and Liuyao chart data — with careful, transparent language and no predictions of certainty.</p><a class="cta" href="https://chatgpt.com/" rel="noopener">Open ChatGPT</a></section><section class="grid" id="about"><article class="card"><b>01 · Evidence-based</b><h2>Facts first, interpretation second</h2><p>Charts are calculated consistently. ChatGPT clearly separates tool-generated facts from traditional interpretation.</p></article><article class="card"><b>02 · Private</b><h2>No stored profiles</h2><p>The service has no account, database, or history. Every request is handled independently.</p></article><article class="card"><b>03 · Bounded</b><h2>Reflection, not a decision for you</h2><p>Results are not scientific fact, a certain prediction, or medical, legal, or financial advice.</p></article></section><aside class="note"><strong>Before you start</strong><p>ChatGPT will ask you to confirm the date, time, timezone, and other necessary details before generating a chart. Only share information you are comfortable sharing.</p></aside>`,
);

const privacy_vi = layout(
  "vi",
  "/privacy",
  "Chính sách quyền riêng tư",
  "Cách Inner Lens xử lý dữ liệu khi cung cấp công cụ cho ChatGPT.",
  `<article class="policy"><div class="eyebrow">Cập nhật 29/08/2026</div><h1>Chính sách quyền riêng tư</h1><p>Chính sách này áp dụng cho website và máy chủ MCP của Inner Lens.</p><h2>Dữ liệu chúng tôi xử lý</h2><p>Khi bạn yêu cầu lập biểu đồ, dịch vụ có thể xử lý nội dung câu hỏi, ngày giờ sinh hoặc gieo quẻ, giới tính, múi giờ, địa điểm/kinh độ và dữ liệu biểu đồ do ChatGPT gửi. Chỉ cung cấp dữ liệu của người khác khi bạn có quyền làm vậy. Chúng tôi không yêu cầu và không xử lý dữ liệu thẻ thanh toán, hồ sơ y tế/sức khỏe, hay số định danh do cơ quan nhà nước cấp (CMND/CCCD, hộ chiếu, mã số thuế...).</p><h2>Mục đích và cách xử lý</h2><p>Dữ liệu được xử lý chỉ để tính toán và trả kết quả cho yêu cầu hiện tại. Inner Lens không tạo tài khoản, không bán dữ liệu, không dùng dữ liệu cho quảng cáo và không dùng dữ liệu để huấn luyện mô hình.</p><h2>Lưu trữ và chia sẻ</h2><p>Ứng dụng không có cơ sở dữ liệu và không lưu hồ sơ, biểu đồ hay lịch sử trò chuyện. Hạ tầng vận hành có thể tạo nhật ký kỹ thuật giới hạn để bảo mật và chẩn đoán; chúng tôi không cố ý ghi nội dung công cụ vào nhật ký ứng dụng. Dữ liệu truyền qua nhà cung cấp hạ tầng Cloudflare để thực hiện yêu cầu. Việc ChatGPT xử lý cuộc trò chuyện tuân theo chính sách và cài đặt tài khoản OpenAI của bạn.</p><h2>Bảo mật và thời hạn</h2><p>Kết nối sản xuất dùng HTTPS. Nhật ký hạ tầng, nếu có, được giữ theo cấu hình vận hành của nhà cung cấp và chỉ trong thời gian cần thiết cho bảo mật, độ tin cậy hoặc nghĩa vụ pháp lý.</p><h2>Quyền và liên hệ</h2><p>Vì Inner Lens không duy trì tài khoản hay kho hồ sơ người dùng, thông thường chúng tôi không có dữ liệu lưu trữ để truy xuất hoặc xóa. Để hỏi về quyền riêng tư hoặc báo cáo sự cố, email <a href="mailto:${CONTACT}">${CONTACT}</a>.</p><h2>Trẻ em và thay đổi</h2><p>Nội dung phù hợp cho người dùng từ 13 tuổi trở lên và không hướng tới trẻ em dưới 13 tuổi. Chúng tôi có thể cập nhật chính sách này; ngày cập nhật mới nhất sẽ luôn được ghi ở đầu trang.</p></article>`,
);

const privacy_en = layout(
  "en",
  "/privacy",
  "Privacy Policy",
  "How Inner Lens handles data while serving tools to ChatGPT.",
  `<article class="policy"><div class="eyebrow">Updated 2026-08-29</div><h1>Privacy Policy</h1><p>This policy applies to the Inner Lens website and MCP server.</p><h2>Data we process</h2><p>When you request a chart, the service may process the text of your question, the birth or casting date and time, gender, timezone, place/longitude, and chart data sent by ChatGPT. Only provide someone else's data if you have the right to do so. We do not request or process payment card data, medical/health records, or government-issued identification numbers.</p><h2>Purpose and handling</h2><p>Data is processed only to calculate and return the result for the current request. Inner Lens does not create accounts, sell data, use data for advertising, or use data to train models.</p><h2>Storage and sharing</h2><p>The application has no database and keeps no profiles, charts, or conversation history. Operating infrastructure may generate limited technical logs for security and diagnostics; we do not intentionally record tool content in application logs. Data passes through the Cloudflare infrastructure provider to fulfill requests. ChatGPT's handling of the conversation is governed by your own OpenAI account settings and policies.</p><h2>Security and retention</h2><p>Production connections use HTTPS. Infrastructure logs, if any, are retained per the provider's operational configuration and only for as long as needed for security, reliability, or legal obligations.</p><h2>Rights and contact</h2><p>Because Inner Lens does not maintain accounts or a user-record store, we typically have no stored data to retrieve or delete. For privacy questions or to report an incident, email <a href="mailto:${CONTACT}">${CONTACT}</a>.</p><h2>Children and changes</h2><p>The content is suitable for users aged 13 and up and is not directed at children under 13. We may update this policy; the latest update date will always appear at the top of the page.</p></article>`,
);

const terms_vi = layout(
  "vi",
  "/terms",
  "Điều khoản sử dụng",
  "Điều khoản sử dụng website và công cụ Inner Lens.",
  `<article class="policy"><div class="eyebrow">Cập nhật 29/08/2026</div><h1>Điều khoản sử dụng</h1><p>Khi sử dụng Inner Lens, bạn đồng ý với các điều khoản sau.</p><h2>Mục đích</h2><p>Inner Lens cung cấp dữ liệu và khung diễn giải truyền thống phục vụ tự suy ngẫm. Nội dung không được xác nhận khoa học, không dự đoán chắc chắn và không thay thế lời khuyên chuyên môn.</p><h2>Tính độc lập</h2><p>Inner Lens là dịch vụ độc lập của bên thứ ba, kết nối với ChatGPT qua giao thức mở (Model Context Protocol). Inner Lens không do OpenAI hay ChatGPT tạo ra, vận hành, chứng nhận hay bảo trợ. Việc bạn sử dụng ChatGPT vẫn tuân theo điều khoản và chính sách riêng của OpenAI.</p><h2>Trách nhiệm của bạn</h2><ul><li>Không dùng kết quả làm căn cứ duy nhất cho quyết định y tế, pháp lý, tài chính, an toàn hoặc quyết định hệ trọng khác.</li><li>Không lạm dụng, can thiệp, tự động gây quá tải hoặc dùng dịch vụ trái pháp luật.</li><li>Không gửi dữ liệu cá nhân của người khác nếu chưa có quyền hoặc sự đồng ý thích hợp.</li></ul><h2>Tính sẵn có và kết quả</h2><p>Dịch vụ được cung cấp trên cơ sở "nguyên trạng" và có thể thay đổi hoặc gián đoạn. Chúng tôi không bảo đảm kết quả phù hợp cho một mục đích cụ thể. Trong phạm vi pháp luật cho phép, Inner Lens không chịu trách nhiệm cho thiệt hại gián tiếp phát sinh từ việc sử dụng hoặc dựa vào kết quả. Nếu bất kỳ điều khoản nào trong tài liệu này không thể thi hành theo pháp luật hiện hành, các điều khoản còn lại vẫn giữ nguyên hiệu lực.</p><h2>Sở hữu trí tuệ</h2><p>Tên, giao diện và phần mềm Inner Lens thuộc chủ sở hữu tương ứng. Bạn giữ quyền đối với nội dung bạn cung cấp; bạn cho phép xử lý nội dung đó chỉ trong phạm vi cần thiết để trả lời yêu cầu.</p><h2>Liên hệ</h2><p>Câu hỏi về điều khoản: <a href="mailto:${CONTACT}">${CONTACT}</a>.</p></article>`,
);

const terms_en = layout(
  "en",
  "/terms",
  "Terms of Use",
  "Terms for using the Inner Lens website and tools.",
  `<article class="policy"><div class="eyebrow">Updated 2026-08-29</div><h1>Terms of Use</h1><p>By using Inner Lens, you agree to the following terms.</p><h2>Purpose</h2><p>Inner Lens provides data and traditional interpretation frameworks for self-reflection. The content is not scientifically validated, does not predict with certainty, and does not replace professional advice.</p><h2>Independence</h2><p>Inner Lens is an independent third-party service that connects to ChatGPT over an open protocol (the Model Context Protocol). Inner Lens is not created, operated, certified, or endorsed by OpenAI or ChatGPT. Your use of ChatGPT itself remains governed by OpenAI's own terms and policies.</p><h2>Your responsibilities</h2><ul><li>Do not use results as the sole basis for medical, legal, financial, safety, or other high-stakes decisions.</li><li>Do not abuse, interfere with, automatically overload, or unlawfully use the service.</li><li>Do not submit someone else's personal data without appropriate right or consent.</li></ul><h2>Availability and results</h2><p>The service is provided "as is" and may change or be interrupted. We do not warrant that results are fit for a particular purpose. To the extent permitted by applicable law, Inner Lens is not liable for indirect damages arising from use of or reliance on results. If any provision of this document is unenforceable under applicable law, the remaining provisions remain in effect.</p><h2>Intellectual property</h2><p>The Inner Lens name, interface, and software belong to their respective owners. You retain rights to the content you provide; you permit its processing only to the extent needed to answer your request.</p><h2>Contact</h2><p>Questions about these terms: <a href="mailto:${CONTACT}">${CONTACT}</a>.</p></article>`,
);

const support_vi = layout(
  "vi",
  "/support",
  "Hỗ trợ",
  "Hướng dẫn và kênh hỗ trợ cho người dùng Inner Lens.",
  `<article class="policy"><div class="eyebrow">We are here to help</div><h1>Hỗ trợ</h1><p>Nếu Inner Lens không phản hồi đúng mong đợi, hãy thử bắt đầu cuộc trò chuyện mới, nêu rõ loại biểu đồ và xác nhận lại các chi tiết mà ChatGPT tóm tắt.</p><h2>Liên hệ</h2><p>Email <a href="mailto:${CONTACT}">${CONTACT}</a>. Khi báo lỗi, vui lòng gửi thời điểm xảy ra, thao tác đã thực hiện và thông báo lỗi. Không gửi ngày giờ sinh đầy đủ hoặc dữ liệu nhạy cảm qua email.</p><h2>An toàn</h2><p>Nếu kết quả khiến bạn lo lắng, hãy dừng lại và trao đổi với một người đáng tin cậy hoặc chuyên gia phù hợp. Inner Lens không cung cấp dịch vụ khẩn cấp, chăm sóc sức khỏe hay tư vấn chuyên môn.</p><h2>Xóa dữ liệu</h2><p>Inner Lens không lưu hồ sơ hoặc lịch sử công cụ. Để quản lý hay xóa nội dung cuộc trò chuyện, hãy dùng các kiểm soát dữ liệu trong ChatGPT.</p><h2>Inner Lens và ChatGPT</h2><p>Inner Lens không phải là OpenAI hay ChatGPT. Nếu bạn gặp vấn đề về tài khoản, thanh toán hoặc chính sách nội dung của ChatGPT, vui lòng liên hệ trực tiếp bộ phận hỗ trợ của OpenAI.</p></article>`,
);

const support_en = layout(
  "en",
  "/support",
  "Support",
  "Guidance and support channels for Inner Lens users.",
  `<article class="policy"><div class="eyebrow">We are here to help</div><h1>Support</h1><p>If Inner Lens does not respond as expected, try starting a new conversation, state the chart type clearly, and re-confirm the details ChatGPT summarized.</p><h2>Contact</h2><p>Email <a href="mailto:${CONTACT}">${CONTACT}</a>. When reporting an issue, please send the time it occurred, the action you took, and the error message. Do not send your full birth date/time or other sensitive data by email.</p><h2>Safety</h2><p>If a result makes you anxious, stop and talk to someone you trust or an appropriate professional. Inner Lens does not provide emergency services, health care, or professional advice.</p><h2>Deleting data</h2><p>Inner Lens keeps no profiles or tool history. To manage or delete conversation content, use ChatGPT's own data controls.</p><h2>Inner Lens and ChatGPT</h2><p>Inner Lens is not OpenAI or ChatGPT. If you have an issue with your ChatGPT account, billing, or content policy, please contact OpenAI's support directly.</p></article>`,
);

const pages: Record<string, string> = {
  "/": home_vi,
  "/privacy": privacy_vi,
  "/terms": terms_vi,
  "/support": support_vi,
  "/en": home_en,
  "/en/privacy": privacy_en,
  "/en/terms": terms_en,
  "/en/support": support_en,
};

export function publicSiteResponse(pathname: string): Response | undefined {
  const normalized = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  const body = pages[normalized];
  if (!body) return undefined;
  return new Response(body, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=300",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
    },
  });
}
