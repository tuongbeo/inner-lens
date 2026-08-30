import { CONTACT, type Lang, layout, list, policyArticle } from "../layout.js";

const TITLE: Record<Lang, string> = { vi: "Điều khoản sử dụng", en: "Terms of Use" };
const DESCRIPTION: Record<Lang, string> = {
  vi: "Điều khoản sử dụng website và Inner Lens MCP tools.",
  en: "Terms governing use of the Inner Lens website and MCP tools.",
};

function bodyVi(): string {
  return policyArticle(
    TITLE.vi,
    "Khi truy cập website hoặc sử dụng Inner Lens tools, bạn đồng ý sử dụng service theo các điều khoản dưới đây.",
    [
      {
        heading: "1. Inner Lens là gì",
        html:
          "<p>Inner Lens là một công cụ self-discovery và reflection sử dụng structured data từ các hệ thống truyền thống như Bát Tự, Tử Vi và Lục Hào.</p>" +
          "<p>Inner Lens cung cấp calculation và presentation trong phạm vi capability được công bố. Traditional interpretation có thể được tạo bởi host model như ChatGPT.</p>",
      },
      {
        heading: "2. Inner Lens không phải là gì",
        html:
          "<p>Inner Lens không phải:</p>" +
          list([
            "scientific assessment;",
            "guaranteed prediction service;",
            "medical or mental-health service;",
            "legal service;",
            "financial or investment adviser;",
            "emergency service;",
            "eligibility or risk-scoring system cho high-impact decisions.",
          ]) +
          "<p>Không sử dụng result như căn cứ duy nhất cho một quyết định hệ trọng.</p>",
      },
      {
        heading: "3. Independent third-party service",
        html:
          "<p>Inner Lens là một dịch vụ độc lập sử dụng Model Context Protocol để kết nối với compatible hosts.</p>" +
          "<p>Inner Lens không phải OpenAI hoặc ChatGPT và không tuyên bố được OpenAI tạo ra, vận hành, tài trợ, chứng nhận hoặc bảo trợ.</p>" +
          "<p>Việc bạn sử dụng ChatGPT vẫn tuân theo các điều khoản, chính sách và account controls của OpenAI.</p>",
      },
      {
        heading: "4. Điều kiện sử dụng",
        html:
          "<p>Bạn phải:</p>" +
          list([
            "đáp ứng age requirement của host platform và pháp luật áp dụng;",
            "cung cấp thông tin mà bạn có quyền cung cấp;",
            "không sử dụng service cho mục đích trái pháp luật;",
            "không cố ý làm quá tải, can thiệp hoặc phá vỡ service;",
            "không cố gắng bypass security hoặc access control;",
            "không dùng output để tự động đưa ra high-impact decision về người khác.",
          ]),
      },
      {
        heading: "5. Personal data của người khác",
        html:
          "<p>Nếu bạn cung cấp birth details hoặc dữ liệu khác của một người khác, bạn chịu trách nhiệm bảo đảm mình có quyền hoặc sự đồng ý phù hợp để làm vậy.</p>" +
          "<p>Inner Lens không được thiết kế để profiling người khác cho employment, credit, insurance, housing, education, healthcare, law enforcement hoặc các quyết định hệ trọng tương tự.</p>",
      },
      {
        heading: "6. Accuracy và limitations",
        html:
          "<p>Chúng tôi cố gắng giữ calculation nhất quán trong phạm vi implementation và version hiện tại.</p>" +
          "<p>Tuy nhiên:</p>" +
          list([
            "input sai sẽ tạo result sai;",
            "time convention khác nhau có thể tạo chart khác nhau;",
            "traditional schools có thể sử dụng rule khác nhau;",
            "software có thể có bug;",
            "traditional interpretation không phải scientific fact.",
          ]) +
          "<p>Inner Lens không bảo đảm rằng output chính xác cho mọi trường phái, mọi mục đích hoặc mọi tình huống.</p>",
      },
      {
        heading: "7. User agency",
        html:
          "<p>Output nên được xem là thông tin để reflection.</p>" +
          "<p>Bạn chịu trách nhiệm cho quyết định và hành động của mình trong thực tế.</p>" +
          "<p>Không dựa độc quyền vào Inner Lens trong các vấn đề có thể ảnh hưởng đáng kể tới sức khỏe, tài chính, quyền lợi, an toàn hoặc người khác.</p>",
      },
      {
        heading: "8. Availability",
        html:
          "<p>Service có thể:</p>" +
          list(["thay đổi;", "được nâng cấp;", "tạm ngừng;", "giới hạn rate;", "ngừng một capability;", "sửa một calculation rule hoặc bug."]) +
          "<p>Chúng tôi không bảo đảm service luôn available hoặc không có lỗi.</p>",
      },
      {
        heading: "9. Intellectual property",
        html:
          "<p>Inner Lens software, brand, visual identity và original service content thuộc chủ sở hữu tương ứng hoặc được sử dụng theo license áp dụng.</p>" +
          "<p>Bạn giữ các quyền mà mình có đối với nội dung bạn cung cấp.</p>" +
          "<p>Bạn cho phép Inner Lens xử lý input đó trong phạm vi cần thiết để cung cấp request hiện tại, bảo vệ service và đáp ứng nghĩa vụ pháp lý áp dụng.</p>",
      },
      {
        heading: "10. Third-party services",
        html:
          "<p>Một số chức năng phụ thuộc vào host hoặc infrastructure provider.</p>" +
          "<p>Chúng tôi không kiểm soát availability, policies hoặc account behavior của các third-party services đó.</p>",
      },
      {
        heading: "11. Disclaimer",
        html:
          '<p>Trong phạm vi pháp luật cho phép, service được cung cấp trên cơ sở "as is" và "as available".</p>' +
          "<p>Chúng tôi không đưa ra bảo đảm rằng:</p>" +
          list([
            "traditional interpretation là đúng;",
            "một prediction sẽ xảy ra;",
            "output phù hợp cho một mục đích chuyên môn;",
            "service sẽ luôn không có lỗi hoặc gián đoạn.",
          ]) +
          "<p>Các quyền bắt buộc mà pháp luật áp dụng trao cho người dùng không bị loại trừ bởi điều khoản này.</p>",
      },
      {
        heading: "12. Limitation of liability",
        html:
          "<p>Trong phạm vi pháp luật cho phép, Inner Lens không chịu trách nhiệm cho indirect, incidental hoặc consequential loss phát sinh từ việc dựa vào traditional interpretation hoặc sử dụng service ngoài phạm vi được công bố.</p>" +
          "<p>Điều khoản này không loại trừ trách nhiệm mà pháp luật không cho phép loại trừ.</p>",
      },
      {
        heading: "13. Thay đổi điều khoản",
        html:
          "<p>Chúng tôi có thể cập nhật Terms khi capability, pháp luật hoặc service architecture thay đổi.</p>" +
          "<p>Ngày cập nhật mới nhất sẽ được ghi ở đầu trang.</p>",
      },
      {
        heading: "14. Liên hệ",
        html: `<p>Câu hỏi về Terms:</p><p><strong><a href="mailto:${CONTACT}">${CONTACT}</a></strong></p>`,
      },
      {
        html: `<aside class="note"><p><strong>Legal publishing note:</strong> Tên pháp nhân/chủ thể vận hành và governing law chưa được xác nhận trong brief, nên không được tự suy diễn trong bản này. Bổ sung nếu submission hoặc jurisdiction yêu cầu.</p></aside>`,
      },
    ],
    "Cập nhật 30/08/2026",
  );
}

