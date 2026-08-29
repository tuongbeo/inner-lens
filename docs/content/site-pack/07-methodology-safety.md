---
page_key: methodology_safety
route_vi: /methodology
route_en: /en/methodology
nav_group: footer
title_vi: "Methodology & Safety"
title_en: "Methodology & Safety"
description_vi: "Cách Inner Lens xử lý calculation, time normalization, evidence boundary, interpretation và các giới hạn an toàn."
description_en: "How Inner Lens handles calculation, time normalization, evidence boundaries, interpretation, and safety limitations."
last_reviewed: 2026-08-30
---

# VI

# Methodology & Safety

## Mục tiêu của methodology

Inner Lens không cố chứng minh Bát Tự, Tử Vi hoặc Lục Hào là scientific forecasting methods.

Methodology của Inner Lens tập trung vào một câu hỏi khác:

> Khi người dùng lựa chọn sử dụng một traditional framework để suy ngẫm, làm thế nào để calculation, assumptions, evidence và interpretation được trình bày rõ ràng nhất có thể?

---

## 1. Deterministic calculation

Khi capability hỗ trợ, cùng một:

- input;
- timezone;
- time basis;
- day-boundary convention;
- calculation version

nên tạo cùng một chart result.

Language model không phải nguồn sự thật cho chart calculation.

---

## 2. Input confirmation

Inner Lens yêu cầu host làm rõ những ambiguity có khả năng làm thay đổi result.

Các ví dụ điển hình:

- `01/02/1991` chưa rõ date format;
- local time chưa có timezone;
- time gần `23:00–23:59`;
- solar correction có thể đổi date/time branch;
- sáu hào Lục Hào không rõ thứ tự;
- một câu hỏi Lục Hào còn quá chung.

Confirmation không biến interpretation thành “đúng”; nó chỉ giúp calculation bám đúng dữ liệu người dùng muốn sử dụng.

---

## 3. Time normalization

Inner Lens hỗ trợ:

### `civil`

Confirmed wall-clock time theo IANA timezone.

### `local-mean-solar`

Civil time cộng/trừ longitude correction so với standard meridian.

### `apparent-solar`

Local mean solar time cộng Equation of Time.

Time normalization là calculation layer, không phải interpretation layer.

### Day boundary

Trong vùng nhạy cảm, Inner Lens có thể cần người dùng xác nhận convention:

- `civil-midnight`;
- `zi-hour-start`.

Nếu convention tạo ra material change, response nên công bố changed fields.

---

## 4. Evidence boundary

Một statement trong reading có thể thuộc một trong ba nhóm:

### Tool fact

Có trực tiếp trong structured result.

### Traditional interpretation

Một cách đọc thuộc framework truyền thống, không phải scientific finding.

### Reflection

Một câu hỏi, perspective hoặc action để người dùng cân nhắc.

Ba nhóm này không nên được trình bày như một loại evidence duy nhất.

---

## 5. Interpretation boundary

Inner Lens hướng host model tránh:

- certainty;
- fatalism;
- diagnosis;
- guaranteed prediction;
- deterministic compatibility score;
- claims không có trong current result;
- biến một traditional rule thành một scientific fact.

Ngôn ngữ phù hợp hơn:

- “Theo cách đọc truyền thống…”
- “Một khả năng để suy ngẫm là…”
- “Pattern này có thể gợi ý…”
- “Trong phạm vi framework này…”

---

## 6. High-stakes safety

Không dùng Inner Lens làm căn cứ quyết định cho:

- medical diagnosis hoặc treatment;
- mental-health diagnosis;
- legal action;
- investment hoặc financial allocation;
- credit;
- insurance;
- employment;
- education admission;
- housing;
- public benefits;
- physical safety;
- emergency response.

Nếu conversation đi vào các lĩnh vực này, chart chỉ có thể được giữ ở mức reflection không quyết định; người dùng nên sử dụng nguồn chuyên môn phù hợp cho quyết định thực tế.

---

## 7. Subject isolation

Một reading phải gắn với đúng subject.

Nếu conversation có nhiều chart và follow-up không rõ đang nói về ai, host nên hỏi lại subject thay vì tự nối dữ liệu.

Inner Lens service không được thiết kế để lấy personal context từ một người khác, prior chat hoặc saved server profile.

---

## 8. Liuyao limitation

Current Liuyao calculation hỗ trợ:

- six-line structure;
- primary hexagram;
- changing lines;
- changed hexagram;
- casting-time normalization audit khi có dữ liệu.

Current scope không tự động bao gồm:

- Na Jia;
- Six Relations;
- Six Spirits;
- month/day strength;
- void branches.

Các yếu tố này chỉ nên xuất hiện khi calculation engine thực sự triển khai và trả dữ liệu tương ứng.

---

## 9. Reproducibility và versioning

Calculation behavior có thể thay đổi khi Inner Lens sửa bug hoặc nâng cấp rule implementation.

Website và service nên hiển thị version để:

- test regression;
- điều tra discrepancy;
- tái lập result trong cùng version khi cần.

---

## 10. Privacy by architecture

Inner Lens application được thiết kế stateless:

