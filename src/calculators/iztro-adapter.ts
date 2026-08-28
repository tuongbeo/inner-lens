import { astro } from "iztro";

type SynchronousValue<T> = T extends PromiseLike<unknown> ? never : T;

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return value !== null
    && (typeof value === "object" || typeof value === "function")
    && typeof (value as { then?: unknown }).then === "function";
}

export function withIztroDayDivide<T>(
  dayDivide: "current" | "forward",
  calculate: () => SynchronousValue<T>,
): SynchronousValue<T> {
  const previous = astro.getConfig().dayDivide;
  astro.config({ dayDivide });
  try {
    const result = calculate();
    if (isThenable(result)) {
      throw new Error("withIztroDayDivide callback must return synchronously.");
    }
    return result;
  } finally {
    astro.config({ dayDivide: previous });
  }
}
