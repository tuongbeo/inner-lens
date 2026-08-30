---
page_key: how_it_works
route_vi: /how-it-works
route_en: /en/how-it-works
nav_group: primary
title_vi: "Inner Lens hoạt động như thế nào"
title_en: "How Inner Lens works"
description_vi: "Từ việc xác nhận input đến MCP calculation, structured result, chart presentation và conditional interpretation."
description_en: "From input confirmation to MCP calculation, structured results, chart presentation, and conditional interpretation."
---

# VI

# Inner Lens hoạt động như thế nào

## Một conversation, nhiều lớp trách nhiệm

Inner Lens không cố gắng làm tất cả mọi việc trong một component.

Luồng cơ bản:

```text
Bạn
↓
ChatGPT làm rõ và xác nhận
↓
Inner Lens MCP tool
↓
Input validation
↓
Time normalization + calculation
↓
Structured result
↓
Chart / text presentation
↓
ChatGPT diễn giải có điều kiện
↓
Bạn tự cân nhắc
```

---

## 1. Bạn bắt đầu bằng một mục tiêu

Ví dụ:

- lập Bát Tự;
- lập Tử Vi;
- xem context một năm;
- so sánh hai Bát Tự;
- gieo một quẻ Lục Hào;
- tính một quẻ sáu hào đã có.

Câu hỏi càng cụ thể thì conversation càng dễ giữ đúng scope.

---

## 2. ChatGPT làm rõ ambiguity

Một tool call không nên xảy ra chỉ vì “có vẻ đủ dữ liệu”.

Các điểm có thể cần xác nhận:

- date format;
- local date/time;
- timezone;
- subject;
- gender nếu calculation yêu cầu;
- time basis;
- longitude cho solar-time mode;
- day-boundary convention;
- thứ tự sáu hào Lục Hào;
- một câu hỏi Lục Hào cụ thể.

---

## 3. Inner Lens nhận input qua MCP

Inner Lens là một remote MCP service. Tool input được validate trước khi calculation.

Service hiện không cần:

- Inner Lens user account;
- password;
- payment card;
- một OpenAI API key của người dùng;
- một database profile của người dùng.

---

## 4. Time normalization được xử lý riêng

Đối với chart phụ thuộc thời gian, Inner Lens tách time normalization khỏi language model.

Hệ thống có thể:

- resolve IANA timezone semantics;
- xử lý DST theo timezone data;
- dùng civil time;
- điều chỉnh local mean solar time theo longitude;
- bổ sung Equation of Time cho apparent solar time;
- ghi nhận boundary sensitivity.

Nếu convention thay đổi một field quan trọng, sự thay đổi đó cần được công bố thay vì âm thầm thay chart.

---

## 5. Calculation trả structured result

Structured result là nguồn cho:

- chart facts;
- chart rendering;
- follow-up context tools;
- interpretation trong conversation.

Language model không nên reconstruct raw chart từ trí nhớ hoặc từ một conversation khác.

---

## 6. Chart được trình bày độc lập với reasoning

Inner Lens hỗ trợ visual chart presentation và text alternative.

Điều này tạo hai lợi ích:

1. người dùng có thể kiểm tra cấu trúc chart trước phần prose;
2. accessibility hoặc UI limitation không làm mất thông tin cốt lõi.

---

## 7. ChatGPT diễn giải

Inner Lens không vận hành một LLM riêng để viết prediction.

Host model sử dụng structured result để tạo phần giải thích. Một response đúng nguyên tắc phải phân biệt:

**Tool evidence**  
với  
**Traditional interpretation**

và giữ cách diễn đạt conditional.

---

## 8. Follow-up dùng result trong conversation hiện tại

Một Bazi raw profile vừa tạo có thể được chuyển tiếp cho:

- life-cycle context;
- annual context;
- compatibility structure.

Cách này giảm nhu cầu “đoán lại” chart.

