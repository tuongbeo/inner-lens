import { type Lang, cta, layout, list, orderedList, policyArticle, promptQuote } from "../layout.js";

const TITLE: Record<Lang, string> = { vi: "Lục Hào trên Inner Lens", en: "Liuyao on Inner Lens" };
const DESCRIPTION: Record<Lang, string> = {
  vi: "Gieo quẻ Lục Hào bằng ba đồng xu ảo hoặc nhập sáu hào có sẵn, với phạm vi calculation được công bố rõ.",
  en: "Create a Liuyao cast with three virtual coins or enter an existing six-line cast, with an explicitly disclosed calculation scope.",
};

function bodyVi(): string {
  return policyArticle(
    TITLE.vi,
    "<strong>Một câu hỏi. Sáu hào. Phạm vi rõ ràng.</strong>",
    [
      {
        html:
          "<p>Lục Hào thường bắt đầu từ <strong>một câu hỏi cụ thể</strong> và một quẻ sáu hào.</p>" +
          "<p>Inner Lens hỗ trợ hai workflow:</p>" +
          orderedList([
            "<strong>Gieo quẻ mới</strong> bằng ba đồng xu ảo cho từng hào;",
            "<strong>Nhập quẻ đã có</strong> bằng sáu giá trị theo thứ tự từ hào dưới lên hào trên.",
          ]),
      },
      {
        heading: "Gieo quẻ mới",
        html:
          "<p>Trước khi cast, ChatGPT nên làm rõ:</p>" +
          list([
            "câu hỏi cụ thể;",
            "chủ thể hoặc tình huống đang hỏi;",
            "time horizon nếu câu hỏi cần;",
            "local casting time;",
            "IANA timezone;",
            "casting location/context cần thiết;",
            "longitude nếu người dùng chọn apparent solar time.",
          ]) +
          "<p>Chỉ sau khi các dữ kiện cần thiết được xác nhận, Inner Lens mới tạo cast.</p>",
      },
      {
        heading: "Three-coin convention",
        html:
          "<p>Mỗi hào được tạo từ ba đồng xu ảo độc lập theo convention:</p>" +
          list([
            "<code>6</code> — old yin, hào âm động;",
            "<code>7</code> — young yang, hào dương tĩnh;",
            "<code>8</code> — young yin, hào âm tĩnh;",
            "<code>9</code> — old yang, hào dương động.",
          ]) +
          "<p>Sáu hào được xếp <strong>bottom-to-top</strong>.</p>" +
          "<p>Inner Lens sử dụng nguồn randomness của runtime để tạo coin toss cho một cast mới thay vì để language model tự “nghĩ ra” sáu giá trị.</p>",
      },
      {
        heading: "Nếu bạn đã có quẻ",
        html:
          "<p>Bạn có thể cung cấp đúng sáu giá trị <code>6/7/8/9</code> theo thứ tự từ dưới lên.</p>" +
          "<p>Inner Lens giữ nguyên các line values được cung cấp và tính:</p>" +
          list(["primary hexagram;", "changing lines;", "changed hexagram."]) +
          "<p>Nếu casting time của quẻ lịch sử không còn, kết quả có thể chỉ ở mức structural chart.</p>",
      },
      {
        heading: "Phạm vi capability hiện tại",
        html:
          "<p>Inner Lens hiện <strong>không nên tuyên bố đã tính</strong> các Liuyao calendrical features dưới đây nếu chúng không xuất hiện trong structured result:</p>" +
          list(["Na Jia;", "Six Relations;", "Six Spirits;", "month/day strength;", "void branches."]) +
          "<p>Điều này quan trọng vì một response có vẻ “đầy đủ” nhưng chứa dữ liệu model tự bịa sẽ kém đáng tin hơn một response nói rõ giới hạn calculation.</p>",
      },
      {
        heading: "Cách diễn giải",
        html:
          "<p>Sau khi có quẻ, ChatGPT có thể thảo luận:</p>" +
          orderedList([
            "primary hexagram;",
            "changing lines;",
            "changed hexagram;",
            "sự khác biệt giữa trạng thái ban đầu và trạng thái biến đổi;",
            "câu hỏi reflection liên quan tới vấn đề người dùng đang cân nhắc.",
          ]) +
          "<p>Cách diễn giải phải giữ tính conditional, không biến quẻ thành một lời bảo đảm.</p>",
      },
      {
        heading: "Không dùng Lục Hào để",
        html: list([
          "bảo đảm kết quả đầu tư;",
          "quyết định điều trị y tế;",
          "kết luận một người phạm tội hoặc nói dối;",
          "đánh giá khả năng tuyển dụng, tín dụng, bảo hiểm hoặc quyền lợi;",
          "thay thế professional advice;",
          "đưa ra lời khẳng định chắc chắn về sự kiện tương lai.",
        ]),
      },
      {
        heading: "Prompt gợi ý",
        html:
          promptQuote(
            "Gieo một quẻ Lục Hào cho câu hỏi này. Trước khi gieo, hãy giúp tôi làm câu hỏi đủ cụ thể và xác nhận thời điểm gieo.",
          ) +
          promptQuote(
            "Tôi đã có sáu hào: 7, 8, 9, 7, 6, 8 từ dưới lên. Hãy giữ nguyên dữ liệu và tính quẻ chính, hào động, quẻ biến.",
          ) +
          promptQuote(
            "Giải thích quẻ này như một framework để suy ngẫm. Đừng trình bày kết quả như một dự đoán chắc chắn.",
          ) +
          `<p>${cta("Mở Inner Lens trong ChatGPT", "https://chatgpt.com/")}</p>`,
      },
    ],
  );
}