function bodyEn(): string {
  return policyArticle(
    TITLE.en,
    "By accessing the website or using Inner Lens tools, you agree to use the service under the terms below.",
    [
      {
        heading: "1. What Inner Lens is",
        html:
          "<p>Inner Lens is a self-discovery and reflection tool that uses structured data from traditional systems such as Bazi, Ziwei, and Liuyao.</p>" +
          "<p>Inner Lens provides calculation and presentation within its published capability. Traditional interpretation may be produced by a host model such as ChatGPT.</p>",
      },
      {
        heading: "2. What Inner Lens is not",
        html:
          "<p>Inner Lens is not a:</p>" +
          list([
            "scientific assessment;",
            "guaranteed prediction service;",
            "medical or mental-health service;",
            "legal service;",
            "financial or investment adviser;",
            "emergency service;",
            "eligibility or risk-scoring system for high-impact decisions.",
          ]) +
          "<p>Do not use the result as the sole basis for a consequential decision.</p>",
      },
      {
        heading: "3. Independent third-party service",
        html:
          "<p>Inner Lens is an independent service that uses the Model Context Protocol to connect to compatible hosts.</p>" +
          "<p>Inner Lens is not OpenAI or ChatGPT and does not claim to be created, operated, sponsored, certified, or endorsed by OpenAI.</p>" +
          "<p>Your use of ChatGPT remains subject to OpenAI's terms, policies, and account controls.</p>",
      },
      {
        heading: "4. Conditions of use",
        html:
          "<p>You must:</p>" +
          list([
            "meet the age requirements of the host platform and applicable law;",
            "provide only information you have the right to provide;",
            "not use the service for unlawful purposes;",
            "not intentionally overload, interfere with, or disrupt the service;",
            "not attempt to bypass security or access controls;",
            "not use outputs to automate high-impact decisions about another person.",
          ]),
      },
      {
        heading: "5. Other people's personal data",
        html:
          "<p>If you provide birth details or other data about another person, you are responsible for ensuring that you have an appropriate right or consent to do so.</p>" +
          "<p>Inner Lens is not designed to profile another person for employment, credit, insurance, housing, education, healthcare, law-enforcement, or similar consequential decisions.</p>",
      },
      {
        heading: "6. Accuracy and limitations",
        html:
          "<p>We aim to keep calculations consistent within the current implementation and version.</p>" +
          "<p>However:</p>" +
          list([
            "incorrect inputs produce incorrect results;",
            "different time conventions can produce different charts;",
            "traditional schools may use different rules;",
            "software can contain bugs;",
            "traditional interpretation is not scientific fact.",
          ]) +
          "<p>Inner Lens does not guarantee that an output is correct for every school, purpose, or situation.</p>",
      },
      {
        heading: "7. User agency",
        html:
          "<p>Outputs should be treated as material for reflection.</p>" +
          "<p>You remain responsible for your real-world decisions and actions.</p>" +
          "<p>Do not rely exclusively on Inner Lens for matters that can materially affect health, finances, rights, safety, or other people.</p>",
      },
      {
        heading: "8. Availability",
        html:
          "<p>The service may:</p>" +
          list([
            "change;",
            "be upgraded;",
            "be temporarily unavailable;",
            "apply rate limits;",
            "discontinue a capability;",
            "correct a calculation rule or bug.",
          ]) +
          "<p>We do not guarantee uninterrupted or error-free availability.</p>",
      },
      {
        heading: "9. Intellectual property",
        html:
          "<p>Inner Lens software, brand, visual identity, and original service content belong to their respective owners or are used under applicable licenses.</p>" +
          "<p>You retain any rights you have in the content you provide.</p>" +
          "<p>You permit Inner Lens to process that input only as needed to provide the current request, protect the service, and comply with applicable legal obligations.</p>",
      },
      {
        heading: "10. Third-party services",
        html:
          "<p>Some functionality depends on a host or infrastructure provider.</p>" +
          "<p>We do not control the availability, policies, or account behavior of those third-party services.</p>",
      },
      {
        heading: "11. Disclaimer",
        html:
          '<p>To the extent permitted by law, the service is provided "as is" and "as available."</p>' +
          "<p>We do not warrant that:</p>" +
          list([
            "traditional interpretation is true;",
            "a prediction will occur;",
            "an output is suitable for a professional purpose;",
            "the service will always be error-free or uninterrupted.",
          ]) +
          "<p>Mandatory rights provided by applicable law are not excluded by these terms.</p>",
      },
      {
        heading: "12. Limitation of liability",
        html:
          "<p>To the extent permitted by law, Inner Lens is not responsible for indirect, incidental, or consequential loss arising from reliance on traditional interpretation or use of the service outside its published scope.</p>" +
          "<p>This section does not exclude liability that cannot legally be excluded.</p>",
      },
      {
        heading: "13. Changes to these terms",
        html:
          "<p>We may update these Terms when capabilities, law, or service architecture changes.</p>" +
          "<p>The latest update date will appear at the top of this page.</p>",
      },
      {
        heading: "14. Contact",
        html: `<p>Questions about these Terms:</p><p><strong><a href="mailto:${CONTACT}">${CONTACT}</a></strong></p>`,
      },
      {
        html: `<aside class="note"><p><strong>Legal publishing note:</strong> The legal operator name and governing law were not provided in the brief, so this draft intentionally does not invent them. Add them if required by the submission process or applicable jurisdiction.</p></aside>`,
      },
    ],
    "Updated August 30, 2026",
  );
}

export function renderTermsPage(lang: Lang): string {
  const body = lang === "vi" ? bodyVi() : bodyEn();
  return layout(lang, "/terms", TITLE[lang], DESCRIPTION[lang], body);
}
