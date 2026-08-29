import { renderAboutPage } from "./content/about.js";
import { renderBaziPage } from "./content/bazi.js";
import { renderHomePage } from "./content/home.js";
import { renderHowItWorksPage } from "./content/how-it-works.js";
import { renderLiuyaoPage } from "./content/liuyao.js";
import { renderMethodologyPage } from "./content/methodology.js";
import { renderPrivacyPage } from "./content/privacy.js";
import { renderTermsPage } from "./content/terms.js";
import { renderZiweiPage } from "./content/ziwei.js";
import { CONTACT, layout, type Lang } from "./layout.js";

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
  "/terms": renderTermsPage("vi"),
  "/support": support_vi,
  "/about": renderAboutPage("vi"),
  "/bazi": renderBaziPage("vi"),
  "/ziwei": renderZiweiPage("vi"),
  "/liuyao": renderLiuyaoPage("vi"),
  "/how-it-works": renderHowItWorksPage("vi"),
  "/methodology": renderMethodologyPage("vi"),
  "/en": renderHomePage("en"),
  "/en/privacy": renderPrivacyPage("en"),
  "/en/terms": renderTermsPage("en"),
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
