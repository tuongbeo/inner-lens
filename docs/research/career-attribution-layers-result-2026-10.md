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

Throwaway script outside the repo: `/tmp/claude-0/-home-user-inner-lens/0dc42292-d44e-5aa3-9548-4c51e797a7a3/scratchpad/gate.mts`. It schema-validates the staging file with `standards/schemas/attribution.schema.json`, runs both lints, and computes the digest. It then calls the real `assertAttributionCatalog([record], "/home/user/inner-lens")` three times, using the real source register (`standards/sources/source-register.yaml`, loaded by default) and the real pinned files:
- once as written (`reviews: []`);
- once with a placeholder approved review that carries the digest and exists only in memory inside the script;
- once with a tampered variant quote, as a negative control.

The short-layer cap is `ATTRIBUTION_SHORT_MAX_CHARS = 420` (raised from 280; see spec §4.1).

```
$ npx tsx /tmp/claude-0/-home-user-inner-lens/0dc42292-d44e-5aa3-9548-4c51e797a7a3/scratchpad/gate.mts
schema valid: true []
records: 1 reviews in file: []
attributionText code points: 386
lintAttributionText: []
lintAttributionDetail: []
contains "đối chiếu": false | contains "chuyên gia": false
reviewedTextDigest: 314b7412fefcd43622b1b47dc18ee5cdb0a04745b5d6323aefdfce6dc29644db
gate (reviews: []): Invalid attribution catalog:
bazi.attribution.career-seven-killings-resource-presence: requires an approved review by ai-automated-review-no-human-expert
gate (in-memory placeholder review with digest): PASS, no errors
negative control (tampered variant quote): bazi.attribution.career-seven-killings-resource-presence: variant quote not found verbatim in pinned text of classic.yuanhai-ziping (…): 煞印相合，功名顯達
```

Result: with `reviews: []` the only error is the expected missing approval. With the in-memory placeholder, every other check passes:
- the primary quote is verbatim in the pinned 淵海子平 file;
- the short layer contains 「殺印相生，功名顯達」;
- the short layer is 386 code points, under the 420 cap;
- the lint is clean on the short layer and on every detail string;
- both variant quotes are verbatim in their pinned files;
- both variant sources are in lineageGroup `ziping-corpus`, the same as the primary source, so there is no lineage error;
- the record is single-source with exactly one source.

## Digest

`reviewedTextDigest` is the sha256 of the stable JSON of `attributionText` and `attributionDetail`, computed with `src/standards/attribution-digest.ts`:

```
314b7412fefcd43622b1b47dc18ee5cdb0a04745b5d6323aefdfce6dc29644db
```

It is not written into the record's `reviews`. Any edit to either layer changes it.

## Activation measurement

```
$ npx tsx scripts/measure-attribution-activation.ts --records docs/research/career-attribution-bazi-xiangsheng-layers-2026-10.yaml
| attributionId | activated / total |
| --- | ---: |
| bazi.attribution.career-seven-killings-resource-presence | 284 / 2640 (10.8%) |
```

Sample: years 1950–2004 × 15 Jan/Apr/Jul/Oct × 12 clock times (one per two-hour branch) × male, timezone Asia/Ho_Chi_Minh = 2640 charts. Rate 284 / 2640 = 10.8%. This figure is for this file only and does not appear in the record text.

Unexplained discrepancy: the shipped record was measured at 8.4% on the original 1760-chart sample, and this 2640-chart sample gives 10.8%. That difference was never explained. This measurement does not explain it: it reproduces 10.8% on the new sample with the same subject and requires (re-run after the text revision: still 284 / 2640; only the text changed, not the condition), and nothing here was done to compare the two samples or the two measurement scripts (the original script was not kept). The difference remains unexplained.

## Transcript

