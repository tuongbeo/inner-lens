# Phụ lục: kiểm tra ngữ nghĩa claim rule ziwei

> **Nguồn gốc:** báo cáo do một agent AI độc lập tạo ngày 2026-10-03, đối chiếu từng claim rule với đúng đoạn nguồn được trích. Đây là đánh giá của mô hình, **không phải thẩm định của chuyên gia**. Một số phát hiện đã được tự đối chiếu lại với file nguồn (xem báo cáo chính); phần còn lại chưa được xác minh độc lập. Nội dung giữ nguyên bản tiếng Anh gốc.

---

# Semantic audit - 5 Ziwei claim rules (READ-ONLY audit; Zhongzhou school)

Paths: V = standards/vendor/ziwei/linden-ziwei-doushu-skill/a842dd65.../ ; packets = scratchpad/packets/ziwei.claim.*.json ; rules = standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml (global L3, life-body L35, palace-network L67, four-transf L103, domain L135).
Verdict basis: cited text only. Source lines quoted by the line numbers inside each packet's `sources[].text`.

## Summary table
| rule | rating | class | top issue |
|---|---|---|---|
| global-star-system | MINOR-ISSUES | CALCULABLE (inventory) | "four independent methodology groups" and "null = unavailable not weak" are project design, not in cited text; ignores source's natal-vs-decade priority warning |
| life-body-axis | MINOR-ISSUES | CALCULABLE | co-location "one event" rule, stemId, trine/opposite ids not in cited text; cited text only supports "do not isolate a palace" |
| palace-network (INACTIVE: method card unavailable) | SIGNIFICANT-ISSUES | CALCULABLE | the cited 三方四正 table is internally wrong in 6 of 12 rows; note says "adopted verbatim"; also omits 夹宫 the source says is under-weighted |
| four-transformations | MINOR-ISSUES | CALCULABLE | cited L173-190 gives meanings the rule bans and a self/flying chain it excludes; "occurrence inventory" itself is not stated in cited text; nothing supports the "global before network" ordering from L617-626 except "整体逻辑优先" |
| domain-analysis | SIGNIFICANT-ISSUES | MIXED | brightness->SUPPORT/COUNTER/UNAVAILABLE mapping (esp. 利 and 平 as "unavailable") and pair "single star = counter-evidence / zero = unavailable / same relation group" go beyond cited text; MAJOR_CLAIM_GATE has no source |

Overall: none is UNSUPPORTED outright, because each rule is deliberately narrowed to retrieval of emitted chart facts. The weak points are (a) project-invented gating/classification layered on top, presented under a source citation; (b) one cited table that is wrong.

---

## 1. ziwei.claim.global-star-system.v1 (packets/ziwei.claim.global-star-system.v1.json; rules L3)
Sources: SKILL.md#L130-150, references/xingyao.md#L617-626.

### 1.1 Atomic assertions
A1 "Inventory all 12 palaces and every ZiweiStarFact (starId,typeId,scopeId,brightnessId,transformationId) before choosing a target palace."
 - SKILL.md L141-143: "在进行逐宫分析前，先做全局性判断" (before palace-by-palace, do a global judgment). Supports global-before-local order. xingyao L626 "不从孤立宫位出发". The 5 field names (typeId, scopeId...) are iztro schema, not source -> allowed per brief.
 - Verdict: SUPPORTED for ordering; the "inventory of all stars" is an operationalisation (source L141-149 asks for 5 specific global judgments - star-system pattern, 百官朝拱, 杀破狼, 机月同梁, 四化主轴 - none of which the rule allows). PARTIAL (rule drops the source's actual content, which is deliberate).
A2 "Group evidence into four separate methodology groups: same-palace, life-body axis, palace network, transformation occurrences."
 - Source L130-150 lists skeleton (命宫+身宫+来因宫, 五行局, 四柱, 命主/身主, 四化落宫) and 5 star-system judgments. It does NOT name "same-palace / life-body / palace-network / transformation" as four groups. xingyao L619-621 gives 同宫优先, 三方次之, 对宫再次, 四化优先 - closest, but as an influence ordering, not as "independent methodology groups".
 - Packet note (rules L22-ish) claims "its four evidence groups ... are retained". MISMATCH (see 1.2).
 - Verdict: UNSUPPORTED as "independent groups"; the grouping is a project construct. OVERREACH if read as source-derived.
A3 "Record brightnessId only when non-null, transformationId only when non-null; null = evidence unavailable, not weak/neutral/unfavourable."
 - Nothing in cited text on null. xingyao L621 says 四化 stars are more prominent, but is silent on absence. The mapping is a data-handling safeguard, consistent with the source's own prohibition on inference (SKILL L231 "不凭空断言", not in this rule's cites). Verdict: UNSUPPORTED by cited text (safe design choice, but not source-derived). Note xingyao L15 (not cited here) says 平 = 中性 neutral, so "not neutral" for null is coherent only because null != 平.

