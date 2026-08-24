import type { CalculationRequest, CalculationResult, CalculatorPort } from "../core/contracts.js";

/**
 * Deliberate migration boundary. Replace this adapter with extracted
 * mcp-tianji calculators; do not move tool or transport code into them.
 */
export class PendingCalculator implements CalculatorPort {
  async calculate(_request: CalculationRequest): Promise<CalculationResult> {
    throw new Error(
      "The calculation engine has not been migrated yet. This server accepts no inferred or fabricated chart data.",
    );
  }
}

