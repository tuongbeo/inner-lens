import { astro } from "iztro";

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return value !== null
    && (typeof value === "object" || typeof value === "function")
    && typeof (value as { then?: unknown }).then === "function";
}

export function withIztroDayDivide<Callback extends () => unknown>(
  dayDivide: "current" | "forward",
  calculate: Callback,
  ...synchronousOnly: ReturnType<Callback> extends PromiseLike<unknown> ? [never] : []
): ReturnType<Callback> {
  const previous = astro.getConfig().dayDivide;
  astro.config({ dayDivide });
  try {
    const result = calculate();
    if (isThenable(result)) {
      throw new Error("withIztroDayDivide callback must return synchronously.");
    }
    return result as ReturnType<Callback>;
  } finally {
    astro.config({ dayDivide: previous });
  }
}
