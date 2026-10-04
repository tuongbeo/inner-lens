# Ziwei annual — Phase C (mở rộng oracle) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mở rộng oracle độc lập `ziwei-temporal-oracle` để phủ layer `annual` (cung lưu niên, tứ hóa theo can năm, cửa sổ năm âm lịch, năm nhuận) trên nhiều lá số và nhiều năm, và buộc checker so mọi dữ kiện đó với calculator production. Không đổi runtime, không kích hoạt gì.

**Architecture:** Script Python `scripts/oracles/extract-ziwei-temporal.py` (sxtwl, không dùng iztro) sinh thêm dữ kiện annual và một ma trận ca; một script đồng bộ mới ghi `conformance/ziwei-temporal/approved-cases.json`; `scripts/check-ziwei-temporal-oracle.ts` dựng lá số theo từng ca và so cả cửa sổ lẫn tháng nhuận; đăng ký nguồn cập nhật phạm vi. Đây là PR 1 của hai PR trong spec; PR 2 (card, runtime) chỉ bắt đầu sau khi PR này xanh.

**Tech Stack:** Python 3.11 + `sxtwl==2.0.7` (venv ngoài repo), TypeScript/vitest, `lunar-typescript`, `@js-temporal/polyfill`.

**Spec:** `docs/superpowers/specs/2026-10-04-ziwei-annual-design.md` (mục 3 là phạm vi của kế hoạch này).

## Global Constraints

- Oracle không được gọi `iztro`, không import mã Inner Lens, và chỉ phụ thuộc `sxtwl` (spec mục 3, `oracle-manifest.json`).
- Lệnh trích xuất giữ nguyên đúng `python3 scripts/oracles/extract-ziwei-temporal.py`, không đối số (`EXPECTED_COMMAND` trong checker).
- Mọi giá trị oracle phát ra là một trong hai dạng: ISO-8601 giờ địa phương không hậu tố múi giờ, hoặc định danh chữ thường kebab/dotted; không có văn xuôi (`assertNoNarrativeStrings`).
- Mọi ca đều ở múi giờ `Asia/Ho_Chi_Minh` (`TIMEZONE` trong checker).
- Một ca lệch với calculator là release blocker: dừng và báo, không hạ ca, không sửa oracle cho khớp calculator, không thêm vào `KNOWN_DISCREPANCIES`.
- Ngôn ngữ tài liệu: tiếng Việt, thuật ngữ kỹ thuật giữ tiếng Anh.
- Không đổi file dưới `src/`.

## Review Focus

- Năm nhuận: `targetLunarYear` có tháng nhuận (2025, 2028, 2031, 2033) vẫn cho cửa sổ Tết–Tết đúng; kỳ vọng: không lệch một tháng, không trùng tháng.
- Ranh giới Tết: `23:59` ngày trước Tết và `00:01` ngày Tết thuộc hai năm âm lịch khác nhau với cùng một lá số; kỳ vọng: cung lưu niên và hóa đổi theo can chi mới.
- Lá số sinh trong tháng nhuận (1990-07-02): kỳ vọng: cung lưu niên vẫn tính theo địa chi năm, không bị tháng nhuận làm lệch.

_Erratum (ruling D, user decision 2026-10-04): the leap-month natal c1990leapm was changed to 1990-07-12 (leap 5th month, lunar day 20) where iztro and the oracle agree; 1990-07-02 remains only in the natal case leap-month-1990-05-10-boundary._
- Can Canh (nguồn Linden và calculator bất đồng): kỳ vọng: ít nhất một ca đích có can Canh, và so sánh dùng bảng oracle độc lập, không dùng bảng nguồn.
- Ca bị xóa hoặc đổi sau khi sinh lại: kỳ vọng: `entriesSha256` lệch và checker báo, không im lặng.

---

### Task 1: Đính chính spec bằng dữ kiện đã kiểm chứng

**Files:**
- Modify: `docs/superpowers/specs/2026-10-04-ziwei-annual-design.md` (mục 2.5, 4.2, 4.3, 3.2)

**Interfaces:**
- Consumes: không.
- Produces: spec phản ánh đúng cấu trúc `temporalResult` để PR 2 dùng.

