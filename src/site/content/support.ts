import { CONTACT, type Lang, layout, list, orderedList, policyArticle } from "../layout.js";

const TITLE: Record<Lang, string> = { vi: "Hỗ trợ", en: "Support" };
const DESCRIPTION: Record<Lang, string> = {
  vi: "Cách xử lý lỗi, báo cáo vấn đề và liên hệ hỗ trợ Inner Lens mà không gửi dữ liệu nhạy cảm không cần thiết.",
  en: "How to troubleshoot issues, report problems, and contact Inner Lens support without sending unnecessary sensitive data.",
};
const EYEBROW = "We are here to help";

function bodyVi(): string {
  return policyArticle(
    TITLE.vi,
    undefined,
    [
      {
        heading: "Trước khi báo lỗi",
        html:
          "<p>Nếu Inner Lens không phản hồi như mong đợi, hãy kiểm tra:</p>" +
          orderedList([
            "Bạn đã nói rõ muốn dùng <strong>Bát Tự, Tử Vi hay Lục Hào</strong> chưa?",
            "ChatGPT đã xác nhận date format, local time và IANA timezone chưa?",
            "Nếu dùng solar time, longitude và time basis đã được xác nhận chưa?",
            "Nếu nhập Lục Hào, bạn đã cung cấp đúng sáu giá trị theo thứ tự bottom-to-top chưa?",
            "Bạn có đang yêu cầu một capability nằm ngoài phạm vi hiện tại không?",
          ]) +
          "<p>Trong nhiều trường hợp, bắt đầu một conversation mới với input rõ ràng giúp loại bỏ context ambiguity.</p>",
      },
      {
        heading: "Service status cơ bản",
        html:
          "<p>Bạn có thể kiểm tra:</p>" +
          list([
            "Website: <code>https://inner.lens.io.vn/</code>",
            "MCP endpoint: <code>https://inner.lens.io.vn/mcp</code>",
            "Health endpoint: <code>https://inner.lens.io.vn/health</code>",
          ]) +
          "<p>Nếu website hoạt động nhưng tool không chạy, lỗi có thể nằm ở connection, host surface hoặc MCP request thay vì landing page.</p>",
      },
      {
        heading: "Khi report bug",
        html:
          `<p>Email:</p><p><strong><a href="mailto:${CONTACT}">${CONTACT}</a></strong></p>` +
          "<p>Nên gửi:</p>" +
          list([
            "thời điểm xảy ra lỗi và timezone",
            "method đang dùng: Bát Tự / Tử Vi / Lục Hào",
            "thao tác hoặc prompt ở mức tối thiểu cần tái hiện lỗi",
            "error message nếu có",
            "Inner Lens version nếu hiển thị",
            "host/surface đang sử dụng",
            "screenshot đã che personal data nếu cần",
          ]) +
          "<h3>Không gửi qua email nếu không cần</h3>" +
          list([
            "ngày giờ sinh đầy đủ",
            "private conversation transcript",
            "CCCD/hộ chiếu",
            "password",
            "API key",
            "MFA code",
            "payment information",
            "medical record",
            "thông tin nhạy cảm của người khác",
          ]) +
          "<p>Nếu lỗi chỉ xảy ra với một input cụ thể, hãy gửi <strong>fictional hoặc redacted reproduction</strong> nếu có thể.</p>",
      },
      {
        heading: "Tôi nhập đúng nhưng chart có vẻ khác",
        html:
          "<p>Một số nguyên nhân có thể gồm:</p>" +
          list([
            "date format khác",
            "timezone khác",
            "DST handling",
            "civil time vs solar time",
            "longitude khác",
            "<code>civil-midnight</code> vs <code>zi-hour-start</code>",
            "calculation-version change",
            "traditional school sử dụng rule khác",
          ]) +
          "<p>Khi report, hãy mô tả convention bạn kỳ vọng thay vì chỉ gửi kết luận “chart sai”.</p>",
      },
      {
        heading: "Tôi muốn xóa dữ liệu",
        html:
          "<p>Inner Lens application không lưu saved chart/profile hoặc conversation history trong database của mình.</p>" +
          "<p>Nếu vấn đề liên quan tới ChatGPT conversation history hoặc Memory, sử dụng data controls trong ChatGPT.</p>" +
          "<p>Nếu bạn tin rằng một technical log của Inner Lens có thể chứa dữ liệu liên quan đến một incident cụ thể, liên hệ support với thời điểm xảy ra và thông tin kỹ thuật tối thiểu để chúng tôi kiểm tra.</p>",
      },
      {
        heading: "Tôi cần hỗ trợ từ OpenAI",
        html:
          "<p>Inner Lens là dịch vụ độc lập.</p>" +
          "<p>Các vấn đề sau nên được xử lý qua OpenAI Support:</p>" +
          list([
            "ChatGPT account",
            "subscription hoặc billing",
            "ChatGPT Memory",
            "conversation deletion trong ChatGPT",
            "Plugin/connection permission ở phía ChatGPT",
            "OpenAI policy enforcement",
          ]),
      },
      {
        heading: "Safety",
        html:
          "<p>Inner Lens không phải emergency hoặc professional-advice service.</p>" +
          "<p>Nếu một vấn đề liên quan tới sức khỏe, an toàn, pháp lý hoặc tài chính thực tế, đừng trì hoãn hỗ trợ chuyên môn chỉ để chờ một chart interpretation.</p>",
      },
      {
        heading: "Contact",
        html: `<p><strong><a href="mailto:${CONTACT}">${CONTACT}</a></strong></p><p>Khi có thể, hãy dùng subject:</p><p><code>[Inner Lens Support] &lt;mô tả ngắn&gt;</code></p>`,
      },
    ],
    EYEBROW,
  );
}

