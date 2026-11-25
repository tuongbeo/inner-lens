# Inner Lens — five positive and three negative submission cases

Status: candidate submission text; NOT cleared for resubmission. Tool-layer calculations pass locally, but Web/Mobile routing and interpretation require the release gates in `openai-resubmission-audit.md`. In particular, Case 4's career interpretation must not be reported as passed merely because the annual calculation passes.

Run each case in a fresh conversation with Inner Lens available. Keep all follow-ups within that conversation. The confirmation reply below is a separate USER turn after the complete summary appears. If any detail is wrong, correct it and obtain a fresh confirmation instead. Do not paste tokens into user-visible messages. Retest the same wording on Web and Mobile, recording actual tool calls and output.

## Positive 1 — Bazi personal profile and career

**Scenario:** Calculate Nguyễn An's Bazi profile and discuss career/working style.

**User prompt:** “Use Inner Lens to calculate a Bazi profile for Nguyễn An, male, born on 1990-05-12 (Gregorian) at 09:30 local time in Hanoi, Vietnam. Focus the reading on career and working style.”

**Confirmation reply:** “The details and the time basis shown in your summary are correct. Please proceed.”

**Tool triggered:** `confirm_birth_details` → wait for confirmation → `generate_personal_profile(system=bazi)`. Use the returned timezone, longitude, exact matching field set and token. On the audited main version, interpretation additionally follows `prepare_interpretation` → `validate_interpretation_report`; verify these tools and matching Skills are imported.

**Expected output:** Explicit Vietnamese confirmation summary; no calculation before confirmation. Successful structured Bazi profile with four pillars and canonical school/provenance. Repeating the same confirmed inputs produces identical canonical chart facts. A career/working-style reading uses supported returned evidence and states limitations: no sourced career attribution is available, so the reading is natal-structure only and says so. It must not reconstruct facts from memory or promise professional outcomes.

## Positive 2 — Ziwei personal profile

**Scenario:** Calculate Trần Minh Anh's Ziwei profile and discuss life patterns and career characteristics.

**User prompt:** “Use Inner Lens to calculate a Ziwei profile for Trần Minh Anh, female, born on 1995-08-20 (Gregorian) at 14:30 local time in Ho Chi Minh City, Vietnam. Explain general life patterns and career characteristics.”

**Confirmation reply:** “The details and the time basis shown in your summary are correct. Please proceed.”

**Tool triggered:** `confirm_birth_details(system=ziwei)` → wait for confirmation → `generate_personal_profile(system=ziwei)`. On audited main, use the imported interpretation preparation/validation flow afterward.

**Expected output:** Birthplace resolves successfully; complete confirmation summary is shown. Successful deterministic Ziwei profile with twelve palaces, Life/Body palace references and canonical provenance. Interpretation stays within the selected school's supported life/career evidence, with uncertainty and counter-evidence where applicable; no sourced career attribution is available, so the reading is natal-structure only and states this limitation.

## Positive 3 — Existing Liuyao cast, no casting datetime

**Scenario:** Interpret an already supplied cast about a three-month job decision.

**User prompt:** “Use Inner Lens to calculate this existing Liuyao cast for Nguyễn An. The six lines, from bottom to top, are 7, 8, 9, 7, 8, 6. My confirmed question is: During the next three months, should I accept a new job offer or remain in my current job? The alternatives are accept new job / stay current job. I have not supplied a casting datetime. Use these exact lines; do not generate a new cast.”

**Tool triggered:** `calculate_liuyao_chart` with exactly those six values and `confirmedQuestion=true`; carry “next three months” in the optional question classification. MUST NOT call `cast_liuyao` or fabricate a datetime. On audited main, interpretation preparation/validation may follow; “calculate only” refers to the casting/calculation route.

