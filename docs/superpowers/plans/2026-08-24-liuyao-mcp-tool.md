# Liuyao MCP Tool Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Expose the audited Liuyao service as a schema-complete, non-idempotent MCP tool without exposing manual lines or seeds.

**Architecture:** A thin `src/tools/liuyao.ts` adapter validates user intent, delegates exactly once to `LiuyaoServicePort`, and maps stable domain errors to safe MCP errors. `createServer` uses dependency injection and `registerTool` so descriptors, annotations, and output schemas can be verified through an in-memory MCP client.

**Tech Stack:** TypeScript 5.7+, `@modelcontextprotocol/sdk`, Zod 3.24, Vitest 3, Cloudflare Workers.

**Spec:** `docs/superpowers/specs/2026-08-24-inner-lens-private-beta-plugin-design.md`

## Global Constraints

- Complete `docs/superpowers/plans/2026-08-24-liuyao-calculation-core.md` first.
- Public Liuyao input contains only `question`, `timezone`, and optional `castAt`.
- The tool is read-only, non-destructive, closed-world, and non-idempotent.
- A tool invocation produces one cast. The handler never retries or substitutes a second cast.
- Every `structuredContent` result has a matching `outputSchema`.
- Errors never include a raw question, birth details, stack trace, or entropy bytes.
- This plan adds no UI resource; the widget plan attaches the resource after the data tool works end to end.

---

## File structure

| File | Responsibility |
|---|---|
| `src/core/tool-errors.ts` | Stable safe error codes and mapping |
| `src/tools/liuyao.ts` | Zod schemas, handler, concise model-readable result |
| `src/server/create-server.ts` | Register the tool and inject the service |
| `test/tool-errors.test.ts` | Privacy-safe error behavior |
| `test/liuyao-tool.test.ts` | Handler validation and exactly-once delegation |
| `test/server-tools.test.ts` | MCP descriptor, annotations, schema, and live call contract |

### Task 1: Stable tool errors and Liuyao schemas

**Files:**
- Create: `src/core/tool-errors.ts`
- Create: `src/tools/liuyao.ts`
- Create: `test/tool-errors.test.ts`
- Create: `test/liuyao-tool.test.ts`

**Interfaces:**
- Consumes: `LiuyaoServicePort`, `LiuyaoCastInput`, and `LiuyaoCastResult` from the core plan.
- Produces: `liuyaoInputSchema`, `liuyaoOutputSchema`, and `castLiuyao(service, input)`.

- [ ] **Step 1: Write failing handler tests**

```ts
import { describe, expect, it, vi } from "vitest";
import { castLiuyao } from "../src/tools/liuyao.js";
import type { LiuyaoServicePort } from "../src/core/liuyao-service.js";
import { fixtureLiuyaoCastResult } from "./fixtures/liuyao-cast.js";

describe("castLiuyao", () => {
  it("delegates once and returns the exact structured result", async () => {
    const expected = fixtureLiuyaoCastResult();
    const cast = vi.fn(() => expected);
    const service: LiuyaoServicePort = { cast };
    const result = await castLiuyao(service, {
      question: "Should I choose option A?",
      timezone: "Asia/Ho_Chi_Minh",
      castAt: "2026-08-24T22:00:00+07:00",
    });
    expect(cast).toHaveBeenCalledTimes(1);
    expect(result.structuredContent).toEqual(expected);
    expect(result.isError).toBeUndefined();
  });

  it("returns a safe error without exposing the question", async () => {
    const secret = "private acquisition question";
    const service: LiuyaoServicePort = { cast() { throw new Error(`INVALID_TIMEZONE: ${secret}`); } };
    const result = await castLiuyao(service, { question: secret, timezone: "Invalid/Zone" });
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result)).not.toContain(secret);
    expect(result.content[0]?.text).toContain("timezone");
  });
});
```

Create the complete typed fixture in `test/fixtures/liuyao-cast.ts`; reuse it in MCP and UI tests instead of inventing new shapes:

```ts
import { LiuyaoService } from "../../src/core/liuyao-service.js";
import type { LiuyaoCastResult } from "../../src/core/liuyao-contracts.js";

export function fixtureLiuyaoCastResult(): LiuyaoCastResult {
  return LiuyaoService.forTesting({
    entropyBytes: [0, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0],
    now: new Date("2026-08-24T15:00:00.000Z"),
    castId: "cast_test_001",
  }).cast({ question: "Should I choose option A?", timezone: "Asia/Ho_Chi_Minh" });
}
```

- [ ] **Step 2: Run and verify failure**

Run: `npm test -- test/liuyao-tool.test.ts test/tool-errors.test.ts`

Expected: FAIL because the adapter and safe mapper are missing.

