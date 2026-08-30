---
page_key: privacy
route_vi: /privacy
route_en: /en/privacy
nav_group: legal
title_vi: "Chính sách quyền riêng tư"
title_en: "Privacy Policy"
description_vi: "Cách Inner Lens xử lý dữ liệu khi cung cấp website và MCP tools."
description_en: "How Inner Lens handles data when providing its website and MCP tools."
last_updated: 2026-08-30
---

# VI

# Chính sách quyền riêng tư

**Cập nhật lần cuối: 30/08/2026**

Chính sách này mô tả cách Inner Lens xử lý dữ liệu khi bạn truy cập website hoặc sử dụng các Inner Lens tools thông qua một compatible host như ChatGPT.

## 1. Phạm vi

Chính sách áp dụng cho:

- website `inner.lens.io.vn`;
- Inner Lens MCP service;
- dữ liệu được gửi tới Inner Lens tools để thực hiện calculation hoặc tạo presentation.

Việc ChatGPT hoặc một host khác xử lý conversation của bạn tuân theo chính sách, cài đặt và điều khoản riêng của host đó.

## 2. Dữ liệu Inner Lens có thể xử lý

Tùy workflow, Inner Lens có thể nhận:

- nội dung câu hỏi hoặc reflection prompt cần thiết cho tool;
- ngày và giờ sinh;
- ngày và giờ gieo quẻ;
- giới tính khi calculation method yêu cầu;
- IANA timezone;
- birthplace label hoặc casting-location label;
- longitude khi người dùng chọn một solar-time basis cần longitude;
- sáu line values của một Liuyao cast đã có;
- structured chart object đã được tạo trước đó trong cùng conversation để thực hiện follow-up calculation hoặc rendering;
- version và technical request metadata cần thiết để vận hành service.

## 3. Dữ liệu chúng tôi không yêu cầu cho service

Inner Lens không yêu cầu bạn cung cấp cho calculation:

- payment-card details;
- bank credentials;
- password;
- MFA code;
- government-issued identification number;
- passport number;
- tax identification number;
- medical record;
- health diagnosis;
- biometric template.

Nếu một conversation chứa các dữ liệu đó, không gửi chúng cho Inner Lens trừ khi một capability tương lai thực sự cần và có policy riêng — capability hiện tại không cần các dữ liệu này.

## 4. Mục đích xử lý

Inner Lens sử dụng input để:

- validate request;
- normalize time khi cần;
- calculate Bazi, Ziwei hoặc Liuyao data trong capability hiện tại;
- tạo chart hoặc text presentation;
- tạo follow-up structured context từ result đã có;
- bảo vệ, chẩn đoán và duy trì reliability của service.

Inner Lens không sử dụng input của bạn để:

- bán dữ liệu;
- chạy targeted advertising;
- xây dựng advertising profile;
- huấn luyện một Inner Lens machine-learning model;
- quyết định eligibility cho credit, employment, insurance, housing, education hoặc public benefit.

## 5. Storage và stateless architecture

Inner Lens application không có user account database và không lưu:

- user profile;
- birth profile;
- saved chart;
- casting history;
- conversation history;
- analytics profile.

Tool request được xử lý để trả result cho request hiện tại.

Infrastructure vận hành có thể tạo limited technical logs hoặc security metadata. Inner Lens được thiết kế để không cố ý ghi full tool payload vào application logs. Technical logs, nếu có, được giữ theo cấu hình vận hành, nhu cầu security/reliability và nghĩa vụ pháp lý áp dụng.

## 6. Infrastructure và bên thứ ba

Inner Lens sử dụng Cloudflare trong hạ tầng cung cấp service. Dữ liệu request có thể đi qua hệ thống của infrastructure provider để routing, security và execution.

Nếu bạn dùng Inner Lens trong ChatGPT, OpenAI xử lý conversation và host-level data theo chính sách và account settings của OpenAI. Inner Lens không kiểm soát account-level ChatGPT Memory hoặc data controls.

## 7. Không geocode ngầm

Inner Lens không cần tự động chuyển một birthplace thành precise location cho mọi request.

Nếu một calculation cần longitude cho solar-time basis, người dùng/host phải cung cấp hoặc xác nhận longitude phù hợp thay vì Inner Lens âm thầm suy ra vị trí chính xác từ một địa danh.

## 8. Dữ liệu của người khác

Chỉ cung cấp personal data của người khác khi bạn có quyền hoặc sự đồng ý phù hợp để làm vậy.

Không sử dụng Inner Lens để thu thập, suy đoán hoặc đánh giá sensitive traits của người khác cho quyết định hệ trọng.

## 9. Security

Production service sử dụng HTTPS.

Chúng tôi áp dụng các biện pháp kỹ thuật và vận hành phù hợp để giảm truy cập trái phép, abuse và leakage. Tuy nhiên, không có hệ thống Internet nào có thể được bảo đảm an toàn tuyệt đối.

## 10. Quyền và yêu cầu về dữ liệu

Vì Inner Lens không duy trì account hoặc kho saved user profile, thông thường chúng tôi không có stored profile để export hoặc delete.

Nếu bạn muốn:

- hỏi Inner Lens đang xử lý loại dữ liệu nào;
- báo cáo privacy concern;
- yêu cầu kiểm tra một technical log có liên quan đến sự cố cụ thể;
- gửi một data-rights request theo luật áp dụng;

hãy liên hệ:

**support@inner.lens.io.vn**

Để quản lý conversation history, Memory hoặc dữ liệu do ChatGPT lưu, sử dụng các control do OpenAI cung cấp.

## 11. Trẻ em

Inner Lens không hướng tới trẻ em dưới 13 tuổi.

Người dùng phải đồng thời đáp ứng age requirement của host platform và pháp luật áp dụng tại nơi mình sinh sống.

## 12. Thay đổi chính sách

Chúng tôi có thể cập nhật Privacy Policy khi capability, infrastructure hoặc legal requirement thay đổi.

Ngày cập nhật mới nhất sẽ được ghi ở đầu trang.

## 13. Liên hệ

Privacy questions và security reports:

**support@inner.lens.io.vn**

---

# EN

# Privacy Policy

**Last updated: August 30, 2026**

This policy describes how Inner Lens handles data when you visit the website or use Inner Lens tools through a compatible host such as ChatGPT.

## 1. Scope

This policy applies to:

- the `inner.lens.io.vn` website;
- the Inner Lens MCP service;
- data sent to Inner Lens tools for calculation or presentation.

ChatGPT or another host handles your conversation under that host's own policies, settings, and terms.

## 2. Data Inner Lens may process

Depending on the workflow, Inner Lens may receive:

- the question text or reflection prompt required by a tool;
- birth date and time;
- casting date and time;
- gender when required by the calculation method;
- IANA timezone;
- a birthplace label or casting-location label;
- longitude when the user selects a solar-time basis that requires it;
- six line values from an existing Liuyao cast;
- a structured chart object created earlier in the same conversation for follow-up calculation or rendering;
- version and technical request metadata needed to operate the service.

## 3. Data we do not require for the service

Inner Lens does not require the following for its current calculations:

- payment-card details;
- bank credentials;
- passwords;
- MFA codes;
- government-issued identification numbers;
- passport numbers;
- tax identification numbers;
- medical records;
- health diagnoses;
- biometric templates.

If a conversation contains these data, do not send them to Inner Lens unless a future capability genuinely requires them and has a specific policy. Current capabilities do not require them.

## 4. Purposes of processing

Inner Lens uses inputs to:

- validate a request;
- normalize time when required;
- calculate Bazi, Ziwei, or Liuyao data within the current capability;
- generate chart or text presentation;
- create follow-up structured context from an existing result;
- protect, diagnose, and maintain service reliability.

Inner Lens does not use your inputs to:

- sell data;
- run targeted advertising;
- build an advertising profile;
- train an Inner Lens machine-learning model;
- determine eligibility for credit, employment, insurance, housing, education, or public benefits.

## 5. Storage and stateless architecture

The Inner Lens application has no user-account database and does not store:

- user profiles;
- birth profiles;
- saved charts;
- casting history;
- conversation history;
- analytics profiles.

A tool request is processed to return the result for the current request.

Operating infrastructure may create limited technical logs or security metadata. Inner Lens is designed not to intentionally log full tool payloads in application logs. Technical logs, if any, are retained according to operational configuration, security/reliability needs, and applicable legal obligations.

## 6. Infrastructure and third parties

Inner Lens uses Cloudflare as part of the infrastructure that provides the service. Request data may pass through infrastructure-provider systems for routing, security, and execution.

If you use Inner Lens in ChatGPT, OpenAI processes the conversation and host-level data under OpenAI's policies and account settings. Inner Lens does not control account-level ChatGPT Memory or data controls.

## 7. No silent geocoding

Inner Lens does not need to convert a birthplace into a precise location for every request.

If a calculation needs longitude for a solar-time basis, the user or host should provide or confirm the relevant longitude rather than Inner Lens silently inferring a precise location from a place name.

## 8. Other people's data

Provide another person's personal data only when you have the appropriate right or consent to do so.

Do not use Inner Lens to collect, infer, or evaluate another person's sensitive traits for consequential decisions.

## 9. Security

The production service uses HTTPS.

We apply reasonable technical and operational measures to reduce unauthorized access, abuse, and leakage. No Internet system can be guaranteed to be completely secure.

## 10. Data rights and requests

Because Inner Lens does not maintain an account or saved-user-profile store, we will normally have no stored profile to export or delete.

If you want to:

- ask what categories of data Inner Lens processes;
- report a privacy concern;
- request review of a technical log related to a specific incident;
- submit a data-rights request under applicable law;

contact:

**support@inner.lens.io.vn**

To manage conversation history, Memory, or data stored by ChatGPT, use the controls provided by OpenAI.

## 11. Children

Inner Lens is not directed to children under 13.

Users must also satisfy the age requirements of the host platform and applicable law in their location.

## 12. Changes to this policy

We may update this Privacy Policy when capabilities, infrastructure, or legal requirements change.

The latest update date will appear at the top of this page.

## 13. Contact

Privacy questions and security reports:

**support@inner.lens.io.vn**
