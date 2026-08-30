import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import { InnerLensCalculator } from "../calculators/inner-lens-calculator.js";
import { InsightService } from "../core/insight-service.js";
import { generateProfile, profileInputSchema, profileOutputSchema } from "../tools/profile.js";
import {
  compatibilityInputSchema,
  compatibilityOutputSchema,
  generateCompatibilityContext,
  generateLifeCycleContext,
  lifeCycleInputSchema,
  lifeCycleOutputSchema,
} from "../tools/reflection.js";
import {
  calculateLiuyao,
  castLiuyao,
  castLiuyaoInputSchema,
  castLiuyaoOutputSchema,
  liuyaoInputSchema,
  liuyaoOutputSchema,
} from "../tools/liuyao.js";
import { chartWidgetInputSchema, chartWidgetOutputSchema, exportChartWidget } from "../tools/chart-widget.js";
import { exportZiweiChart, ziweiChartInputSchema, ziweiChartOutputSchema } from "../tools/ziwei-chart.js";
import { confirmBirthDetails, confirmBirthDetailsInputSchema, confirmBirthDetailsOutputSchema } from "../tools/confirm-birth-details.js";
import { confirmCastingDetails, confirmCastingDetailsInputSchema, confirmCastingDetailsOutputSchema } from "../tools/confirm-casting-details.js";
import { SERVICE_VERSION } from "../version.js";
import { SERVER_INSTRUCTIONS } from "../policies/conversation-policy.js";
import { CHART_APP_URI, renderChartAppHtml } from "../presentation/chart-app.js";
import { DOMAIN_TAXONOMY, METHOD_ROUTER } from "../interpretation/domain-taxonomy.js";
import { crossMethodOverlapInputSchema, crossMethodOverlapOutputSchema, getCrossMethodOverlap } from "../tools/cross-method-overlap.js";

const capabilitiesOutputSchema = {
  available: z.array(z.string()),
  callableTools: z.array(z.string()),
  planned: z.array(z.string()),
  state: z.string(),
  persistence: z.string(),
  interpretationContext: z.string(),
  externalMemoryUse: z.string(),
  timeNormalization: z.object({
    supportedBases: z.array(z.string()),
    dayBoundaryConventions: z.array(z.string()),
    algorithm: z.string(),
  }),
  liuyaoCalendricalFeatures: z.object({
    lucThu: z.string(),
    monthDayStrength: z.string(),
    voidBranches: z.string(),
  }),
  domainTaxonomy: z.array(z.object({
    commonDomain: z.string(),
    methodDomains: z.record(z.array(z.string())),
  })),
  methodRouter: z.array(z.object({
    category: z.string(),
    primaryMethods: z.array(z.string()),
    secondaryMethods: z.array(z.string()).optional(),
    guidance: z.string(),
  })),
};

const chartAppMeta = {
  "openai/outputTemplate": CHART_APP_URI,
  "openai/toolInvocation/invoking": "Đang lập lá số…",
  "openai/toolInvocation/invoked": "Đã lập xong lá số",
};

