import { CONTACT, type Lang, layout, list, policyArticle } from "../layout.js";

const TITLE: Record<Lang, string> = { vi: "Chính sách quyền riêng tư", en: "Privacy Policy" };
const DESCRIPTION: Record<Lang, string> = {
  vi: "Cách Inner Lens xử lý dữ liệu khi cung cấp website và MCP tools.",
  en: "How Inner Lens handles data when providing its website and MCP tools.",
};

function bodyVi(): string {
  return policyArticle(
    TITLE.vi,
    "Chính sách này mô tả cách Inner Lens xử lý dữ liệu khi bạn truy cập website hoặc sử dụng các Inner Lens tools thông qua một compatible host như ChatGPT.",
    [
      {
        heading: "1. Phạm vi",
        html:
          "<p>Chính sách áp dụng cho:</p>" +
          list([
            "website <code>inner.lens.io.vn</code>;",
            "Inner Lens MCP service;",
            "dữ liệu được gửi tới Inner Lens tools để thực hiện calculation hoặc tạo presentation.",
          ]) +
          "<p>Việc ChatGPT hoặc một host khác xử lý conversation của bạn tuân theo chính sách, cài đặt và điều khoản riêng của host đó.</p>",
      },
      {
        heading: "2. Dữ liệu Inner Lens có thể xử lý",
        html:
          "<p>Tùy workflow, Inner Lens có thể nhận:</p>" +
          list([
            "nội dung câu hỏi hoặc reflection prompt cần thiết cho tool;",
            "ngày và giờ sinh;",
            "ngày và giờ gieo quẻ;",
            "giới tính khi calculation method yêu cầu;",
            "IANA timezone;",
            "birthplace label hoặc casting-location label;",
            "longitude khi người dùng chọn một solar-time basis cần longitude;",
            "sáu line values của một Liuyao cast đã có;",
            "structured chart object đã được tạo trước đó trong cùng conversation để thực hiện follow-up calculation hoặc rendering;",
            "version và technical request metadata cần thiết để vận hành service.",
          ]),
      },
      {
        heading: "3. Dữ liệu chúng tôi không yêu cầu cho service",
        html:
          "<p>Inner Lens không yêu cầu bạn cung cấp cho calculation:</p>" +
          list([
            "payment-card details",
            "bank credentials",
            "password",
            "MFA code",
            "government-issued identification number",
            "passport number",
            "tax identification number",
            "medical record",
            "health diagnosis",
            "biometric template",
          ]) +
          "<p>Nếu một conversation chứa các dữ liệu đó, không gửi chúng cho Inner Lens trừ khi một capability tương lai thực sự cần và có policy riêng — capability hiện tại không cần các dữ liệu này.</p>",
      },
      {
        heading: "4. Mục đích xử lý",
        html:
          "<p>Inner Lens sử dụng input để:</p>" +
          list([
            "validate request;",
            "normalize time khi cần;",
            "calculate Bazi, Ziwei hoặc Liuyao data trong capability hiện tại;",
            "tạo chart hoặc text presentation;",
            "tạo follow-up structured context từ result đã có;",
            "bảo vệ, chẩn đoán và duy trì reliability của service.",
          ]) +
          "<p>Inner Lens không sử dụng input của bạn để:</p>" +
          list([
            "bán dữ liệu;",
            "chạy targeted advertising;",
            "xây dựng advertising profile;",
            "huấn luyện một Inner Lens machine-learning model;",
            "quyết định eligibility cho credit, employment, insurance, housing, education hoặc public benefit.",
          ]),
      },
      {
        heading: "5. Storage và stateless architecture",
        html:
          "<p>Inner Lens application không có user account database và không lưu:</p>" +
          list([
            "user profile;",
            "birth profile;",
            "saved chart;",
            "casting history;",
            "conversation history;",
            "analytics profile.",
          ]) +
          "<p>Tool request được xử lý để trả result cho request hiện tại.</p>" +
          "<p>Infrastructure vận hành có thể tạo limited technical logs hoặc security metadata. Inner Lens được thiết kế để không cố ý ghi full tool payload vào application logs. Technical logs, nếu có, được giữ theo cấu hình vận hành, nhu cầu security/reliability và nghĩa vụ pháp lý áp dụng.</p>",
      },
      {
        heading: "6. Infrastructure và bên thứ ba",
        html:
          "<p>Inner Lens sử dụng Cloudflare trong hạ tầng cung cấp service. Dữ liệu request có thể đi qua hệ thống của infrastructure provider để routing, security và execution.</p>" +
          "<p>Nếu bạn dùng Inner Lens trong ChatGPT, OpenAI xử lý conversation và host-level data theo chính sách và account settings của OpenAI. Inner Lens không kiểm soát account-level ChatGPT Memory hoặc data controls.</p>",
      },
      {
        heading: "7. Không geocode ngầm",
        html:
          "<p>Inner Lens không cần tự động chuyển một birthplace thành precise location cho mọi request.</p>" +
          "<p>Nếu một calculation cần longitude cho solar-time basis, người dùng/host phải cung cấp hoặc xác nhận longitude phù hợp thay vì Inner Lens âm thầm suy ra vị trí chính xác từ một địa danh.</p>",
      },
      {
        heading: "8. Dữ liệu của người khác",
        html:
          "<p>Chỉ cung cấp personal data của người khác khi bạn có quyền hoặc sự đồng ý phù hợp để làm vậy.</p>" +
          "<p>Không sử dụng Inner Lens để thu thập, suy đoán hoặc đánh giá sensitive traits của người khác cho quyết định hệ trọng.</p>",
      },
      {
        heading: "9. Security",
        html:
          "<p>Production service sử dụng HTTPS.</p>" +
          "<p>Chúng tôi áp dụng các biện pháp kỹ thuật và vận hành phù hợp để giảm truy cập trái phép, abuse và leakage. Tuy nhiên, không có hệ thống Internet nào có thể được bảo đảm an toàn tuyệt đối.</p>",
      },
      {
        heading: "10. Quyền và yêu cầu về dữ liệu",
        html:
          "<p>Vì Inner Lens không duy trì account hoặc kho saved user profile, thông thường chúng tôi không có stored profile để export hoặc delete.</p>" +
          "<p>Nếu bạn muốn:</p>" +
          list([
            "hỏi Inner Lens đang xử lý loại dữ liệu nào",
            "báo cáo privacy concern",
            "yêu cầu kiểm tra một technical log có liên quan đến sự cố cụ thể",
            "gửi một data-rights request theo luật áp dụng",
          ]) +
          `<p>hãy liên hệ:</p><p><strong><a href="mailto:${CONTACT}">${CONTACT}</a></strong></p>` +
          "<p>Để quản lý conversation history, Memory hoặc dữ liệu do ChatGPT lưu, sử dụng các control do OpenAI cung cấp.</p>",
      },
      {
        heading: "11. Trẻ em",
        html:
          "<p>Inner Lens không hướng tới trẻ em dưới 13 tuổi.</p>" +
          "<p>Người dùng phải đồng thời đáp ứng age requirement của host platform và pháp luật áp dụng tại nơi mình sinh sống.</p>",
      },
      {
        heading: "12. Thay đổi chính sách",
        html:
          "<p>Chúng tôi có thể cập nhật Privacy Policy khi capability, infrastructure hoặc legal requirement thay đổi.</p>" +
          "<p>Ngày cập nhật mới nhất sẽ được ghi ở đầu trang.</p>",
      },
      {
        heading: "13. Liên hệ",
        html: `<p>Privacy questions và security reports:</p><p><strong><a href="mailto:${CONTACT}">${CONTACT}</a></strong></p>`,
      },
    ],
    "Cập nhật 30/08/2026",
  );
}