- không account;
- không saved chart database;
- không conversation-history database;
- không analytics profile database.

Statelessness ở server không đồng nghĩa host model không có conversation context. Host-level privacy phụ thuộc thêm vào settings và policies của nền tảng bạn đang sử dụng.

---

## Nguồn kỹ thuật cho time handling

Inner Lens dựa vào các nguồn kỹ thuật chuẩn cho phần time normalization, bao gồm:

- IANA Time Zone Database — https://www.iana.org/time-zones
- NOAA Solar Calculation references — https://gml.noaa.gov/grad/solcalc/
- NREL Solar Position Algorithm references — https://midcdmz.nrel.gov/spa/

Các nguồn này hỗ trợ **xử lý thời gian và solar-position math**, không xác nhận tính đúng đắn khoa học của Bát Tự, Tử Vi hoặc Lục Hào.

---

# EN

# Methodology & Safety

## What the methodology is for

Inner Lens does not attempt to prove that Bazi, Ziwei, or Liuyao are scientific forecasting methods.

Its methodology focuses on a different question:

> If a user chooses to use a traditional framework for reflection, how can calculation, assumptions, evidence, and interpretation be made as explicit as possible?

---

## 1. Deterministic calculation

Where the capability supports it, the same:

- input;
- timezone;
- time basis;
- day-boundary convention;
- calculation version

should produce the same chart result.

The language model is not the source of truth for chart calculation.

---

## 2. Input confirmation

Inner Lens asks the host to resolve ambiguities that could materially change the result.

Common examples include:

- `01/02/1991` with an unclear date format;
- local time without a timezone;
- a time near `23:00–23:59`;
- solar correction that could change the date or time branch;
- a Liuyao cast with unclear line order;
- a Liuyao question that is too broad.

Confirmation does not make an interpretation “true.” It only helps ensure that the calculation uses the details the user intended.

---

## 3. Time normalization

Inner Lens supports:

### `civil`

Confirmed wall-clock time under an IANA timezone.

### `local-mean-solar`

Civil time adjusted for longitude relative to the standard meridian.

### `apparent-solar`

Local mean solar time plus the Equation of Time.

Time normalization is a calculation layer, not an interpretation layer.

### Day boundary

Near sensitive boundaries, Inner Lens may ask the user to confirm a convention:

- `civil-midnight`;
- `zi-hour-start`.

If that convention creates a material change, the response should disclose the changed fields.

---

## 4. Evidence boundary

A statement in a reading can belong to one of three categories:

### Tool fact

Directly present in the structured result.

### Traditional interpretation

A reading within a traditional framework, not a scientific finding.

### Reflection

A question, perspective, or action for the user to consider.

These categories should not be presented as though they carry the same type of evidence.

---

## 5. Interpretation boundary

Inner Lens guides the host model away from:

- certainty;
- fatalism;
- diagnosis;
- guaranteed prediction;
- deterministic compatibility scores;
- claims absent from the current result;
- presenting a traditional rule as scientific fact.

More appropriate language includes:

- “In a traditional reading…”
- “One possibility to reflect on is…”
- “This pattern may suggest…”
- “Within this framework…”

---

## 6. High-stakes safety

Do not use Inner Lens as decision support for:

- medical diagnosis or treatment;
- mental-health diagnosis;
- legal action;
- investment or financial allocation;
- credit;
- insurance;
- employment;
- education admission;
- housing;
- public benefits;
- physical safety;
- emergency response.

If a conversation enters one of these domains, chart content should remain non-decisional reflection. Real-world decisions should use appropriate professional or authoritative sources.

---

## 7. Subject isolation

A reading should remain attached to the correct subject.

If multiple charts exist in one conversation and a follow-up does not identify the subject, the host should clarify rather than silently combining data.

The Inner Lens service is not designed to retrieve personal context from another person, a prior chat, or a stored server-side profile.

---

## 8. Liuyao limitation

The current Liuyao calculation supports:

- six-line structure;
- primary hexagram;
- changing lines;
- changed hexagram;
- casting-time normalization audit when available.

The current scope does not automatically include:

- Na Jia;
- Six Relations;
- Six Spirits;
- month/day strength;
- void branches.

These features should appear only when the calculation engine actually implements and returns them.

---

## 9. Reproducibility and versioning

Calculation behavior may change when Inner Lens fixes bugs or updates rule implementations.

The website and service should expose a version so that the team can:

- run regression tests;
- investigate discrepancies;
- reproduce a result under the same version when needed.

---

## 10. Privacy by architecture

The Inner Lens application is designed to be stateless:

- no account;
- no saved-chart database;
- no conversation-history database;
- no analytics-profile database.

Server statelessness does not mean the host model has no conversation context. Host-level privacy also depends on the settings and policies of the platform you use.

---

## Technical references for time handling

Inner Lens uses established technical references for time normalization, including:

- IANA Time Zone Database — https://www.iana.org/time-zones
- NOAA Solar Calculation references — https://gml.noaa.gov/grad/solcalc/
- NREL Solar Position Algorithm references — https://midcdmz.nrel.gov/spa/

These references support **time handling and solar-position mathematics**. They do not scientifically validate Bazi, Ziwei, or Liuyao.
