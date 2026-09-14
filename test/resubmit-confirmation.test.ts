import { expect, test } from "vitest";
import { confirmBirthDetails, confirmBirthDetailsOutputSchema } from "../src/tools/confirm-birth-details.js";
import { confirmCastingDetails, confirmCastingDetailsOutputSchema } from "../src/tools/confirm-casting-details.js";
import { lookupVietnamPlace } from "../src/time/place-lookup.js";
import { z } from "zod";

test("birth confirmation exposes its relay summary in structuredContent", () => {
  const result = confirmBirthDetails({ system: "bazi", subjectName: "Nguyễn An", gender: "M", birthDate: "1990-05-12", birthTime: "09:30", place: "Hanoi, Vietnam" });
  expect(result.isError).not.toBe(true);
  expect(result.structuredContent?.confirmationSummary).toBe(result.content[0].text);
  expect(z.object(confirmBirthDetailsOutputSchema).parse(result.structuredContent).confirmationSummary).toContain("Nguyễn An");
});

test("casting confirmation exposes its relay summary in structuredContent", () => {
  const result = confirmCastingDetails({ castAtLocal: "2026-09-14T10:00", place: "Hanoi, Vietnam" });
  expect(result.isError).not.toBe(true);
  expect(result.structuredContent?.confirmationSummary).toBe(result.content[0].text);
  expect(z.object(confirmCastingDetailsOutputSchema).parse(result.structuredContent).confirmationSummary).toContain("2026-09-14");
});

test("English city alias accepts an explicit Vietnam suffix", () => {
  expect(lookupVietnamPlace("Ho Chi Minh City, Vietnam")?.canonicalName).toBe("TP. Hồ Chí Minh");
  expect(lookupVietnamPlace("Ho Chi Minh City, Canada")).toBeNull();
});
