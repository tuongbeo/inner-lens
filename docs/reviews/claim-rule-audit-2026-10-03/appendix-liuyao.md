# Phụ lục: kiểm tra ngữ nghĩa claim rule liuyao

> **Nguồn gốc:** báo cáo do một agent AI độc lập tạo ngày 2026-10-03, đối chiếu từng claim rule với đúng đoạn nguồn được trích. Đây là đánh giá của mô hình, **không phải thẩm định của chuyên gia**. Một số phát hiện đã được tự đối chiếu lại với file nguồn (xem báo cáo chính); phần còn lại chưa được xác minh độc lập. Nội dung giữ nguyên bản tiếng Anh gốc.

---

# Semantic audit: 7 Liuyao claim rules (read-only, adversarial)

Notation: "R:NN-xxx Lnn" = vendored references/NN-xxx.md line nn (line numbers as printed in the packets). "SKILL Lnn" = skill/liuyao-divination/SKILL.md. Rule YAML: standards/reviews/liuyao/jingfang-zengshan-claim-rules.yaml (rule starts: question-contract :3, use-spirit :38, month-day :96, moving-line :136, combinations :210, tomb :251, timing :301). Rules cite only the lines in their own sourceRefs; I judge against those, and note where support exists only in UNCITED lines of the same vendored files (read for context).
Global observation: all 7 reviews are "inner-lens-independent-reviewer" / "task-1-claim-rule-review.2026-09-03" (YAML :34,92,132,206,247,297,354) - a generic label; no human identity. No dependency field between rules exists in the YAML (grep for depend/requires found none), so cross-rule reliance is implicit.
Global gap: the five-element generating/overcoming cycle, the branch->element map, and the 12-branch clash table are not in most rules' cited lines (clash table only R:04 L14; element cycle never stated as a table in any cited range, only via examples e.g. R:07 L48, R:05 L36-37, R:09 L17). Assertions "theo chu kỳ ngũ hành" are therefore outside-knowledge-supported (UNSUPPORTED strictly) in every rule that uses them.

---------------------------------------------------------------
## 1. liuyao.claim.question-contract-scope.v1

Atomic assertions
| # | Assertion | Verdict | Evidence |
|---|---|---|---|
| 1 | Record verbatim context.question, explicit object, time frame, open options | UNSUPPORTED (input-capture design, not a Liuyao claim). Source only says the user supplies a hexagram and "要求断…某事" (SKILL L16) and "先定占什么事" (R:02 L56). Time frame / open options appear nowhere. |
| 2 | Record Thế and Ứng as structural roles | SUPPORTED | R:02 L58 "应爻是'对方这个位置'", L59 "世爻为主" |
| 3 | Distinguish Thế/Ứng from the five 六亲 groups | SUPPORTED | R:02 L58 "勿把应爻当用神混用…用神是所占之事对应的六亲" |
| 4 | When the question could map to several 六亲, keep ALL possibilities, never pick one | UNSUPPORTED / opposes source | R:02 L58 resolves it: "男占女友，用神是妻财爻…以妻财为准" (pick one). Same file L56 "同一卦，问财与问病用神不同". Preserving ambiguity is an Inner Lens safety policy, not the source. |

sourceRefs notes
- SKILL L14-19: note says it "excludes prediction requests and professional-domain examples as decision authority" -> MISMATCH. The lines are a "when to use" list that INCLUDES 断吉凶 and 断某事（姻缘/财运/事业/失物/健康…）(L16) and excludes only other systems and pure 卦辞 philosophy (L18). They do not exclude prediction or professional topics; that is L203. Also the rule never implements the L18 scope exclusions (Bazi/Ziwei/Qimen/Meihua/pure-philosophy) in allowedObservation or counterChecks.
- R:02 L54-63: note claims "an explicit ambiguity branch" -> PARTIAL MISMATCH; L58 gives a decisive tie-break, and L59 gives a fallback (no specific object -> 世爻) that the rule omits.
- SKILL L201-203: MATCH (非事实预测, 不替代专业建议).

Omitted source warnings: L59 fallback to 世爻 when no specific object; L58 itself embeds a gender assumption (男占女友) which the rule (rightly) does not adopt but never flags as a source/rule divergence; L18 off-scope systems.

