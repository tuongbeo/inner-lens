---
page_key: liuyao
route_vi: /liuyao
route_en: /en/liuyao
nav_group: methods
title_vi: "Lục Hào trên Inner Lens"
title_en: "Liuyao on Inner Lens"
description_vi: "Gieo quẻ Lục Hào bằng ba đồng xu ảo hoặc nhập sáu hào có sẵn, với phạm vi calculation được công bố rõ."
description_en: "Create a Liuyao cast with three virtual coins or enter an existing six-line cast, with an explicitly disclosed calculation scope."
---

# VI

# Lục Hào trên Inner Lens

## Một câu hỏi. Sáu hào. Phạm vi rõ ràng.

Lục Hào thường bắt đầu từ **một câu hỏi cụ thể** và một quẻ sáu hào.

Inner Lens hỗ trợ hai workflow:

1. **Gieo quẻ mới** bằng ba đồng xu ảo cho từng hào;
2. **Nhập quẻ đã có** bằng sáu giá trị theo thứ tự từ hào dưới lên hào trên.

---

## Gieo quẻ mới

Trước khi cast, ChatGPT nên làm rõ:

- câu hỏi cụ thể;
- chủ thể hoặc tình huống đang hỏi;
- time horizon nếu câu hỏi cần;
- local casting time;
- IANA timezone;
- casting location/context cần thiết;
- longitude nếu người dùng chọn apparent solar time.

Chỉ sau khi các dữ kiện cần thiết được xác nhận, Inner Lens mới tạo cast.

---

## Three-coin convention

Mỗi hào được tạo từ ba đồng xu ảo độc lập theo convention:

- `6` — old yin, hào âm động;
- `7` — young yang, hào dương tĩnh;
- `8` — young yin, hào âm tĩnh;
- `9` — old yang, hào dương động.

Sáu hào được xếp **bottom-to-top**.

Inner Lens sử dụng nguồn randomness của runtime để tạo coin toss cho một cast mới thay vì để language model tự “nghĩ ra” sáu giá trị.

---

## Nếu bạn đã có quẻ

Bạn có thể cung cấp đúng sáu giá trị `6/7/8/9` theo thứ tự từ dưới lên.

Inner Lens giữ nguyên các line values được cung cấp và tính:

- primary hexagram;
- changing lines;
- changed hexagram.

Nếu casting time của quẻ lịch sử không còn, kết quả có thể chỉ ở mức structural chart.

---

## Phạm vi capability hiện tại

Inner Lens hiện **không nên tuyên bố đã tính** các Liuyao calendrical features dưới đây nếu chúng không xuất hiện trong structured result:

- Na Jia;
- Six Relations;
- Six Spirits;
- month/day strength;
- void branches.

Điều này quan trọng vì một response có vẻ “đầy đủ” nhưng chứa dữ liệu model tự bịa sẽ kém đáng tin hơn một response nói rõ giới hạn calculation.

---

## Cách diễn giải

Sau khi có quẻ, ChatGPT có thể thảo luận:

1. primary hexagram;
2. changing lines;
3. changed hexagram;
4. sự khác biệt giữa trạng thái ban đầu và trạng thái biến đổi;
5. câu hỏi reflection liên quan tới vấn đề người dùng đang cân nhắc.

Cách diễn giải phải giữ tính conditional, không biến quẻ thành một lời bảo đảm.

---

## Không dùng Lục Hào để

- bảo đảm kết quả đầu tư;
- quyết định điều trị y tế;
- kết luận một người phạm tội hoặc nói dối;
- đánh giá khả năng tuyển dụng, tín dụng, bảo hiểm hoặc quyền lợi;
- thay thế professional advice;
- đưa ra lời khẳng định chắc chắn về sự kiện tương lai.

---

## Prompt gợi ý

> Gieo một quẻ Lục Hào cho câu hỏi này. Trước khi gieo, hãy giúp tôi làm câu hỏi đủ cụ thể và xác nhận thời điểm gieo.

> Tôi đã có sáu hào: 7, 8, 9, 7, 6, 8 từ dưới lên. Hãy giữ nguyên dữ liệu và tính quẻ chính, hào động, quẻ biến.

> Giải thích quẻ này như một framework để suy ngẫm. Đừng trình bày kết quả như một dự đoán chắc chắn.

**CTA:** Mở Inner Lens trong ChatGPT

---

# EN

# Liuyao on Inner Lens

## One question. Six lines. A clear scope.

Liuyao commonly begins with **one concrete question** and a six-line cast.

Inner Lens supports two workflows:

1. **Create a new cast** using three virtual coins for each line;
2. **Enter an existing cast** using six values ordered from the bottom line to the top line.

---

## Creating a new cast

Before casting, ChatGPT should clarify:

- the concrete question;
- the subject or situation involved;
- a time horizon when relevant;
- local casting time;
- IANA timezone;
- relevant casting location/context;
- longitude if the user selects apparent solar time.

Only after the required details are confirmed should Inner Lens create the cast.

---

## Three-coin convention

Each line is created from three independent virtual coins under this convention:

- `6` — old yin, changing yin;
- `7` — young yang, static yang;
- `8` — young yin, static yin;
- `9` — old yang, changing yang.

The six lines are ordered **bottom-to-top**.

For a new cast, Inner Lens uses runtime randomness for the coin toss rather than asking the language model to invent six line values.

---

## If you already have a cast

You can provide exactly six `6/7/8/9` values in bottom-to-top order.

Inner Lens preserves the supplied line values and calculates:

- the primary hexagram;
- changing lines;
- the changed hexagram.

If the casting time of a historical cast is unavailable, the result may remain a structural chart only.

---

## Current capability scope

Inner Lens should **not claim to calculate** the following calendrical Liuyao features unless they actually appear in the structured result:

- Na Jia;
- Six Relations;
- Six Spirits;
- month/day strength;
- void branches.

This matters because a response that looks “complete” but contains model-invented data is less trustworthy than a response that explicitly states the calculation boundary.

---

## Interpretation

After the cast is available, ChatGPT can discuss:

1. the primary hexagram;
2. changing lines;
3. the changed hexagram;
4. the shift between the initial and changed states;
5. reflective questions related to the issue the user is considering.

The interpretation should remain conditional and should not turn the cast into a guarantee.

---

## Do not use Liuyao to

- guarantee investment outcomes;
- make medical treatment decisions;
- determine whether someone committed a crime or is lying;
- assess employment, credit, insurance, or benefit eligibility;
- replace professional advice;
- make certain claims about future events.

---

## Suggested prompts

> Create a Liuyao cast for this question. Before casting, help me make the question specific and confirm the casting time.

> I already have six lines: 7, 8, 9, 7, 6, 8 from bottom to top. Preserve them exactly and calculate the primary hexagram, changing lines, and changed hexagram.

> Explain this cast as a framework for reflection. Do not present the result as a certain prediction.

**CTA:** Open Inner Lens in ChatGPT