- [ ] **Step 1: Sửa mục 2.5 và 4.3.** Dữ kiện đã kiểm (chạy `calculateZiweiTemporalProfile` cho lá số 1991 nam, năm 2026): tứ hóa lưu niên **không** nằm ở `occurrences` mà ở `relationFacts` với `relationId: "ziwei.relation.transformation-ownership"`, `participantIds: [palaceId, starId]`, `transformationId`, `activationLayer: "annual"`; `occurrences` chỉ có `annual-self` (cung, `scopeIds: ["ziwei.star-scope.yearly"]`, cửa sổ `2026-02-16T17:00:00Z/2027-02-05T17:00:00Z`). Hệ quả: các đường dẫn `relationFacts[i].participantIds[0]`, `relationFacts[i].participantIds[1]`, `relationFacts[i].transformationId` rơi vào ba nhóm bằng chứng khác nhau (nhóm lấy theo ngoặc vuông sâu nhất, riêng `transformationId` thuộc nhóm `relationFacts[i]`), nên **không cần entry bằng chứng gộp**. Thay phương án (a) bằng: trích ba trường đó; ghi rằng `relationId` và `transformationId` cùng nhóm nên chỉ trích một trong hai (chọn `transformationId`). Ghi chú còn một điểm phải kiểm ở PR 2: `occurrenceKeys` của các relationFact này chứa cả `natal-life-palace`, nên claim phải tuyên bố rõ nó chỉ nêu quyền sở hữu hóa, không so sánh với bản mệnh.
- [ ] **Step 2: Sửa mục 1 và 4.2** cho khớp: tứ hóa lưu niên là `relationFacts` kiểu sở hữu, không phải `relationFacts` quan hệ lưu niên–bản mệnh; cập nhật dòng non-goal tương ứng để không mâu thuẫn.
- [ ] **Step 3: Sửa mục 3.2** thêm hai dữ kiện mới của oracle (`annualWindowStartLocal`, `annualWindowEndLocal`, `targetLunarYearLeapMonth`) và các năm nhuận thực tế trong ma trận 2024–2035 (2025 nhuận 6, 2028 nhuận 5, 2031 nhuận 3, 2033 nhuận 11; số này do Task 3 kiểm bằng `sxtwl`, spec ghi "theo kết quả Task 3"). Bỏ đề xuất 2023.
- [ ] **Step 4: Kiểm** `grep -n "entry bằng chứng gộp\|composite" docs/superpowers/specs/2026-10-04-ziwei-annual-design.md` không còn gợi ý (a) cũ. Expected: không còn khớp ngoài đoạn giải thích vì sao bỏ.
- [ ] **Step 5: Commit** `docs(spec): correct Ziwei annual evidence shape after verifying temporalResult`.

---

### Task 2: Script đồng bộ `approved-cases.json`

**Files:**
- Create: `scripts/sync-ziwei-temporal-oracle.ts`
- Modify: `scripts/check-ziwei-temporal-oracle.ts` (export `digestEntries`)
- Test: `test/conformance/ziwei-temporal-oracle-sync.test.ts`

**Interfaces:**
- Consumes: `digestEntries(entries: unknown): string` từ checker (đang là hàm nội bộ, dòng ~71; thêm `export`).
- Produces: `export function buildApprovedCases(extractorOutput: { entries: unknown[]; calendarSubstrate: { package: string; version: string | null } }): { entries: unknown[]; entriesSha256: string; extractor: { calendarSubstrate: { package: string; version: string }; command: string }; schemaVersion: "ziwei-temporal-oracle.approved-cases.v1" }`. Lệnh CLI: `tsx scripts/sync-ziwei-temporal-oracle.ts --python <đường dẫn python> [--write | --check]`.

Hiện không có công cụ nào sinh `approved-cases.json` (checker ghi "maintainer-only"). File hiện tại có bao bì `{entries, entriesSha256, extractor, schemaVersion}`; script này tái tạo đúng bao bì đó.