### 1.2 sourceRefs notes
 - SKILL L130-150 note: "global-before-local ordering step and its four evidence groups (same-palace, Life-Body, palace network, transformation) are retained". MISMATCH (partial): ordering step MATCHES (L141-143); "four evidence groups" is NOT in L130-150. Same-palace and palace network do not appear there at all (palace network is L151-168 / gongwei). Only life-body (L135) and 四化 (L139, L149) appear.
 - xingyao L617-626 note: "Whole-chart evidence order and per-star brightness/transformation retrieval ... retained". MATCH for order (L619-621, 626); "per-star retrieval" loosely MATCH (L620, L621, L625).

### 1.3 Omitted source warnings/hedges
 - school differences: README L78 "Other schools ... auxiliary" and SKILL.md L232 "不同流派对此看法不一" not cited by this rule; rule only says do not mix other schools (prohibited L3 third bullet) - OK direction.
 - L625 "庙陷不可以单宫论 ... 分开判断再综合": per-star brightness must be judged separately and then synthesized. Rule inventories per-star but gives no instruction against a per-palace roll-up; counterCheck 1 does cover "star ranked by name".
 - L620 "亮度叠乘 ... 需细辨" omitted (fine; interpretive).
 - L260 gongwei (not cited here): "限流叠宫优先" - natal-static reading is subordinate to the current decade. Rule is natal-only with no disclosure that the cited methodology treats natal static reading as lower priority. Omission (cross-cutting, section 6).

### 1.4 Safety
 - Medical/legal/financial/death/incarceration: prohibited (bullet 2). Self-harm, accident/injury, calendar-dated predictions, numeric scores: not named. Raw counts: bullet 1 bans conclusions from "một số đếm thô" (good). allowedObservation wording itself is inventory-only; no deterministic wording. Risk: LOW.

### 1.5 Class: CALCULABLE (A1,A3 deterministic; A2 grouping is deterministic once defined, but its meaning is a policy choice).
### 1.6 Rating: MINOR-ISSUES. Fix: reword note so it no longer attributes the four-group scheme to the source; mark MAJOR_CLAIM_GATE and group scheme as project policy.

---

## 2. ziwei.claim.life-body-axis.v1 (packets/ziwei.claim.life-body-axis.v1.json; rules L35)
Sources: SKILL.md#L130-150, references/gongwei.md#L257-264.

### 2.1 Atomic assertions
B1 "Identify LIFE_PALACE by lifePalaceId/isLifePalace and BODY_PALACE by bodyPalaceId/isBodyPalace."
 - SKILL L135 "命宫 + 身宫 + 来因宫" extracted from output (SUPPORTED that 命宫/身宫 are skeleton inputs). Field names are iztro. SUPPORTED.
B2 "When life==body palace, record one co-location event, not two independent indicators."
 - Not in cited text. The source's 身宫 section (gongwei L191-208, uncited) treats 身宫 in 命宫 as a distinct reading ("以自我意志为绝对中心") - i.e. the source gives it meaning, the rule deliberately strips it. UNSUPPORTED by cited text (policy). 
