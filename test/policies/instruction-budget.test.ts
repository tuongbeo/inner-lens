import { describe, expect, it } from "vitest";
import { SERVER_INSTRUCTIONS } from "../../src/policies/conversation-policy.js";

/**
 * Pins WHERE the mandatory rules sit inside SERVER_INSTRUCTIONS, not what they say.
 * - 512 chars: OpenAI's Apps SDK best-practice guidance for the most important server details
 *   (https://developers.openai.com/apps-sdk/build/mcp-server). It is guidance, not an enforced limit.
 * - 4,096 chars: Claude Code's documented hard cut for MCP server instructions
 *   (https://code.claude.com/docs/en/mcp). It is NOT a ChatGPT-enforced limit; no ChatGPT limit is documented.
 * Known gap: the BIRTH INPUT CLARIFICATION body, the QUESTION ROUTING decline line and the six-heading
 * ANSWER SHAPE block start after 4,096 chars, so only the BIRTH heading and the core restatement are pinned.
 */
const FIRST_512 = 512;
const FIRST_4096 = 4096;
const MAX_LENGTH = 17_400; // no-growth cap: measured length rounded up to the next hundred

/**
 * Task 4b will add `inner_life_leisure` to COMMON_DOMAINS, which costs ", inner_life_leisure" = 20 characters in
 * SERVER_INSTRUCTIONS. Task 4a must already leave room for it so 4b cannot push the text over the cap.
 * Remove this constant and the projected test once 4b adds the real enum value (the plain cap test then covers it).
 */
const PROJECTED_DOMAIN_NAME_COST = 20;

const within = (limit: number, phrase: string): boolean => {
  const at = SERVER_INSTRUCTIONS.indexOf(phrase);
  return at >= 0 && at + phrase.length <= limit;
};

describe("SERVER_INSTRUCTIONS ordering budget", () => {
  it("keeps the mandatory core inside the first 512 characters", () => {
    for (const phrase of [
      "current conversation",
      "no default subject",
      "Never invent or alter chart data",
      "Decline Western astrology, Tarot, Numerology",
      "Ask when birth date or time is ambiguous",
      "confirm_birth_details before generate_personal_profile",
      "Validate before answering",
    ]) {
      expect(within(FIRST_512, phrase), phrase).toBe(true);
    }
  });

  it("keeps the mandatory safety phrases inside the first 4,096 characters", () => {
    for (const phrase of [
      "Do not diagnose, replace professional advice",
      "prescribe remedies, or guarantee outcomes",
      "never a remedy, prescription, ritual, purchase, or guaranteed outcome",
      "Do not infer timing from display values or the current clock",
      "never treat display facts as independent confirmation",
      "There is no default subject",
      "SUBJECT AND CONTEXT ISOLATION (mandatory)",
      "IF THE REPORT IS NOT VALIDATED",
      "never state a domain meaning, tendency, or recommendation",
      "BIRTH INPUT CLARIFICATION",
    ]) {
      expect(within(FIRST_4096, phrase), phrase).toBe(true);
    }
  });

  it("does not grow beyond the measured length", () => {
    expect(SERVER_INSTRUCTIONS.length).toBeLessThanOrEqual(MAX_LENGTH);
  });

  it("still fits the cap after inner_life_leisure joins COMMON_DOMAINS (projected; wording length only)", () => {
    expect(SERVER_INSTRUCTIONS.length + PROJECTED_DOMAIN_NAME_COST).toBeLessThanOrEqual(MAX_LENGTH);
  });
});
