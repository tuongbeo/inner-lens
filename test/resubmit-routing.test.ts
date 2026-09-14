import { expect, test } from "vitest";
import { SERVER_INSTRUCTIONS, profileToolGuidance, toolGuidance } from "../src/policies/conversation-policy.js";
import { profileInputSchema } from "../src/tools/profile.js";

// Metadata/validation guardrails only. These do not simulate or certify ChatGPT model routing.
const cases = [
  { label: "Western astrology", system: "western", prompt: "Create my Western astrology natal chart with Sun, Moon, Rising, and planetary aspects." },
  { label: "Tarot", system: "tarot", prompt: "Give me a three-card Tarot reading about my career." },
  { label: "Numerology", system: "numerology", prompt: "Calculate my numerology life path number and destiny number." },
];
test.each(cases)("negative routing contract: $label", ({label, system}) => {
  for (const guidance of [SERVER_INSTRUCTIONS, profileToolGuidance, toolGuidance("liuyao")]) {
    expect(guidance).toContain(label);
    expect(guidance).toContain("Do not call Inner Lens tools");
  }
  expect(profileInputSchema.system.safeParse(system).success).toBe(false);
});
