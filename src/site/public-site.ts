import { SERVICE_VERSION } from "../version.js";

const CONTACT = "support@inner.lens.io.vn";

const styles = `
:root{color-scheme:dark;--ink:#f7f2e8;--muted:#c9c2b5;--accent:#f0b35b;--line:#ffffff1f;--card:#181c20cc}*{box-sizing:border-box}body{margin:0;background:#0e1215;color:var(--ink);font:16px/1.65 ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}body:before{content:"";position:fixed;inset:0;z-index:-1;background:radial-gradient(circle at 15% 10%,#5f3929 0,transparent 35%),radial-gradient(circle at 85% 15%,#214c4a 0,transparent 32%),linear-gradient(145deg,#11161a,#080a0c)}a{color:var(--accent)}.wrap{width:min(1080px,calc(100% - 40px));margin:auto}nav{display:flex;align-items:center;justify-content:space-between;padding:24px 0}.brand{display:flex;align-items:center;gap:12px;color:var(--ink);font-weight:700;text-decoration:none}.mark{display:grid;place-items:center;width:38px;height:38px;border:1px solid #f0b35b88;border-radius:50%;color:var(--accent);font-family:serif;font-size:22px}.links{display:flex;gap:20px;flex-wrap:wrap}.links a{color:var(--muted);text-decoration:none}main{padding:70px 0 90px}.hero{max-width:800px}.eyebrow{color:var(--accent);font-size:.78rem;font-weight:800;letter-spacing:.16em;text-transform:uppercase}h1{font:clamp(3rem,8vw,6.6rem)/.95 Georgia,serif;letter-spacing:-.055em;margin:.25em 0}h2{font:2rem/1.2 Georgia,serif;margin:0 0 14px}p{color:var(--muted)}.lead{font-size:clamp(1.1rem,2.2vw,1.4rem);max-width:680px}.cta{display:inline-block;margin-top:18px;padding:13px 20px;border-radius:999px;background:var(--accent);color:#21170e;text-decoration:none;font-weight:800}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:72px}.card{padding:28px;border:1px solid var(--line);border-radius:20px;background:var(--card);backdrop-filter:blur(12px)}.card b{color:var(--accent)}.note{margin-top:56px;padding:24px 28px;border-left:3px solid var(--accent);background:#ffffff0a}footer{padding:30px 0;border-top:1px solid var(--line);color:var(--muted);font-size:.9rem}.policy{max-width:760px}.policy h1{font-size:clamp(2.7rem,7vw,4.8rem)}.policy h2{margin-top:42px}.policy li{color:var(--muted);margin:.45em 0}@media(max-width:760px){.grid{grid-template-columns:1fr}.links{gap:12px;font-size:.9rem}main{padding-top:40px}}
`;