export function createServer() {
  const server = new McpServer(
    { name: "inner-lens", version: SERVICE_VERSION },
    {
      instructions: SERVER_INSTRUCTIONS,
    },
  );
  const insightService = new InsightService(new InnerLensCalculator());

  server.registerResource(
    "inner-lens-chart-app",
    CHART_APP_URI,
    {
      title: "Inner Lens Chart",
      description: "Interactive presentation for Ziwei, Bazi, and Liuyao chart results.",
      mimeType: "text/html+skybridge",
      _meta: {
        "openai/widgetDescription": "Displays the current Inner Lens Ziwei, Bazi, or Liuyao result as an accessible chart.",
        "openai/widgetPrefersBorder": true,
        "openai/widgetCSP": { connect_domains: [], resource_domains: [] },
      },
    },
    async () => ({ contents: [{ uri: CHART_APP_URI, mimeType: "text/html+skybridge", text: renderChartAppHtml() }] }),
  );

  server.registerTool(
    "cast_liuyao",
    { description: "Use this when the user wants a new Liuyao cast. First clarify one concrete question, its subject, situation, and relevant time horizon; confirm the casting time and casting location, including its IANA timezone. For apparent solar time, also confirm the casting longitude; do not cast while any required detail is ambiguous. Call confirm_casting_details first, relay its returned summary to the user, and cast only with the exact confirmationToken it returned — never invent, reuse from a different cast, or guess one. Uses three unbiased virtual coins per line. The result always includes Na Jia (Nạp Giáp), Six Relations (Lục Thân), and World/Response (Thế/Ứng); because a casting time is supplied here, Six Spirits (Lục Thú) is calculated too. Month/day strength and void branches are still not calculated. After success, automatically interpret the primary hexagram, changing lines, and changed hexagram using only this conversation and this result, unless raw data only was requested.", inputSchema: castLiuyaoInputSchema, outputSchema: castLiuyaoOutputSchema, annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false }, _meta: chartAppMeta },
    castLiuyao,
  );

  server.registerTool(
    "export_ziwei_chart",
    { description: "Export the exact rawProfile from an already-calculated Ziwei result as a complete twelve-palace SVG and text alternative, for saving or sharing as a static image. The interactive chart already renders automatically from generate_personal_profile's result; call this tool only when that chart is unavailable or the user explicitly wants a portable export, not as a routine step after every profile call. Never reconstruct chart data from memory or another conversation. No data is retained.", inputSchema: ziweiChartInputSchema, outputSchema: ziweiChartOutputSchema, annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false } },
    exportZiweiChart,
  );

  server.registerTool(
    "calculate_liuyao_chart",
    { description: "Use this when the user supplies an existing six-line Liuyao cast. Preserve exactly six values in bottom-to-top order and clarify one concrete question before calling. Na Jia (Nạp Giáp), Six Relations (Lục Thân), and World/Response (Thế/Ứng) are always calculated. Six Spirits (Lục Thú) needs the casting day's stem, so it is calculated only when a casting time is supplied and is null on every line otherwise; month/day strength and void branches are not calculated on either path. After success, automatically provide a conditional basic interpretation grounded only in this conversation and this result; never invent Six Spirits or any other datum the result reports as missing.", inputSchema: liuyaoInputSchema, outputSchema: liuyaoOutputSchema, annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false }, _meta: chartAppMeta },
    calculateLiuyao,
  );

  server.registerTool(
    "export_chart_widget",
    {
      description: "Export supplied Inner Lens chart data as a portable, script-free SVG widget. No chart data is stored.",
      inputSchema: chartWidgetInputSchema,
      outputSchema: chartWidgetOutputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
    },
    exportChartWidget,
  );

  server.registerTool(
    "confirm_birth_details",
    { description: "Call this before the first generate_personal_profile call for a subject (and again if any birth detail changes). Pass the exact birth details as stated in the conversation; if timezone is omitted, place is resolved against a bundled Vietnam province/city table when possible. Returns a Vietnamese-language summary to relay to the user verbatim and a confirmationToken to pass into generate_personal_profile once the user agrees — never display, quote, or mention the token itself to the user.", inputSchema: confirmBirthDetailsInputSchema, outputSchema: confirmBirthDetailsOutputSchema, annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false } },
    confirmBirthDetails,
  );

  server.registerTool(
    "confirm_casting_details",
    { description: "Call this before cast_liuyao whenever a casting time is being confirmed for the first time (or it changes). Pass the exact casting details as stated in the conversation; if timezone is omitted, place is resolved against a bundled Vietnam province/city table when possible. Returns a Vietnamese-language summary to relay to the user verbatim and a confirmationToken to pass into cast_liuyao once the user agrees — never display, quote, or mention the token itself to the user.", inputSchema: confirmCastingDetailsInputSchema, outputSchema: confirmCastingDetailsOutputSchema, annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false } },
    confirmCastingDetails,
  );

  server.registerTool(
    "generate_personal_profile",
    { description: "Use this when the user asks to calculate a Bazi or Ziwei profile. Before the first call for a subject, disambiguate numeric dates, collect the complete local birth date/time, calendar, gender, IANA timezone and available birthplace. Call confirm_birth_details with those details, relay its returned summary to the user, and obtain explicit confirmation; only then call this tool with the exact confirmationToken confirm_birth_details returned — never invent, reuse from a different subject, or guess one. Confirm the selected time basis and day-boundary convention when solar correction, 23:00-23:59, or a possible date/two-hour-branch change is relevant; apparent solar time also requires confirmed longitude. If boundarySensitivity.materialChange is true, explain its changed fields and convention before interpretation. After success, automatically provide a basic multi-aspect interpretation grounded only in the current conversation and tool result, clearly separating chart facts from traditional interpretation.", inputSchema: profileInputSchema, outputSchema: profileOutputSchema, annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false }, _meta: chartAppMeta },
    async (input) => generateProfile(insightService, input),
  );

  server.registerTool(
    "get_bazi_life_cycle_context",
    {
      description: "Use this for a follow-up about a year or active decade after a Bazi profile was calculated in this conversation. Pass the exact rawProfile from that tool result; never rebuild it from memory or another chat. Returns structured context for conditional reflection, not a prediction.",
      inputSchema: lifeCycleInputSchema,
      outputSchema: lifeCycleOutputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
    },
    generateLifeCycleContext,
  );

  server.registerTool(
    "get_bazi_compatibility_context",
    {
      description: "Use this only after both subjects' Bazi profiles were calculated and confirmed in this conversation. Pass both exact rawProfile objects and name both subjects in the response. It compares branch structure for reflection; it does not rate, predict, or determine a relationship.",
      inputSchema: compatibilityInputSchema,
      outputSchema: compatibilityOutputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
    },
    generateCompatibilityContext,
  );

  server.registerTool(
    "get_cross_method_overlap",
    {
      description: "Use this before combining Bazi/Ziwei/Liuyao results for the same common domain in one answer. Pass the exact overview payloads already returned by each method's tool call in this current conversation. Returns which common domains have structural evidence from more than one method — it does NOT classify them as convergent, complementary, or conflicting; state that judgment yourself.",
      inputSchema: crossMethodOverlapInputSchema,
      outputSchema: crossMethodOverlapOutputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
    },
    getCrossMethodOverlap,
  );

  server.registerTool(
    "get_service_capabilities",
    {
      description: "Return the currently available Inner Lens capabilities and MVP boundaries.",
      outputSchema: capabilitiesOutputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
    },
    async () => {
      const capabilities = {
        available: ["personal_profile:bazi", "personal_profile:ziwei", "chart:liuyao", "life_cycle_context:bazi", "compatibility_context:bazi", "chart_widget:svg", "chart:ziwei-svg"],
        callableTools: ["cast_liuyao", "calculate_liuyao_chart", "export_chart_widget", "export_ziwei_chart", "generate_personal_profile", "get_bazi_life_cycle_context", "get_bazi_compatibility_context", "get_cross_method_overlap", "get_service_capabilities", "confirm_birth_details", "confirm_casting_details"],
        planned: [],
        state: "bazi-ziwei-and-liuyao-calculation-active",
        persistence: "none",
        interpretationContext: "current-conversation-only",
        externalMemoryUse: "forbidden-by-server-policy",
        timeNormalization: {
          supportedBases: ["civil", "local-mean-solar", "apparent-solar"],
          dayBoundaryConventions: ["civil-midnight", "zi-hour-start"],
          algorithm: "noaa-gmd-fractional-year-v1",
        },
        liuyaoCalendricalFeatures: {
          lucThu: "calculated-when-casting-time-supplied",
          monthDayStrength: "not-yet-calculated",
          voidBranches: "not-yet-calculated",
        },
        domainTaxonomy: DOMAIN_TAXONOMY,
        methodRouter: METHOD_ROUTER,
      };
      return {
        content: [{ type: "text" as const, text: JSON.stringify(capabilities) }],
        structuredContent: capabilities,
      };
    },
  );

  return server;
}
