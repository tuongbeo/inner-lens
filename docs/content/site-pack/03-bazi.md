---
page_key: bazi
route_vi: /bazi
route_en: /en/bazi
nav_group: methods
title_vi: "Bát Tự trên Inner Lens"
title_en: "Bazi on Inner Lens"
description_vi: "Lập Bát Tự từ thông tin sinh đã xác nhận, xem context theo thời gian và so sánh cấu trúc giữa hai profile mà không chấm điểm định mệnh."
description_en: "Create a Bazi profile from confirmed birth details, explore time context, and compare two profiles without deterministic fate scoring."
---

# VI

# Bát Tự trên Inner Lens

## Một cấu trúc để quan sát, không phải bản án về tương lai

Bát Tự — thường được gọi là Four Pillars — sử dụng thông tin ngày và giờ sinh để tạo một cấu trúc gồm các trụ thời gian và các mối quan hệ truyền thống giữa chúng.

Inner Lens tập trung vào hai việc:

1. **tính chart data nhất quán từ input và convention đã xác nhận**;
2. **giữ traditional interpretation tách khỏi deterministic chart facts**.

---

## Inner Lens cần những gì?

Tùy time basis bạn chọn, ChatGPT có thể cần xác nhận:

- ngày sinh;
- giờ sinh địa phương;
- calendar convention nếu có liên quan;
- giới tính nếu calculation method cần;
- IANA timezone;
- birthplace label;
- longitude nếu bạn chủ động chọn solar-time correction;
- day-boundary convention nếu thời điểm nằm gần vùng có thể làm thay đổi ngày hoặc time branch.

Không phải mọi request đều cần longitude. Với `civil` time, confirmed local time và IANA timezone thường là nền tảng chính.

---

## Ba time basis

### Civil time

Dùng wall-clock time đã xác nhận trong IANA timezone tương ứng.

### Local mean solar time

Điều chỉnh civil time theo longitude so với standard meridian.

### Apparent solar time

Bổ sung Equation of Time lên local mean solar time.

Inner Lens không tự quyết định solar correction “đúng hơn” cho mọi trường phái. Nếu correction tạo ra material change, khác biệt cần được nêu ra để người dùng biết convention nào đang được dùng.

---

## Bạn có thể làm gì với Bát Tự?

### Lập personal profile

Tạo Bazi raw profile từ birth details đã xác nhận và sử dụng structured result làm nguồn cho phần giải thích tiếp theo.

### Xem context theo năm và đại vận

Sau khi profile đã được tính trong conversation hiện tại, Inner Lens có thể trả active-decade và annual-pillar context để ChatGPT thảo luận theo hướng reflection.

Đây là **context truyền thống**, không phải xác suất thống kê về việc một sự kiện sẽ xảy ra.

### So sánh hai profile

Inner Lens có thể so sánh một số cấu trúc giữa hai Bazi profile đã được tính và xác nhận trong cùng conversation.

Mục tiêu là làm rõ các điểm để thảo luận, **không tạo compatibility score và không quyết định chất lượng của một mối quan hệ**.

---

## Cách đọc kết quả

Một response tốt nên có ba lớp:

### 1. Chart facts

Ví dụ: pillar, branch, element hoặc structural relation thực sự có trong structured result.

### 2. Traditional interpretation

Giải thích một rule hoặc một cách đọc thuộc hệ thống truyền thống và nói rõ đây là interpretation.

### 3. Reflection

Chuyển interpretation thành câu hỏi hoặc góc nhìn để người dùng cân nhắc trong thực tế.

Nếu một claim không có chart evidence hoặc nằm ngoài calculation scope, nó không nên được trình bày như dữ kiện.

---

## Những gì Inner Lens không làm