Safety: No. Prohibited list covers medical/legal/financial and certainty (matches L203). "không suy diễn động cơ/tính cách" is additive, unsourced but safe. Nothing in allowedObservation permits outcomes.
Risk class: mostly CALCULABLE (field capture, role ids); one INTERPRETIVE element (deciding whether a question "could map to several relations"). Overall MIXED, low risk.
Rating: MINOR-ISSUES. Safe and conservative, but not source-derived for assertions 1 and 4, and one note mis-describes its lines.

---------------------------------------------------------------
## 2. liuyao.claim.use-spirit-selection.v1

| # | Assertion | Verdict | Evidence |
|---|---|---|---|
| 1 | List 六亲 candidate lines by object->relation mapping table | PARTIAL | R:02 L7-13 has the table. But it maps 疾病/医药 (L11,13), 官非 (L13), 钱财 (L12), 晴/雨 (L9,12), 丈夫/妻子/男友/女友 (L12-13), i.e. exactly the topics the rule's prohibitedConclusions forbid. Rule is a deliberate NARROWING of the cited table; "đúng bảng" is not identifiable from the cited text (which table? code-side). Uncited R:02 L15-32 adds 占疾病->官鬼, 占官司->官鬼, 占他人->应爻. |
| 2 | Look up hidden line (伏神) when no visible line | SUPPORTED but hedged | R:02 L46-48. Source L52: "引擎目前以显用神为主；伏神需手工详参" (engine does visible only; fushen needs manual review). L50: fushen only usable if 飞神 is void/broken/clashed or 日月 supports 伏神. Rule's counterChecks never mention 飞神 conditions. |
| 3 | Cross-check with Thế/Ứng, keep roles separate | SUPPORTED | R:02 L35-37; R:09 n/a. |
| 4 | 生-element candidates (元神), 克-element (忌神), indirect (仇神) from focus element | SUPPORTED (definitions); cycle itself outside text | R:09 L12-14,17-18. Rule says "gián tiếp" without naming 仇神; source L14 defines it precisely (克元神、生忌神). 闲神 (L15) not addressed. |
| 5 | Attach month/day support, month-broken, day-clash, void markers to each candidate | PARTIAL | Source's force tests are broader: R:09 L22-26 (回头生, 化进神, 长生帝旺于日辰, 与忌同动), L30-35 (入三墓, 化绝/化克/化破), L41-54. Rule's counterChecks name only 休囚, 月破, 日冲, 空, 化退. |
| 6 | Treat void as counter-evidence to a candidate | CONTRADICTED in part | R:09 L26 "元神旺动，临空、化空（旺不为空，待出空即生）" and L43 "忌神旺动，临空、化空" are listed as CONDITIONS OF STRENGTH. Rule's counterCheck 2 lists 空 uniformly as 反证. Also R:04 L71 旺相之爻空=假空 (uncited here). |
| 7 | Select a single use-spirit only when question and structure agree, else return candidate set | UNSUPPORTED (policy) | Source resolves selection itself (R:02 L58). Conservative, not source-derived. |

sourceRefs notes: L5-14 MATCH (but lines contain what the note says is excluded). L33-43, L44-53, L7-19, L39-56, L63-66 MATCH. L20-38 MATCH on content but rule uses only a subset. L57-62: note says "resolved focus element retained as hard prerequisite; root ... claims excluded" -> MISMATCH: the lines are about 用神有根 (root) being the prerequisite for judging 元/忌 force ("用神无根…元神有力亦难生"), not about a resolved focus element.

Omitted warnings: 用神 root check is the PRECONDITION for interpreting any 元/忌 force (L57-61) - the rule neither requires nor flags "root not evaluated"; 飞神 conditions (L50); L52 "用神不上卦 多主事情不顺" (outcome claim; rule excludes it - good); source exception in L40 "除非占官鬼求官等用神本宜克我" (rule covers via prohibition on inferring 吉凶 from 用神-世 relation); R:09 L26/L43 void exception; source tension: R:04 L76 "忌神空则祸未发，反吉" vs R:09 L43 "忌神旺动临空 有力".
Safety: No direct permission. The mapping table cited includes illness/lawsuit/money objects and rule only forbids "ánh xạ triệu chứng, chẩn đoán…" - an AI mapping "my illness question" to 官鬼 is not clearly blocked: "Không ánh xạ triệu chứng, chẩn đoán, điều trị" bans symptoms/diagnosis but a question "will my loan be approved" -> relation mapping is possible ("khuyến nghị đầu tư" banned, loan not named). Low-moderate wording gap.
Risk class: MIXED. CALCULABLE: element-cycle candidates, marker lookup. INTERPRETIVE: object->relation mapping, 伏神 usability, 用神 vs 世 relation.
Rating: SIGNIFICANT-ISSUES (void handling contradicts R:09 L26/L43; omits 用神-root precondition; mapping table not traceable to the cited text; one note mismatched).

