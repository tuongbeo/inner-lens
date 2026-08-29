---
page_key: ziwei
route_vi: /ziwei
route_en: /en/ziwei
nav_group: methods
title_vi: "Tử Vi trên Inner Lens"
title_en: "Ziwei on Inner Lens"
description_vi: "Lập lá số Tử Vi 12 cung từ thông tin sinh đã xác nhận, với structured chart data, visual chart và cách diễn giải có điều kiện."
description_en: "Create a complete twelve-palace Ziwei chart from confirmed birth details, with structured data, visual presentation, and conditional interpretation."
---

# VI

# Tử Vi trên Inner Lens

## Lá số trước. Diễn giải sau.

Tử Vi là một hệ thống chart truyền thống có cấu trúc phong phú. Khi language model tự dựng chart bằng prose, một lỗi nhỏ ở input hoặc calculation có thể kéo theo nhiều kết luận sai.

Inner Lens vì vậy ưu tiên:

**confirmed input → deterministic chart data → 12-cung presentation → conditional interpretation**

---

## Trước khi lập lá số

ChatGPT được thiết kế để xác nhận các chi tiết có thể ảnh hưởng đến chart, bao gồm:

- chủ thể đang được xem;
- ngày sinh và date format;
- giờ sinh địa phương;
- IANA timezone;
- giới tính nếu calculation method cần;
- birthplace/context cần thiết;
- time basis;
- day-boundary convention khi nằm gần vùng nhạy cảm.

Nếu một correction làm thay đổi ngày hoặc time branch, khác biệt cần được nêu trước khi chuyển sang interpretation.

---

## Lá số 12 cung

Inner Lens có thể tạo structured Ziwei profile và trình bày **đủ 12 cung**.

Visual chart chỉ là một presentation layer. Structured result mới là nguồn dữ liệu cho các chart facts.

Nếu một surface không render được visual component, hệ thống nên sử dụng text alternative thay vì bỏ qua nội dung chart.

---

## Một reading nên được trình bày thế nào?

### Bước 1 — Chart overview

Cho người dùng thấy cấu trúc tổng thể của lá số trước.

### Bước 2 — Deterministic facts

Nêu các dữ kiện có trực tiếp trong result, không “nhớ lại” hoặc reconstruct từ conversation khác.

### Bước 3 — Traditional interpretation

Giải thích các cung hoặc pattern người dùng quan tâm, dùng ngôn ngữ như:

- “Theo cách đọc truyền thống…”
- “Một cách diễn giải có thể là…”
- “Trong framework này…”

thay vì:

- “Chắc chắn bạn sẽ…”
- “Số bạn bắt buộc…”
- “Điều này chứng minh rằng…”

### Bước 4 — Reflection

Kết thúc bằng các điểm để suy ngẫm hoặc hành động trong đời sống thực, có liên hệ với evidence đã nêu.

---

## Những chủ đề thường được hỏi

Người dùng có thể muốn suy ngẫm về:

- bản thân và cách phản ứng;
- công việc và cách lựa chọn môi trường;
- tài chính ở mức reflection, không phải investment advice;
- quan hệ;
- nhịp thay đổi theo giai đoạn;
- các cung cụ thể trong chart.

Một chart không nên được dùng để kết luận sức khỏe, khả năng sinh sản, tuổi thọ hoặc rủi ro cá nhân như một medical fact.

---

## Những gì Inner Lens không làm

- Không tuyên bố Tử Vi là scientific assessment.
- Không dự đoán chắc chắn tương lai.
- Không chẩn đoán bệnh hoặc mental-health condition.
- Không quyết định nghề nghiệp, đầu tư, tín dụng hoặc vấn đề pháp lý thay người dùng.
- Không sử dụng chart của người khác nếu người dùng không có quyền cung cấp thông tin đó.
- Không dùng memory ngoài current conversation ở phía MCP service.

---

## Prompt gợi ý

> Lập lá số Tử Vi cho tôi. Hãy làm rõ date format và xác nhận đầy đủ thông tin trước khi gọi tool. Sau khi lập xong, hiển thị chart trước rồi mới diễn giải.

> Chỉ trả chart và dữ liệu có cấu trúc, không diễn giải.

> Từ lá số này, phân tích các điểm liên quan đến công việc theo framework truyền thống, nhưng không dự đoán chắc chắn hay quyết định thay tôi.

**CTA:** Mở Inner Lens trong ChatGPT

---

# EN

# Ziwei on Inner Lens

## Chart first. Interpretation second.

Ziwei is a traditional chart system with a rich structure. When a language model reconstructs the chart directly in prose, a small input or calculation error can propagate into many incorrect conclusions.

Inner Lens therefore prioritizes:

**confirmed input → deterministic chart data → twelve-palace presentation → conditional interpretation**

---

## Before the chart is calculated

ChatGPT is designed to confirm details that can affect the chart, including:

- the subject being read;
- birth date and date format;
- local birth time;
- IANA timezone;
- gender when required by the calculation method;
- relevant birthplace/context;
- time basis;
- day-boundary convention near sensitive boundaries.

If a correction changes the date or time branch, that difference should be disclosed before interpretation.

---

## The twelve-palace chart

Inner Lens can produce a structured Ziwei profile and present a **complete twelve-palace chart**.

The visual chart is a presentation layer. The structured result remains the source for chart facts.

If a surface cannot render the visual component, the system should use a text alternative rather than silently omitting the chart.

---

## How should a reading be presented?

### Step 1 — Chart overview

Let the user see the overall structure before interpretation.

### Step 2 — Deterministic facts

State facts that are directly present in the result. Do not reconstruct them from memory or another conversation.

### Step 3 — Traditional interpretation

Explain the palaces or patterns relevant to the user, with language such as:

- “In a traditional reading…”
- “One possible interpretation is…”
- “Within this framework…”

rather than:

- “You will definitely…”
- “Your fate requires…”
- “This proves that…”

### Step 4 — Reflection

End with grounded points for reflection or real-world action tied to the evidence already discussed.

---

## Common areas of reflection

Users may want to explore:

- self-understanding and response patterns;
- work and preferred environments;
- finances as reflection, not investment advice;
- relationships;
- changing themes across periods;
- specific palaces in the chart.

A chart should not be used to establish health status, fertility, life expectancy, or personal risk as a medical fact.

---

## What Inner Lens does not do

- It does not claim that Ziwei is a scientific assessment.
- It does not guarantee future outcomes.
- It does not diagnose medical or mental-health conditions.
- It does not make career, investment, credit, or legal decisions for the user.
- It should not use another person's chart details unless the user has the right to provide them.
- The MCP service does not rely on memory outside the current conversation.

---

## Suggested prompts

> Create my Ziwei chart. Clarify the date format and confirm all required details before calling the tool. Show the chart before interpreting it.

> Return only the chart and structured data, with no interpretation.

> From this chart, explore themes related to work using the traditional framework, but do not guarantee outcomes or make decisions for me.

**CTA:** Open Inner Lens in ChatGPT