`docs/research/career-attribution-layers-transcript-2026-10.md` was produced by `/tmp/claude-0/-home-user-inner-lens/0dc42292-d44e-5aa3-9548-4c51e797a7a3/scratchpad/render.mts`: it loads the staging record, builds a catalog-shaped object (the record plus `sources` entries with `title`/`citeAs`/`lineageGroup` taken from the source register for classic.yuanhai-ziping and classic.sanming-tonghui), calls the real `buildAttributionDisplays` on a minimal `vi` report whose one career block cites the record's id, passes the result to the real `renderReportBodyHtml(…, "vi")` from `src/presentation/report-renderer.ts`, and extracts text from the rendered `section.attribution-layers` with jsdom (tags stripped, no retyping). Checks in the script: exactly one display; badges `Theo cổ thư`, `Chưa có nguồn độc lập thứ hai`, `Mức thăm dò, độ tin cậy thấp` (constants in `src/interpretation/runtime/attribution-display.ts`); `<details>` has no `open` attribute; four detail headings. The first line (the Hán quote with its book) and the line "(Lớp chi tiết, mặc định đóng — người đọc phải bấm mở)" are added by the script as layout notes; everything else is renderer output.

## Files

- `docs/research/career-attribution-bazi-xiangsheng-layers-2026-10.yaml` (staging record, `reviews: []`)
- `docs/research/career-attribution-layers-transcript-2026-10.md` (what the blind reviewers see)
- `docs/research/career-attribution-layers-result-2026-10.md` (this file)
- Code changed alongside (revision for review round 2): `src/standards/attribution-lint.ts` (cap 280 → 420), `src/interpretation/runtime/attribution-display.ts` (badge strings), their tests, and spec §4.1/§4.2/§8
- Not changed: `standards/registry/attributions/bazi-career.yaml` (still empty)

## Blind review

Protocol (spec §7): fresh subagents instructed to use no tools (the harness does not enforce this), two per round, shown only the Hán sentence, the badge line, the short layer and the detail layer exactly as the widget renders them; approval only if both APPROVE with no wording change; at most 2 rounds; new reviewers each round; failing records stay in staging. All reviews are AI reviews; no human expert reviewed this record.

**Round 1 (text with a 280-character short layer): REVISE x2, no REJECT.** Both reviewers independently asked for the same things to be visible without opening the detail: that the source is an electronic transcription not checked against a printed edition; that the same book also writes 相聚 for 相生 (so the translation depends on a disputed character); that the match is only a rough machine check of the chart; and clearer badge wording ("Mức thăm dò" and "Chỉ một nguồn" were each read ambiguously). The short layer was at 280/280, so these could not fit.

Between rounds the cap was raised to 420 (ruling R10, spec §4.1) and the badges were reworded ("Chưa có nguồn độc lập thứ hai", "Mức thăm dò, độ tin cậy thấp"); the text was rewritten to carry the four items above and the detail wording was tightened ("công cụ" throughout, địa chi gloss, "các tệp" instead of "mọi tệp").

**Round 2 (386-character short layer, new badges): REVISE x2, no REJECT.** Findings that recurred across both reviewers:
- The visible quote uses 殺 while the detail's variant lines use 煞; neither the short layer nor the detail says which character form each copy uses or that the quoted form is the first copy's. (The record's quote is a verbatim substring of the first copy on the pinned page; the reviewers could not see that.)
- The translation "…sinh cho nhau thì công danh hiển đạt" adds a conditional "thì" that the Hán (two parallel clauses) does not have.
- "Lá số của bạn chỉ khớp một phép kiểm tra sơ lược" can still be read as "your chart has the pattern"; the match meaning is only fully stated in the detail.
- The badge "Mức thăm dò, độ tin cậy thấp" is still ambiguous (what is unreliable?).
- Sát and Ấn are not glossed in the visible layer.
- The claim that 《淵海子平》 and 《三命通會》 belong to one group of books sharing poems is stated as fact without its basis in the text; the first limit says only 《淵海子平》 was not compared with a printed edition, though the 《三命通會》 copy is also an electronic transcription never compared with print.

**Outcome: not approved. The record stays in staging; `standards/registry/attributions/bazi-career.yaml` is unchanged (empty).** Per the limit set in the spec (two rounds, no reviewer swapping) there is no round 3. What the two rounds show: the layered layout removed the "ngắn hơn vs khai nhiều hơn" deadlock only partly. Each round's reviewers asked for new calibration in the visible layer, and about half of the round-2 items are real wording or factual-precision defects (the 'thì', the 殺/煞 note, the transcription caveat for the second book, the unsourced lineage sentence) that a later attempt could fix with a fresh budget decided by the project owner. A pattern to consider for that attempt: a machine-built note in the visible layer stating which character forms the quoted copy uses, and a fixed-wording caveat for transcription status, so those cannot depend on per-record prose.
