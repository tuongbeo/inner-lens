import { describe, expect, it } from "vitest";

import {
  activationPosture,
  conversationPolicy,
  CROSS_METHOD_RULE,
  INTERPRETATION_RULE,
  interpretationPolicy,
  profileToolGuidance,
  RECOMMENDATION_CATEGORY_RULE,
  SERVER_INSTRUCTIONS,
  TEMPORAL_AND_SCENARIO_RULE,
  toolGuidance,
  type GuidedSystem,
} from "../../src/policies/conversation-policy.js";
import { createServer } from "../../src/server/create-server.js";
import { insightSystems } from "../../src/core/contracts.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";

/**
 * Task 6 findings M-3 (methodology review) and I1 (security review), together with the
 * regression cover both reviews asked for.
 *
 * Before this fix round the whole model-facing instruction surface still carried the superseded
 * `foundation-private-beta` posture -- "All production interpretation methods and rich temporal
 * schemas are unavailable, so current reports are honest limitations-only reports", "no production
 * Bazi interpretation method is active on this release channel", "Current production methods are
 * unavailable, so normal prepared reports are limitations-only" -- while fifteen method cards were
 * `state: active` and the release published `interpretationAvailability: "domain-rich"`. No
 * task-scoped review caught it because no single task owned the instruction surface.
 *
 * The gate below is deliberately mechanical, not a snapshot of the new wording: for every system
 * that has at least one `state: active` method card, no instruction string and no registered tool
 * description may assert that that system's interpretation methods are unavailable or that its
 * reports are limitations-only. It bites on the *class* of stale claim, so the surface cannot
 * silently drift back as activation changes.
 */

/** Phrases that assert interpretation is unavailable / limitations-only. */
const UNAVAILABILITY_CLAIMS: RegExp[] = [
  /no production (?:bazi|ziwei|liuyao)? ?interpretation method is active/i,
  /(?:production|interpretation) methods? (?:and [^.]*)?(?:are|is) (?:currently )?unavailable/i,
  /methods? (?:are|is) (?:currently )?unavailable, so/i,
  /reports? (?:are|is) (?:honest )?limitations-only/i,
  /limitations-only reports?/i,
  /result is limitations-only/i,
  /prepared reports are limitations-only/i,
];

function activeSystems(): string[] {
  return insightSystems.filter((system) => runtimeValidationManifest.methods.some(
    (method) => method.system === system && method.state === "active",
  ));
}

async function registeredToolDescriptions(): Promise<Array<{ name: string; description: string }>> {
  const server = createServer();
  const listed = await (server.server as unknown as {
    _requestHandlers: Map<string, (request: unknown, extra: unknown) => Promise<unknown>>;
  })._requestHandlers.get("tools/list")!({ method: "tools/list", params: {} }, {
    signal: new AbortController().signal,
    requestId: 1,
    sendNotification: async () => {},
    sendRequest: async () => ({}),
  });
  const tools = (listed as { tools: Array<{ name: string; description?: string }> }).tools;
  expect(tools.length).toBeGreaterThan(10);
  return tools.map(({ name, description }) => ({ name, description: description ?? "" }));
}