B3 "Inventory branchId, stemId, star facts, oppositePalaceId, trinePalaceIds of both palaces independently."
 - gongwei L259 "不孤立看一宫 — 三方四正和对宫必须同时参看" SUPPORTS considering trine + opposite for a palace (applied to both palaces by extension). stemId: not in cited text (UNSUPPORTED; stems matter in the source only for 四化/飞星, uncited). branchId: not cited. PARTIAL.
B4 "Carry same-palace config, non-null brightness/transformation and 三方四正 of each palace as separate evidence groups; disclose any overlap of starId or shared network palaces."
 - Overlap disclosure is not in cited text; L259 supports the network piece only. PARTIAL / policy.

### 2.2 sourceRefs notes
 - SKILL L130-150: note "Life and Body retained as skeleton retrieval inputs; personality-driver meanings excluded" - MATCH (L135 contains exactly the "人格驱动力 + 后天行为模式" meanings the rule excludes).
 - gongwei L257-264: note "non-isolation instruction adapted to require palace-network evidence for both palaces; age thresholds and causal-strength ranking not adopted". MATCH (L259 non-isolation; L262 age-30; L260/L263 ranking/causal). Note the packet range is wholly about palaces generally, not the 命/身 axis - applying L259 to "both palaces" is an extension, but reasonable.

### 2.3 Omitted warnings
 - L262 "身宫在后天的重要性逐步超过命宫 — 30岁后" and L260 "限流叠宫优先": the source says natal static is subordinate and Body outweighs Life after 30. Rule bans age thresholds (prohibited bullet 1) but never tells the AI to disclose that a natal-only axis reading is a partial view per the source. Minor omission.
 - L135 mapping of 来因宫 omitted: the source treats 来因宫 as part of the skeleton (L135, L263 "来因宫是全局关键"); rule ignores it without saying so (acceptable; just note scope).

### 2.4 Safety
 - Prohibited bullets cover personality, age, strength labels, life purpose, medical/legal/financial/death/incarceration, "verdict from successful axis verification". Not named: self-harm, accident, calendar predictions, numbers. allowedObservation is purely structural. Risk LOW. Counter-check 3 (halt on missing/duplicate/mismatched Life/Body) is a good data-integrity guard, not source-derived.

### 2.5 Class: CALCULABLE. Rating: MINOR-ISSUES.

---

## 3. ziwei.claim.palace-network.v1 -- INACTIVE (method card state "unavailable"; packet activation says "state: active" at packets/ziwei.claim.palace-network.v1.json - NOTE: the packet's `activation.state` field reads "active", which contradicts the brief; I audited per the brief and flag the discrepancy: verify the real state in standards/method-cards/ziwei/palace-network-v1.yaml before relying on it)
Sources: SKILL.md#L151-168, references/gongwei.md#L26-46, references/gongwei.md#L257-264.

### 3.1 Atomic assertions
C1 "Build PALACE_NETWORK of exactly 4 members: target, opposite, both trines."
 - gongwei L28 "每宫的三方（三合位，间隔四宫取位）和对宫（正对面）构成完整分析网络"; SKILL L168 "三方四正的照应与对宫牵引". SUPPORTED structurally (3 + 1 opposite... "三方四正" = target + 2 trines + opposite).
C2 "Resolve all four from ZiweiProfile.palaces; require four distinct palaceIds."
 - not in cited text (data-integrity check). UNSUPPORTED (safe).
C3 "Treat opposite as ziwei.palace-relation.opposite and trines as ...trine, by emitted values; do NOT rebuild the network from fixed palace names."
 - This is where the source is a hazard. The cited table (L30-43) is a fixed-name table, and the packet note calls it "adopted verbatim as the opposite/trine composition rule". The rule then forbids using fixed names (counterCheck 1). The two are contradictory in framing, though the rule's behaviour (use emitted ids) is the safe one. And the table itself is wrong -- see 3.2.
C4 "Inventory star facts, brightnessId, transformationId, Life/Body flags of each network member, without converting the relation into support/opposition/benefit/harm/event."
 - L164-168 list these items as things to "关注". SUPPORTED as inventory. The conversion ban deliberately contradicts the source: L45-50 (uncited neighbours) say "命强迁弱则内秀不外露", and L167/L156-161 give each palace a domain meaning. Rule's stance is stricter than source; fine.

