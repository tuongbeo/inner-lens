# Day-master-strong activation rates (2026-10)

Measured on 2026-10-14 for the project-defined criterion `bazi.criterion.day-master-strong.v1` (option B, spec section 5.2). The criterion is a project definition, not a classical quote. `k` (minimum supporters) is chosen by the project owner from this table; no value is fixed in code.

## Command

```
npx tsx scripts/measure-attribution-activation.ts --criterion day-master-strong --k 1,2,3,4 --out docs/research/career-attribution-activation-rates-2026-10.md
```

(The script writes only the table; this file adds the surrounding text. Run time about 3 seconds.)

## Sample

- Years 1950 to 2004 inclusive (55 years).
- Dates 15 Jan, 15 Apr, 15 Jul, 15 Oct (4 per year).
- All 12 Chinese hours, one clock time per 2-hour branch period: 00:30 (the late-zi half, 00:00-00:59; the early-zi half, 23:00-23:59, which can cross the day boundary, is not sampled), 02:30, 04:30, 06:30, 08:30, 10:30, 12:30, 14:30, 16:30, 18:30, 20:30, 22:30.
- Gender male, timezone Asia/Ho_Chi_Minh, charts built with `BaziCalculator`.
- Total 55 x 4 x 12 = 2640 charts.

## Definition

`monthCommand`: the Ten God of the month pillar's chief hidden stem (`tenGodIds[1]`) is Friend, Rob Wealth, Direct Resource or Indirect Resource. Supporters: every other slot holding one of those four Ten Gods (stem slot of year, month and hour pillars; hidden slots of all four pillars; the month `tenGodIds[1]` is never double counted). `strong = monthCommand && supporters >= k`.

## Result

| measure | charts | activated | rate |
| --- | ---: | ---: | ---: |
| monthCommand | 2640 | 1044 | 39.5% |
| strong (k=1) | 2640 | 1044 | 39.5% |
| strong (k=2) | 2640 | 1030 | 39.0% |
| strong (k=3) | 2640 | 959 | 36.3% |
| strong (k=4) | 2640 | 831 | 31.5% |