- [ ] **Step 3: Implement stable error mapping**

```ts
export type ToolErrorCode =
  | "INVALID_INPUT"
  | "INVALID_TIMEZONE"
  | "INVALID_CAST_TIME"
  | "CRYPTO_RANDOM_UNAVAILABLE"
  | "CALCULATION_FAILED";

const messages: Record<ToolErrorCode, string> = {
  INVALID_INPUT: "Check the supplied fields and try again.",
  INVALID_TIMEZONE: "Provide a valid IANA timezone, for example Asia/Ho_Chi_Minh.",
  INVALID_CAST_TIME: "Provide castAt as a valid ISO 8601 date-time with an offset.",
  CRYPTO_RANDOM_UNAVAILABLE: "Cryptographic casting is temporarily unavailable; no hexagram was cast.",
  CALCULATION_FAILED: "Inner Lens could not calculate this hexagram; no replacement cast was made.",
};

export function toSafeToolError(error: unknown) {
  const source = error instanceof Error ? error.message.split(":", 1)[0] : "";
  const code = source in messages ? source as ToolErrorCode : "CALCULATION_FAILED";
  return { code, message: messages[code] };
}
```

- [ ] **Step 4: Define the exact input and output schemas**

`liuyaoInputSchema` must use:

```ts
export const liuyaoInputSchema = {
  question: z.string().trim().min(3).max(500).describe("Focused question or decision context for one Liuyao cast."),
  timezone: z.string().trim().min(1).max(80).describe("IANA timezone at the casting location, for example Asia/Ho_Chi_Minh."),
  castAt: z.string().datetime({ offset: true }).optional().describe("Optional ISO 8601 casting time with an offset; omit to cast now."),
};
```

Define the exact output object and export its raw shape for `registerTool`:

```ts
const lineValueSchema = z.union([z.literal(6), z.literal(7), z.literal(8), z.literal(9)]);
const positionSchema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)]);
const jieSchema = z.object({ name: z.string(), localDateTime: z.string() });
const calendarSchema = z.object({
  castAt: z.string().datetime(), timezone: z.string(), localDateTime: z.string(),
  dayGanZhi: z.string(), dayStem: z.string(), monthBranch: z.string(),
  voidBranches: z.tuple([z.string(), z.string()]), previousJie: jieSchema, nextJie: jieSchema,
});
const identitySchema = z.object({
  kingWen: z.number().int().min(1).max(64), name: z.string(), binary: z.string().regex(/^[01]{6}$/),
  upperTrigram: z.string(), lowerTrigram: z.string(),
});
const lineSchema = z.object({
  position: positionSchema, value: lineValueSchema, polarity: z.enum(["yin", "yang"]),
  type: z.enum(["old-yin", "young-yang", "young-yin", "old-yang"]), changing: z.boolean(),
  branch: z.string(), element: z.string(), relative: z.string(), spirit: z.string(),
  isShi: z.boolean(), isYing: z.boolean(), isVoid: z.boolean(), strength: z.string(),
  changedBranch: z.string().optional(), changedElement: z.string().optional(), changedRelative: z.string().optional(),
});

export const liuyaoOutputObjectSchema = z.object({
  version: z.literal("liuyao.v1"), system: z.literal("liuyao"), question: z.string(), calendar: calendarSchema,
  hexagram: z.object({
    original: identitySchema, changed: identitySchema.optional(),
    palace: z.object({ name: z.string(), element: z.string(), position: z.number().int().min(1).max(8), type: z.string() }),
    shiLine: positionSchema, yingLine: positionSchema, lines: z.array(lineSchema).length(6),
    judgment: z.string(), image: z.string(), changingLineTexts: z.record(z.string()),
  }),
  audit: z.object({
    castId: z.string(), method: z.literal("three-coins-six-rounds"), convention: z.literal("yin-2-yang-3"),
    lineOrder: z.literal("bottom-to-top"),
    rounds: z.array(z.object({
      position: positionSchema,
      coins: z.tuple([z.union([z.literal(2), z.literal(3)]), z.union([z.literal(2), z.literal(3)]), z.union([z.literal(2), z.literal(3)])]),
      lineValue: lineValueSchema,
    })).length(6),
    lineValues: z.array(lineValueSchema).length(6),
  }),
});
export const liuyaoOutputSchema = liuyaoOutputObjectSchema.shape;
export type LiuyaoOutput = z.infer<typeof liuyaoOutputObjectSchema>;
const _domainContractCheck: LiuyaoCastResult = {} as LiuyaoOutput;
const _schemaContractCheck: LiuyaoOutput = {} as LiuyaoCastResult;
void [_domainContractCheck, _schemaContractCheck];
```