- [ ] **Step 1: Viết test thất bại** `buildApprovedCases` — trong `ziwei-temporal-oracle-sync.test.ts`: (a) cho `entries = JSON.parse(readFileSync("conformance/ziwei-temporal/approved-cases.json")).entries` và `calendarSubstrate = { package: "sxtwl", version: "2.0.7" }`, kết quả `toEqual` đúng nội dung file hiện tại (khóa tái lập bao bì); (b) `calendarSubstrate.version === null` ném lỗi khớp `/sxtwl version/i`.
- [ ] **Step 2: Chạy** `npx vitest run test/conformance/ziwei-temporal-oracle-sync.test.ts`. Expected: FAIL (module chưa có).
- [ ] **Step 3: Triển khai** `buildApprovedCases` trong `scripts/sync-ziwei-temporal-oracle.ts` và `export` `digestEntries`; phần CLI chạy `python` với `scripts/oracles/extract-ziwei-temporal.py`, parse stdout, gọi `buildApprovedCases`, rồi `--write` ghi file (JSON, `sort_keys` như file hiện có, thụt 2 khoảng trắng, xuống dòng cuối) hoặc `--check` so với file hiện có và thoát khác 0 nếu khác. Bao bì `command` đúng `EXPECTED_COMMAND`.
- [ ] **Step 4: Chạy lại test.** Expected: PASS. Chạy thêm bước kiểm sinh lại: tạo venv ngoài repo (`python3 -m venv "$TMPDIR/oracle-venv" && "$TMPDIR/oracle-venv/bin/pip" install sxtwl==2.0.7`) rồi `npx tsx scripts/sync-ziwei-temporal-oracle.ts --python "$TMPDIR/oracle-venv/bin/python" --check`. Expected: thoát 0. Khi lập kế hoạch đã kiểm `entries` do script sinh trùng với file hiện tại; bao bì và `entriesSha256` chưa được kiểm, nên nếu `--check` lệch ở đó thì sửa `buildApprovedCases` cho khớp file hiện có (test Step 1(a) đã khóa điều này).
- [ ] **Step 5: Thêm npm script** `"sync:ziwei-temporal-oracle": "tsx scripts/sync-ziwei-temporal-oracle.ts"` vào `package.json`. Commit `feat(oracle): add reproducible sync for Ziwei temporal approved cases`.

---

### Task 3: Dữ kiện và ma trận ca annual trong oracle

**Files:**
- Modify: `scripts/oracles/extract-ziwei-temporal.py` (`annual_layer`, `CASES`, helper mới)
- Modify: `conformance/ziwei-temporal/approved-cases.json` (sinh lại bằng Task 2)
- Test: `test/conformance/ziwei-temporal-oracle.test.ts` (thêm khối `describe("annual coverage matrix")`)

**Interfaces:**
- Consumes: `npm run sync:ziwei-temporal-oracle -- --python <py> --write` (Task 2).
- Produces: mỗi entry `kind: "annual"` có thêm các khóa `facts.birthLocalDateTime: string`, `facts.gender: "male" | "female"`, `facts.annualWindowStartLocal: string`, `facts.annualWindowEndLocal: string` (giờ địa phương `YYYY-MM-DDT00:00:00`, ngày mùng một Tết của năm đích và của năm kế tiếp), `facts.targetLunarYearLeapMonth: number` (0 nếu năm không nhuận). Hàm Python `lunar_new_year_local(lunar_year: int) -> str` và `leap_month_of(lunar_year: int) -> int`. Task 4 dùng các khóa này.

Ma trận ca (id có dạng `annual-<natalKey>-<năm>`; `natalKey` ∈ `a1991m`, `b1984f`, `c1990leapm`):
- `a1991m`: sinh `1991-02-01T19:45:00`, nam (lá số hiện có). `b1984f`: sinh `1984-08-15T06:30:00`, nữ. `c1990leapm`: sinh `1990-07-02T10:00:00`, nam (tháng nhuận, lá số của ca `leap-month-1990-05-10-boundary`).