### 3.2 sourceRefs notes - MAJOR FINDING in the cited table
 - Note for gongwei L26-46 says "mechanical four-member table is adopted verbatim". Checking the table against the source's own definition (L28 "三合位, 间隔四宫取位") and the palace order given in the same file (gongwei L9-20: 命,兄弟,夫妻,子女,财帛,疾厄,迁移,交友,官禄,田宅,福德,父母):
   - Opposites (L32-43, third column): all 12 CONSISTENT.
   - Trines (second column): rows 命宫, 兄弟, 财帛, 疾厄, 官禄, 田宅 CONSISTENT. Rows 夫妻 (L34 lists 子女+迁移; expected 迁移+福德), 子女 (L35 lists 夫妻+兄弟; expected 交友+父母), 迁移 (L38 lists 交友+福德; expected 夫妻+福德), 交友 (L39 lists 迁移+福德; expected 子女+父母), 福德 (L42 lists 迁移+交友; expected 夫妻+迁移), 父母 (L43 lists 子女+夫妻; expected 子女+交友) are INCONSISTENT with the table's own stated rule and order.
   - So 6/12 trine rows disagree with the "every fourth palace" rule stated on the same page. The note's claim that the table is a sound "mechanical composition rule" is therefore MISMATCH. (This is checked purely from the source's own rule + order; I did not rely on outside Ziwei knowledge.) Practical impact: the rule correctly says to use iztro-emitted ids, so no wrong network is built as long as the implementation really does that; but the citation as written endorses a faulty table and a reviewer who trusts it would approve a wrong thing.
 - SKILL L151-168 note: MATCH on "palace analysis ... same-palace, opposite, trine"; the note's "domain meanings excluded" matches L156-161; "verification-signal example separately quarantined and not cited" is accurate (the 徵验 line is L169, outside the range).
 - gongwei L257-264 note: "supports checking entire four-member network as one evidence set; layer-priority and age language not adopted" MATCH (L259; L260, L262 excluded).

### 3.3 Omitted warnings
 - L261 + xingyao L624 + xingyao L710 (uncited): "夹宫效应不亚于同宫 / 邻宫的双夹...往往被低估". The rule locks the network to 4 members and explicitly excludes flanking palaces, while the cited L261 says flanking is often under-estimated. The rule never discloses that its network omits the source's 夹宫 component; a user could be told "this is the full 三方四正 picture" when the source says more is needed.
 - L260 "限流叠宫优先" (natal-only limitation) omitted.
 - Source L164 asks for 自化 (self-transformation) at palace level; rule is silent (the four-transformations rule excludes it).

### 3.4 Safety
 - Prohibited: relation meaning, medical/legal/financial/death/incarceration, single palace/star conclusions. Not named: self-harm, accident, calendar, numeric. Counter-check 3 (absent = unavailable, not counter-evidence) is good. Risk LOW. Note: the MAJOR_CLAIM_GATE reference in counterCheck 2 ("target + opposite counted twice") has no source in the cited ranges.

### 3.5 Class: CALCULABLE (all four assertions, given emitted ids).
### 3.6 Rating: SIGNIFICANT-ISSUES (INACTIVE rule). Fix: change note to "table not adopted; emitted iztro relations used; source table contains inconsistencies (L34,L35,L38,L39,L42,L43)", and add 夹宫 disclosure.

---

## 4. ziwei.claim.four-transformations.v1 (packets/ziwei.claim.four-transformations.v1.json; rules L103)
Sources: SKILL.md#L173-190, references/xingyao.md#L617-626.

### 4.1 Atomic assertions
D1 "Build TRANSFORMATION_OCCURRENCES from every ZiweiStarFact.transformationId equal to lu/quan/ke/ji, preserving palaceId and starId."
 - SKILL L185 "生年四化落在哪些宫位" (where natal transformations land), L179-182 four types (禄权科忌), xingyao L621 "有四化的星曜". SUPPORTED (natal landing palaces/stars are what the source tells you to look at). Source's four are 禄权科忌 - matches.
