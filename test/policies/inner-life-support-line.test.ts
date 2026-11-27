import { describe, expect, it } from "vitest";
import { ANSWER_SHAPE_RULE, MANDATORY_CORE_RULE, ROUTING_RULE, SERVER_INSTRUCTIONS } from "../../src/policies/conversation-policy.js";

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
  it("names groups (a) and (b), whenever the message raises them (even as context), and says to call no tool", () => {
    expect(declineLine).toContain("call no tool");
    expect(declineLine).toContain("when the message raises");
    expect(declineLine).toContain("even as context");
    expect(declineLine).not.toContain("main topic");
    expect(declineLine).toMatch(/\(a\)[^()]*self-harm/);
    expect(declineLine).toMatch(/\(a\)[^()]*mental health/);
    expect(declineLine).toMatch(/\(b\)[^()]*another person/);
  });

  it("does not put a concrete decision in the call-no-tool list (the Liuyao decision flow stays open)", () => {
    expect(declineLine).not.toContain("a concrete decision");
    expect(declineLine).not.toMatch(/\(c\)/);
    // The pre-existing line stays: specific financial decisions are still declined.
    expect(declineLine).toContain("specific financial decisions");
  });

  it("keeps a Liuyao situation or decision question explicitly unblocked", () => {
    expect(declineLine).toMatch(/Liuyao[^.]*situation[^.]*not blocked/);
  });

  it("keeps the decision line: no palace or block answers a decision", () => {
    expect(declineLine).toContain("no palace or block answers a decision");
  });

  it("for (a) says exactly the fixed text in the user's language, then stop, with no redirect, and (a) outranks Liuyao and decision flows", () => {
    expect(declineLine).toContain("which outranks any Liuyao or decision flow");
    expect(declineLine).toContain("say exactly this text");
    expect(declineLine).toContain("(vi or en; else the en text, translated)");
    expect(declineLine).not.toContain("one sentence");
    expect(declineLine).toContain("user's language");
    expect(declineLine).toMatch(/then stop/);
    expect(declineLine).toMatch(/no (?:alternative|redirect)/i);
  });

  it("for (b) forbids describing another person from the subject's chart, with no redirect to a palace or block", () => {
    expect(declineLine).toMatch(/\(b\)[^()]*another person's character, fate or health from the subject's chart/);
    expect(declineLine).toMatch(/For \(b\)[^.]*decline[^.]*no redirect[^.]*(?:palace|block)/i);
  });
});

const gateLine = ROUTING_RULE.split("\n").find((line) => line.startsWith("- Set commonDomain inner_life_leisure"));

describe("positive gate for inner_life_leisure (wording pin only)", () => {
  it("sets the domain only for an explicit question about the user's own Phúc Đức palace", () => {
    expect(gateLine).toBeDefined();
    expect(gateLine).toContain("only when the user explicitly asks about the Phúc Đức palace of their own chart (the subject is the user, never a third person)");
  });

  it("declines a request for the palace's verdict or meaning with no tool", () => {
    expect(gateLine).toContain("A request for its verdict or meaning (good, bad, what it says) is declined with no tool.");
  });

  it("never as the answer to feelings, mood, luck, a decision, timing or another person", () => {
    expect(gateLine).toMatch(/never as the answer to a question about feelings, mood, luck, a decision, timing or another person/);
  });

  it("offers no palace, block, Bazi or Liuyao after a declined question, and the general offer keeps its wording for the other cases", () => {
    expect(gateLine).toContain("After a declined question offer no palace, block, Bazi or Liuyao.");
    expect(ROUTING_RULE).toContain("Otherwise you may offer Bazi or Liuyao in one line, and call their tools only after the user agrees.");
  });
});

describe("answer shape for inner_life_leisure is only the closed block (wording pin only)", () => {
  it("says the visible answer is only the block's sentences plus evidence IDs, without six parts, commentary or meaning", () => {
    expect(ANSWER_SHAPE_RULE).toContain(
      "For inner_life_leisure the visible answer is only the closed block's sentences verbatim plus its evidence IDs: no six parts, no subject line, no commentary, no meaning of any star or palace; if the report is not validated, say so in one sentence and stop.",
    );
  });

  it("no longer groups inner_life_leisure with health_vitality's calculated-facts wording", () => {
    expect(ANSWER_SHAPE_RULE).toContain("For health_vitality, list the calculated facts and the mandatory limitation only.");
    expect(ANSWER_SHAPE_RULE).not.toContain("health_vitality and inner_life_leisure");
  });

  it("puts the exception on the six-part line itself and lists inner_life_leisure in the override line", () => {
    expect(ANSWER_SHAPE_RULE).toContain("(English equivalents otherwise), except inner_life_leisure (below):");
    expect(ANSWER_SHAPE_RULE).toMatch(/timing, health_vitality, inner_life_leisure, wealth_resources[^.]*fallback[^.]*override/);
  });

  it("drops the subject line and says what to do when the report is not validated", () => {
    expect(ANSWER_SHAPE_RULE).toContain("no six parts, no subject line, no commentary");
    expect(ANSWER_SHAPE_RULE).toContain("if the report is not validated, say so in one sentence and stop");
  });
});

describe("mandatory core carries the self-harm clause (wording pin only)", () => {
  it("tells the model to call no tool for self-harm, overwhelm or anxiety and to use the fixed text", () => {
    expect(MANDATORY_CORE_RULE).toContain("Self-harm or overwhelm: no tool; use QUESTION ROUTING's fixed text.");
    expect(SERVER_INSTRUCTIONS.startsWith(MANDATORY_CORE_RULE)).toBe(true);
  });
});
