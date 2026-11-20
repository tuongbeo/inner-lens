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
import {
  baziTemporalInputSchema,
  baziTemporalOutputSchema,
  calculateBaziTemporalProfileTool,
} from "../tools/bazi-temporal.js";
import {
  calculateZiweiTemporalProfileTool,
  ziweiTemporalInputSchema,
  ziweiTemporalOutputSchema,
} from "../tools/ziwei-temporal-profile.js";
import { chartWidgetInputSchema, chartWidgetOutputSchema, exportChartWidget } from "../tools/chart-widget.js";
import { exportZiweiChart, ziweiChartInputSchema, ziweiChartOutputSchema } from "../tools/ziwei-chart.js";
import { confirmBirthDetails, confirmBirthDetailsInputSchema, confirmBirthDetailsOutputSchema } from "../tools/confirm-birth-details.js";
import { confirmCastingDetails, confirmCastingDetailsInputSchema, confirmCastingDetailsOutputSchema } from "../tools/confirm-casting-details.js";
import { SERVICE_VERSION } from "../version.js";
import { activationPosture, SERVER_INSTRUCTIONS, PROFILE_REUSE_RULE, profileToolGuidance, toolGuidance } from "../policies/conversation-policy.js";
import { CHART_APP_URI, renderChartAppHtml } from "../presentation/chart-app.js";
import { REPORT_APP_URI, renderReportAppHtml } from "../presentation/report-app.js";
import { DOMAIN_TAXONOMY, METHOD_ROUTER } from "../interpretation/domain-taxonomy.js";
import {
  crossMethodOverlapInputSchema,
  crossMethodOverlapOutputSchema,
  getCrossMethodOverlap,
  getValidatedCrossMethodEvidence,
  validatedCrossMethodEvidenceInputSchema,
  validatedCrossMethodEvidenceOutputSchema,
} from "../tools/cross-method-overlap.js";
import {
  prepareInterpretationInputSchema,
  prepareInterpretationOutputSchema,
  prepareInterpretationTool,
} from "../tools/prepare-interpretation.js";
import {
  interpretationValidationOutputSchema,
  validateInterpretationReportInputSchema,
  validateInterpretationReportTool,
} from "../tools/validate-interpretation-report.js";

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

