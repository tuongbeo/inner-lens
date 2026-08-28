import { Lunar } from "lunar-typescript";

import type { BirthDetails } from "../core/contracts.js";
import type { CivilDateTimeParts } from "./contracts.js";
import { parseLocalDateTime } from "./solar-time-normalizer.js";

export function resolveBirthCivilDateTime(birth: BirthDetails): CivilDateTimeParts {
  const civil = parseLocalDateTime(`${birth.birthDate}T${birth.birthTime.length === 5 ? `${birth.birthTime}:00` : birth.birthTime}`);
  if ((birth.calendar ?? "gregorian") === "gregorian") return civil;

  const lunar = Lunar.fromYmdHms(
    civil.year,
    birth.isLeapMonth ? -civil.month : civil.month,
    civil.day,
    civil.hour,
    civil.minute,
    civil.second,
  );
  const solar = lunar.getSolar();
  return {
    year: solar.getYear(),
    month: solar.getMonth(),
    day: solar.getDay(),
    hour: solar.getHour(),
    minute: solar.getMinute(),
    second: solar.getSecond(),
  };
}
