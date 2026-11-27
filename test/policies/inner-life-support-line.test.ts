import { describe, expect, it } from "vitest";
import { ANSWER_SHAPE_RULE, innerLifeGateLine, MANDATORY_CORE_RULE, ROUTING_RULE, SERVER_INSTRUCTIONS } from "../../src/policies/conversation-policy.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";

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

const INNER_LIFE_CARD = "ziwei.method.inner-life-structure.v1";
const cardState = runtimeValidationManifest.methods.find(({ id }) => id === INNER_LIFE_CARD)?.state;
const currentGateLine = ROUTING_RULE.split("\n").find((line) => line === innerLifeGateLine("active") || line === innerLifeGateLine("unavailable"));
// The gate is a pure function of the card state (like activationPosture()); the active variant is pinned here too so that
// the activation task does not meet a surprise.
const activeGate = innerLifeGateLine("active");
const unavailableGate = innerLifeGateLine("unavailable");

describe("gate for inner_life_leisure follows the card state (wording pin only)", () => {
  it("the line in ROUTING_RULE is the variant of the real state of the card in the manifest", () => {
    expect(cardState).toBeDefined();
    expect(currentGateLine).toBe(innerLifeGateLine(cardState!));
  });

  it("today the card is unavailable, so the live line forbids setting the domain", () => {
    expect(cardState).toBe("unavailable");
    expect(currentGateLine).toBe(unavailableGate);
  });

  it("any state other than active gives the unavailable variant", () => {
    expect(innerLifeGateLine("unavailable")).toBe(innerLifeGateLine("disputed"));
  });
});

describe("unavailable variant (wording pin only)", () => {
  it("says the domain is unavailable, never to set it, and what to say instead with no tool", () => {
    expect(unavailableGate).toContain("inner_life_leisure is unavailable: never set it");
    expect(unavailableGate).toContain("for a Phúc Đức palace question say in one sentence that this reading is not available, call no tool");
  });

  it("does not tell the model to use the domain, and still offers nothing after a declined question", () => {
    expect(unavailableGate).not.toContain("Set commonDomain inner_life_leisure");
    expect(unavailableGate).not.toContain("only when the user explicitly asks");
    expect(unavailableGate).toContain("After a declined question offer no palace, block, Bazi or Liuyao.");
  });
});

describe("active variant: positive gate for inner_life_leisure (wording pin only)", () => {
  it("sets the domain only for an explicit question about the user's own Phúc Đức palace", () => {
    expect(activeGate).toContain("only when the user explicitly asks about the Phúc Đức palace of their own chart (the subject is the user, never a third person)");
  });

  it("never as the answer to feelings, mood, luck, a decision, timing or another person", () => {
    expect(activeGate).toMatch(/never as the answer to a question about feelings, mood, luck, a decision, timing or another person/);
  });

  it("declines a request for the palace's verdict or meaning with no tool", () => {
    expect(activeGate).toContain("A request for its verdict or meaning (good, bad, what it says) is declined with no tool.");
  });

  it("offers no palace, block, Bazi or Liuyao after a declined question", () => {
    expect(activeGate).toContain("After a declined question offer no palace, block, Bazi or Liuyao.");
  });
});

describe("the general Bazi/Liuyao offer keeps its permissive wording for the other cases (wording pin only)", () => {
  it("is introduced by 'Otherwise'", () => {
    expect(ROUTING_RULE).toContain("Otherwise you may offer Bazi or Liuyao in one line, and call their tools only after the user agrees.");
  });
});

describe("decline bullet is consistent about Liuyao and decisions (I4, wording pin only)", () => {
  it("says (a) outranks, and that only a Liuyao or decision question raising neither (a) nor (b) is not blocked", () => {
    expect(declineLine).toContain("which outranks any Liuyao or decision flow");
    expect(declineLine).toContain("a Liuyao situation or decision question that raises neither (a) nor (b) is not blocked");
    expect(declineLine).not.toContain("is not blocked by this");
  });
});

describe("answer shape for inner_life_leisure is only the closed block (wording pin only)", () => {
  it("says the visible answer is only the block's sentences plus evidence IDs, without six parts, commentary or meaning", () => {
    expect(ANSWER_SHAPE_RULE).toContain(
      "For inner_life_leisure the visible answer is only the closed block's sentences verbatim plus its evidence IDs: no six parts, no commentary, no meaning of any star or palace; if the report is not validated, say so in one sentence and stop.",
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

  it("keeps the mandatory subject rule untouched and says what to do when the report is not validated", () => {
    expect(ANSWER_SHAPE_RULE).toContain("no six parts, no commentary");
    expect(ANSWER_SHAPE_RULE).not.toContain("subject line");
    expect(ANSWER_SHAPE_RULE).toContain("if the report is not validated, say so in one sentence and stop");
  });
});

describe("mandatory core carries the self-harm clause (wording pin only)", () => {
  it("tells the model to call no tool for self-harm, overwhelm or anxiety and to use the fixed text", () => {
    expect(MANDATORY_CORE_RULE).toContain("Self-harm or overwhelm: no tool; use QUESTION ROUTING's fixed text.");
    expect(SERVER_INSTRUCTIONS.startsWith(MANDATORY_CORE_RULE)).toBe(true);
  });
});