function bodyEn(): string {
  return policyArticle(
    TITLE.en,
    "<strong>One question. Six lines. A clear scope.</strong>",
    [
      {
        html:
          "<p>Liuyao commonly begins with <strong>one concrete question</strong> and a six-line cast.</p>" +
          "<p>Inner Lens supports two workflows:</p>" +
          orderedList([
            "<strong>Create a new cast</strong> using three virtual coins for each line;",
            "<strong>Enter an existing cast</strong> using six values ordered from the bottom line to the top line.",
          ]),
      },
      {
        heading: "Creating a new cast",
        html:
          "<p>Before casting, ChatGPT should clarify:</p>" +
          list([
            "the concrete question;",
            "the subject or situation involved;",
            "a time horizon when relevant;",
            "local casting time;",
            "IANA timezone;",
            "relevant casting location/context;",
            "longitude if the user selects apparent solar time.",
          ]) +
          "<p>Only after the required details are confirmed should Inner Lens create the cast.</p>",
      },
      {
        heading: "Three-coin convention",
        html:
          "<p>Each line is created from three independent virtual coins under this convention:</p>" +
          list([
            "<code>6</code> — old yin, changing yin;",
            "<code>7</code> — young yang, static yang;",
            "<code>8</code> — young yin, static yin;",
            "<code>9</code> — old yang, changing yang.",
          ]) +
          "<p>The six lines are ordered <strong>bottom-to-top</strong>.</p>" +
          "<p>For a new cast, Inner Lens uses runtime randomness for the coin toss rather than asking the language model to invent six line values.</p>",
      },
      {
        heading: "If you already have a cast",
        html:
          "<p>You can provide exactly six <code>6/7/8/9</code> values in bottom-to-top order.</p>" +
          "<p>Inner Lens preserves the supplied line values and calculates:</p>" +
          list(["the primary hexagram;", "changing lines;", "the changed hexagram."]) +
          "<p>If the casting time of a historical cast is unavailable, the result may remain a structural chart only.</p>",
      },
      {
        heading: "Current capability scope",
        html:
          "<p>Inner Lens should <strong>not claim to calculate</strong> the following calendrical Liuyao features unless they actually appear in the structured result:</p>" +
          list(["Na Jia;", "Six Relations;", "Six Spirits;", "month/day strength;", "void branches."]) +
          "<p>This matters because a response that looks “complete” but contains model-invented data is less trustworthy than a response that explicitly states the calculation boundary.</p>",
      },
      {
        heading: "Interpretation",
        html:
          "<p>After the cast is available, ChatGPT can discuss:</p>" +
          orderedList([
            "the primary hexagram;",
            "changing lines;",
            "the changed hexagram;",
            "the shift between the initial and changed states;",
            "reflective questions related to the issue the user is considering.",
          ]) +
          "<p>The interpretation should remain conditional and should not turn the cast into a guarantee.</p>",
      },
      {
        heading: "Do not use Liuyao to",
        html: list([
          "guarantee investment outcomes;",
          "make medical treatment decisions;",
          "determine whether someone committed a crime or is lying;",
          "assess employment, credit, insurance, or benefit eligibility;",
          "replace professional advice;",
          "make certain claims about future events.",
        ]),
      },
      {
        heading: "Suggested prompts",
        html:
          promptQuote(
            "Create a Liuyao cast for this question. Before casting, help me make the question specific and confirm the casting time.",
          ) +
          promptQuote(
            "I already have six lines: 7, 8, 9, 7, 6, 8 from bottom to top. Preserve them exactly and calculate the primary hexagram, changing lines, and changed hexagram.",
          ) +
          promptQuote(
            "Explain this cast as a framework for reflection. Do not present the result as a certain prediction.",
          ) +
          `<p>${cta("Open Inner Lens in ChatGPT", "https://chatgpt.com/")}</p>`,
      },
    ],
  );
}

export function renderLiuyaoPage(lang: Lang): string {
  const body = lang === "vi" ? bodyVi() : bodyEn();
  return layout(lang, "/liuyao", TITLE[lang], DESCRIPTION[lang], body);
}