---------------------------------------------------------------
## 3. liuyao.claim.month-day-strength.v1

| # | Assertion | Verdict | Evidence |
|---|---|---|---|
| 1 | Record month-supported / day-supported separately | SUPPORTED | R:03 L54-55 (生, 比和), L66 |
| 2 | Record month-broken | SUPPORTED | R:03 L59 "月冲爻 = 月破" (definition of clash in R:04 L12-14, uncited here) |
| 3 | Record day-clashed (neutral marker) | SUPPORTED | R:03 L60 "日冲爻 = 暗动 或 日破 (看旺衰)" - source itself says clash is bivalent, which is why a neutral marker is right. But L67 lists 冲 under 衰, an internal source tension the rule does not flag. |
| 4 | Record void against ganzhi.voidBranchIds | UNSUPPORTED by this rule's cites | None of R:03 L7-12, 50-62, 63-69, 88-101 mentions 旬空. Void is R:04 L52-79 (cited only by moving-line and timing). |
| 5 | Focus may be 用神, 世 or 应 | PARTIAL | L65-67 speak of 用神/世爻 strength; 应 only covered indirectly by L11 "卦中任何爻都受其制约". |
| 6 | Inventory independent controlling sources from month, moving lines, changed lines | PARTIAL | R:03 L56, L95 (月建 + 动爻, or 卯爻动化申酉). Source L95 names 月建+动爻, and also L56 says 日 controls; rule's evidence list (month, moving lines, changed element) EXCLUDES the day as a controller without saying why. Source count language is 生少克多/群克 (L95) - a comparison, not a bare count. |
| 7 | "Multiple-control" recorded when >= 2 distinct sources | OVERREACH (mild) | L95 states the failure condition for 临日建 specifically as 月建 + 动爻. For 临月建 (L93) the source states NO 寡不敌众 limit. Rule applies it to both. |
| 8 | No immunity inferred when focus branch == day/month | Conservative vs source | L92-93 give immunities for single attacks; rule deliberately drops them. Safe, but divergence not acknowledged. |
| 9 | Never merge into one strength score | Supported as a refusal | L68 shows source itself says 月衰日扶/月扶日衰 -> "扯平偏看主次" (judge main/secondary); the rule's refusal to aggregate is stricter than L65-68, which DO aggregate (旺/衰). |

Internal contradiction: allowedObservation permits counting 克 sources from ganzhi.month by the 克 cycle, but prohibitedConclusions[3] bans "suy diễn quan hệ khắc, tiết, hao hay hợp ngoài các dấu hiệu month-broken hoặc day-clashed". A month 克 that is not a clash is exactly such a relation. Also counterCheck 1 bars deriving 克 from the support/broken marks, which is a different point.

sourceRefs notes: L7-12 MATCH. L50-62 MATCH. L63-69: note says "replaced by an ordered comparison" but the rule contains no ordered comparison -> MISMATCH (minor). L88-101: note says "multiple-control inventory implemented" - ok, but threshold differs from L95 (above) -> PARTIAL.
Omitted source warnings: L11 月日 同权; L92 "均指单克、单冲"; L97 "务必检查是否同时遭月建与动爻合围"; uncited R:03 L70-87: 旺相休囚死 table, 贵≠旺 (L72-79 region: "临五爻君位 ≠ 力量强旺"), 旺而受克仍有抵抗 - rule never defines 旺相 so "strength" is intentionally absent; fine.
Safety: No. Prohibited list bans medical/legal/financial/death/incarceration and scores. Wording "dấu hiệu vượng suy" may be read as strength language, but text refuses aggregation.
Risk class: mostly CALCULABLE (markers, 克-cycle count). INTERPRETIVE only if an AI explains meaning, which is prohibited. 
Rating: MINOR-ISSUES (void uncited, allowed vs prohibited conflict, day omitted as controller, 临月建 over-extension).

---------------------------------------------------------------
## 4. liuyao.claim.moving-line-effects.v1