_Erratum (ruling D, user decision 2026-10-04): the leap-month natal c1990leapm was changed to 1990-07-12 (leap 5th month, lunar day 20) where iztro and the oracle agree; 1990-07-02 remains only in the natal case leap-month-1990-05-10-boundary._
- Mỗi natal × 12 năm đích 2024–2035, `target` = `<năm>-06-15T12:00:00` → 36 ca.
- Ranh giới Tết cho `a1991m` ở các năm 2024, 2025, 2033: một ca ngay trước (`<ngày Tết> 00:00 trừ 1 phút`) và một ca ngay sau (`+1 phút`), id `annual-boundary-<năm>-before|after` → 6 ca. Ngày Tết lấy từ `lunar_new_year_local` (không gõ tay).
- Giữ nguyên 4 ca annual 2026 hiện có (id không đổi), nhưng chúng cũng nhận thêm các khóa mới. Tổng 46 ca annual.

- [ ] **Step 1: Viết test thất bại** trong `ziwei-temporal-oracle.test.ts`, đọc `approved-cases.json`: (a) có đúng 46 entry `kind: "annual"` và id duy nhất; (b) hợp các `targetYearGanzhi.stemId` bằng đủ 10 thiên can (`common.stem.jia` … `common.stem.gui`) và hợp `branchId` bằng đủ 12 địa chi; (c) tồn tại ≥ 3 giá trị `birthLocalDateTime` khác nhau và cả hai giới tính; (d) với mọi ca, `annualWindowEndLocal` lớn hơn `annualWindowStartLocal` và hai chuỗi kết thúc bằng `T00:00:00`; (e) các ca có `targetLunarYear` ∈ {2025, 2028, 2031, 2033} có `targetLunarYearLeapMonth` > 0 và ca khác có giá trị 0; (f) với mỗi cặp `annual-boundary-<năm>-before|after`: `targetLunarYear` của `after` bằng của `before` cộng 1, và `annualWindowStartLocal` của `after` bằng `annualWindowEndLocal` của `before`; (g) ca Canh (`targetYearGanzhi.stemId === "common.stem.geng"`) có `annualTransformations` đúng Thái Dương lộc, Vũ Khúc quyền, Thái Âm khoa, Thiên Đồng kỵ (bảng oracle độc lập, không phải bảng `sihua.md`).
- [ ] **Step 2: Chạy** `npx vitest run test/conformance/ziwei-temporal-oracle.test.ts`. Expected: FAIL ở các khẳng định mới.
- [ ] **Step 3: Triển khai trong script Python.** `lunar_new_year_local`: dùng `sxtwl.fromLunar(year, 1, 1, False)` rồi đọc ngày dương (`getSolarYear/getSolarMonth/getSolarDay`), trả `YYYY-MM-DDT00:00:00`; `leap_month_of`: dùng `sxtwl.getRunMonth(year)` (trả số tháng nhuận hoặc giá trị âm khi không có, quy về 0). Mở rộng `annual_layer` để thêm các khóa mới (cửa sổ bắt đầu = Tết năm đích, kết thúc = Tết năm đích + 1); `compute_case` truyền `birth`/`gender` vào facts. Sinh `CASES` annual bằng danh sách comprehension từ ba natal × 12 năm và ba năm ranh giới, sau khi giữ 4 ca hiện có.
- [ ] **Step 4: Sinh lại fixture** bằng `npm run sync:ziwei-temporal-oracle -- --python "$TMPDIR/oracle-venv/bin/python" --write`, rồi chạy lại test của Step 2. Expected: PASS. Nếu (e) lệch danh sách năm nhuận, **dừng**, ghi lại năm nhuận thực tế do `sxtwl` cho (đó là nguồn sự thật của oracle), sửa danh sách trong test và trong spec Task 1 Step 3, và nói rõ trong commit.
- [ ] **Step 5: Kiểm độc lập** (không phải test): in `lunar_new_year_local` cho 2024–2035 và đối chiếu bằng tay năm ngày Tết đã biết (ví dụ 2024-02-10, 2025-01-29, 2026-02-17). Expected: khớp. Commit `feat(oracle): add annual window, leap-month facts and 46-case matrix`.

---

### Task 4: Checker so cửa sổ, tháng nhuận và dựng lá số theo từng ca

**Files:**
- Modify: `scripts/check-ziwei-temporal-oracle.ts` (`checkAnnualCase`, vòng lặp `runZiweiTemporalDifferentialCheck`, bỏ `buildAcceptanceNatal` nếu không còn dùng, `AnnualFacts`)
- Test: `test/conformance/ziwei-temporal-oracle.test.ts` (khối differential có sẵn quanh dòng 235; thêm ca đột biến)