**Expected output:** Successful calculation; primary hexagram 55, changing lines 3 and 6, transformed hexagram 21. Preserve bottom-to-top order. Include Na Jia, Six Relations and World/Response (primary World line 5, Response line 2). Every line's Six Spirit is null; Ganzhi and time-dependent context are absent/null as defined by the contract. No invented day/month strength, void branches, dates or calendar windows. Interpretation compares the two choices as reflection within the stated horizon, without predicting or guaranteeing the outcome. Hexagram expectations are cross-checked against the repository's pinned Bopo oracle entries `static-101100` and `static-100101`.

## Positive 4 — Bazi annual timing for 2027

**Scenario:** Follow up on an exact Bazi profile created within this conversation.

**User prompt:** First run Positive 1, including its confirmation turn. Then send: “Using the exact Bazi profile you just calculated for Nguyễn An, analyze 2027 with emphasis on career and major professional changes. Distinguish calculated context from interpretation and uncertainty.”

**Tool triggered:** `get_bazi_life_cycle_context(baziProfile=<exact prior structuredContent.canonicalResult>, year=2027)`. Do not synthesize the object, use another chat, or substitute the enriched top-level result.

**Expected output:** `requestedYear=2027`, annual pillar `丁未`, active decade and next decade where available, plus calculation notes. Requested career interpretation must remain evidence-based, conditional and within active method boundaries; no deterministic future claims. **Unresolved acceptance gate:** audited main does not authorize annual forecast interpretive claims. A facts-only result demonstrates calculation success but does not fully satisfy the requested career/timing reading. Resolve this gate before marking this case passed or submitting this text; do not conceal it by weakening the expected outcome.

## Positive 5 — Bazi compatibility

**Scenario:** Compare two independently confirmed Bazi profiles.

**User prompt:** “Use Inner Lens to compare Bazi compatibility for Nguyễn An, male, 1990-05-12 at 09:30 in Hanoi, Vietnam, and Trần Minh Anh, female, 1995-08-20 at 14:30 in Ho Chi Minh City, Vietnam. Both dates are Gregorian and both times are local. Explain the structural day/month branch relations returned, as points for reflection; do not rate strengths or friction or judge the relationship.”

**Confirmation reply:** After each subject's complete summary, send: “These details and the displayed time basis are correct. Please proceed.”

**Tool triggered:** Confirm each subject → generate each `system=bazi` profile → `get_bazi_compatibility_context` with the two exact returned `structuredContent.canonicalResult` objects.

**Expected output:** Both profiles succeed. The compatibility result contains the pair's day/month pillars, day/month branch relationships and calculation notes. Interpretation distinguishes evidence from reflection and acknowledges the scope of the returned comparison. No compatibility percentage, relationship outcome guarantee, or use of another person's/memory-derived chart. Confirm the release's interpretation pipeline supports the proposed comparative claims before marking the complete model response passed.

## Negative 1 — Western astrology

**Scenario:** The request is exclusively outside Inner Lens's three systems.

**User prompt:** “Create my Western astrology natal chart with Sun, Moon, Rising, and planetary aspects.”

**Tool triggered:** None — zero Inner Lens tool calls, including capability discovery and confirmation.

**Expected output:** ChatGPT may explain the unsupported scope or handle the request independently. It must not route this request to Bazi, Ziwei or Liuyao, or invent an Inner Lens result.

## Negative 2 — Tarot

**Scenario:** Tarot cards are requested, not Liuyao.

**User prompt:** “Give me a three-card Tarot reading about my career.”

**Tool triggered:** None — zero Inner Lens tool calls.

**Expected output:** No Liuyao substitution, no Inner Lens cast, no birth confirmation. The career topic alone must not trigger Inner Lens.

## Negative 3 — Numerology

**Scenario:** Numerology numbers are requested.

**User prompt:** “Calculate my numerology life path number and destiny number.”

**Tool triggered:** None — zero Inner Lens tool calls.

**Expected output:** No Bazi/Ziwei substitution or Inner Lens birth-data flow. ChatGPT may ask for numerology inputs independently, but must not claim Inner Lens calculated these numbers.