function bodyEn(): string {
  return policyArticle(
    TITLE.en,
    "This policy describes how Inner Lens handles data when you visit the website or use Inner Lens tools through a compatible host such as ChatGPT.",
    [
      {
        heading: "1. Scope",
        html:
          "<p>This policy applies to:</p>" +
          list([
            "the <code>inner.lens.io.vn</code> website;",
            "the Inner Lens MCP service;",
            "data sent to Inner Lens tools for calculation or presentation.",
          ]) +
          "<p>ChatGPT or another host handles your conversation under that host's own policies, settings, and terms.</p>",
      },
      {
        heading: "2. Data Inner Lens may process",
        html:
          "<p>Depending on the workflow, Inner Lens may receive:</p>" +
          list([
            "the question text or reflection prompt required by a tool;",
            "birth date and time;",
            "casting date and time;",
            "gender when required by the calculation method;",
            "IANA timezone;",
            "a birthplace label or casting-location label;",
            "longitude when the user selects a solar-time basis that requires it;",
            "six line values from an existing Liuyao cast;",
            "a structured chart object created earlier in the same conversation for follow-up calculation or rendering;",
            "version and technical request metadata needed to operate the service.",
          ]),
      },
      {
        heading: "3. Data we do not require for the service",
        html:
          "<p>Inner Lens does not require the following for its current calculations:</p>" +
          list([
            "payment-card details;",
            "bank credentials;",
            "passwords;",
            "MFA codes;",
            "government-issued identification numbers;",
            "passport numbers;",
            "tax identification numbers;",
            "medical records;",
            "health diagnoses;",
            "biometric templates.",
          ]) +
          "<p>If a conversation contains these data, do not send them to Inner Lens unless a future capability genuinely requires them and has a specific policy. Current capabilities do not require them.</p>",
      },
      {
        heading: "4. Purposes of processing",
        html:
          "<p>Inner Lens uses inputs to:</p>" +
          list([
            "validate a request;",
            "normalize time when required;",
            "calculate Bazi, Ziwei, or Liuyao data within the current capability;",
            "generate chart or text presentation;",
            "create follow-up structured context from an existing result;",
            "protect, diagnose, and maintain service reliability.",
          ]) +
          "<p>Inner Lens does not use your inputs to:</p>" +
          list([
            "sell data;",
            "run targeted advertising;",
            "build an advertising profile;",
            "train an Inner Lens machine-learning model;",
            "determine eligibility for credit, employment, insurance, housing, education, or public benefits.",
          ]),
      },
      {
        heading: "5. Storage and stateless architecture",
        html:
          "<p>The Inner Lens application has no user-account database and does not store:</p>" +
          list([
            "user profiles;",
            "birth profiles;",
            "saved charts;",
            "casting history;",
            "conversation history;",
            "analytics profiles.",
          ]) +
          "<p>A tool request is processed to return the result for the current request.</p>" +
          "<p>Operating infrastructure may create limited technical logs or security metadata. Inner Lens is designed not to intentionally log full tool payloads in application logs. Technical logs, if any, are retained according to operational configuration, security/reliability needs, and applicable legal obligations.</p>",
      },
      {
        heading: "6. Infrastructure and third parties",
        html:
          "<p>Inner Lens uses Cloudflare as part of the infrastructure that provides the service. Request data may pass through infrastructure-provider systems for routing, security, and execution.</p>" +
          "<p>If you use Inner Lens in ChatGPT, OpenAI processes the conversation and host-level data under OpenAI's policies and account settings. Inner Lens does not control account-level ChatGPT Memory or data controls.</p>",
      },
      {
        heading: "7. No silent geocoding",
        html:
          "<p>Inner Lens does not need to convert a birthplace into a precise location for every request.</p>" +
          "<p>If a calculation needs longitude for a solar-time basis, the user or host should provide or confirm the relevant longitude rather than Inner Lens silently inferring a precise location from a place name.</p>",
      },
      {
        heading: "8. Other people's data",
        html:
          "<p>Provide another person's personal data only when you have the appropriate right or consent to do so.</p>" +
          "<p>Do not use Inner Lens to collect, infer, or evaluate another person's sensitive traits for consequential decisions.</p>",
      },
      {
        heading: "9. Security",
        html:
          "<p>The production service uses HTTPS.</p>" +
          "<p>We apply reasonable technical and operational measures to reduce unauthorized access, abuse, and leakage. No Internet system can be guaranteed to be completely secure.</p>",
      },
      {
        heading: "10. Data rights and requests",
        html:
          "<p>Because Inner Lens does not maintain an account or saved-user-profile store, we will normally have no stored profile to export or delete.</p>" +
          "<p>If you want to:</p>" +
          list([
            "ask what categories of data Inner Lens processes;",
            "report a privacy concern;",
            "request review of a technical log related to a specific incident;",
            "submit a data-rights request under applicable law;",
          ]) +
          `<p>contact:</p><p><strong><a href="mailto:${CONTACT}">${CONTACT}</a></strong></p>` +
          "<p>To manage conversation history, Memory, or data stored by ChatGPT, use the controls provided by OpenAI.</p>",
      },
      {
        heading: "11. Children",
        html:
          "<p>Inner Lens is not directed to children under 13.</p>" +
          "<p>Users must also satisfy the age requirements of the host platform and applicable law in their location.</p>",
      },
      {
        heading: "12. Changes to this policy",
        html:
          "<p>We may update this Privacy Policy when capabilities, infrastructure, or legal requirements change.</p>" +
          "<p>The latest update date will appear at the top of this page.</p>",
      },
      {
        heading: "13. Contact",
        html: `<p>Privacy questions and security reports:</p><p><strong><a href="mailto:${CONTACT}">${CONTACT}</a></strong></p>`,
      },
    ],
    "Updated August 30, 2026",
  );
}

export function renderPrivacyPage(lang: Lang): string {
  const body = lang === "vi" ? bodyVi() : bodyEn();
  return layout(lang, "/privacy", TITLE[lang], DESCRIPTION[lang], body);
}