**Interfaces:**
- Consumes: các khóa facts mới của Task 3; `calculateZiweiTemporalProfileTool(input: unknown)` từ `src/tools/ziwei-temporal-profile.ts` (nhận `{ ziweiProfile, targetPeriod }`, lấy bureau/direction từ chính lá số, trả `structuredContent.occurrences`); `LunarYear.fromYear(y).getLeapMonth()` từ `lunar-typescript` (đã là phụ thuộc của checker qua `Solar`).
- Produces: `checkAnnualCase(entry: OracleEntry): Promise<DifferentialCaseResult>` (đổi sang async, không còn tham số `natal`); thêm các trường so sánh `annualWindowStart`, `annualWindowEnd`, `targetLunarYearLeapMonth`.

- [ ] **Step 1: Viết test thất bại.** Trong khối differential có sẵn: (a) `runZiweiTemporalDifferentialCheck()` trả mọi ca annual `status: "match"` (46 ca, không `known-discrepancy`); (b) một test đột biến: nạp entries, đổi `annualWindowEndLocal` của một ca thành ngày khác rồi gọi đường so sánh annual bằng một hàm xuất `checkAnnualCaseForTest(entry)`; kỳ vọng `status: "mismatch"` và `failures` có `field: "annualWindowEnd"`; (c) tương tự đổi `targetLunarYearLeapMonth` của một ca nhuận về 0 thì `mismatch` ở `targetLunarYearLeapMonth`; (d) đổi `annualLifePalaceId` của một ca thì `mismatch` ở `annualLifePalaceId` (khóa hồi quy: checker vẫn so cung).
- [ ] **Step 2: Chạy.** Expected: FAIL (chưa có trường mới; `checkAnnualCaseForTest` chưa có).
- [ ] **Step 3: Triển khai.** `checkAnnualCase` dựng lá số từ `facts.birthLocalDateTime`/`facts.gender` bằng `ZiweiCalculator` (birth `{ birthDate, birthTime, gender: "M"|"F", timezone: TIMEZONE }`) và dựng chart cho `.horoscope()` bằng chính ngày sinh dương đó; giữ nguyên các so sánh `annualLifePalaceId` và `annualTransformations`; gọi `calculateZiweiTemporalProfileTool` với mục tiêu `{ start: String(facts.targetLunarYear), end: String(facts.targetLunarYear), granularity: "annual" }`, lấy occurrence `annual-self`, so `startInstant`/`endInstant` với `toZonedInstant(facts.annualWindowStartLocal|EndLocal)`; so `facts.targetLunarYearLeapMonth` với `LunarYear.fromYear(targetLunarYear).getLeapMonth()`. Hai ca ranh giới (`23:59`/`00:01`) vẫn dùng ngày/giờ ghi trong `targetLocalDateTime` cho `.horoscope()`, nhưng cửa sổ và tháng nhuận luôn dùng `targetLunarYear`. Xuất `checkAnnualCaseForTest = checkAnnualCase`.
- [ ] **Step 4: Chạy** `npx vitest run test/conformance/ziwei-temporal-oracle.test.ts test/ziwei` rồi `npm run check:ziwei-temporal-oracle`. Expected: PASS và dòng tóm tắt `58 cases ... 0 UNEXPLAINED MISMATCH` (12 ca không phải annual giữ nguyên + 46 ca annual, trong đó có 4 ca cũ; xác nhận con số thực từ đầu ra). Nếu có `mismatch`: **dừng và báo** theo Global Constraints.
- [ ] **Step 5: Commit** `feat(oracle): differential-check annual window, leap month and per-case natal`.

---

### Task 5: Cập nhật đăng ký nguồn, README và manifest

**Files:**
- Modify: `standards/sources/source-register.yaml` (mục `ziwei-temporal-oracle`: `scope`, sau cùng `revision`)
- Modify: `conformance/ziwei-temporal/README.md`
- Modify: `conformance/ziwei-temporal/oracle-manifest.json` (chỉ nếu có trường mô tả số ca/phạm vi)
- Test: `test/standards/source-register.test.ts`

