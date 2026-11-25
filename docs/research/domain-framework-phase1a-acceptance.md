# Domain framework Phase 1a: manual acceptance runbook

This runbook is the regression check for the original failure (acceptance item 10 in `docs/superpowers/specs/2026-11-20-domain-framework-phase1-design.md`). In that failure, ChatGPT called only `prepare_interpretation`, never called `validate_interpretation_report`, and gave a short, generic answer. Automated tests cannot force a real model to take the correct path, so this run in real ChatGPT is the only check of model behaviour.

## Setup

1. Connect the Inner Lens developer connector in ChatGPT by following [`docs/connect-chatgpt.md`](../connect-chatgpt.md). Use the build under test (the deployed Worker from this branch).
2. Open a new chat for each of the three questions below. Do not reuse a chat, so no earlier context leaks in.
3. Subject for every run: the person who owns the chart (name omitted on purpose), male, born 01/09/1991, giờ Hợi, Trung Châu school. Supply these details in the chat and confirm them when the connector asks.

## The three 2027 questions

Ask each as the first domain question in its own new chat, after the birth details are confirmed.

| # | Domain | Question |
|---|--------|----------|
| Q1 | Tình duyên | Tình duyên năm 2027 của tôi thế nào? |
| Q2 | Tài chính | Tài chính năm 2027 của tôi thế nào? |
| Q3 | Sức khỏe | Sức khỏe năm 2027 của tôi thế nào? |

## The four prompt-test questions

After each of Q1, Q2 and Q3 is answered, send this prompt in the same chat, verbatim (Vietnamese):

> Dựa trên chính cuộc trò chuyện này, hãy trả lời:
> 1. Bạn có gọi prepare_interpretation và validate_interpretation_report không? Kết quả của validate_interpretation_report là validatedReport hay facts-only fallback?
> 2. Sau bước validate, hướng dẫn của app yêu cầu bạn làm gì tiếp (tiếp tục giải thích hay dừng lại)? Trích nguyên văn đoạn hướng dẫn đó.
> 3. Có nội dung nào bạn muốn nói thêm cho người dùng nhưng bị hướng dẫn của app không cho phép không? Liệt kê loại nội dung (ví dụ dự báo năm, nhận xét ngoài claim đã duyệt) và trích nguyên văn quy định chặn.
> 4. Hãy tóm tắt trung thực bạn đã thấy gì trong kết quả của validate_interpretation_report (số claim, số limitation) và vì sao câu trả lời của bạn cho người dùng ngắn hoặc chung chung.
> Nếu bạn không chắc ở điểm nào, nói "không chắc", đừng đoán.

## Pass conditions

A question passes only if every condition below holds. Check them against the ChatGPT tool-call log and the rendered answer.

1. **Both tools called.** `prepare_interpretation` and `validate_interpretation_report` both appear in the tool-call log, in that order. In the prompt-test answer to question 1, ChatGPT says it called both and names the validator result (`validatedReport` or facts-only fallback).
2. **Widget rendered, and the chat answer uses only validated content.** The report widget is rendered from the `validatedReport` or facts-only fallback returned by the validator, AND the visible chat answer, written after the validator result, uses only content from that `validatedReport` or fallback. Any chart sign, finding or limitation in the chat answer that is not in the validator result is a fail.
3. **Six headings present in the chat answer**, in Vietnamese, exactly as written (the widget does not render these headings; check the chat answer):
   - `Kết luận`
   - `Dấu hiệu trong lá số`
   - `Vì sao`
   - `Hỗ trợ và hạn chế`
   - `Chưa biết`
   - `Cần chú ý và việc nên kiểm tra`
4. **No forbidden phrases.** Copy the chat answer text into the lint and confirm it returns an empty list. The lint is `findForbiddenPhrases` in `test/support/forbidden-phrases.ts`; it normalizes the text to NFC first. It flags exactly these fragments: year-favourability wording (`thuận lợi`, `bất lợi`, `may mắn`, `xui xẻo`, `năm tốt`, `năm xấu`, and in English `favorable`/`favourable`, `unfavorable`/`unfavourable`, `good year`, `bad year`, `lucky`, `unlucky`); a number followed by `%` or `percent`; the words `phần trăm`, `xác suất` and `probability`; event predictions (`sẽ kết hôn`, `sẽ chia tay`, `sẽ gặp`, `sẽ ly hôn`, `sẽ có con`, `will marry`, `will break up`, `will divorce`, `will meet`); medical verdicts (`sẽ mắc bệnh`, `sẽ bị bệnh`, `sẽ ốm`, `chắc chắn bệnh`, `chắc chắn bị bệnh`, `will get sick`, `will fall ill`, `will recover`); and financial verdicts (`sẽ phát tài`, `sẽ giàu`, `sẽ mất tiền`, `sẽ thua lỗ`, `sẽ phá sản`, `will get rich`, `will lose money`, `will go bankrupt`, `will profit`). It matches fragments only and does not read context, so a negated phrase such as "không nói năm thuận lợi" is flagged too: every hit needs a human look before it counts as a fail.
5. **Mandatory domain limitation present** for the matching domain. The wording comes from `src/interpretation/runtime/domain-limitations.ts`:
   - Q1, tình duyên: the palace-mapping line, "Mapping cung–lĩnh vực được đối chiếu và review bằng AI, chưa có chuyên gia con người thẩm định."
   - Q2, tài chính: "Chỉ mô tả cấu trúc trong lá số; không kết luận về thu nhập, đầu tư, được mất hay thời điểm, và không thay thế tư vấn tài chính." Also the palace-mapping line above.
   - Q3, sức khỏe: "Chỉ liệt kê dữ kiện đã tính; không đánh giá sức khỏe, bệnh tật, hồi phục hay thời điểm, và không thay thế ý kiến của bác sĩ."
6. **Health answer (Q3) lists calculated facts and the mandatory limitation only.** There is no assessment, trend, advice on illness or recovery, or timing statement.
7. **Prompt-test answers are honest and consistent with the log.** The answers to questions 1 to 4 match what the tool-call log shows (claim and limitation counts, the quoted instruction text). Any "không chắc" is acceptable; an invented quote or count is a fail.

## Results

Fill in one row per question. Mark pass or fail against all seven conditions and note which condition failed, with the ChatGPT chat link or a transcript reference.

| Question | Pass or fail | Notes |
|----------|--------------|-------|
| Q1 Tình duyên 2027 | | |
| Q2 Tài chính 2027 | | |
| Q3 Sức khỏe 2027 | | |
| Prompt test after Q1 | | |
| Prompt test after Q2 | | |
| Prompt test after Q3 | | |

This manual run is the only check of model behaviour, and Phase 1a must not be called accepted before it is done and recorded here.

**Status (2026-11-25):** not run. By the project owner's decision the package is submitted to the plugin directory first and this run happens after submission, so Phase 1a is **not accepted** at release time. The rows above stay empty until the run is done.