- [ ] **Step 5: Implement the exactly-once handler**

```ts
export async function castLiuyao(service: LiuyaoServicePort, input: LiuyaoCastInput) {
  try {
    const result = service.cast(input);
    return {
      structuredContent: result,
      content: [{
        type: "text" as const,
        text: `Liuyao cast ${result.audit.castId}: ${result.hexagram.original.name}${result.hexagram.changed ? ` → ${result.hexagram.changed.name}` : ""}.`,
      }],
    };
  } catch (error) {
    const safe = toSafeToolError(error);
    return {
      content: [{ type: "text" as const, text: `${safe.code}: ${safe.message}` }],
      isError: true,
    };
  }
}
```

- [ ] **Step 6: Run tests and commit**

Run: `npm test -- test/tool-errors.test.ts test/liuyao-tool.test.ts`

Expected: PASS, including the private-question negative assertion.

```bash
git add src/core/tool-errors.ts src/tools/liuyao.ts test/tool-errors.test.ts test/liuyao-tool.test.ts test/fixtures/liuyao-cast.ts
git commit -m "feat: add Liuyao MCP adapter"
```

### Task 2: Register and inspect the non-idempotent MCP tool

**Files:**
- Create: `src/tools/capabilities.ts`
- Modify: `src/server/create-server.ts`
- Create: `test/server-tools.test.ts`

**Interfaces:**
- Consumes: `LiuyaoServicePort`, schemas, and `castLiuyao`.
- Produces: `createServer(overrides?: Partial<ServerDependencies>)` with a registered `cast_liuyao_hexagram` descriptor.

- [ ] **Step 1: Write the failing in-memory MCP descriptor test**

```ts
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it } from "vitest";
import { createServer } from "../src/server/create-server.js";

async function connectedClient(server = createServer()) {
  const client = new Client({ name: "inner-lens-test", version: "1.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return client;
}

it("advertises Liuyao as read-only and non-idempotent", async () => {
  const client = await connectedClient();
  const { tools } = await client.listTools();
  const tool = tools.find((item) => item.name === "cast_liuyao_hexagram");
  expect(tool).toMatchObject({
    title: "Cast Liuyao hexagram",
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      openWorldHint: false,
      idempotentHint: false,
    },
  });
  expect(tool?.inputSchema.properties).not.toHaveProperty("lines");
  expect(tool?.inputSchema.properties).not.toHaveProperty("seed");
  expect(tool?.outputSchema).toBeDefined();
});
```

- [ ] **Step 2: Verify the test fails**

Run: `npm test -- test/server-tools.test.ts`

Expected: FAIL because the tool is not registered.

- [ ] **Step 3: Add a dependency-injected server factory**

```ts
export interface ServerDependencies {
  insightService: InsightService;
  liuyaoService: LiuyaoServicePort;
}

function defaultDependencies(): ServerDependencies {
  return {
    insightService: new InsightService(new InnerLensCalculator()),
    liuyaoService: new LiuyaoService(),
  };
}

export function createServer(overrides: Partial<ServerDependencies> = {}) {
  const dependencies = { ...defaultDependencies(), ...overrides };
  // register existing tools, then Liuyao
}
```

- [ ] **Step 4: Register the descriptor with exact metadata**

```ts
server.registerTool(
  "cast_liuyao_hexagram",
  {
    title: "Cast Liuyao hexagram",
    description: "Use this when the user asks one focused event or decision question and wants the system to cast Liuyao automatically. This call creates one new stochastic cast; call again only when the user explicitly asks to recast.",
    inputSchema: liuyaoInputSchema,
    outputSchema: liuyaoOutputSchema,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      openWorldHint: false,
      idempotentHint: false,
    },
    _meta: {
      "openai/toolInvocation/invoking": "Casting six Liuyao lines…",
      "openai/toolInvocation/invoked": "Liuyao cast complete",
    },
  },
  (input) => castLiuyao(dependencies.liuyaoService, input),
);
```

- [ ] **Step 5: Test a live MCP call with deterministic dependencies**

```ts
import { fixtureLiuyaoCastResult } from "./fixtures/liuyao-cast.js";

it("calls the service once through MCP", async () => {
  const cast = vi.fn(() => fixtureLiuyaoCastResult());
  const client = await connectedClient(createServer({ liuyaoService: { cast } }));
  const result = await client.callTool({
    name: "cast_liuyao_hexagram",
    arguments: { question: "Should I choose option A?", timezone: "Asia/Ho_Chi_Minh" },
  });
  expect(cast).toHaveBeenCalledTimes(1);
  expect(result.structuredContent).toMatchObject({ version: "liuyao.v1", system: "liuyao" });
});
```

