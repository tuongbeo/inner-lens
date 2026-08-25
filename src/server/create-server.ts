import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import { InnerLensCalculator } from "../calculators/inner-lens-calculator.js";
import { InsightService } from "../core/insight-service.js";
import { generateProfile, profileInputSchema } from "../tools/profile.js";
import {
  compatibilityInputSchema,
  generateCompatibilityContext,
  generateLifeCycleContext,
  lifeCycleInputSchema,
} from "../tools/reflection.js";
import { calculateLiuyao, liuyaoInputSchema } from "../tools/liuyao.js";
import { chartWidgetInputSchema, exportChartWidget } from "../tools/chart-widget.js";

export function createServer() {
  const server = new McpServer(
    { name: "inner-lens", version: "0.2.0" },
    {
      instructions:
        "Inner Lens provides structured traditional-wisdom calculations for self-reflection. Present results as reflective possibilities, not predictions or guarantees. Ask for missing birth details instead of guessing.",
    },
  );
  const insightService = new InsightService(new InnerLensCalculator());

  server.tool(
    "calculate_liuyao_chart",
    "Convert six supplied coin-method line values into primary and changed Liuyao hexagram structure. It does not interpret, predict, or guarantee outcomes.",
    liuyaoInputSchema,
    calculateLiuyao,
  );

  server.tool(
    "export_chart_widget",
    "Export supplied Inner Lens chart data as a portable, script-free SVG widget. No chart data is stored.",
    chartWidgetInputSchema,
    exportChartWidget,
  );

  server.tool(
    "generate_personal_profile",
    "Calculate a Bazi or Ziwei profile from supplied birth details. Returns source data for reflective interpretation; it does not predict or guarantee outcomes.",
    profileInputSchema,
    async (input) => generateProfile(insightService, input),
  );

  server.tool(
    "get_bazi_life_cycle_context",
    "Get structured Bazi annual and active-decade context for reflective discussion. It does not predict or guarantee outcomes.",
    lifeCycleInputSchema,
    generateLifeCycleContext,
  );

  server.tool(
    "get_bazi_compatibility_context",
    "Compare the day and month branch structures of two Bazi profiles for reflection. It does not rate, predict, or determine a relationship.",
    compatibilityInputSchema,
    generateCompatibilityContext,
  );

  server.tool(
    "get_service_capabilities",
    "Return the currently available Inner Lens capabilities and MVP boundaries.",
    async () => ({
      content: [
        {
          type: "text",
          text: JSON.stringify({
            available: ["personal_profile:bazi", "personal_profile:ziwei", "chart:liuyao", "life_cycle_context:bazi", "compatibility_context:bazi", "chart_widget:svg"],
            planned: [],
            state: "bazi-ziwei-and-liuyao-calculation-active",
            persistence: "none",
          }),
        },
      ],
    }),
  );

  return server;
}
