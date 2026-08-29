import { renderAboutPage } from "./content/about.js";
import { renderBaziPage } from "./content/bazi.js";
import { renderHomePage } from "./content/home.js";
import { renderHowItWorksPage } from "./content/how-it-works.js";
import { renderLiuyaoPage } from "./content/liuyao.js";
import { renderMethodologyPage } from "./content/methodology.js";
import { renderPrivacyPage } from "./content/privacy.js";
import { renderZiweiPage } from "./content/ziwei.js";
import { CONTACT, layout, type Lang } from "./layout.js";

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
  "/": renderHomePage("vi"),
  "/privacy": renderPrivacyPage("vi"),
  "/terms": terms_vi,
  "/support": support_vi,
  "/about": renderAboutPage("vi"),
  "/bazi": renderBaziPage("vi"),
  "/ziwei": renderZiweiPage("vi"),
  "/liuyao": renderLiuyaoPage("vi"),
  "/how-it-works": renderHowItWorksPage("vi"),
  "/methodology": renderMethodologyPage("vi"),
  "/en": renderHomePage("en"),
  "/en/privacy": renderPrivacyPage("en"),
  "/en/terms": terms_en,
  "/en/support": support_en,
  "/en/about": renderAboutPage("en"),
  "/en/bazi": renderBaziPage("en"),
  "/en/ziwei": renderZiweiPage("en"),
  "/en/liuyao": renderLiuyaoPage("en"),
  "/en/how-it-works": renderHowItWorksPage("en"),
  "/en/methodology": renderMethodologyPage("en"),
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