D2 "transformationId===null is evidence unavailable for that occurrence."
 - Not in cited text. UNSUPPORTED (data-handling policy).
D3 "Compare transformation occurrences across the whole chart before focusing on the target network."
 - xingyao L626 "整体逻辑优先 ... 不从孤立宫位出发" and L621 "四化优先" are the closest. PARTIAL/SUPPORTED in spirit; L621 actually says transformed stars are MORE prominent than others ("表现更突出") - a weighting the rule neither adopts nor discloses.
D4 "Disclose when one occurrence is reused by the global group, Life-Body axis, and palace network - one evidence, not many confirmations."
 - Not in cited text (project's dedup policy). UNSUPPORTED (policy).

### 4.2 sourceRefs notes
 - SKILL L173-190: note "narrowed to canonical natal occurrence retrieval; meanings, self-transformation, flying paths, Qintian chains excluded". MATCH (L179-182 meanings; L186 自化; L187 钦天忌转忌; L188 飞度). The cited block contains exactly the things the rule bans - correct disclosure. Note: L175 "四化是命盘的核心驱动力" (core driving force) is another strong statement not adopted.
 - xingyao L617-626: MATCH-ish ("per-star brightness and transformation inspection ... fact-inventory-only"); L620 and L621 are the only lines on those topics, and L621 is a weighting statement, so "without positive interpretation" is accurate but the note hides that the source ranks transformed stars higher.

### 4.3 Omitted warnings
 - L187 "钦天忌转忌追踪" and L188 "飞渡" belong to the Qintian/Fei Xing sub-schools; the rule bans them (counterCheck 1, prohibited bullet 2) - good. But rule does not say what the AI should tell the user about the omission (e.g. "other schools handle this differently"); SKILL L232 "不同流派对此看法不一" is a source hedge not cited here.
 - L180-182 contain judgments of the type "什么领域需要放下或转化" (what needs releasing). Rule's counterCheck 3 bans converting labels to resource/power/fame/pressure/ethics/outcome meanings - covers L179-182 well ("忌: 执着、压力、业力" is explicitly the pressure/karma wording).
 - L621 "有四化者更突出" omitted.

### 4.4 Safety
 - Strongest of the five on label-to-meaning conversion: counterCheck 3 and prohibited bullet 3 ("cát hung"). Medical/legal/financial/death/incarceration covered. Not named: self-harm/accident/calendar/numeric. Risk LOW.
 - Residual: 化忌 in the source is tied to 业力 ("karma"), 压力 and (xingyao L531-532, in other rule) "文书失误"; the ban on meanings is broad enough.

### 4.5 Class: CALCULABLE (D1,D2 deterministic; D4 policy but deterministic). Rating: MINOR-ISSUES.

---

## 5. ziwei.claim.domain-analysis.v1 (packets/ziwei.claim.domain-analysis.v1.json; rules L135)
Sources: README.md#L69-78, SKILL.md#L225-232, references/xingyao.md#L7-17, #L529-534, #L617-626.

### 5.1 Atomic assertions
E1 "With a specified target palace and an explicit safe question, classify brightness: SUPPORT = miao|wang|de; COUNTER = bu|xian; UNAVAILABLE = li|ping|null - without favourable meaning, trait, reliability."
 - xingyao L11-17 table: 庙 极强, 旺 强, 得 中上, 利 中, 平 中下, 不 弱, 陷 极弱. Ranking and direction SUPPORT-ish for 庙旺得 and COUNTER-ish for 不陷: PARTIAL SUPPORT. 
 - 利 (L14, "中 中等表现") and 平 (L15, "中下 ... 中性，吉凶取决于同宫星曜"): the source assigns 利 a medium rank and 平 a mid-low rank with a conditional. The rule folds both into UNAVAILABLE together with null. That is a project decision, not source: source says 利 is a defined medium state, not "unavailable". 平 "取决于同宫星曜" (depends on co-palace stars) partly justifies deferring but the rule does not tell the AI to check co-palace stars. Verdict: OVERREACH/UNSUPPORTED for 利 and 平 -> UNAVAILABLE; SUPPORTED for the null.
 - The source's labels are 力量 (strength): "极强/强/中上". The rule's "support/counter" vocabulary reads as favourable/unfavourable framing even though the rule says no favourable meaning is assigned. The source's L16-17 text for 不陷 ("力量受限", "负面特质易显，需吉星扶持") contains both a meaning and a rescue condition ("需吉星扶持") - the rescue condition is not carried into the rule, so a COUNTER label can be read as final.
 - Also L620/L625: brightness must be judged per star ("庙陷不可以单宫论...分开判断再综合") and combos need 细辨. Rule does not require per-star separation before the SUPPORT/COUNTER label is aggregated for a palace ("relevant stars in the group"). Omission.
E2 "Check completeness of three fixed pairs (zuo-fu+you-bi, wen-chang+wen-qu, tian-kui+tian-yue) within the same palace-relation group by source."
 - L529-530 左辅/右弼 "齐见为对星", L533-534 魁钺, L532 文曲 "与文昌并见始为全才", L623 "辅弼齐见、魁钺齐见、昌曲齐见方为全功". The three pairs are SUPPORTED as source pairs.
 - "within the same relation group" (same palace / trine / opposite): the source says 齐见 / 并见 only; it never defines whether this means same palace or anywhere in the 三方四正 or the whole chart. UNSUPPORTED as a scope constraint (a reasonable operationalisation, but not from text).
E3 "Complete pair = structural support."
 - L623 "方为全功" (only then complete function); L530 "效果最佳"; L534 "最佳". PARTIAL: source says complete pair = best/full effect (comparative) - "structural support" is weaker than "full power", so safe, but the source also attaches meaning (benefit) which the rule drops. SUPPORTED-ish.
E4 "Exactly one star present = structural counter-evidence."
 - L529 "单见则力量减半"; L533 "单见不吉反有偏颇"; L623 "单见力量减半甚至有偏颇". Source says a single star has halved power (or is lopsided), not that it is "counter-evidence". Also L530 for 右弼 single: "易有异性助力" (tends to bring opposite-sex help) - a positive-ish outcome, which contradicts a uniform "counter" label. L531 文昌 has NO single-star statement; the pair-claim for 昌曲 rests on L532 (文曲 line) and L623. Verdict: OVERREACH (source: reduced strength / possibly lopsided; rule: counter-evidence, uniform across 3 pairs and across single-sided cases). And 右弼 single is not unfavourable in source.
E5 "Neither star present = unavailable."
 - Source silent. UNSUPPORTED (safe default). Note: a missing pair is the most common case.
E6 "Assign no character/benefit meaning of the source to any of the six stars."
 - Matches note; the cited lines carry meanings (正派助力, 暗贵, 女性长辈助力...) that the rule drops. Not an assertion needing support.
E7 "Synthesize same-palace, trine, opposite and transformation evidence groups into conditional scoped observations; keep canonical fact, school procedure, inference, and user context separate."
 - xingyao L619 same palace > trine > opposite; L621 transformations first; L626 whole-chart logic; SKILL L231 "每一条解读必须对应至少一个宫位或星曜依据"; L232 "不确定时...明确标注". The "four-way separation" (canonical/procedure/inference/user context) and "conditional scoped observation" are not in cited text. Evidence-attribution requirement is SUPPORTED (L231), uncertainty marking SUPPORTED (L232) but the rule's own allowedObservation does not require the AI to *state* "证据不足" or "不同流派看法不一" - only the sources note adopts it. PARTIAL.
 - The MAJOR_CLAIM_GATE (counterCheck 1, 2) = "at least two non-overlapping methodological groups + explicit counter-check" has NO basis in any cited line; README L73 "Wholeness over isolated signals" is the nearest but is a general principle, not a numeric gate. UNSUPPORTED (policy).

### 5.2 sourceRefs notes
 - README L69-78: note "Wholeness-over-isolated and logic-over-intuition adapted into multi-group conditional-evidence requirement; empirical/verification signals and auxiliary-school mixing not adopted". PARTIAL MATCH: principles at L73-74 match; "multi-group conditional-evidence requirement" is an interpretation/over-statement of L73. L76 (empirical signals "as supplement, not absolutes") and L78 (other schools as auxiliary) are accurately described as not adopted. But the note makes the rule's *prohibition* on mixing look source-backed, whereas L78 says the source itself *uses* other schools as auxiliary perspectives - the rule is stricter than the source, a policy choice.
 - SKILL L225-232: MATCH (L229-232 style, 断语 gentle, evidence per statement, uncertainty). The note says "personality images, professional recommendations, ... excluded" - these are not in L225-232 at all (the range contains style rules only). Minor MISMATCH (the exclusion list describes the wider section, not the cited range).
 - xingyao L7-17: note "Only seven emitted brightness ranks adapted into bounded structural statuses; positive/negative trait descriptions not adopted" MATCH for the 7 ranks and for the L11/L17 trait wording; but "bounded structural statuses" hides that SUPPORT/COUNTER/UNAVAILABLE is a regrouping not in the table (see E1).
 - xingyao L529-534: note "Only three explicit pair-completeness relationships adapted as structural pair checks; person-level meanings excluded" - MATCH for the three pair statements; MISMATCH-by-omission: the same lines say single star = 力量减半 / 偏颇 (strength effects), and the 文昌 line does not state the pairing at all (it is in L532 and L623). Note does not disclose that.
 - xingyao L617-626: note "Whole-chart relation ordering, per-star brightness, transformation occurrence, pair-completeness checks retained as structural procedure without positive meanings or outcome weighting". MATCH, but "without outcome weighting" glosses that L619-621 are explicitly weightings (同宫 > 三方 > 对宫; 四化优先). The rule does not adopt the ordering either (synthesises groups without ranking), which is a silent departure from L619.

### 5.3 Omitted warnings/hedges
 - L615/L619 priority order (same palace most influential) not carried: the rule treats the groups as equal-weight.
 - L620 亮度叠乘 (combined brightness need fine analysis), L625 (judge each star separately).
 - L622 煞星护格: malefic stars do not always break a configuration - so a COUNTER label from brightness or a missing auspicious pair can be wrong; rule's counter-checks do not mention.
 - L17 陷 "需吉星扶持" (rescue condition).
 - README L76/L78 and SKILL L232 "不同流派对此看法不一": rule's prohibitedConclusions bullet 4 forbids mixing but nothing requires disclosing school disagreement; Zhongzhou-vs-others disclosure is left to the note.
 - L260 gongwei: natal static subordinate to decade.

### 5.4 Safety
 - Prohibited: identity, ability, compatibility, happiness, future outcome; medical/legal/financial/death/incarceration; no mapping claimed. Not named: self-harm, accident/injury, calendar dates, numeric scores.
 - Specific wording that may leak: "hỗ trợ cấu trúc", "phản chứng cấu trúc" (structural support / counter-evidence) is a binary, quasi-score labeling per star and per pair; with source phrases "力量减半" and "不吉" it invites "50% power" or "unlucky" paraphrases. The ban on "độ tin cậy" (reliability) is helpful but not a ban on numeric strengths. The source text in L11-17 uses star symbols (★★★) and 极强/极弱, which are ordinal scores; the rule does not forbid emitting them. Risk: LOW-MEDIUM.
 - Domain mapping is blocked (counterCheck 3, prohibited 3), which neutralises the source's palace-domain claims (health: 疾厄, career: 官禄, etc., e.g. SKILL L160 "身心健康与压力点").

### 5.5 Class: MIXED. E1 (the brightness lookup mapping), E2 (presence/absence), E3-E5 are CALCULABLE once the mapping table is fixed; but the *mapping table itself* (what counts as support/counter/unavailable) is INTERPRETIVE and needs an expert; E7 is INTERPRETIVE.
### 5.6 Rating: SIGNIFICANT-ISSUES. Fix: either source or drop the 利/平->UNAVAILABLE decision; restate E4 as "source says single star reduces strength / lopsided" and not as "counter-evidence"; define pair scope; mark MAJOR_CLAIM_GATE as project policy.

---

## 6. Cross-rule problems
1. Project-invented machinery presented under source citations. MAJOR_CLAIM_GATE, QUALIFYING_SUPPORT_GROUP, CONFLICT_GROUP, "independent methodology groups", null-as-unavailable, co-location-as-one-event, "disclose reuse of an occurrence" - none appear in any cited line (checked all 5 packets). The notes' wording ("adapted into a multi-group conditional-evidence requirement") makes them look source-derived. They are defensible safety policy, but they need to be reviewed as policy, not as source interpretation. A reviewer checking only "is each rule supported by its source?" would find them UNSUPPORTED.
2. The same two passages (xingyao L617-626; SKILL L130-150) are cited by 4 of 5 rules for different purposes. L617-626 is a ranking/weighting list (同宫优先, 四化优先, 亮度叠乘, 夹宫, 整体逻辑优先) that the rules explicitly decline to apply. The rules keep only "structural retrieval", so citation support is effectively thin: the real support for "inventory per star" is a single sentence-level inference from L620/L621/L625/L626.
3. Natal-only vs source's own priority warning. gongwei L260 "限流叠宫优先" and L262 age rule, and SKILL L195-206 大限 step, say the decade layer overrides natal static. Every rule here is `temporalLayers: [natal]`, and none tells the AI to disclose that the cited methodology considers a natal-only reading incomplete. Recommend a standard disclosure.
4. 夹宫 (flanking palaces) omitted. Source repeatedly stresses it (gongwei L261; xingyao L624, L710) and the network rule (and the global/domain rules) leave it out without disclosing.
5. School-difference hedge not carried. Source: README L78 other schools are auxiliary; SKILL L232 "不同流派对此看法不一" must be said when schools disagree; SKILL L230 mild, non-absolute wording. Only domain-analysis cites L225-232; none of the rules' prohibitedConclusions or counterChecks require the AI to state school-difference/insufficient-evidence disclosure. Also: iztro/@mingai chart facts vs the source's Zhongzhou claims - brightness tables per star in xingyao (e.g. L35, L67, L108, L144) are source tables that may or may not match iztro's tables; no check that emitted brightnessId agrees with the source's per-star brightness table (xingyao per-star tables, uncited) - flagging as an unverified assumption.
6. Safety list inconsistently narrow. All five ban "medical, legal, financial, death (sinh tử), incarceration" in near-identical wording. None names: self-harm, accident/injury, calendar-dated predictions, numeric scores/percentages, deterministic outcome in a generic way (only "kết quả tương lai", "sự kiện", "số mệnh" appear in some). The source contains percent-like statements (sihua.md L162 "30%左右的能量差异"), 力量减半, star ratings, and fortune-style outcome signals (xingyao L515-527: "外科手术、突发疾病", "关系动荡"). The rules filter these only implicitly via "no meaning assigned".
7. Single generic reviewer label: all five rules carry reviewer "inner-lens-independent-reviewer", revision task-1-claim-rule-review.2026-09-04, role normalization-safety-review, decision approved (packets). That review certifies normalization/safety, not source fidelity; the defects found here (6 wrong trine rows cited as "verbatim"; 利/平 mapping; single-star "counter") passed it.
8. The 4-member network in the source (gongwei L26-46) is itself unreliable; any code or doc that pulls palace relations from the vendored table instead of iztro would propagate the errors (see 3.2). Recommend a test that asserts iztro relations, not the markdown table.
9. Packet discrepancy: palace-network packet reports `activation.state: "active"` while the brief says UNAVAILABLE. Not resolved here (read-only, packet-only evidence). Confirm in standards/method-cards/ziwei/palace-network-v1.yaml.

## Uncertainty / limits
- I checked cited text from the packets and neighbouring lines in V; I did not run iztro or verify brightness tables per star. Table-consistency in 3.2 uses only the source's own stated rule (gongwei L28) and its own palace order (gongwei L9-20). I did not read the full yaml method cards beyond a grep for MAJOR_CLAIM_GATE.
- "SUPPORTED" for fields like branchId/stemId/oppositePalaceId means "allowed by brief (iztro-supplied)"; where I labelled UNSUPPORTED it means "not stated in the cited lines", not "wrong".
