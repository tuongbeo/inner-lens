---
page_key: about
route_vi: /about
route_en: /en/about
nav_group: primary
title_vi: "Về Inner Lens"
title_en: "About Inner Lens"
description_vi: "Vì sao Inner Lens tách calculation khỏi interpretation và đặt giới hạn rõ ràng cho các hệ thống Bát Tự, Tử Vi và Lục Hào."
description_en: "Why Inner Lens separates calculation from interpretation and sets clear boundaries around Bazi, Ziwei, and Liuyao."
---

# VI

# Về Inner Lens

## Một công cụ để suy ngẫm, không phải một cỗ máy tiên đoán

Inner Lens được xây dựng để giải quyết một vấn đề rất cụ thể: khi các hệ thống truyền thống như **Bát Tự, Tử Vi và Lục Hào** được đưa vào một cuộc trò chuyện với AI, calculation, assumption và interpretation rất dễ bị trộn lẫn.

Inner Lens tách chúng thành các lớp rõ ràng:

1. **Thông tin do người dùng xác nhận**
2. **Dữ liệu được calculation engine tạo ra**
3. **Traditional interpretation do ChatGPT diễn giải**
4. **Reflection/action do người dùng tự cân nhắc**

Mục tiêu không phải làm cho một hệ thống truyền thống trở thành “khoa học”, mà là làm cho quá trình sử dụng nó **minh bạch hơn, nhất quán hơn và ít tạo cảm giác chắc chắn giả hơn**.

---

## Nguyên tắc thiết kế

### Calculation không nên được model tự đoán

Những dữ kiện có thể được tính từ calendar, timezone, time convention hoặc chart rules nên đến từ calculation tool thay vì để language model tự dựng lại.

### Interpretation phải chỉ ra nó là interpretation

Một traditional rule hoặc cách đọc chart không nên được trình bày giống như một sự thật khoa học hay một kết quả đã được kiểm chứng thực nghiệm.

### Ambiguity phải được xử lý trước tool call

`01/02/1991` có thể được hiểu theo nhiều date format. `23:30` có thể nằm ở một vùng nhạy cảm với day-boundary convention. Một birthplace không nên tự động bị chuyển thành longitude nếu người dùng chưa xác nhận.

Inner Lens ưu tiên hỏi và xác nhận trước khi calculation.

### Context phải có ranh giới

Inner Lens được thiết kế để sử dụng **thông tin và kết quả Inner Lens trong conversation hiện tại** cho mỗi reading. Dịch vụ không có user profile database và không dựa vào saved profile ở phía server.

---

## Inner Lens hoạt động ở đâu?

Inner Lens là một dịch vụ độc lập kết nối với compatible host qua **Model Context Protocol (MCP)**.

Trong ChatGPT, host có thể:

- làm rõ và xác nhận input;
- gọi Inner Lens tool;
- nhận structured result;
- hiển thị chart;
- diễn giải result theo conversation.

Inner Lens không phải là OpenAI hoặc ChatGPT và không tuyên bố được OpenAI tạo ra, vận hành, tài trợ hoặc chứng nhận.

---

## Capability hiện tại

### Bát Tự

- Personal Bazi profile
- Civil / local mean solar / apparent solar time basis
- Day-boundary sensitivity
- Active decade and annual context
- Two-profile structural comparison context
- Visual chart presentation

### Tử Vi

- Personal Ziwei profile
- Complete 12-palace chart
- Structured chart data
- Accessible visual/text presentation
- Time and boundary confirmation flow

### Lục Hào

- New three-coin virtual cast
- Existing six-line cast input
- Primary hexagram
- Changing lines
- Changed hexagram
- Casting-time normalization audit when provided

Capability hiện tại **không nên bị mô tả rộng hơn implementation thực tế**. Các calendrical Liuyao feature như Na Jia, Six Relations, Six Spirits, month/day strength hoặc void branches không được xem là đã có nếu calculation engine chưa cung cấp chúng.

---

## Không có “fate score”

Inner Lens không tạo một con số để nói:

- một người “tốt” hay “xấu”;
- hai người “hợp bao nhiêu phần trăm”;
- một năm chắc chắn tốt hay xấu;
- một sự kiện chắc chắn sẽ xảy ra;
- một quyết định có nên được thực hiện chỉ vì chart.

Một hệ thống reflection hữu ích hơn khi nó giữ được **context, uncertainty và quyền quyết định của người dùng**.

---

## Một sản phẩm stateless

