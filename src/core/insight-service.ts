import type { CalculationRequest, CalculationResult, CalculatorPort } from "./contracts.js";

export class InsightService {
  constructor(private readonly calculator: CalculatorPort) {}

  getProfile(request: CalculationRequest): Promise<CalculationResult> {
    return this.calculator.calculate(request);
  }
}