- [ ] **Step 6: Run tests and commit**

Run: `npm test -- test/server-tools.test.ts test/liuyao-tool.test.ts`

Expected: PASS for descriptor and live call.

```bash
git add src/server/create-server.ts test/server-tools.test.ts
git commit -m "feat: register Liuyao MCP tool"
```

### Task 3: Update capability discovery and server-wide instructions

**Files:**
- Modify: `src/server/create-server.ts`
- Modify: `docs/architecture.md`
- Modify: `README.md`
- Modify: `test/server-tools.test.ts`

**Interfaces:**
- Consumes: the registered tool descriptor.
- Produces: capability output that advertises Liuyao and initialization instructions enforcing one cast per explicit request.

- [ ] **Step 1: Add failing capability assertions**

```ts
it("advertises Liuyao as an active, stochastic capability", async () => {
  const client = await connectedClient();
  const result = await client.callTool({ name: "get_service_capabilities", arguments: {} });
  expect(result.content).toContainEqual(expect.objectContaining({ type: "text" }));
  expect(result.structuredContent).toMatchObject({
    available: expect.arrayContaining(["liuyao_cast"]),
    conventions: {
      liuyao: { version: "liuyao.v1", method: "three-coins-six-rounds", convention: "yin-2-yang-3", lineOrder: "bottom-to-top" },
    },
  });
  const { tools } = await client.listTools();
  expect(tools.find((tool) => tool.name === "get_service_capabilities")?.outputSchema).toBeDefined();
});
```

- [ ] **Step 2: Verify failure**

Run: `npm test -- test/server-tools.test.ts`

Expected: FAIL because capabilities still list only Bazi/Ziwei.

- [ ] **Step 3: Update instructions and capability payload**

Set the initialization instructions' first 512 characters to:

```text
Inner Lens returns structured Bazi, Ziwei, and Liuyao data for reflection. Treat results as possibilities, never predictions or guarantees. Ask for missing required inputs instead of guessing. For Liuyao, call cast_liuyao_hexagram once per user request and call it again only when the user explicitly asks to recast; never replace a failed cast silently.
```

Create `src/tools/capabilities.ts` with the exact schema and one source object used for both text and `structuredContent`:

```ts
import { z } from "zod";

const capabilityNameSchema = z.enum([
  "personal_profile:bazi", "personal_profile:ziwei",
  "life_cycle_context:bazi", "compatibility_context:bazi", "liuyao_cast",
]);

export const capabilitiesOutputObjectSchema = z.object({
  available: z.array(capabilityNameSchema),
  planned: z.array(z.string()),
  conventions: z.object({
    liuyao: z.object({
      version: z.literal("liuyao.v1"), method: z.literal("three-coins-six-rounds"),
      convention: z.literal("yin-2-yang-3"), lineOrder: z.literal("bottom-to-top"),
    }),
  }),
  state: z.literal("bazi-ziwei-liuyao-active"),
  persistence: z.literal("none"),
});
export const capabilitiesOutputSchema = capabilitiesOutputObjectSchema.shape;

export const capabilities = {
  available: [
    "personal_profile:bazi", "personal_profile:ziwei",
    "life_cycle_context:bazi", "compatibility_context:bazi", "liuyao_cast",
  ],
  planned: [],
  conventions: {
    liuyao: { version: "liuyao.v1", method: "three-coins-six-rounds", convention: "yin-2-yang-3", lineOrder: "bottom-to-top" },
  },
  state: "bazi-ziwei-liuyao-active" as const,
  persistence: "none" as const,
};

export function getCapabilities() {
  capabilitiesOutputObjectSchema.parse(capabilities);
  return {
    structuredContent: capabilities,
    content: [{ type: "text" as const, text: JSON.stringify(capabilities) }],
  };
}
```

Register `get_service_capabilities` with `inputSchema: {}`, `outputSchema: capabilitiesOutputSchema`, complete read-only/idempotent annotations, and `getCapabilities` as its handler.

- [ ] **Step 4: Update architecture and README facts**

Document the new tool, stochastic/non-idempotent behavior, automatic three-coin method, no manual line input, and the source commit. Keep all predictive-safety language intact.

- [ ] **Step 5: Run the full verification**

Run: `npm run check`

Expected: build and all tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/tools/capabilities.ts src/server/create-server.ts test/server-tools.test.ts README.md docs/architecture.md
git commit -m "docs: expose active Liuyao capability"
```

## Plan completion gate

Run:

```bash
npm run check
! rg 'randomSeed|inputLines|manualLines' src/tools/liuyao.ts
git status --short
```

Expected: tests pass, the public input adapter contains no manual/random-control field, and the worktree is clean.