- Không dự đoán chắc chắn bạn sẽ giàu, nghèo, kết hôn, ly hôn hoặc gặp một sự kiện cụ thể.
- Không dùng Bát Tự để đưa ra quyết định đầu tư, chẩn đoán sức khỏe hoặc quyết định pháp lý.
- Không xếp hạng con người bằng chart.
- Không tạo compatibility/fate score.
- Không dùng một profile từ conversation khác ở phía server.
- Không coi traditional interpretation là kết luận khoa học.

---

## Prompt gợi ý

> Lập Bát Tự cho tôi. Trước tiên hãy xác nhận toàn bộ ngày, giờ, múi giờ và convention cần thiết; sau đó trình bày chart facts trước khi diễn giải.

> Dùng Bát Tự vừa lập để xem context của năm 2026. Phân biệt rõ dữ liệu từ tool và traditional interpretation.

> So sánh hai Bát Tự này để tìm các điểm đáng suy ngẫm. Không chấm điểm độ hợp và không kết luận tương lai của mối quan hệ.

**CTA:** Mở Inner Lens trong ChatGPT

---

# EN

# Bazi on Inner Lens

## A structure to observe, not a verdict on the future

Bazi — often called the Four Pillars — uses birth date and time information to construct a traditional time-based chart and relationships among its components.

Inner Lens focuses on two things:

1. **calculating chart data consistently from confirmed inputs and conventions**;
2. **keeping traditional interpretation separate from deterministic chart facts**.

---

## What does Inner Lens need?

Depending on the time basis you choose, ChatGPT may need to confirm:

- birth date;
- local birth time;
- calendar convention when relevant;
- gender when required by the calculation method;
- IANA timezone;
- birthplace label;
- longitude if you explicitly choose solar-time correction;
- day-boundary convention when the time is close to a boundary that could change the date or time branch.

Not every request needs longitude. With `civil` time, confirmed local time and an IANA timezone are normally the primary inputs.

---

## Three time bases

### Civil time

Uses the confirmed wall-clock time under the relevant IANA timezone.

### Local mean solar time

Adjusts civil time for longitude relative to the standard meridian.

### Apparent solar time

Adds the Equation of Time to local mean solar time.

Inner Lens does not assume that one solar correction is universally “more correct” across all traditions. If a correction creates a material chart change, that difference should be disclosed so the user knows which convention is being used.

---

## What can you do with Bazi?

### Create a personal profile

Generate a Bazi raw profile from confirmed birth details and use the structured result as the source for later explanation.

### Explore annual and decade context

After a profile has been calculated in the current conversation, Inner Lens can return active-decade and annual-pillar context for reflective discussion.

This is **traditional context**, not a statistical probability that an event will occur.

### Compare two profiles

Inner Lens can compare selected structures between two Bazi profiles that were both calculated and confirmed in the same conversation.

The goal is to surface points for discussion, **not to generate a compatibility score or determine the quality of a relationship**.

---

## How to read the result

A strong response should have three layers:

### 1. Chart facts

For example, a pillar, branch, element, or structural relationship that actually appears in the structured result.

### 2. Traditional interpretation

An explanation of a traditional rule or reading, clearly labeled as interpretation.

### 3. Reflection

A question or perspective the user can consider in real life.

If a claim is not supported by chart evidence or lies outside the calculation scope, it should not be presented as a fact.

---

## What Inner Lens does not do

- It does not guarantee that you will become rich, poor, marry, divorce, or experience a specific event.
- It does not use Bazi to make investment decisions, diagnose health conditions, or give legal direction.
- It does not rank people by chart.
- It does not create a compatibility or fate score.
- It does not use a server-side profile from another conversation.
- It does not present traditional interpretation as scientific conclusion.

---

## Suggested prompts

> Create my Bazi profile. First confirm the complete date, time, timezone, and any relevant convention; then show chart facts before interpretation.

> Use the Bazi profile we just created to explore the context for 2026. Keep tool data and traditional interpretation clearly separated.

> Compare these two Bazi profiles for points worth reflecting on. Do not rate compatibility or determine the future of the relationship.

**CTA:** Open Inner Lens in ChatGPT
