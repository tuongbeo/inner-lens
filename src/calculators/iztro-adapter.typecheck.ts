import { withIztroDayDivide } from "./iztro-adapter.js";

// @ts-expect-error withIztroDayDivide must reject async callbacks at compile time.
withIztroDayDivide("current", async () => "not a chart");

// @ts-expect-error callers must not bypass the synchronous contract with a broad return type.
withIztroDayDivide<unknown>("current", async () => "not a chart");
