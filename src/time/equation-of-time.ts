import type { CivilDateTimeParts } from "./contracts.js";

function isLeapYear(year: number) {
  return year % 4 === 0 && year % 100 !== 0 || year % 400 === 0;
}

function dayOfYear({ year, month, day }: CivilDateTimeParts) {
  const start = Date.UTC(year, 0, 1);
  const current = Date.UTC(year, month - 1, day);
  return Math.floor((current - start) / 86_400_000) + 1;
}

/** NOAA GMD fractional-year approximation; result is minutes. */
export function equationOfTimeMinutes(parts: CivilDateTimeParts): number {
  const days = isLeapYear(parts.year) ? 366 : 365;
  const fractionalHour = parts.hour + parts.minute / 60 + parts.second / 3600;
  const gamma = 2 * Math.PI / days * (dayOfYear(parts) - 1 + (fractionalHour - 12) / 24);
  return 229.18 * (
    0.000075
    + 0.001868 * Math.cos(gamma)
    - 0.032077 * Math.sin(gamma)
    - 0.014615 * Math.cos(2 * gamma)
    - 0.040849 * Math.sin(2 * gamma)
  );
}
