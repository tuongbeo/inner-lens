# 煞印 record in the layered layout: draft, gate, measurement, transcript (Task 11, P4)

Purpose: spec `docs/superpowers/specs/2026-10-14-career-attribution-layers-design.md` §7 tests whether the two-layer layout (a short visible layer plus a collapsed detail layer) resolves the reviewer feedback that kept the single-paragraph 煞印 text in staging for three rounds. This file holds the evidence behind the staging record `docs/research/career-attribution-bazi-xiangsheng-layers-2026-10.yaml`: the keyword-search log that every "đã tra" claim in `searchScope` rests on, the catalog gate output, the review digest of the two layers, the activation measurement, and the list of files. The record is not in `standards/registry/attributions/bazi-career.yaml`; its `reviews` list is empty. The blind review is run by the controller, not by the author of the text.

## Keyword search log (basis of `searchScope`)

Run from the repo root at b816965. The set searched is every `.txt` file under `standards/vendor/classics` (52 files: 滴天髓 43, 紫微斗數全書 5, 三命通會 2, 淵海子平 1, 窮通寶鑑 1). Output lines are cut to 200 bytes.

```
$ for k in 煞印 殺印 杀印; do grep -rn --include='*.txt' "$k" standards/vendor/classics | cut -c1-200; done
=== 煞印
standards/vendor/classics/ditiansui/844351/滴天髓_03.txt:53::　　甲申（申中庚生壬，壬生甲）戊寅（寅中甲生丙，丙生戊），是為煞印相生。
standards/vendor/classics/ditiansui/844351/滴天髓_03.txt:54::　　庚寅（寅中丙生戊，戊生庚）癸丑（丑中巳生辛，辛生癸），亦是煞印兩旺。
standards/vendor/classics/sanming-tonghui/2082207/三命通會_(四庫全書本)_卷05.txt:71:　　偏官者乃甲見庚乙見辛之例…
standards/vendor/classics/yuanhai-ziping/2593607/淵海子平.txt:4419:有官有印，為官清貴，煞印相聚，功名顯達。年月官星，早年出仁，日時正貴，晚歲得名。
=== 殺印
standards/vendor/classics/yuanhai-ziping/2593607/淵海子平.txt:4391:煞不離印，印不離煞。殺印相生，功名顯達。時煞無根，煞旺最貴。時煞多根，煞旺不利。
=== 杀印
standards/vendor/classics/qiongtong-baojian/2294674/穷通宝鉴.txt:107:'''三秋甲木'''，木性枯藁，金土乘旺，先丁后庚…
standards/vendor/classics/yuanhai-ziping/2593607/淵海子平.txt:3390:或，木绝而坐金，重逢杀印，难为身弱气旺之断。
standards/vendor/classics/yuanhai-ziping/2593607/淵海子平.txt:3730:杀印重旺，而早入科名。
standards/vendor/classics/yuanhai-ziping/2593607/淵海子平.txt:4637:甲乙若逢申，杀印暗相生；木旺金逢旺，冠袍必掛身。…

$ find standards/vendor/classics -name '*.txt' | wc -l
52
```

Hit set is identical to the log in the old draft's header (`docs/research/career-attribution-bazi-xiangsheng-draft-2026-10.yaml`). No hit in 紫微斗數全書.

Variant context checks (exact substrings, copied into `variants[].quote`):

```
$ python3 -c "...lines[70] of 三命通會_(四庫全書本)_卷05.txt around 煞印相生..."
煞佩印足為烏䑓之論四言云煞不離印印不離煞煞印相生功名顯逹妙選賦云煞為武藝印為文華
'煞不離印印不離煞煞印相生功名顯逹' in line 71: True

$ sed -n 4391p / 4419p standards/vendor/classics/yuanhai-ziping/2593607/淵海子平.txt
4391: 煞不離印，印不離煞。殺印相生，功名顯達。…   (primary quote 殺印相生，功名顯達)
4419: 有官有印，為官清貴，煞印相聚，功名顯達。…   (variant quote 煞印相聚，功名顯達)

$ awk 'NR>=4300 && NR<=4450 && /^==/' 淵海子平.txt
4320: ==子平百章论科甲歌==
4332: ==四言獨步==
4338: ===先看月令，次看淺深。===
```

Both 淵海子平 lines sit under 四言獨步 / 先看月令，次看淺深 (no heading between 4338 and 4419). 三命通會 line 71 opens with 偏官者 (論偏官). counterCheck snippets 財多破印, 煞重身輕, 官煞混雜 are present in the pinned 淵海子平 file (`grep -c` = 4 lines).

What `searchScope` claims, and the command it rests on: three keywords searched over every pinned text file (command above); the sentence found only in 淵海子平 and in the 三命通會 quotation (hits 4391/4419 and 卷05:71; 淵海子平 3390/3730/4637 are other 杀印 sentences, not the poem); 滴天髓 and 窮通寶鑑 have the keywords elsewhere (hits 滴天髓_03:53-54, 穷通宝鉴:107) and were not read for meaning. No claim of comparison with a printed edition is made.

