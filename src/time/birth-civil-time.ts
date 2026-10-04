import { Lunar } from "lunar-typescript";

import type { BirthDetails } from "../core/contracts.js";
import type { CivilDateTimeParts } from "./contracts.js";
import { parseLocalDateTime } from "./solar-time-normalizer.js";

const LOCAL_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;
const LOCAL_DATE_TIME_ERROR = "local datetime must use YYYY-MM-DDTHH:MM[:SS] without a UTC offset";

function parseLunarDateTime(value: string): CivilDateTimeParts {
  const match = LOCAL_DATE_TIME.exec(value);
  if (!match) throw new Error(LOCAL_DATE_TIME_ERROR);

  const [, year, month, day, hour, minute, second = "0"] = match;
  const parts = {
    year: Number(year),
    month: Number(month),
    day: Number(day),
    hour: Number(hour),
    minute: Number(minute),
    second: Number(second),
  };
  if (parts.hour > 23 || parts.minute > 59 || parts.second > 59) {
    throw new Error(LOCAL_DATE_TIME_ERROR);
  }
  return parts;
}

export function resolveBirthCivilDateTime(birth: BirthDetails): CivilDateTimeParts {
  const localDateTime = `${birth.birthDate}T${birth.birthTime.length === 5 ? `${birth.birthTime}:00` : birth.birthTime}`;
  if ((birth.calendar ?? "gregorian") === "gregorian") return parseLocalDateTime(localDateTime);
  const lunarDateTime = parseLunarDateTime(localDateTime);

  const lunar = Lunar.fromYmdHms(
    lunarDateTime.year,
    birth.isLeapMonth ? -lunarDateTime.month : lunarDateTime.month,
    lunarDateTime.day,
    lunarDateTime.hour,
    lunarDateTime.minute,
    lunarDateTime.second,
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
