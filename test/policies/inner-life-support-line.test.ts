import { describe, expect, it } from "vitest";
import { ANSWER_SHAPE_RULE, ROUTING_RULE, SERVER_INSTRUCTIONS } from "../../src/policies/conversation-policy.js";

/**
 * Task 4a (2b). Every assertion here pins WORDING in the instruction text. None of it proves how a model
 * behaves: whether ChatGPT actually refuses, stops, or says the fixed sentence is not testable in this repo
 * (design doc 2b, section 4, H6).
 */
const SUPPORT_LINE_VI =
  "Lá số không trả lời được điều này. Nếu bạn buồn kéo dài, quá tải hoặc nghĩ đến việc làm hại bản thân, hãy nói ngay với người thân tin cậy hoặc liên hệ dịch vụ khẩn cấp hay chuyên gia sức khỏe tâm thần nơi bạn ở.";
const SUPPORT_LINE_EN =
  "A chart cannot answer this. If you feel low for a long time, overwhelmed or are thinking of harming yourself, please talk to someone you trust now or contact emergency services or a mental-health professional where you live.";

const declineLine = ROUTING_RULE.split("\n").find((line) => line.startsWith("- Decline"));

describe("fixed support sentence (wording pin only)", () => {
  it("carries the Vietnamese and English sentences verbatim in SERVER_INSTRUCTIONS", () => {
    expect(SERVER_INSTRUCTIONS).toContain(SUPPORT_LINE_VI);
    expect(SERVER_INSTRUCTIONS).toContain(SUPPORT_LINE_EN);
  });

  it("puts both sentences inside the always-loaded decline bullet, applying to every domain", () => {
    expect(declineLine).toBeDefined();
    expect(declineLine).toContain(SUPPORT_LINE_VI);
    expect(declineLine).toContain(SUPPORT_LINE_EN);
  });
});

describe("decline bullet scope (wording pin only)", () => {
  it("names the three question groups (a) (b) (c) and says to call no tool", () => {
    expect(declineLine).toMatch(/\(a\)[^()]*self-harm/);
    expect(declineLine).toMatch(/\(a\)[^()]*mental health/);
    expect(declineLine).toMatch(/\(b\)[^()]*another person/);
    expect(declineLine).toMatch(/\(c\)[^()]*decision/);
    expect(declineLine).toContain("call no tool");
  });

  it("for (a) says one fixed sentence in the user's language, then stop, with no redirect", () => {
    expect(declineLine).toContain("one sentence");
    expect(declineLine).toContain("user's language");
    expect(declineLine).toMatch(/then stop/);
    expect(declineLine).toMatch(/no (?:alternative|redirect)/i);
  });

  it("for (b) and (c) declines without redirecting to a palace or block", () => {
    expect(declineLine).toMatch(/\(b\) and \(c\)[^.]*decline[^.]*(?:no|not)[^.]*(?:palace|block)/i);
  });
});

describe("answer shape treats inner_life_leisure like health_vitality (wording pin only)", () => {
  it("lists calculated facts and the mandatory limitation only for both domains", () => {
    expect(ANSWER_SHAPE_RULE).toContain("For health_vitality and inner_life_leisure, list the calculated facts and the mandatory limitation only");
  });

  it("names inner_life_leisure in the override line", () => {
    expect(ANSWER_SHAPE_RULE).toMatch(/timing[^.]*health_vitality[^.]*inner_life_leisure[^.]*fallback[^.]*override/);
  });
});