function bodyEn(): string {
  return policyArticle(
    TITLE.en,
    undefined,
    [
      {
        heading: "Before reporting a problem",
        html:
          "<p>If Inner Lens does not behave as expected, check:</p>" +
          orderedList([
            "Did you clearly specify <strong>Bazi, Ziwei, or Liuyao</strong>?",
            "Did ChatGPT confirm the date format, local time, and IANA timezone?",
            "If using solar time, were longitude and the time basis confirmed?",
            "If entering Liuyao lines, did you provide exactly six values in bottom-to-top order?",
            "Are you requesting a capability outside the current scope?",
          ]) +
          "<p>In many cases, starting a new conversation with clear inputs removes context ambiguity.</p>",
      },
      {
        heading: "Basic service checks",
        html:
          "<p>You can check:</p>" +
          list([
            "Website: <code>https://inner.lens.io.vn/</code>",
            "MCP endpoint: <code>https://inner.lens.io.vn/mcp</code>",
            "Health endpoint: <code>https://inner.lens.io.vn/health</code>",
          ]) +
          "<p>If the website works but a tool does not, the issue may be with the connection, host surface, or MCP request rather than the landing page.</p>",
      },
      {
        heading: "Reporting a bug",
        html:
          `<p>Email:</p><p><strong><a href="mailto:${CONTACT}">${CONTACT}</a></strong></p>` +
          "<p>Include:</p>" +
          list([
            "when the issue occurred and the timezone",
            "the method involved: Bazi / Ziwei / Liuyao",
            "the minimum steps or prompt needed to reproduce it",
            "the error message, if any",
            "the Inner Lens version, if displayed",
            "the host or surface you were using",
            "a screenshot with personal data redacted, if needed",
          ]) +
          "<h3>Do not email unless necessary</h3>" +
          list([
            "full birth date and time",
            "private conversation transcripts",
            "government IDs or passport numbers",
            "passwords",
            "API keys",
            "MFA codes",
            "payment information",
            "medical records",
            "another person's sensitive data",
          ]) +
          "<p>If the issue occurs only with a particular input, use a <strong>fictional or redacted reproduction</strong> whenever possible.</p>",
      },
      {
        heading: "My input is correct but the chart looks different",
        html:
          "<p>Possible causes include:</p>" +
          list([
            "a different date format",
            "a different timezone",
            "DST handling",
            "civil time vs solar time",
            "a different longitude",
            "<code>civil-midnight</code> vs <code>zi-hour-start</code>",
            "a calculation-version change",
            "a traditional school using different rules",
          ]) +
          '<p>When reporting a discrepancy, describe the convention you expected rather than only stating that "the chart is wrong."</p>',
      },
      {
        heading: "I want to delete my data",
        html:
          "<p>The Inner Lens application does not store saved charts/profiles or conversation history in its database.</p>" +
          "<p>For ChatGPT conversation history or Memory, use ChatGPT's data controls.</p>" +
          "<p>If you believe an Inner Lens technical log may contain data related to a specific incident, contact support with the incident time and the minimum technical details required to investigate it.</p>",
      },
      {
        heading: "I need help from OpenAI",
        html:
          "<p>Inner Lens is an independent service.</p>" +
          "<p>The following issues should be handled through OpenAI Support:</p>" +
          list([
            "ChatGPT accounts",
            "subscriptions or billing",
            "ChatGPT Memory",
            "conversation deletion in ChatGPT",
            "Plugin/connection permissions on the ChatGPT side",
            "OpenAI policy enforcement",
          ]),
      },
      {
        heading: "Safety",
        html:
          "<p>Inner Lens is not an emergency or professional-advice service.</p>" +
          "<p>If an issue concerns real-world health, safety, legal, or financial matters, do not delay appropriate professional support while waiting for a chart interpretation.</p>",
      },
      {
        heading: "Contact",
        html: `<p><strong><a href="mailto:${CONTACT}">${CONTACT}</a></strong></p><p>When possible, use the subject:</p><p><code>[Inner Lens Support] &lt;short description&gt;</code></p>`,
      },
    ],
    EYEBROW,
  );
}

export function renderSupportPage(lang: Lang): string {
  const body = lang === "vi" ? bodyVi() : bodyEn();
  return layout(lang, "/support", TITLE[lang], DESCRIPTION[lang], body);
}