Inner Lens không yêu cầu account riêng và không có application database lưu:

- birth profile;
- chart history;
- casting history;
- conversation history;
- user analytics profile.

Dữ liệu cần thiết được xử lý để trả kết quả cho request hiện tại. Infrastructure provider có thể xử lý technical metadata cần thiết để vận hành và bảo vệ dịch vụ; xem Privacy Policy để biết chi tiết.

---

## Tuyên bố phạm vi

Inner Lens không phải:

- scientific personality assessment;
- mental-health assessment;
- diagnostic tool;
- medical, legal or financial adviser;
- employment, credit, insurance, housing or education decision system;
- emergency service;
- guaranteed forecasting service.

Nó là một **structured reflection tool** cho những người muốn tiếp cận các hệ thống truyền thống với cách trình bày rõ ràng hơn về dữ kiện, diễn giải và giới hạn.

---

# EN

# About Inner Lens

## A tool for reflection, not a prediction machine

Inner Lens was built around a specific problem: when traditional systems such as **Bazi, Ziwei, and Liuyao** are brought into an AI conversation, calculation, assumptions, and interpretation can easily become mixed together.

Inner Lens separates them into distinct layers:

1. **Details confirmed by the user**
2. **Data produced by the calculation engine**
3. **Traditional interpretation explained by ChatGPT**
4. **Reflection or action considered by the user**

The goal is not to turn a traditional system into “science.” The goal is to make the experience **more transparent, more consistent, and less likely to create false certainty**.

---

## Design principles

### The model should not improvise calculations

Facts that can be derived from calendar rules, timezone handling, time conventions, or chart logic should come from a calculation tool rather than being reconstructed by a language model.

### Interpretation should identify itself as interpretation

A traditional rule or chart reading should not be presented as though it were a scientific fact or an empirically validated conclusion.

### Ambiguity should be resolved before a tool call

`01/02/1991` can be interpreted under different date formats. `23:30` may sit near a day-boundary convention. A birthplace should not silently become a longitude without confirmation.

Inner Lens is designed to clarify and confirm before calculating.

### Context needs boundaries

Inner Lens is designed to use **details and Inner Lens results from the current conversation** for each reading. The service has no user-profile database and does not rely on a stored server-side profile.

---

## Where does Inner Lens run?

Inner Lens is an independent service that connects to a compatible host through the **Model Context Protocol (MCP)**.

Inside ChatGPT, the host can:

- clarify and confirm inputs;
- call an Inner Lens tool;
- receive a structured result;
- display a chart;
- interpret the result in the conversation.

Inner Lens is not OpenAI or ChatGPT and does not claim to be created, operated, sponsored, certified, or endorsed by OpenAI.

---

## Current capabilities

### Bazi

- Personal Bazi profile
- Civil / local mean solar / apparent solar time basis
- Day-boundary sensitivity
- Active-decade and annual context
- Two-profile structural comparison context
- Visual chart presentation

### Ziwei

- Personal Ziwei profile
- Complete 12-palace chart
- Structured chart data
- Accessible visual/text presentation
- Time and boundary confirmation flow

### Liuyao

- New three-coin virtual cast
- Existing six-line cast input
- Primary hexagram
- Changing lines
- Changed hexagram
- Casting-time normalization audit when provided

Current capability **should not be described more broadly than the implementation**. Calendrical Liuyao features such as Na Jia, Six Relations, Six Spirits, month/day strength, or void branches should not be represented as available unless the calculation engine actually supplies them.

---

## No “fate score”

Inner Lens does not generate a number that says:

- a person is objectively “good” or “bad”;
- two people are “X% compatible”;
- a year will certainly be good or bad;
- an event will certainly happen;
- a decision should be made solely because of a chart.

A reflection system is more useful when it preserves **context, uncertainty, and user agency**.

---

## A stateless product

Inner Lens does not require a separate account and has no application database storing:

- birth profiles;
- chart history;
- casting history;
- conversation history;
- user analytics profiles.

Required data is processed to return the result for the current request. Infrastructure providers may process technical metadata necessary to operate and protect the service; see the Privacy Policy for details.

---

## Scope statement

Inner Lens is not a:

- scientific personality assessment;
- mental-health assessment;
- diagnostic tool;
- medical, legal, or financial adviser;
- employment, credit, insurance, housing, or education decision system;
- emergency service;
- guaranteed forecasting service.

It is a **structured reflection tool** for people who want to engage with traditional systems while keeping chart facts, interpretation, and limitations explicit.