function layout(title: string, description: string, content: string) {
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Inner Lens</title><meta name="description" content="${description}"><meta property="og:title" content="${title} · Inner Lens"><meta property="og:description" content="${description}"><meta property="og:type" content="website"><meta property="og:url" content="https://inner.lens.io.vn/"><link rel="canonical" href="https://inner.lens.io.vn/"><style>${styles}</style></head><body><div class="wrap"><nav><a class="brand" href="/"><span class="mark" aria-hidden="true">內</span>Inner Lens</a><div class="links"><a href="/#about">Giới thiệu</a><a href="/privacy">Quyền riêng tư</a><a href="/terms">Điều khoản</a><a href="/support">Hỗ trợ</a></div></nav><main>${content}</main><footer>© 2026 Inner Lens · Phiên bản ${SERVICE_VERSION} · Công cụ suy ngẫm, không phải dịch vụ dự đoán.</footer></div></body></html>`;
}

const home = layout(
  "Hiểu mình qua những lăng kính cổ truyền",
  "Inner Lens đưa dữ liệu Bát Tự, Tử Vi và Lục Hào có cấu trúc vào cuộc trò chuyện suy ngẫm cùng ChatGPT.",
  `<section class="hero"><div class="eyebrow">Self-discovery, not certainty</div><h1>Nhìn vào bên trong.</h1><p class="lead">Inner Lens giúp bạn khám phá những câu hỏi về bản thân qua dữ liệu có cấu trúc từ Bát Tự, Tử Vi và Lục Hào — với ngôn ngữ thận trọng, minh bạch và không đưa ra lời tiên đoán.</p><a class="cta" href="https://chatgpt.com/" rel="noopener">Mở ChatGPT</a></section><section class="grid" id="about"><article class="card"><b>01 · Có căn cứ</b><h2>Dữ liệu trước, diễn giải sau</h2><p>Các lá số được tính toán nhất quán. ChatGPT phân biệt rõ dữ kiện từ công cụ với cách diễn giải truyền thống.</p></article><article class="card"><b>02 · Riêng tư</b><h2>Không lưu hồ sơ</h2><p>Dịch vụ không có tài khoản, cơ sở dữ liệu hay lịch sử. Mỗi yêu cầu được xử lý độc lập.</p></article><article class="card"><b>03 · Có giới hạn</b><h2>Suy ngẫm, không quyết định thay bạn</h2><p>Kết quả không phải sự thật khoa học, dự đoán chắc chắn, hay lời khuyên y tế, pháp lý hoặc tài chính.</p></article></section><aside class="note"><strong>Trước khi bắt đầu</strong><p>ChatGPT sẽ yêu cầu bạn xác nhận ngày, giờ, múi giờ và các chi tiết cần thiết trước khi lập lá số. Chỉ chia sẻ thông tin bạn thấy thoải mái.</p></aside>`,
);

const privacy = layout(
  "Chính sách quyền riêng tư",
  "Cách Inner Lens xử lý dữ liệu khi cung cấp công cụ cho ChatGPT.",
  `<article class="policy"><div class="eyebrow">Cập nhật 29/08/2026</div><h1>Chính sách quyền riêng tư</h1><p>Chính sách này áp dụng cho website và máy chủ MCP của Inner Lens.</p><h2>Dữ liệu chúng tôi xử lý</h2><p>Khi bạn yêu cầu lập biểu đồ, dịch vụ có thể xử lý nội dung câu hỏi, ngày giờ sinh hoặc gieo quẻ, giới tính, múi giờ, địa điểm/kinh độ và dữ liệu biểu đồ do ChatGPT gửi. Chỉ cung cấp dữ liệu của người khác khi bạn có quyền làm vậy.</p><h2>Mục đích và cách xử lý</h2><p>Dữ liệu được xử lý chỉ để tính toán và trả kết quả cho yêu cầu hiện tại. Inner Lens không tạo tài khoản, không bán dữ liệu, không dùng dữ liệu cho quảng cáo và không dùng dữ liệu để huấn luyện mô hình.</p><h2>Lưu trữ và chia sẻ</h2><p>Ứng dụng không có cơ sở dữ liệu và không lưu hồ sơ, biểu đồ hay lịch sử trò chuyện. Hạ tầng vận hành có thể tạo nhật ký kỹ thuật giới hạn để bảo mật và chẩn đoán; chúng tôi không cố ý ghi nội dung công cụ vào nhật ký ứng dụng. Dữ liệu truyền qua nhà cung cấp hạ tầng Cloudflare để thực hiện yêu cầu. Việc ChatGPT xử lý cuộc trò chuyện tuân theo chính sách và cài đặt tài khoản OpenAI của bạn.</p><h2>Bảo mật và thời hạn</h2><p>Kết nối sản xuất dùng HTTPS. Nhật ký hạ tầng, nếu có, được giữ theo cấu hình vận hành của nhà cung cấp và chỉ trong thời gian cần thiết cho bảo mật, độ tin cậy hoặc nghĩa vụ pháp lý.</p><h2>Quyền và liên hệ</h2><p>Vì Inner Lens không duy trì tài khoản hay kho hồ sơ người dùng, thông thường chúng tôi không có dữ liệu lưu trữ để truy xuất hoặc xóa. Để hỏi về quyền riêng tư hoặc báo cáo sự cố, email <a href="mailto:${CONTACT}">${CONTACT}</a>.</p><h2>Trẻ em và thay đổi</h2><p>Dịch vụ không hướng tới trẻ em dưới 13 tuổi. Chúng tôi có thể cập nhật chính sách này; ngày cập nhật mới nhất sẽ luôn được ghi ở đầu trang.</p></article>`,
);

const terms = layout(
  "Điều khoản sử dụng",
  "Điều khoản sử dụng website và công cụ Inner Lens.",
  `<article class="policy"><div class="eyebrow">Cập nhật 29/08/2026</div><h1>Điều khoản sử dụng</h1><p>Khi sử dụng Inner Lens, bạn đồng ý với các điều khoản sau.</p><h2>Mục đích</h2><p>Inner Lens cung cấp dữ liệu và khung diễn giải truyền thống phục vụ tự suy ngẫm. Nội dung không được xác nhận khoa học, không dự đoán chắc chắn và không thay thế lời khuyên chuyên môn.</p><h2>Trách nhiệm của bạn</h2><ul><li>Không dùng kết quả làm căn cứ duy nhất cho quyết định y tế, pháp lý, tài chính, an toàn hoặc quyết định hệ trọng khác.</li><li>Không lạm dụng, can thiệp, tự động gây quá tải hoặc dùng dịch vụ trái pháp luật.</li><li>Không gửi dữ liệu cá nhân của người khác nếu chưa có quyền hoặc sự đồng ý thích hợp.</li></ul><h2>Tính sẵn có và kết quả</h2><p>Dịch vụ được cung cấp trên cơ sở “nguyên trạng” và có thể thay đổi hoặc gián đoạn. Chúng tôi không bảo đảm kết quả phù hợp cho một mục đích cụ thể. Trong phạm vi pháp luật cho phép, Inner Lens không chịu trách nhiệm cho thiệt hại gián tiếp phát sinh từ việc sử dụng hoặc dựa vào kết quả.</p><h2>Sở hữu trí tuệ</h2><p>Tên, giao diện và phần mềm Inner Lens thuộc chủ sở hữu tương ứng. Bạn giữ quyền đối với nội dung bạn cung cấp; bạn cho phép xử lý nội dung đó chỉ trong phạm vi cần thiết để trả lời yêu cầu.</p><h2>Liên hệ</h2><p>Câu hỏi về điều khoản: <a href="mailto:${CONTACT}">${CONTACT}</a>.</p></article>`,
);

const support = layout(
  "Hỗ trợ",
  "Hướng dẫn và kênh hỗ trợ cho người dùng Inner Lens.",
  `<article class="policy"><div class="eyebrow">We are here to help</div><h1>Hỗ trợ</h1><p>Nếu Inner Lens không phản hồi đúng mong đợi, hãy thử bắt đầu cuộc trò chuyện mới, nêu rõ loại biểu đồ và xác nhận lại các chi tiết mà ChatGPT tóm tắt.</p><h2>Liên hệ</h2><p>Email <a href="mailto:${CONTACT}">${CONTACT}</a>. Khi báo lỗi, vui lòng gửi thời điểm xảy ra, thao tác đã thực hiện và thông báo lỗi. Không gửi ngày giờ sinh đầy đủ hoặc dữ liệu nhạy cảm qua email.</p><h2>An toàn</h2><p>Nếu kết quả khiến bạn lo lắng, hãy dừng lại và trao đổi với một người đáng tin cậy hoặc chuyên gia phù hợp. Inner Lens không cung cấp dịch vụ khẩn cấp, chăm sóc sức khỏe hay tư vấn chuyên môn.</p><h2>Xóa dữ liệu</h2><p>Inner Lens không lưu hồ sơ hoặc lịch sử công cụ. Để quản lý hay xóa nội dung cuộc trò chuyện, hãy dùng các kiểm soát dữ liệu trong ChatGPT.</p></article>`,
);

const pages: Record<string, string> = { "/": home, "/privacy": privacy, "/terms": terms, "/support": support };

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