const reportAppMeta = {
  "openai/outputTemplate": REPORT_APP_URI,
  "openai/toolInvocation/invoking": "Đang xác thực báo cáo…",
  "openai/toolInvocation/invoked": "Đã xác thực báo cáo",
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

  server.registerResource(
    "inner-lens-report-app",
    REPORT_APP_URI,
    {
      title: "Inner Lens Validated Report",
      description: "Authoritative presentation for validated interpretation reports or calculated-facts-only fallback.",
      mimeType: "text/html+skybridge",
      _meta: {
        "openai/widgetDescription": "Displays only an Inner Lens report accepted by deterministic validation, or its calculated-facts-only fallback.",
        "openai/widgetPrefersBorder": true,
        "openai/widgetCSP": { connect_domains: [], resource_domains: [] },
      },
    },
    async () => ({ contents: [{ uri: REPORT_APP_URI, mimeType: "text/html+skybridge", text: renderReportAppHtml() }] }),
  );

  server.registerTool(
    "cast_liuyao",
    { description: `Use this when the user wants a new Liuyao cast. First clarify one concrete question, its subject, situation, and relevant time horizon; confirm the casting time and casting location, including its IANA timezone. For apparent solar time, also confirm the casting longitude; do not cast while any required detail is ambiguous. Call confirm_casting_details first, relay its returned summary to the user, and cast only with the exact confirmationToken it returned — never invent, reuse from a different cast, or guess one. Uses three unbiased virtual coins per line. The result always includes Na Jia (Nạp Giáp), Six Relations (Lục Thân), and World/Response (Thế/Ứng); because a casting time is supplied here, Six Spirits (Lục Thú) is calculated too. ${toolGuidance("liuyao")}`, inputSchema: castLiuyaoInputSchema, outputSchema: castLiuyaoOutputSchema, annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false }, _meta: chartAppMeta },
    castLiuyao,
  );

  server.registerTool(
    "export_ziwei_chart",
    { description: "Export the exact canonical Ziwei profile from an already-calculated result as a complete twelve-palace SVG and text alternative, for saving or sharing as a static image. The interactive chart already renders automatically from generate_personal_profile's result; call this tool only when that chart is unavailable or the user explicitly wants a portable export, not as a routine step after every profile call. Never reconstruct chart data from memory or another conversation. No data is retained.", inputSchema: ziweiChartInputSchema, outputSchema: ziweiChartOutputSchema, annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false } },
    exportZiweiChart,
  );

  server.registerTool(
    "calculate_liuyao_chart",
    { description: `Use this when the user supplies an existing six-line Liuyao cast. Preserve exactly six values in bottom-to-top order and clarify one concrete question before calling. Na Jia (Nạp Giáp), Six Relations (Lục Thân), and World/Response (Thế/Ứng) are always calculated. Six Spirits (Lục Thú) needs the casting day's stem, so it is calculated only when a casting time is supplied and is null on every line otherwise. ${toolGuidance("liuyao")}`, inputSchema: liuyaoInputSchema, outputSchema: liuyaoOutputSchema, annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false }, _meta: chartAppMeta },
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
    { description: "Call this before the first generate_personal_profile call for a subject (and again if any birth detail changes). Pass the exact birth details as stated in the conversation; if timezone is omitted, place is resolved against a bundled Vietnam province/city table when possible. Returns structuredContent.confirmationSummary, a Vietnamese-language summary to relay to the user verbatim and a confirmationToken to pass into generate_personal_profile once the user agrees — never display, quote, or mention the token itself to the user.", inputSchema: confirmBirthDetailsInputSchema, outputSchema: confirmBirthDetailsOutputSchema, annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false } },
    confirmBirthDetails,
  );

  server.registerTool(
    "confirm_casting_details",
    { description: "Call this before cast_liuyao whenever a casting time is being confirmed for the first time (or it changes). Pass the exact casting details as stated in the conversation; if timezone is omitted, place is resolved against a bundled Vietnam province/city table when possible. Returns structuredContent.confirmationSummary, a Vietnamese-language summary to relay to the user verbatim and a confirmationToken to pass into cast_liuyao once the user agrees — never display, quote, or mention the token itself to the user.", inputSchema: confirmCastingDetailsInputSchema, outputSchema: confirmCastingDetailsOutputSchema, annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false } },
    confirmCastingDetails,
  );

  server.registerTool(
    "generate_personal_profile",
    { description: `Use this when the user asks to calculate a Bazi or Ziwei profile. Before the first call for a subject, disambiguate numeric dates, collect the complete local birth date/time, calendar, gender, IANA timezone and available birthplace. Call confirm_birth_details with those details, relay its returned summary to the user, and obtain explicit confirmation; only then call this tool with the exact confirmationToken confirm_birth_details returned. Confirm the selected time basis and day-boundary convention when solar correction, 23:00-23:59, or a possible date/two-hour-branch change is relevant. ${profileToolGuidance} ${PROFILE_REUSE_RULE}`, inputSchema: profileInputSchema, outputSchema: profileOutputSchema, annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false }, _meta: chartAppMeta },
    async (input) => generateProfile(insightService, input),
  );

  server.registerTool(
    "get_bazi_life_cycle_context",
    {
      description: `DEPRECATED: superseded by calculate_bazi_temporal_profile, which returns exact instant-bounded long-cycle/annual/monthly/daily occurrences and relation facts instead of this whole-year, display-derived projection; kept callable for backward compatibility only. Use this for a follow-up about a year or active decade after a Bazi profile was calculated in this conversation. Pass the exact calculator profile from that tool result; never rebuild it from memory or another chat. ${toolGuidance("bazi")}`,
      inputSchema: lifeCycleInputSchema,
      outputSchema: lifeCycleOutputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
    },
    generateLifeCycleContext,
  );

  server.registerTool(
    "calculate_bazi_temporal_profile",
    {
      description: "Use this for an exact long-cycle (luck pillar), annual, monthly, or daily Bazi temporal calculation, superseding get_bazi_life_cycle_context. Pass the exact canonical Bazi profile returned by generate_personal_profile for system=bazi in this current conversation (never rebuilt from memory or another chat) and the exact requested target period. Returns instant-bounded stem/branch occurrences and occurrence-aware relation facts (combinations, clashes, punishments, harm, trines, the stem-control cycle) only -- deterministic facts, never favorable, adverse, force, or outcome claims. Pass the result to prepare_interpretation as temporalResult, alongside the exact same canonicalResult and a reading contract with a matching target period, when a target period is part of the request. Reviewed Bazi interpretation methods are active on this release channel at the natal layer only (structural claims); the forecast temporal layers this tool computes (long-cycle, annual, monthly, daily) have no active reviewed claim rule, so their facts are returned for the record and cannot support an interpretive claim.",
      inputSchema: baziTemporalInputSchema,
      outputSchema: baziTemporalOutputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
    },
    calculateBaziTemporalProfileTool,
  );

  server.registerTool(
    "calculate_ziwei_temporal_profile",
    {
      description: "Use this for an exact annual, monthly, or daily Ziwei temporal calculation, plus its enclosing long-cycle (decade) window. Pass the exact canonical Ziwei profile returned by generate_personal_profile for system=ziwei in this current conversation (never rebuilt from memory or another chat) and an exact requested annual/monthly/daily target instant -- the enclosing long-cycle window is always computed automatically alongside it and is never itself a requestable target granularity. Returns instant-bounded palace/star/transformation occurrences and occurrence-aware relation facts (palace co-location, opposition, approved three-directions/four-rectifications membership, transformation ownership, temporal-to-natal activation) only -- deterministic facts, never favorable, adverse, force, or outcome claims. Pass the result to prepare_interpretation as temporalResult, alongside the exact same canonicalResult and a reading contract with a matching target period, when a target period is part of the request. Reviewed Ziwei interpretation methods are active on this release channel at the natal layer only (domain-reflection claims); the forecast temporal layers this tool computes (long-cycle, annual, monthly, daily) have no active reviewed claim rule, so their facts are returned for the record and cannot support an interpretive claim.",
      inputSchema: ziweiTemporalInputSchema,
      outputSchema: ziweiTemporalOutputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
    },
    calculateZiweiTemporalProfileTool,
  );

  server.registerTool(
    "get_bazi_compatibility_context",
    {
      description: `Use this only after both subjects' Bazi profiles were calculated and confirmed in this conversation. Pass both exact calculator profiles and name both subjects in the response. It compares deterministic branch structure only. ${toolGuidance("bazi")}`,
      inputSchema: compatibilityInputSchema,
      outputSchema: compatibilityOutputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
    },
    generateCompatibilityContext,
  );

  server.registerTool(
    "get_cross_method_overlap",
    {
      description: "Metadata-only taxonomy helper for current-conversation overview payloads. It returns common-domain structural overlap and does not authorize interpretation, synthesis, classification, or judgment before validated reports exist.",
      inputSchema: crossMethodOverlapInputSchema,
      outputSchema: crossMethodOverlapOutputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
    },
    getCrossMethodOverlap,
  );

  server.registerTool(
    "get_cross_method_evidence",
    {
      description: "Validated-only cross-method synthesis. Pass two or three per-system inner-lens.interpretation-report.v2 validatedReport payloads from validate_interpretation_report in this current conversation, each paired with the exact release bundle it was validated under; a report validated under a different, malformed, or stale bundle than the others is rejected. Returns a bounded overlap/divergence/limitation evidence view over the sources' own claims, evidence, and limitations -- never a compatibility verdict, score, prediction, recommendation, or new divination conclusion. Never call with a repair-once result, a facts-only fallback, an unvalidated draft, or raw model prose in place of a validatedReport.",
      inputSchema: validatedCrossMethodEvidenceInputSchema,
      outputSchema: validatedCrossMethodEvidenceOutputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
    },
    getValidatedCrossMethodEvidence,
  );

  server.registerTool(
    "prepare_interpretation",
    {
      description: `Prepare an exact canonical Inner Lens result for the active validated interpretation pipeline. Pass only the exact canonical result from this current conversation, never reconstructed, display-only, remembered, or cross-conversation data. Follow the matching generated Inner Lens Skill for the result's system (interpret-ziwei, interpret-bazi or interpret-liuyao), complete its ordered method pack, draft report v2, and call validate_interpretation_report. The returned methodPlan and temporalAvailability are authoritative for what this request may claim. ${activationPosture()}`,
      inputSchema: prepareInterpretationInputSchema,
      outputSchema: prepareInterpretationOutputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
    },
    prepareInterpretationTool,
  );

  server.registerTool(
    "validate_interpretation_report",
    {
      description: "Validate the literal attempt supplied against a freshly recomputed authoritative Inner Lens context. A valid report is returned exactly for rendering; invalid attempt one returns static repair errors, and invalid attempt two becomes deterministic canonical facts only. This Worker is stateless; generated Skills enforce at most one repair and submit attempt two only after attempt one fails. No data is retained.",
      inputSchema: validateInterpretationReportInputSchema,
      outputSchema: interpretationValidationOutputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
      _meta: reportAppMeta,
    },
    validateInterpretationReportTool,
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
        available: ["personal_profile:bazi", "personal_profile:ziwei", "chart:liuyao", "life_cycle_context:bazi", "temporal_profile:bazi", "temporal_profile:ziwei", "compatibility_context:bazi", "chart_widget:svg", "chart:ziwei-svg"],
        callableTools: ["cast_liuyao", "calculate_liuyao_chart", "calculate_bazi_temporal_profile", "calculate_ziwei_temporal_profile", "export_chart_widget", "export_ziwei_chart", "generate_personal_profile", "get_bazi_life_cycle_context", "get_bazi_compatibility_context", "get_cross_method_overlap", "get_cross_method_evidence", "prepare_interpretation", "validate_interpretation_report", "get_service_capabilities", "confirm_birth_details", "confirm_casting_details"],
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
          monthDayStrength: "calculated-when-casting-time-supplied",
          voidBranches: "calculated-when-casting-time-supplied",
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
