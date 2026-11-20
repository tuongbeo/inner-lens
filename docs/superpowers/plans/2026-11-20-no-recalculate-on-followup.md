# Chặn tính lại lá số ở câu hỏi tiếp theo — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Đưa quy tắc "dùng lại `canonicalResult`" vào mô tả tool `generate_personal_profile` (điểm model quyết định gọi tool) để ChatGPT không gọi lại và không render widget lá số lần hai.

**Architecture:** Thêm một hằng văn bản dùng chung trong `src/policies/conversation-policy.ts`, nối vào mô tả `generate_personal_profile` ở `src/server/create-server.ts` (tách khỏi `profileToolGuidance` vì nó đã ở 499/500 ký tự), và để `nextStep()` dùng lại cùng hằng để hai chỗ không lệch nhau. Không đổi schema, calculator hay hợp đồng tool.

**Tech Stack:** TypeScript, vitest (`npm run test:worker`).

**Spec:** `docs/superpowers/specs/2026-11-20-no-recalculate-on-followup-design.md`

## Global Constraints

- `profileToolGuidance.length` và `toolGuidance(system).length` phải còn `< 500` (test hiện có); `conversationPolicy.length < 1_200`.
- Không đổi calculator, `canonicalResult`, evidence, claim rule, output schema hay danh sách tool (`conformance/mcp/expected-tools.json`).
- Không thêm trạng thái ở server (Worker stateless).
- Văn bản hướng dẫn cho model viết bằng tiếng Anh, thuật ngữ giữ nguyên (`canonicalResult`, `confirm_birth_details`); không chứa `future`, `later validator` hay `when … released` (bị cấm bởi test hiện có).
- Quy tắc cách ly subject/context vẫn nguyên: chỉ dùng lại kết quả **trong cuộc trò chuyện hiện tại**, cùng subject, cùng system, cùng thông tin đã xác nhận.

## Review Focus

1. Cùng người nhưng hỏi **system khác** (đã có Tử Vi, nay xin Bát Tự): đây là lần gọi hợp lệ; câu mới không được cấm. Test: câu chứa "same system".
2. Thông tin sinh thay đổi (giờ, ngày, múi giờ): phải tính lại. Test: câu chứa "any detail changed".
3. `canonicalResult` thiếu hoặc bị cắt: phải tính lại. Test: câu chứa "missing, truncated".
4. Subject khác hoặc cuộc trò chuyện khác: không được dùng lại. Test: câu chứa "same subject" và "this conversation".
5. Câu mới không làm vỡ giới hạn độ dài hay các regex cấm trên bề mặt hướng dẫn (`test/policies/instruction-accuracy.test.ts`, `test/plugin/conversation-policy.test.ts`). Chạy toàn bộ `npm run test:worker`.

---

### Task 1: Quy tắc reuse ở mô tả `generate_personal_profile`

**Files:**
- Modify: `src/policies/conversation-policy.ts` (thêm hằng, sửa `nextStep` quanh dòng 274-279)
- Modify: `src/server/create-server.ts:187-188` (mô tả `generate_personal_profile`)
- Test: `test/plugin/conversation-policy.test.ts` (cạnh test `"gives every system an explicit nextStep"`)
- Test: `test/policies/instruction-accuracy.test.ts` (dùng helper `registeredToolDescriptions()` sẵn có)

**Interfaces:**
- Consumes: `registeredToolDescriptions(): Promise<Array<{ name: string; description: string }>>` (helper cục bộ của `instruction-accuracy.test.ts`); `nextStep(system: InsightSystem): string`.
- Produces: `export const PROFILE_REUSE_RULE: string` trong `conversation-policy.ts` (dưới 400 ký tự). `nextStep("ziwei" | "bazi")` vẫn chứa `generate_personal_profile` và `confirm_birth_details` và vẫn `< 600` ký tự.

- [ ] **Step 0: Cài dependency nếu chưa có**

Run: `npm ci` (thư mục `node_modules` chưa có trong môi trường này). Sau đó `npx vitest run test/plugin/conversation-policy.test.ts test/policies/instruction-accuracy.test.ts` phải PASS trước khi sửa gì.

- [ ] **Step 1: Viết test thất bại**