Inner Lens server không lưu profile để lấy lại ở conversation sau.

---

## Host memory và server statelessness là hai việc khác nhau

Inner Lens không có server-side profile database.

Tuy nhiên, MCP server không thể tự thay đổi account-level Memory hoặc context behavior của ChatGPT. Nếu bạn cần isolation ở host level, hãy sử dụng các control do ChatGPT cung cấp, ví dụ Temporary Chat hoặc Memory settings phù hợp.

---

## Nguyên tắc cuối cùng

> **Inner Lens chịu trách nhiệm cho structured calculation trong capability của nó. ChatGPT chịu trách nhiệm trình bày và diễn giải. Người dùng giữ quyền quyết định.**

---

# EN

# How Inner Lens works

## One conversation, multiple layers of responsibility

Inner Lens does not try to do everything inside one component.

The basic flow is:

```text
You
↓
ChatGPT clarifies and confirms
↓
Inner Lens MCP tool
↓
Input validation
↓
Time normalization + calculation
↓
Structured result
↓
Chart / text presentation
↓
ChatGPT gives a conditional interpretation
↓
You decide what it means for you
```

---

## 1. Start with a goal

For example:

- create a Bazi profile;
- create a Ziwei chart;
- explore annual context;
- compare two Bazi profiles;
- create a Liuyao cast;
- calculate an existing six-line cast.

A more concrete question makes it easier to keep the conversation within scope.

---

## 2. ChatGPT resolves ambiguity

A tool call should not happen merely because the input “looks complete.”

Details that may require confirmation include:

- date format;
- local date/time;
- timezone;
- subject;
- gender when required by the calculation;
- time basis;
- longitude for solar-time modes;
- day-boundary convention;
- Liuyao line order;
- one concrete Liuyao question.

---

## 3. Inner Lens receives input through MCP

Inner Lens is a remote MCP service. Tool inputs are validated before calculation.

The service currently does not require:

- an Inner Lens user account;
- a password;
- payment-card details;
- a user's OpenAI API key;
- a stored user-profile database.

---

## 4. Time normalization is handled separately

For time-sensitive charts, Inner Lens keeps time normalization out of the language model.

The system can:

- resolve IANA timezone semantics;
- account for DST through timezone data;
- use civil time;
- adjust local mean solar time for longitude;
- add the Equation of Time for apparent solar time;
- record boundary sensitivity.

If a convention changes a material field, that change should be disclosed instead of silently changing the chart.

---

## 5. Calculation returns a structured result

The structured result becomes the source for:

- chart facts;
- chart rendering;
- follow-up context tools;
- interpretation inside the conversation.

The language model should not reconstruct a raw chart from memory or from another conversation.

---

## 6. Chart presentation is separate from reasoning

Inner Lens supports visual chart presentation and a text alternative.

This provides two benefits:

1. users can inspect chart structure before prose interpretation;
2. accessibility or UI limitations do not remove the core information.

---

## 7. ChatGPT interprets

Inner Lens does not operate a separate LLM to write predictions.

The host model uses the structured result to explain the chart. A response that follows the product principles should distinguish:

**Tool evidence**  
from  
**Traditional interpretation**

and keep interpretive language conditional.

---

## 8. Follow-ups reuse the current conversation result

A Bazi raw profile created in the current conversation can be passed to:

- life-cycle context;
- annual context;
- compatibility structure.

This reduces the need to “guess the chart again.”

The Inner Lens server does not save that profile for retrieval in a later conversation.

---

## Host memory and server statelessness are different things

Inner Lens has no server-side profile database.

However, an MCP server cannot change account-level Memory or context behavior in ChatGPT. If you need host-level isolation, use the controls available in ChatGPT, such as Temporary Chat or appropriate Memory settings.

---

## The core principle

> **Inner Lens is responsible for structured calculation within its supported capability. ChatGPT is responsible for presentation and interpretation. You keep the decision.**
