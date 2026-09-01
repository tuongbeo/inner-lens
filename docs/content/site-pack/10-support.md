---
page_key: support
route_vi: /support
route_en: /en/support
nav_group: footer
title_vi: "Hỗ trợ Inner Lens"
title_en: "Inner Lens Support"
description_vi: "Cách xử lý lỗi, báo cáo vấn đề và liên hệ hỗ trợ Inner Lens mà không gửi dữ liệu nhạy cảm không cần thiết."
description_en: "How to troubleshoot issues, report problems, and contact Inner Lens support without sending unnecessary sensitive data."
---

# VI

# Hỗ trợ

## Trước khi báo lỗi

Nếu Inner Lens không phản hồi như mong đợi, hãy kiểm tra:

1. Bạn đã nói rõ muốn dùng **Bát Tự, Tử Vi hay Lục Hào** chưa?
2. ChatGPT đã xác nhận date format, local time và IANA timezone chưa?
3. Nếu dùng solar time, longitude và time basis đã được xác nhận chưa?
4. Nếu nhập Lục Hào, bạn đã cung cấp đúng sáu giá trị theo thứ tự bottom-to-top chưa?
5. Bạn có đang yêu cầu một capability nằm ngoài phạm vi hiện tại không?

Trong nhiều trường hợp, bắt đầu một conversation mới với input rõ ràng giúp loại bỏ context ambiguity.

---

## Service status cơ bản

Bạn có thể kiểm tra:

- Website: `https://inner.lens.io.vn/`
- MCP endpoint: `https://inner.lens.io.vn/mcp`
- Health endpoint: `https://inner.lens.io.vn/health`

Nếu website hoạt động nhưng tool không chạy, lỗi có thể nằm ở connection, host surface hoặc MCP request thay vì landing page.

---

## Khi report bug

Email:

**support@inner.lens.io.vn**

Nên gửi:

- thời điểm xảy ra lỗi và timezone;
- method đang dùng: Bát Tự / Tử Vi / Lục Hào;
- thao tác hoặc prompt ở mức tối thiểu cần tái hiện lỗi;
- error message nếu có;
- Inner Lens version nếu hiển thị;
- host/surface đang sử dụng;
- screenshot đã che personal data nếu cần.

### Không gửi qua email nếu không cần

- ngày giờ sinh đầy đủ;
- private conversation transcript;
- CCCD/hộ chiếu;
- password;
- API key;
- MFA code;
- payment information;
- medical record;
- thông tin nhạy cảm của người khác.

Nếu lỗi chỉ xảy ra với một input cụ thể, hãy gửi **fictional hoặc redacted reproduction** nếu có thể.

---

## Tôi nhập đúng nhưng chart có vẻ khác

Một số nguyên nhân có thể gồm:

- date format khác;
- timezone khác;
- DST handling;
- civil time vs solar time;
- longitude khác;
- `civil-midnight` vs `zi-hour-start`;
- calculation-version change;
- traditional school sử dụng rule khác.

Khi report, hãy mô tả convention bạn kỳ vọng thay vì chỉ gửi kết luận “chart sai”.

---

## Tôi muốn xóa dữ liệu

Inner Lens application không lưu saved chart/profile hoặc conversation history trong database của mình.

Nếu vấn đề liên quan tới ChatGPT conversation history hoặc Memory, sử dụng data controls trong ChatGPT.

Nếu bạn tin rằng một technical log của Inner Lens có thể chứa dữ liệu liên quan đến một incident cụ thể, liên hệ support với thời điểm xảy ra và thông tin kỹ thuật tối thiểu để chúng tôi kiểm tra.

---

## Tôi cần hỗ trợ từ OpenAI

Inner Lens là dịch vụ độc lập.

Các vấn đề sau nên được xử lý qua OpenAI Support:

- ChatGPT account;
- subscription hoặc billing;
- ChatGPT Memory;
- conversation deletion trong ChatGPT;
- Plugin/connection permission ở phía ChatGPT;
- OpenAI policy enforcement.

---

## Safety

Inner Lens không phải emergency hoặc professional-advice service.

Nếu một vấn đề liên quan tới sức khỏe, an toàn, pháp lý hoặc tài chính thực tế, đừng trì hoãn hỗ trợ chuyên môn chỉ để chờ một chart interpretation.

---

## Contact

**support@inner.lens.io.vn**

Khi có thể, hãy dùng subject:

`[Inner Lens Support] <mô tả ngắn>`

---

# EN

# Support

## Before reporting a problem

If Inner Lens does not behave as expected, check:

1. Did you clearly specify **Bazi, Ziwei, or Liuyao**?
2. Did ChatGPT confirm the date format, local time, and IANA timezone?
3. If using solar time, were longitude and the time basis confirmed?
4. If entering Liuyao lines, did you provide exactly six values in bottom-to-top order?
5. Are you requesting a capability outside the current scope?

In many cases, starting a new conversation with clear inputs removes context ambiguity.

---

## Basic service checks

You can check:

- Website: `https://inner.lens.io.vn/`
- MCP endpoint: `https://inner.lens.io.vn/mcp`
- Health endpoint: `https://inner.lens.io.vn/health`

If the website works but a tool does not, the issue may be with the connection, host surface, or MCP request rather than the landing page.

---

## Reporting a bug

Email:

**support@inner.lens.io.vn**

Include:

- when the issue occurred and the timezone;
- the method involved: Bazi / Ziwei / Liuyao;
- the minimum steps or prompt needed to reproduce it;
- the error message, if any;
- the Inner Lens version, if displayed;
- the host or surface you were using;
- a screenshot with personal data redacted, if needed.

### Do not email unless necessary

- full birth date and time;
- private conversation transcripts;
- government IDs or passport numbers;
- passwords;
- API keys;
- MFA codes;
- payment information;
- medical records;
- another person's sensitive data.

If the issue occurs only with a particular input, use a **fictional or redacted reproduction** whenever possible.

---

## My input is correct but the chart looks different

Possible causes include:

- a different date format;
- a different timezone;
- DST handling;
- civil time vs solar time;
- a different longitude;
- `civil-midnight` vs `zi-hour-start`;
- a calculation-version change;
- a traditional school using different rules.

When reporting a discrepancy, describe the convention you expected rather than only stating that “the chart is wrong.”

---

## I want to delete my data

The Inner Lens application does not store saved charts/profiles or conversation history in its database.

For ChatGPT conversation history or Memory, use ChatGPT's data controls.

If you believe an Inner Lens technical log may contain data related to a specific incident, contact support with the incident time and the minimum technical details required to investigate it.

---

## I need help from OpenAI

Inner Lens is an independent service.

The following issues should be handled through OpenAI Support:

- ChatGPT accounts;
- subscriptions or billing;
- ChatGPT Memory;
- conversation deletion in ChatGPT;
- Plugin/connection permissions on the ChatGPT side;
- OpenAI policy enforcement.

---

## Safety

Inner Lens is not an emergency or professional-advice service.

If an issue concerns real-world health, safety, legal, or financial matters, do not delay appropriate professional support while waiting for a chart interpretation.

---

## Contact

**support@inner.lens.io.vn**

When possible, use the subject:

`[Inner Lens Support] <short description>`
