import type { CalculationRequest, CalculationResult, CalculatorPort } from "../core/contracts.js";
import { BaziCalculator } from "./bazi-calculator.js";
import { ZiweiCalculator } from "./ziwei-calculator.js";
import { LiuyaoCalculator } from "./liuyao-calculator.js";

export class InnerLensCalculator implements CalculatorPort {
  private readonly bazi = new BaziCalculator();
  private readonly ziwei = new ZiweiCalculator();
  private readonly liuyao = new LiuyaoCalculator();

  calculate(request: CalculationRequest): Promise<CalculationResult> {
    if (request.system === "bazi") return this.bazi.calculate(request);
    if (request.system === "ziwei") return this.ziwei.calculate(request);
    return this.liuyao.calculate(request);
  }
}