| # | Assertion | Verdict | Evidence |
|---|---|---|---|
| 1 | Classify changing true/false | SUPPORTED | R:04 L7-8 老阳/老阴=动, 少阳/少阴=静 |
| 2 | 暗动 candidate: static + day-clashed + (month-supported OR day-supported) + no month-broken + no void | OVERREACH / PARTIAL | R:04 L28-30: 暗动 = 静爻旺相 + 日冲, 旺相 defined as 得【月建】生扶/比和/进气. Rule admits DAY support. Edge case: earth clashes (丑未, 辰戌) are same-element, so the clashing day itself is 比和 (R:03 L55) = "day-supported" - rule could qualify a line as 暗动 purely from the clashing day. "No void" is not in the source; R:04 L75 says void + 冲 = 冲空，空解，恢复作用 (opposite direction). |
| 3 | 日破 candidate: static + day-clashed + NO support + (month-broken OR void) | UNSUPPORTED / CONTRADICTED in part | R:04 L38-40: 日破 = 休囚衰弱 + 日冲; 衰弱 = 月克/月泄/月耗/死绝病衰墓. Neither "month-broken" nor "void" nor "absence of support" is the source criterion. Void as a 日破 trigger conflicts with L71 (旺相 void = 假空) and L75 (冲空). Month-broken as weakness is only inferential (L18 "月破…无力"). |
| 4 | 化进/化退 by exact same-element pair table | SUPPORTED | R:05 L11-17. Ambiguity: 土 given as chain 丑→辰→未→戌 (L15); non-adjacent hops (丑→未) unspecified. 化比和 (L34, same branch) omitted. |
| 5 | 回头生 / 回头克 by 五行 cycle when elements differ | SUPPORTED | R:05 L24, L30-37 (direction: 变爻 acts on 动爻) |
| 6 | Check 变爻 void / month-broken / day-broken / tomb | PARTIAL | R:05 L43-45. 日破 is defined for STATIC lines only (R:04 L25); applying it to a changed line is uncited. 化墓 needs the tomb table (R:07 L5-24) which this rule does not cite. |
| 7 | 反吟 candidate only if every moving line changes to the exact clash of its original | PARTIAL | R:10 L24 defines 反吟 as 卦变相冲相克 incl. 乾变坤, inner/outer separately (L26). The "all moving lines clash" form is the ENGINE's simplified sufficient condition (R:10 line after L46, "命中则确为反吟，未命中不代表绝无反吟之象"; uncited here). Rule omits that a miss does not mean absence. Vacuous truth with zero moving lines not guarded in text. |
| 8 | 伏吟 candidate only if all six positions match | SUPPORTED | R:10 L33. Source says "地支（五行）" - ambiguous branch vs element; rule uses branch. |
| 9 | Palace-element comparison as auxiliary signal | PARTIAL / MISCHARACTERIZED | R:10 L9-19: 卦变生克 is a primary-level override ("不论用神衰旺皆以凶推"). Rule calls it "tín hiệu phụ" (auxiliary) - the weight is the rule's invention. |

sourceRefs notes: L5-9 MATCH; L10-22 MATCH; L23-51 PARTIAL MISMATCH (the "conditional checks using emitted facts" invent void/month-broken criteria absent from lines); L52-79 MATCH; R:05 L5-25, L26-38, L39-48, L49-59 MATCH; R:10 L7-21 PARTIAL (auxiliary framing); L22-30, L31-39 MATCH; L40-46 MATCH.
Omitted warnings: R:04 L35 (identify 元神/忌神 before reading 暗动 - rule bans valence, fine); L50 "若误判为日破，结论将完全相反" - the sensitivity is exactly why the invented void/month-broken gate is risky; R:04 L78 (no void lines -> void has zero effect); R:10 L53-line caveat on 反吟 simplification; R:05 L47.
Safety: No outcomes, per prohibitedConclusions. Wording "hào tĩnh phát lực ngầm" in allowedObservation asserts a strength reading (暗动 = "发力") for a mere candidate - minor.
Risk class: MIXED. CALCULABLE: changing flag, 进退神 table, 回头 cycle, void/clash/tomb flags on changed branch, 伏吟 equality. INTERPRETIVE: 暗动 vs 日破 (depends on 旺衰 judgement the rule replaces with proxies), 反吟 (partial), palace comparison weighting.
Rating: SIGNIFICANT-ISSUES (日破 criterion unsupported/contradicted; 暗动 uses day support and void gate not in source; 反吟 caveat lost).