Trong `test/plugin/conversation-policy.test.ts`, import `PROFILE_REUSE_RULE` rồi thêm `it("pins the reuse rule at the decision point")` khẳng định: `PROFILE_REUSE_RULE.length < 400`; chứa `"canonicalResult"`, `"this conversation"`, `"same subject"`, `"same system"`, `"confirm_birth_details"`, `"generate_personal_profile"`, `"missing, truncated"`, `"any detail changed"`, `"duplicate chart"`; `not.toMatch(/future|later validator|when .* released/i)`; và `nextStep("ziwei")` / `nextStep("bazi")` chứa `"reuse its canonicalResult"` (câu hiện có không bị mất).

Trong `test/policies/instruction-accuracy.test.ts`, thêm `it("puts the reuse rule on generate_personal_profile and nowhere on the Liuyao tools")`: lấy `registeredToolDescriptions()`; mô tả của `generate_personal_profile` chứa `PROFILE_REUSE_RULE` và vẫn chứa `profileToolGuidance`; mô tả của `cast_liuyao` và `calculate_liuyao_chart` không chứa `PROFILE_REUSE_RULE`.

- [ ] **Step 2: Chạy để thấy thất bại**

Run: `npx vitest run test/plugin/conversation-policy.test.ts test/policies/instruction-accuracy.test.ts`
Expected: FAIL (`PROFILE_REUSE_RULE` chưa được export).

- [ ] **Step 3: Cài đặt `PROFILE_REUSE_RULE` trong `src/policies/conversation-policy.ts`**

`export const PROFILE_REUSE_RULE: string` — một đoạn tiếng Anh đúng các ý sau, theo thứ tự: (a) trước khi gọi, nếu `canonicalResult` chính xác của cùng subject, cùng system và cùng thông tin đã xác nhận đã có trong cuộc trò chuyện này thì dùng lại nó, không gọi lại tool này hay `confirm_birth_details`; (b) mỗi lần gọi render một chart widget, nên gọi lại sẽ hiện duplicate chart; (c) chỉ tính lại khi kết quả missing, truncated hoặc any detail changed. Dùng đúng các cụm đã pin ở Step 1.

- [ ] **Step 4: Cho `nextStep()` dùng chung ý với hằng**

`nextStep` giữ nguyên câu hiện tại cho liuyao; với bazi/ziwei giữ cụm `reuse its canonicalResult instead of calling generate_personal_profile or confirm_birth_details again` (test hiện có kiểm cụm này). Không viết lại hai bản văn bản độc lập: nếu có thể, tách câu reuse thành một hằng nội bộ mà cả `nextStep` và `PROFILE_REUSE_RULE` cùng dựa vào; nếu không gọn thì giữ hai câu nhưng cùng thuật ngữ.

- [ ] **Step 5: Nối vào mô tả tool**

Trong `src/server/create-server.ts`, mô tả của `generate_personal_profile` kết thúc bằng `${profileToolGuidance} ${PROFILE_REUSE_RULE}` (import hằng). Không đụng `profileToolGuidance`.

- [ ] **Step 6: Chạy toàn bộ test worker**

Run: `npm run test:worker`
Expected: PASS toàn bộ, gồm các test độ dài `< 500`, `< 1_200`, `< 600` và test regex cấm. Nếu có test ngoài hai file trên so khớp mô tả `generate_personal_profile` theo chuỗi cố định (ví dụ `test/conversation-quality.test.ts`, `test/plugin/mcp-conformance.test.ts`), cập nhật chuỗi mong đợi cho khớp thay vì nới lỏng test.

- [ ] **Step 7: Typecheck**

Run: `npm run build:worker`
Expected: không lỗi.

- [ ] **Step 8: Commit**

```bash
git add src/policies/conversation-policy.ts src/server/create-server.ts test/plugin/conversation-policy.test.ts test/policies/instruction-accuracy.test.ts
git commit -m "feat(policy): put the canonicalResult reuse rule on generate_personal_profile"
```

---

## Sau khi merge (ngoài phạm vi code, theo spec mục 5)

Triển khai Worker để mô tả tool mới có hiệu lực, rồi thử trên ChatGPT thật: lập lá số Tử Vi, hỏi tiếp về tình duyên và một năm cụ thể, đếm số lần gọi `generate_personal_profile` và số widget lá số. Nếu vẫn thấy hai widget, mở design riêng cho phương án 2 (gỡ widget khỏi tool tính).