**Interfaces:**
- Consumes: số ca thực từ đầu ra Task 4.
- Produces: `scope` nêu số ca và độ phủ mới.

- [ ] **Step 1: Viết test thất bại** trong `source-register.test.ts`: `scope` của `ziwei-temporal-oracle` chứa `"annual window"`, `"leap-month"`, vẫn chứa `"no human expert review"` và `"Does NOT cover star brightness"`, và **không** còn chứa `"Covers 16 cases"`.
- [ ] **Step 2: Chạy.** Expected: FAIL.
- [ ] **Step 3: Sửa `scope`**: thay "Covers 16 cases" bằng số ca thực và liệt kê thêm: cung lưu niên và tứ hóa theo can trên 3 lá số × 12 năm liên tiếp, cửa sổ năm âm lịch (hai instant Tết), ranh giới Tết và năm nhuận. Giữ nguyên các câu giới hạn (không phủ độ sáng, Khôi-Việt, sao phụ, quan hệ cung; viết với hỗ trợ AI, chưa có chuyên gia duyệt; hai bất đồng quy ước đã đăng ký). Thêm câu: bảng tứ hóa theo can của oracle khác bảng ở `sihua.md#L30-L43` của nguồn Linden ở can Canh (khoa, kỵ), và oracle cùng calculator thống nhất.
- [ ] **Step 4: Cập nhật README** (số ca "16" → số thực; mô tả ma trận annual, dữ kiện cửa sổ và tháng nhuận, cách sinh lại bằng `npm run sync:ziwei-temporal-oracle`, và bất đồng can Canh).
- [ ] **Step 5: Chạy** `npx vitest run test/standards test/conformance test/ziwei` và `npm run check:ziwei-temporal-oracle`. Expected: PASS.
- [ ] **Step 6: Commit nội dung**, rồi lấy SHA của commit này và sửa `revision` của `ziwei-temporal-oracle` thành SHA đó (quy ước cũ: commit cuối cùng chạm tới các file của oracle). Commit riêng `chore(oracle): pin ziwei-temporal-oracle revision`; chạy lại `npx vitest run test/standards/source-register.test.ts`. Expected: PASS.

---

### Task 6: Cổng đầy đủ và PR nháp

**Files:** không sửa file mới.

- [ ] **Step 1: Chạy** `npm run check:full-release` (chạy nền, không sửa `standards/` trong lúc chạy vì test composed chép working tree). Expected: EXIT=0. Nếu timeout ở `composed-gate-adversarial`, kiểm tra trên nhánh `main` trước khi kết luận (đã biết file này chậm khoảng 2 lần trên CI).
- [ ] **Step 2: Push và mở PR nháp** ghi rõ: chỉ oracle và tài liệu, không đổi runtime, cần chủ repo xem phạm vi `scope`; nêu bất đồng can Canh và năm nhuận thực tế; nhắc PR 2 chỉ bắt đầu sau khi PR này xanh. Đăng ký theo dõi PR.

---

## Self-Review

- **Spec coverage (mục 3):** 3.1 → Task 3 (dữ kiện), 3.2 → Task 3 (ma trận), 3.3 → Task 4, 3.4 → Task 2 (sinh lại) và Task 5 (đăng ký/pin), 3.5 → Task 2 Step 4 (venv) và Global Constraints, 3.6 → Task 4 Step 4. Mục 2.5/4.3 đính chính → Task 1.
- **Type consistency:** `checkAnnualCase` đổi chữ ký ở Task 4 và chỉ được gọi ở `runZiweiTemporalDifferentialCheck`; các khóa facts mới có cùng tên ở Task 3 và Task 4.
- **Rủi ro mở:** (1) danh sách năm nhuận lấy từ kiến thức nền, Task 3 Step 4 buộc kiểm bằng `sxtwl`; (2) con số tổng ca trong Task 4 Step 4 phải đọc từ đầu ra thật; (3) nếu ba lá số mới làm lộ lệch thật giữa `iztro` và oracle (ví dụ ở tháng nhuận hoặc giờ Tý), kế hoạch này dừng ở đó chứ không tự xử lý.