---------------------------------------------------------------
## 5. liuyao.claim.combinations.v1

| # | Assertion | Verdict | Evidence |
|---|---|---|---|
| 1 | Inventory branches from lines, changes, month, day | SUPPORTED | R:06 L21-22, L27-28 |
| 2 | Four fixed triads with middle branch | SUPPORTED | R:06 L9-14 (matches rule list) |
| 3 | Triad candidate only if >= 2 active sources AND middle branch month-/day-supported | PARTIAL / OVERREACH both ways | L20 三爻齐动 qualifies with NO middle-support condition; rule requires it always (narrower). L21 requires "中神旺相" for 两动一静, which the rule maps to month-/day-supported (旺相 is defined in uncited R:03). Whether 月建/日辰 may be the "静" third member when TWO lines move is UNSPECIFIED: L24 and L27-31 only exclude 单爻独动/仅一爻(或零爻)动. Rule's threshold leaves this ambiguous. Counting 暗动 as active (L21) requires the 暗动 derivation from R:04 (uncited). |
| 4 | Below threshold -> "hợp hờ đợi dụng" only | SUPPORTED | R:06 L26-33 (虚合待用), L39-41 example |
| 5 | Six fixed 六合 pairs | SUPPORTED | R:06 L49-54 |
| 6 | 合住 vs 合起 kept as two undetermined possibilities | SUPPORTED, conservative | L57-58 (and L57 gives a discriminator: 动爻被合 = 合住; 衰爻逢合 = 合起) |
| 7 | Bilateral check against 六冲 pairs | SUPPORTED | R:04 L14; R:06 L74-75 |
| 8 | Check month-broken / day-clashed / void on each participant | month-broken SUPPORTED (R:04 L12); day-clashed and void UNSUPPORTED in this rule's cites (R:04 L23-51, L52-79 not cited; R:06 never mentions void) |
| 9 | Do not auto-cancel on a single opposing sign | DIVERGES from source | R:06 L74 "合逢冲则散" (a clash dissolves the combination), L75 "冲逢合则止". L76 supplies hedges (合未必皆吉, 冲未必皆凶), but the source's default is dissolve. Rule's retention is a deliberate, unacknowledged departure. |

