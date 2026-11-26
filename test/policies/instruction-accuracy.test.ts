import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import {
  activationPosture,
  conversationPolicy,
  CROSS_METHOD_RULE,
  INTERPRETATION_RULE,
  interpretationPolicy,
  PROFILE_REUSE_RULE,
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
 * unavailable, so normal prepared reports are limitations-only" -- while a dozen method cards were
 * `state: active` and the release published `interpretationAvailability: "domain-rich"`. No
 * task-scoped review caught it because no single task owned the instruction surface.
 *
 * The gate below is deliberately mechanical, not a snapshot of the new wording: for every system
 * that has at least one `state: active` method card, no instruction string and no registered tool
 * description may assert that that system's interpretation methods are unavailable or that its
 * reports are limitations-only. It bites on the *class* of stale claim, so the surface cannot
 * silently drift back as activation changes.
 *
 * Plan 5's final whole-branch review then found the same defect class surviving on two
 * model-/user-facing surfaces this gate did not reach, because neither Task 6 reviewer's scope
 * covered them (findings C-1 and I-1):
 *
 * - the generated Skill instructions (`skills/<name>/SKILL.md`), whose drafting step still said
 *   "Draft a limitations-only report because all production methods are unavailable in the current
 *   manifest" -- instructing the model not to attempt the capability the release certifies;
 * - `.codex-plugin/plugin.json`'s user-facing copy, whose `longDescription` and all three
 *   `defaultPrompt` entries still advertised the retired Foundation Private Beta.
 *
 * Both are now covered here, as *shipped artifacts read from disk* (not generator output), so the
 * checked-in files themselves cannot drift back.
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

const root = process.cwd();

function activeCardIds(system: string): string[] {
  return runtimeValidationManifest.methods
    .filter((method) => method.system === system && method.state === "active")
    .sort((left, right) => left.order - right.order)
    .map(({ id }) => id);
}

function systemCardCount(system: string): number {
  return runtimeValidationManifest.methods.filter((method) => method.system === system).length;
}

/** Every packaged Skill instruction file, exactly as shipped. */
function packagedSkills(): Array<{ name: string; markdown: string }> {
  return readdirSync(resolve(root, "skills"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => ({
      name,
      markdown: readFileSync(resolve(root, `skills/${name}/SKILL.md`), "utf8"),
    }));
}

const pluginManifest = JSON.parse(
  readFileSync(resolve(root, ".codex-plugin/plugin.json"), "utf8"),
) as {
  description: string;
  interface: { shortDescription: string; longDescription: string; defaultPrompt: string[] };
};

/** The user-facing plugin copy: everything a reader sees before any tool runs. */
function pluginCopy(): Array<[string, string]> {
  return [
    ["plugin.description", pluginManifest.description],
    ["plugin.interface.shortDescription", pluginManifest.interface.shortDescription],
    ["plugin.interface.longDescription", pluginManifest.interface.longDescription],
    ...pluginManifest.interface.defaultPrompt.map(
      (prompt, index) => [`plugin.interface.defaultPrompt[${index}]`, prompt] as [string, string],
    ),
  ];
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
      const layer = system === "liuyao" ? "casting-moment" : "natal";
      // A card whose temporal layers exclude the foundational layer (Ziwei long-cycle/annual) owns a
      // forecast layer and is named by the posture's explicit exception clause, not the layer count.
      const foundationalMethods = methods.filter(({ temporalLayers }) => temporalLayers.includes(layer as never));
      const categories = [...new Set(foundationalMethods.flatMap(({ allowedClaimCategories }) => allowedClaimCategories))];
      if (system === "ziwei") expect(foundationalMethods.length).toBeLessThan(methods.length);
      expect(posture).toContain(`${system} ${foundationalMethods.length} cards at ${layer}`);
      for (const category of categories) {
        expect(posture).toMatch(new RegExp(`${system} \\d+ cards at [a-z-]+ \\([^)]*${category}`));
      }
      // Per-tool guidance states the same numbers, so the two surfaces cannot disagree.
      expect(toolGuidance(system as GuidedSystem))
        .toContain(`system=${system}: ${foundationalMethods.length} reviewed method cards are active at ${layer}`);
    }
    // timing-reflection at the foundational layer is Liuyao's alone; Ziwei's only timing claim is
    // the long-cycle window, named by the exception clause rather than the natal category list.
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

  it("never claims interpretation is unavailable or limitations-only in any packaged Skill (C-1)", () => {
    const skills = packagedSkills();
    expect(skills.map(({ name }) => name).sort()).toEqual([
      "interpret-bazi", "interpret-liuyao", "interpret-ziwei", "synthesize-metaphysics",
    ]);
    for (const { name, markdown } of skills) {
      for (const claim of UNAVAILABILITY_CLAIMS) {
        expect(claim.test(markdown), `skills/${name}/SKILL.md still asserts interpretation is unavailable: ${claim}`).toBe(false);
      }
    }
  });

  it("states each system Skill's real active method count and names every active card via the method pack (C-1)", () => {
    for (const system of activeSystems()) {
      const markdown = readFileSync(resolve(root, `skills/interpret-${system}/SKILL.md`), "utf8");
      const active = activeCardIds(system);
      expect(markdown).toContain(
        `The current manifest activates ${active.length} of ${systemCardCount(system)} \`${system}\` method cards`,
      );
      // Phase 2 D8: SKILL.md carries the count plus a pointer; the method pack names every active id.
      expect(markdown).toContain("(ids: `references/method-pack.md`)");
      const pack = readFileSync(resolve(root, `skills/interpret-${system}/references/method-pack.md`), "utf8");
      for (const cardId of active) expect(pack).toContain(`\`${cardId}\``);
      expect(markdown).toMatch(/attempt a real interpretation/i);
      // Accuracy must not be bought by dropping the per-card limitation duty.
      expect(markdown).toMatch(/keep that obligation an explicit limitation instead of a block/i);
      expect(markdown).toMatch(/never fabricate a material claim/i);
    }
  });

  it("declares only Skill default schools that own an active method card (C-2)", () => {
    for (const system of activeSystems()) {
      const markdown = readFileSync(resolve(root, `skills/interpret-${system}/SKILL.md`), "utf8");
      const declared = markdown.match(
        /(?:The system default is|When no supported override is explicit, select) `([^`]+)`/,
      )?.[1];
      expect(declared, `interpret-${system} declares no default school`).toBeDefined();
      expect(
        runtimeValidationManifest.methods.filter(
          (method) => method.schoolProfileId === declared && method.state === "active",
        ).length,
        `interpret-${system}'s default school ${declared} owns no active method card, so a default reading could never carry a claim`,
      ).toBeGreaterThan(0);
    }
  });

  it("never advertises the retired limitations-only posture in the plugin manifest copy (I-1)", () => {
    for (const [label, text] of pluginCopy()) {
      for (const claim of UNAVAILABILITY_CLAIMS) {
        expect(claim.test(text), `${label} still asserts interpretation is unavailable: ${claim}`).toBe(false);
      }
      expect(/foundation private beta/i.test(text), `${label} still advertises the retired channel`).toBe(false);
    }
  });

  it("states the real active method counts in the plugin manifest copy (I-1)", () => {
    const stated = pluginManifest.interface.longDescription.match(
      /(\d+) reviewed method cards are active \((\d+) Liuyao, (\d+) Bazi, (\d+) Ziwei\)/,
    );
    expect(stated, "plugin longDescription no longer states the per-system active counts").not.toBeNull();
    const [total, liuyao, bazi, ziwei] = stated!.slice(1).map(Number);
    expect(liuyao).toBe(activeCardIds("liuyao").length);
    expect(bazi).toBe(activeCardIds("bazi").length);
    expect(ziwei).toBe(activeCardIds("ziwei").length);
    expect(total).toBe(liuyao! + bazi! + ziwei!);
    expect(total).toBe(runtimeValidationManifest.methods.filter(({ state }) => state === "active").length);
    // It must still say what remains unavailable, so an accurate count cannot become overselling.
    expect(pluginManifest.interface.longDescription).toMatch(/rich temporal schemas/);
    expect(pluginManifest.interface.longDescription).toMatch(/stay unavailable/);
  });

  it("puts the reuse rule on generate_personal_profile and nowhere on the Liuyao tools", async () => {
    const tools = await registeredToolDescriptions();
    const description = (name: string) => tools.find((tool) => tool.name === name)?.description ?? "";
    expect(description("generate_personal_profile")).toContain(PROFILE_REUSE_RULE);
    expect(description("generate_personal_profile")).toContain(profileToolGuidance);
    expect(description("cast_liuyao")).not.toContain(PROFILE_REUSE_RULE);
    expect(description("calculate_liuyao_chart")).not.toContain(PROFILE_REUSE_RULE);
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
