import type { CalculationRequest, CalculationResult, CalculatorPort } from "../core/contracts.js";
import { BaziCalculator } from "./bazi-calculator.js";
import { ZiweiCalculator } from "./ziwei-calculator.js";

export class InnerLensCalculator implements CalculatorPort {
  private readonly bazi = new BaziCalculator();
  private readonly ziwei = new ZiweiCalculator();

  calculate(request: CalculationRequest): Promise<CalculationResult> {
    return request.system === "bazi" ? this.bazi.calculate(request) : this.ziwei.calculate(request);
  }
}
