import { astro } from "iztro";

type IsAny<T> = 0 extends (1 & T) ? true : false;

type IsUnknown<T> = IsAny<T> extends true
  ? false
  : unknown extends T
    ? true
    : false;

type IncludesPromiseLike<T> = [Extract<T, PromiseLike<unknown>>] extends [never]
  ? false
  : true;

type RequiresSynchronousGuard<T> = IsAny<T> extends true
  ? true
  : IsUnknown<T> extends true
    ? true
    : IncludesPromiseLike<T>;

type SynchronousOnlyArguments<T> = RequiresSynchronousGuard<T> extends true ? [never] : [];

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return value !== null
    && (typeof value === "object" || typeof value === "function")
    && typeof (value as { then?: unknown }).then === "function";
}

export function withIztroDayDivide<Callback extends () => unknown>(
  dayDivide: "current" | "forward",
  calculate: Callback,
  ...synchronousOnly: SynchronousOnlyArguments<ReturnType<Callback>>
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