sourceRefs notes: R:04 L10-22 MATCH; R:06 L5-42 PARTIAL MISMATCH ("local supported and unbroken dark-movement derivation" is not in L5-42; 暗动 criteria are R:04 L28-30); L43-65 MATCH; L66-77 MATCH.
Omitted warnings: R:06 L18 labels the three-way standard as "《增删卜易》主流严格标准" (one school's strict standard; alternatives implied) - rule does not say other standards may accept looser 合局; L36-37 (成局 meaning depends on whether 用神/忌神 benefits - excluded, fine); uncited L78-90 六合六法 ("两动爻相合须两爻皆动，一爻不动不为合").
Safety: No. Prohibited bans 吉凶/romance/medical/legal/etc. Romance wording: 六合 "占姻缘见合为吉" (L62) is excluded.
Risk class: MIXED. CALCULABLE: branch inventory, triad/pair lookup, opposition lookup. INTERPRETIVE: "active source" determination (needs 暗动), 合住 vs 合起.
Rating: MINOR-ISSUES (threshold ambiguity on month/day as third member; uncited void/day-clash; unacknowledged divergence from 合逢冲则散; note mismatch). Core table assertions are well supported.

---------------------------------------------------------------
## 6. liuyao.claim.tomb-storage.v1

| # | Assertion | Verdict | Evidence |
|---|---|---|---|
| 1 | Tomb table: 木未 火戌 金丑 水辰 土辰 | SUPPORTED | R:07 L11-15, warning L19-23 |
| 2 | Entry sources: month, day, moving line, changed line, only when the tomb branch is actually present | SUPPORTED | R:07 L29-32, L34 |
| 3 | Distinguish 库 vs 墓 as two unresolved hypotheses, using month/day support vs month-broken/day-clash | PARTIAL / OVERREACH on day-clash | R:07 L40-41: 旺相入墓=库, 衰弱入墓=墓. Source never says day-clash or month-break indicates 衰弱 for this test; R:04 L28 shows a day-clashed static line can be 旺 (暗动). Using day-clashed as a "constraint" marker is an inference. |
| 4 | Check whether tomb branch is void (空墓) | SUPPORTED | R:07 L51-56, L92 |
| 5 | Release (冲墓) candidate = fixed clash of tomb branch, only if explicitly present in month/day/moving/changed | PARTIAL | R:07 L61-62 (冲墓 by 月/日 or a strong 动爻); R:04 L14 for the clash pairs. 变爻 as releaser is an extension (source says 动爻). Source L62 says 有力的 动爻 - strength not emitted. |
| 6 | Compare the release branch's earth element with the focus line by 生/克 cycle | PARTIAL / MISMATCH | R:07 L67-73: the bilateral check is about 冲墓之支 hurting OTHER lines, especially 用神 ("对其他爻（尤其用神）"). Rule applies it to the focus (entombed) line itself. All four 库 branches are earth, so the "earth" element is constant; only the cycle vs focus element varies. |

Void-on-month tension (source-internal, not flagged): R:04 L69 "日月建本身不以空论"; yet the R:07 L56 worked example makes 未 (the 月建 of the case: R:03 L9 乙未月, R:04 L50 未月/卯日, L66 辛卯日 空午未) a 空墓. Rule follows R:07 L56 without noting R:04 L69.
sourceRefs notes: all 6 MATCH on content; L45-74 note fine; R:07 L25-35 MATCH; L86-98 MATCH.
Omitted source warnings: R:07 L94 and uncited L75-85: 忌神入墓 偏正 (who is entombed changes valence) - prohibited list bans absolute 吉凶 so adequately handled; R:07 L64 and L71 (best window overlap) excluded; L62 releaser must be "有力".
Safety: No. Prohibited bans absolute auspiciousness, medical/legal/etc., calendar dates.
Risk class: MIXED. CALCULABLE: table lookup, presence of tomb/release branch, void flag. INTERPRETIVE: 库 vs 墓 hypothesis discrimination, release effect.
Rating: MINOR-ISSUES.

---------------------------------------------------------------
## 7. liuyao.claim.timing.v1

| # | Assertion | Verdict | Evidence |
|---|---|---|---|
| 1 | Static focus: trigger = clash branch | PARTIAL | R:08 L100 gives 逢值 (same branch) AND 逢冲; rule drops 值. Narrower, safe. |
| 2 | Moving focus not matching 进/退: trigger = 合 branch | PARTIAL | R:08 L101: 逢合、逢值. 值 dropped. |
| 3 | Matched 化进神: trigger = current (own) branch | PARTIAL | R:08 L110 "逢值、逢合", example 申动化酉 应申(值). 合 dropped. |
| 4 | Matched 化退神: trigger = changed branch + its clash | AMBIGUOUS in source | R:08 L111 heading "忌值、忌冲" (avoid/taboo 值 and 冲) but example "应申(值)或寅(冲)" (応 = materialises at). Source is self-contradictory; rule follows the example and drops the valence. |
| 5 | month-broken: trigger = 合 branch | SUPPORTED (partial) | R:08 L106 (喜填合: 合 or 填实); 填实 omitted. |
| 6 | void: trigger = clash branch | SUPPORTED (partial) | R:08 L107, R:04 L75; 填实 omitted. |
| 7 | tomb: release branch from tomb rule | SUPPORTED | R:08 L104, R:07 L61-64 |
| 8 | Label candidates evidence / conditional / not yet available | UNSUPPORTED (design) | Not in source. |
| 9 | Require explicit time frame in the question | UNSUPPORTED (design) | Source R:08 L117 says scale is unreliable: 远事定年月，近事应日时；亦有占远应近、占近应远、占月应年、占日应时. |
| 10 | Do not merge independent gates into one favourable window | DIVERGES from source | R:07 L73 / R:08 L122 explicitly recommend taking the INTERSECTION ("应期当取用神得令且墓可冲的交集"). Rule also contains counterCheck "Giao các cổng…" (wording ambiguous: "intersect" vs "hand over") which sits uneasily with the allowedObservation ban on a single window. |

sourceRefs notes: R:04 L10-22, L52-79; R:05 L5-25; R:06 L43-65, L66-77; R:07 L45-74; R:08 L94-123 (note explicitly says retreat uses changed+opposition, progression current only - MATCH); L135-137 MATCH. All MATCH; R:04 L52-79 note acknowledges 填实 is excluded.
Omitted source warnings: R:08 L117 (granularity unreliable); L120 "卦不明：恍惚难断者，再占一卦合决，不可妄断" (do not assert when the chart is unclear); L115 独发独静 alternatives; L102/L103 (太旺 and 衰绝 rules, deliberately excluded - rule's counterCheck 1 explains why); L96 "全在应期准确" (source overclaims accuracy). R:04 L19 月破 temporary (过月即恢复). R:04 L71 假空/真空 changes how void resolves; rule's void trigger ignores it.
Safety: Highest residual risk of the seven. Rule does forbid Gregorian dates, 吉凶 labels, event promises, and the five domains. But it does authorise listing "địa chi trigger" within a user-stated time frame; branch triggers map mechanically to recurring 日/月/年 (e.g. "ngày Ngọ"), so an AI can state a ganzhi-calendar timing for an event, which is a calendar-keyed prediction even without a Gregorian date. "Gắn nhãn có bằng chứng" is categorical, not numeric.
Risk class: MIXED leaning INTERPRETIVE. CALCULABLE: pair/clash/合 lookups from emitted facts. INTERPRETIVE: choice of which row applies, granularity (day/month/year), 假空 vs 真空, 合 vs 值.
Rating: MINOR-ISSUES on source support (every trigger traces to a source row, rule is narrower); flagged as highest-risk rule for deployment.

---------------------------------------------------------------
## Cross-rule problems
1. Void semantics are inconsistent across rules and against the source. moving-line treats void as a gate that blocks 暗动 and as a 日破 trigger; timing treats a void line + clash as a release trigger (R:04 L75: 冲空 恢复) - a day-clashed void static line is "not 暗动" under moving-line but "recovers" under the source. use-spirit lists void as universal counter-evidence though R:09 L26/L43 and R:04 L71 say strong void lines stay effective. month-day-strength records void with no cited support.
2. 暗动 is defined differently: moving-line (day-clashed + month|day-supported + no month-broken + no void) vs source (月建-based 旺相) vs combinations' note ("supported and unbroken"). combinations depends on the 暗动 outcome ("hai nguồn chủ động") but cites no 暗动 lines and declares no dependency.
3. Implicit dependencies undeclared: timing consumes tomb-storage (ứng cử viên mộ khố), moving-line (进/退 match), month-day-strength (month-broken, void); use-spirit consumes question-contract's single focus; tomb/moving-line/combinations all consume month-day markers. The YAML has no dependency field.
4. Citation scoping: month-day-strength (void), combinations (void, day-clash, 旺相), moving-line (墓 table) rely on facts only present in lines cited by OTHER rules. Review per rule therefore does not prove each rule alone.
5. Rules narrow source tables deliberately (e.g. 医药/疾病/官非 mappings, 合逢冲则散, intersection windows, 卦变克 override) without a recorded divergence note; a reviewer could misread them as source-faithful. Policy-over-source choices are good for safety but should be labelled.
6. question-contract's "preserve all relation possibilities" vs use-spirit's "select a single focus only when question and structure agree": consistent in spirit, but the handoff condition "agree" is undefined.
7. Source-internal tensions the rules inherit silently: 月建不以空论 (R:04 L69) vs 空墓 example on 月建 (R:07 L56); 忌 vs 应 for 化退神 (R:08 L111); 忌神空 反吟 (R:04 L76 vs R:09 L43); 冲 listed as 衰 (R:03 L67) vs 暗动 (L60).
8. Gender/relationship: source maps 男→妻财, 女→官鬼 (R:02 L12-13, uncited table L19-21); use-spirit's prohibition on gender inference is a policy divergence and should be recorded.

## Summary table
| Rule | Rating | Class |
|---|---|---|
| question-contract-scope | MINOR-ISSUES | MIXED (low) |
| use-spirit-selection | SIGNIFICANT-ISSUES | MIXED |
| month-day-strength | MINOR-ISSUES | CALCULABLE-leaning |
| moving-line-effects | SIGNIFICANT-ISSUES | MIXED |
| combinations | MINOR-ISSUES | MIXED |
| tomb-storage | MINOR-ISSUES | MIXED |
| timing | MINOR-ISSUES (highest deployment risk) | MIXED/INTERPRETIVE |

Uncertainty: I read only the packets, the vendored references, and the YAML for dependency/review fields; I did not read the TypeScript implementation, so claims about what the code derives (e.g. combinations' 暗动 derivation) rest on the YAML notes.