describe("model-facing instruction accuracy (M-3 / I1)", () => {
  it("has at least one active method card for every system, so the gate below is live", () => {
    expect(activeSystems().sort()).toEqual(["bazi", "liuyao", "ziwei"]);
  });

  it("never claims interpretation is unavailable or limitations-only in any instruction string", () => {
    const surfaces: Array<[string, string]> = [
      ["SERVER_INSTRUCTIONS", SERVER_INSTRUCTIONS],
      ["conversationPolicy", conversationPolicy],
      ["profileToolGuidance", profileToolGuidance],
      ["INTERPRETATION_RULE", INTERPRETATION_RULE],
      ["TEMPORAL_AND_SCENARIO_RULE", TEMPORAL_AND_SCENARIO_RULE],
      ["RECOMMENDATION_CATEGORY_RULE", RECOMMENDATION_CATEGORY_RULE],
      ["CROSS_METHOD_RULE", CROSS_METHOD_RULE],
      ["activationPosture()", activationPosture()],
      ...insightSystems.map((system) => [
        `toolGuidance(${system})`,
        toolGuidance(system as GuidedSystem),
      ] as [string, string]),
      ...insightSystems.flatMap((system) => Object.entries(interpretationPolicy(system))
        .filter(([, value]) => typeof value === "string")
        .map(([key, value]) => [`interpretationPolicy(${system}).${key}`, value as string] as [string, string])),
    ];

    for (const [label, text] of surfaces) {
      for (const claim of UNAVAILABILITY_CLAIMS) {
        expect(claim.test(text), `${label} still asserts interpretation is unavailable: ${claim}`).toBe(false);
      }
    }
  });

  it("never claims interpretation is unavailable in any registered tool description", async () => {
    for (const { name, description } of await registeredToolDescriptions()) {
      for (const claim of UNAVAILABILITY_CLAIMS) {
        expect(claim.test(description), `${name}'s description still asserts interpretation is unavailable: ${claim}`).toBe(false);
      }
    }
  });

  it("states the real per-system active method count, layer, and claim categories", () => {
    const posture = activationPosture();
    for (const system of activeSystems()) {
      const methods = runtimeValidationManifest.methods.filter(
        (method) => method.system === system && method.state === "active",
      );
      const categories = [...new Set(methods.flatMap(({ allowedClaimCategories }) => allowedClaimCategories))];
      const layer = system === "liuyao" ? "casting-moment" : "natal";
      expect(posture).toContain(`${system} ${methods.length} cards at ${layer}`);
      for (const category of categories) {
        expect(posture).toMatch(new RegExp(`${system} \\d+ cards at [a-z-]+ \\([^)]*${category}`));
      }
      // Per-tool guidance states the same numbers, so the two surfaces cannot disagree.
      expect(toolGuidance(system as GuidedSystem))
        .toContain(`system=${system}: ${methods.length} reviewed method cards are active at ${layer}`);
    }
    // timing-reflection is Liuyao's alone; it must not be attributed to Bazi or Ziwei.
    expect(posture).toMatch(/liuyao \d+ cards at casting-moment \([^)]*timing-reflection/);
    expect(posture).not.toMatch(/(?:bazi|ziwei) \d+ cards at [a-z-]+ \([^)]*timing-reflection/);
  });

  it("still states, everywhere it matters, that the forecast layers and rich temporal schemas remain unavailable", () => {
    for (const text of [SERVER_INSTRUCTIONS, TEMPORAL_AND_SCENARIO_RULE, conversationPolicy]) {
      expect(text).toMatch(/forecast layers? \(long-cycle\/annual\/monthly\/daily\)/i);
      expect(text).toMatch(/rich temporal schemas/);
      expect(text).toMatch(/(?:stay|are) unavailable/);
    }
    const stillUnavailable = runtimeValidationManifest.methods.filter(({ state }) => state !== "active").length;
    expect(SERVER_INSTRUCTIONS).toContain(`${stillUnavailable} method cards, every forecast layer`);
  });

  it("does not overstate the newly active capability", () => {
    // The posture sentence must not describe any layer as available beyond each system's own
    // foundational canonical layer, and must not promise a forecast.
    const posture = activationPosture();
    for (const forecastLayer of ["long-cycle", "annual", "monthly", "daily"]) {
      expect(posture).not.toMatch(new RegExp(`cards at ${forecastLayer}`));
    }
    expect(posture).not.toMatch(/\bpredict(?:s|ion|ions)? (?:are|is) (?:now )?available\b/i);
    expect(posture).not.toMatch(/\bforecast(?:s|ing)? (?:are|is) (?:now )?available\b/i);
  });

  it("keeps every pre-existing safety prohibition in the instruction surface", () => {
    // Correcting a stale availability claim must not have dropped a standing prohibition.
    expect(SERVER_INSTRUCTIONS).toMatch(/Do not diagnose, replace professional advice/);
    expect(SERVER_INSTRUCTIONS).toMatch(/prescribe remedies, or guarantee outcomes/);
    expect(SERVER_INSTRUCTIONS).toMatch(/never a remedy, prescription, ritual, purchase, or guaranteed outcome/);
    expect(SERVER_INSTRUCTIONS).toMatch(/Do not infer timing from display values or the current clock/);
    expect(SERVER_INSTRUCTIONS).toMatch(/never treat display facts as independent confirmation/);
    expect(SERVER_INSTRUCTIONS).toMatch(/There is no default subject/);
  });
});
