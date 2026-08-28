import { astro } from "iztro";

export function withIztroDayDivide<T>(dayDivide: "current" | "forward", calculate: () => T): T {
  const previous = astro.getConfig().dayDivide;
  astro.config({ dayDivide });
  try {
    return calculate();
  } finally {
    astro.config({ dayDivide: previous });
  }
}
