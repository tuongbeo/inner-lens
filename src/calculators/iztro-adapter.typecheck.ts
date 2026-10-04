import { withIztroDayDivide } from "./iztro-adapter.js";

// @ts-expect-error withIztroDayDivide must reject async callbacks at compile time.
withIztroDayDivide("current", async () => "not a chart");

const broadCallback: () => unknown = async () => "not a chart";

// @ts-expect-error erased callback returns must be rejected rather than treating unknown as synchronous.
withIztroDayDivide("current", broadCallback);

const anyCallback: () => any = () => "not a chart";

// @ts-expect-error any callback returns must be rejected.
withIztroDayDivide("current", anyCallback);

const unionCallback: () => string | PromiseLike<string> = () => Math.random() > 0.5 ? "chart" : Promise.resolve("chart");

// @ts-expect-error callback return unions containing PromiseLike must be rejected.
withIztroDayDivide("current", unionCallback);

withIztroDayDivide("current", () => "chart");
withIztroDayDivide("current", () => ({ chart: true }));
withIztroDayDivide("current", () => undefined);