## Gate

Throwaway script outside the repo: `/tmp/claude-0/-home-user-inner-lens/0dc42292-d44e-5aa3-9548-4c51e797a7a3/scratchpad/gate.mts`. It schema-validates the staging file with `standards/schemas/attribution.schema.json`, runs both lints, computes the digest, then calls the real `assertAttributionCatalog([record], "/home/user/inner-lens")` with the real source register (`standards/sources/source-register.yaml` via the default loader) and real pinned files: once as written (`reviews: []`), once with a placeholder approved review carrying the digest that exists only in memory in the script, and once with a tampered variant quote as a negative control.

```
$ npx tsx /tmp/claude-0/-home-user-inner-lens/0dc42292-d44e-5aa3-9548-4c51e797a7a3/scratchpad/gate.mts
schema valid: true []
records: 1 reviews in file: []
attributionText code points: 280
lintAttributionText: []
lintAttributionDetail: []
contains "đối chiếu": false | contains "chuyên gia": false
reviewedTextDigest: 5b484d32b7ca14d16e0c2e8d0c18638ac54a2d48f2043de377cb25b6d44d4c96
gate (reviews: []): Invalid attribution catalog:
bazi.attribution.career-seven-killings-resource-presence: requires an approved review by ai-automated-review-no-human-expert
gate (in-memory placeholder review with digest): PASS, no errors
negative control (tampered variant quote): bazi.attribution.career-seven-killings-resource-presence: variant quote not found verbatim in pinned text of classic.yuanhai-ziping (…): 煞印相合，功名顯達
```

Result: with `reviews: []` the only error is the expected missing approval. With the in-memory placeholder every other check passes: primary quote verbatim in the pinned 淵海子平 file, short layer contains 「殺印相生，功名顯達」, length 280 of 280 code points, lint clean on the short layer and on every detail string, both variant quotes verbatim in their pinned files, both variant sources in lineageGroup `ziping-corpus`, equal to the primary source's (no lineage error), single-source with exactly one source. An earlier run of the first wording failed on length (284 code points); the text was shortened, the gate was not touched.

## Digest

`reviewedTextDigest` (sha256 of the stable JSON of `attributionText` and `attributionDetail`, from `src/standards/attribution-digest.ts`):

```
5b484d32b7ca14d16e0c2e8d0c18638ac54a2d48f2043de377cb25b6d44d4c96
```

Not written into the record's `reviews`. Any edit to either layer changes it.

## Activation measurement

```
$ npx tsx scripts/measure-attribution-activation.ts --records docs/research/career-attribution-bazi-xiangsheng-layers-2026-10.yaml
| attributionId | activated / total |
| --- | ---: |
| bazi.attribution.career-seven-killings-resource-presence | 284 / 2640 (10.8%) |
```

Sample: years 1950–2004 × 15 Jan/Apr/Jul/Oct × 12 clock times (one per two-hour branch) × male, timezone Asia/Ho_Chi_Minh = 2640 charts. Rate 284 / 2640 = 10.8%. This figure is for this file only and does not appear in the record text.

Unexplained discrepancy: the shipped record was measured at 8.4% on the original 1760-chart sample, and this 2640-chart sample gives 10.8%. That difference was never explained. This measurement does not explain it: it reproduces 10.8% on the new sample with the same subject and requires, and nothing here was done to compare the two samples or the two measurement scripts (the original script was not kept). The difference remains unexplained.

## Transcript

`docs/research/career-attribution-layers-transcript-2026-10.md` was produced by `/tmp/claude-0/-home-user-inner-lens/0dc42292-d44e-5aa3-9548-4c51e797a7a3/scratchpad/render.mts`: it loads the staging record, builds a catalog-shaped object (the record plus `sources` entries with `title`/`citeAs`/`lineageGroup` taken from the source register for classic.yuanhai-ziping and classic.sanming-tonghui), calls the real `buildAttributionDisplays` on a minimal `vi` report whose one career block cites the record's id, passes the result to the real `renderReportBodyHtml(…, "vi")` from `src/presentation/report-renderer.ts`, and extracts text from the rendered `section.attribution-layers` with jsdom (tags stripped, no retyping). Checks in the script: exactly one display; badges `Theo cổ thư`, `Chỉ một nguồn`, `Mức thăm dò`; `<details>` has no `open` attribute; four detail headings. The first line (the Hán quote with its book) and the line "(Lớp chi tiết, mặc định đóng — người đọc phải bấm mở)" are added by the script as layout notes; everything else is renderer output.

## Files

- `docs/research/career-attribution-bazi-xiangsheng-layers-2026-10.yaml` (staging record, `reviews: []`)
- `docs/research/career-attribution-layers-transcript-2026-10.md` (what the blind reviewers see)
- `docs/research/career-attribution-layers-result-2026-10.md` (this file)
- Not changed: `standards/registry/attributions/bazi-career.yaml` (still empty)

## Blind review

(pending — run by the controller)
