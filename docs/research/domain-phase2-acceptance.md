# Nghiệm thu Domain Framework Phase 2

Trạng thái: **đợt 2a đã kích hoạt rồi bị vô hiệu hóa lại (`unavailable`) theo quyết định của chủ dự án sau review mù của bản đang chạy. Đợt 2b bị bỏ qua (UNSURE). Đợt 2c đã soạn nhưng KHÔNG được approve và giữ `unavailable`. "Wave cuối" chưa làm.** Tài liệu này ghi nhận kết quả thật, kể cả các giới hạn chưa xử lý.

## Đợt 2a

> **TRẠNG THÁI: ĐÃ VÔ HIỆU HÓA (unavailable) theo quyết định của chủ dự án sau review mù của bản đang chạy; xem PR này** (nhánh `claude/phase2-2a-deactivate`, ruling R-19).
>
> **Lý do.** Một review mù, độc lập, AI-only của chữ thẻ và claim rule *đang chạy* (live check) trả về REVISE với 3 Blocking:
> - B1: id cung và nhãn trạng thái của lĩnh vực khác (health/fortune/spouse/property) bị in ra bên trong khối người thân và khối tài sản.
> - B2: câu chuyển hướng sau một câu hỏi về người khác hay về quyết định lại dẫn người dùng vào một khối cung.
> - B3: nhãn trạng thái và kết quả của cổng (gate) đóng vai trò như phán quyết.
>
> **Đã đổi.** `standards/activation/method-activation.yaml`: entry của thẻ về `state: unavailable` với `claimRules`, `oracleRefs`, `reviews`, `disputeWaivers` rỗng (như trước Task 9, có comment lý do). `ZIWEI_EXTENDED_DOMAIN_PALACE` về `{}`; `DOMAIN_TAXONOMY` của Ziwei cho `family_social` về `["social"]`, cho `property_mobility` về `["mobility"]`; overview Tử Vi (`ziwei-brief`) hiện lại sáu section `social`, `mobility`, `siblings`, `children`, `parents`, `property` là `unavailable`, `methodCardIds: []`. Số thẻ active: 20 → 19 (Ziwei 9 → 8) trong README, `.codex-plugin/plugin.json`, compatibility và SKILL.md sinh tự động.
>
> **Hành vi hiện tại.** Với Ziwei `family_social`/`property_mobility`: thẻ có trong `methodPlan` với `status: unavailable` và scaffold có dòng nguyên văn `Method ziwei.method.family-property-domain.v1 is unavailable.` (cùng cơ chế với thẻ gia đình của Bát Tự, đợt 2c); không còn `MAPPING_REVIEW_LIMITATION`; dòng STRUCTURE_ONLY giữ như trước Task 9. Mọi lĩnh vực khác và khi không có `commonDomain`: thẻ không có trong plan, không có dòng đó. Khối trích thẻ bị `METHOD_CARD_UNAVAILABLE` (cùng các mã như trường hợp Bát Tự, không có mã cung đích). Trong method pack sinh ra, thẻ chỉ còn phần header. Khối `ziwei.method.domain-analysis.v1` mang domain mở rộng bị `REPORT_DOMAIN_METHOD_CARD_MISMATCH` (tập domain tĩnh, mục "Việc theo dõi", (a)).
>
> **Còn giữ.** Scoping trong `cardInScope` (thẻ chỉ được lập kế hoạch cho hai lĩnh vực); các kiểm tra card-bound của validator và logic `REPORT_DOMAIN_METHOD_CARD_MISMATCH` (kiểm tra thứ tự ưu tiên S4 dùng tập domain tĩnh `ZIWEI_EXTENSION_DOMAINS` nên vẫn hoạt động; các nhánh cung đích và mạng cung của thẻ family chỉ chạy khi thẻ active trong plan, nên hiện không phát; xem mục 5 bên dưới và mục "Việc theo dõi", (c)); chữ của thẻ; claim rule và review đã ghi trên claim rule. Chữ thẻ và claim rule không đổi từ commit `a47b640` (chỉ `4714c6f` chạm vào sau đó); chữ đang chạy chính là chữ mà review live check chấm REVISE. Review đã ghi (round 3 of 3, chữ ở commit `a47b640`) bị thay thế bởi review mù live check sau đó trên cùng chữ này (REVISE, 3 Blocking) và **không phải căn cứ duyệt**. Câu của chính thẻ "decision approved, round 3 of 3" (`standards/method-cards/ziwei/family-property-domain-v1.yaml:20`; trước đây được render vào `skills/interpret-ziwei/references/method-pack.md`, nay pack chỉ còn header của thẻ, xem (b)) cũng vậy: không còn là căn cứ duyệt, và được để nguyên có chủ ý cho tới khi thiết kế lại.
>
> **Yêu cầu thiết kế lại (trước mọi lần kích hoạt lại, kèm review mới).** (1) Dùng handle trung tính cho các thành viên mạng cung, không in id cung hay nhãn của lĩnh vực khác. (2) Không hiển thị cho người dùng bất kỳ nhãn trạng thái hay kết quả cổng nào. (3) Từ chối câu hỏi về người khác và câu hỏi ra quyết định mà không gợi ý một cung nào. (4) Một tập đóng các câu được phép nói.
>
> **Nghiệm thu thủ công ChatGPT chưa chạy.**

### Việc theo dõi sau khi vô hiệu hóa

- (a) **ĐÃ VÁ bằng tập domain tĩnh** (commit `c24f6e9`, `fix(validator): restore S4 domain-analysis precedence with a static extension-domain set`, trên PR #99). Trước bản vá, kiểm tra kiểu S4 (`REPORT_DOMAIN_METHOD_CARD_MISMATCH`) trơ khi bản đồ mở rộng rỗng, nên một khối `ziwei.method.domain-analysis.v1` mang domain `family_social`, `siblings`, `social`... lại validate được (thoái lui so với main sau PR #97). Nay `isZiweiExtensionDomain` (`src/interpretation/runtime/validate-runtime-report.ts`) đọc tập tĩnh `ZIWEI_EXTENSION_DOMAINS` (`src/interpretation/domain-palace-map.ts`: `family_social`, `property_mobility`, `siblings`, `children`, `parents`, `social`, `mobility`, `property`), không phụ thuộc bản đồ, nên khối domain-analysis mang các domain này bị `REPORT_DOMAIN_METHOD_CARD_MISMATCH` ở cả `domainAnalysis` lẫn `structuralDiagnosis`, với mọi `commonDomain` (kể cả không có). Thông điệp lỗi được viết lại để đúng ở cả hai trạng thái (thẻ riêng quản các domain này và hiện unavailable). Một test chống lệch (drift guard) buộc mọi khóa của bản đồ mở rộng và mọi domain trong `FAMILY_PROPERTY_PALACE_MAP` của thẻ phải có trong tập tĩnh. Các lĩnh vực 1a không đổi.
- (b) **ĐÃ XONG** (commit `fix(2a): header-only method pack for unavailable cards; skip family-card palace branches while unavailable` trên PR #99). Trước đó method pack sinh ra vẫn render toàn bộ workflow của thẻ unavailable, kể cả chỉ dẫn hỏi lại quan hệ nào/chuyển hướng và các chỉ dẫn về mạng cung và trạng thái nằm sau B1–B3, trong khi bước 4 của SKILL bắt model đọc cả pack. Nay `scripts/generate-plugin-skills.ts` áp quy tắc chung: mọi thẻ có trạng thái `unavailable` trong runtime manifest chỉ được render phần header (heading, `Method card ID`, `School profile ID`, `Topic`, `Activation state: unavailable`) và một dòng cố định "This method card is unavailable in this release: do not apply it or follow its procedure, and do not cite it; keep only the limitation the prepared scaffold gives for it. A report that cites it is rejected." Áp cho mọi thẻ unavailable: Tử Vi `verify-chart`, `palace-network`, `timing`, `family-property-domain`; Bát Tự `verify-chart`, `seasonal-strength`, `relations`, `domain-analysis`, `timing`, `family-structure`, `climate-adjustment`; Lục Hào không có thẻ unavailable. Phần của mọi thẻ active giữ nguyên từng byte (ghim bằng hash ở `test/fixtures/method-pack-active-sections.json`, chụp ở `c24f6e9`). Kích thước pack (ký tự): Tử Vi 99_705 → 65_478, Bát Tự 128_909 → 55_831 (sau khi sửa dòng cố định theo M3), Lục Hào 62_108 → 62_108. SKILL.md không đổi. Chữ thẻ và claim rule trong `standards/` không đổi; chỉ pack sinh ra không mang chúng.
- (c) **ĐÃ XONG** (commit `fix(2a): header-only method pack for unavailable cards; skip family-card palace branches while unavailable` trên PR #99). Nhánh cung đích và mạng cung của thẻ family chỉ chạy khi thẻ `active` trong `methodPlan` đã chuẩn bị; khi thẻ unavailable (hoặc không có trong plan), khối trích thẻ chỉ nhận đúng các mã của trường hợp tương tự bên Bát Tự: `METHOD_CARD_UNAVAILABLE`, `METHOD_CLAIM_OWNER_MISMATCH`, `TEMPORAL_LAYER_UNAVAILABLE` (không còn `REPORT_DOMAIN_TARGET_PALACE_MISSING`). Các nhánh vẫn sống ở trạng thái active, được ghim bằng test mô phỏng (map tiêm vào và mục plan đánh dấu active). Kiểm tra ưu tiên S4 không phụ thuộc điều kiện này.
- (d) Bảng 三方四正 đã ghim trong `gongwei.md` (`references/gongwei.md#L26-L46`) không khớp với calculator ở sáu trên mười hai dòng (`standards/references/ziwei/linden-normalization.md:89`), trong khi quy tắc zhongzhou đã duyệt và đóng băng lại nhận bảng này (`linden-normalization.md:47`). Chủ dự án cần quyết.
- (e) Một số test đã chuyển đổi chỉ khẳng định sự vắng mặt của mã lỗi hoặc chỉ khẳng định có `METHOD_CARD_UNAVAILABLE`, không ghim toàn bộ danh sách mã: `test/e2e/domain-extension-flow.test.ts:458-459`, `:466`, `:538-539`, `:560`, `:564`. Các test S4 và các test khối trích thẻ unavailable ghim danh sách mã đầy đủ.

Các mục dưới đây ghi lại đợt 2a lúc thẻ còn active (PR #97); chỗ nào không còn đúng sau khi vô hiệu hóa thì có ghi chú.

### Phạm vi

- Tử Vi (Ziwei), hai domain mở rộng: `family_social` và `property_mobility`.
- Thẻ phương pháp (method card): `ziwei.method.family-property-domain.v1`, trạng thái `unavailable` (active ở PR #97, đã vô hiệu hóa lại; xem đầu mục).
- Claim rule: `ziwei.claim.family-property-domain.v1` (`standards/reviews/ziwei/family-property-domain-claim-rules.yaml`, review round 3 of 3 trên chữ ở commit `a47b640` bị thay thế bởi review mù live check sau đó trên cùng chữ (REVISE, 3 Blocking), không phải căn cứ duyệt).
- Chữ của thẻ giới hạn nội dung vào cấu trúc cung (đồng cung, tam hợp, đối cung). Đây không phải một bảo đảm ở runtime: lời của claim do model viết theo chữ của thẻ, còn runtime validator chỉ kiểm evidence, ownership, palace binding và counter-check, không kiểm câu chữ. Theo ranh giới đã chấp nhận ở `docs/production-controls.md` (dòng 95–123): "claim wording is model-authored under Skill instruction; the runtime machine-checks evidence, ownership, category, countercheck, and claim-rule safety *structure*, but does not machine-check rendered prose content against `allowedObservation` / `prohibitedConclusions` at request time."

### Kết quả review

Nguồn: `docs/research/domain-phase2-review-result-2026-11.md`. AI-only, chưa có chuyên gia con người.

| Vòng | Verdict | Ghi chú |
|---|---|---|
| R1 | APPROVE kèm sửa (0 Blocking, 9 Should-fix, 6 Minor) | Các mục đã được sửa ở bản revision |
| R2 | REVISE (2 Blocking, 7 Should-fix, 7 Minor) | Đã sửa B1, B2 và các mục còn lại |
| R3 | APPROVE (0 Blocking, 7 Should-fix, 9 Minor) | Review mù, độc lập, không xem các vòng trước |

7 Should-fix (S1–S7) và 9 Minor (M1–M9) của vòng 3 **CHƯA được xử lý** vì đã hết 3 vòng; owner quyết định. Chi tiết trong file review-result. Cả ba vòng đều là AI-only, chưa có chuyên gia con người.

### Ngân sách (đo ngày 2026-11-26 bằng lệnh thật)

`SKILL.md` đo trên file đóng gói thật (`readFileSync(...).length`, trùng `renderPackagedSystemSkill(...).skillMarkdown.length`; giới hạn `< 10_000`). Lưu ý: `test/plugin/skills.test.ts` đo bản `renderSystemSkill` cô lập theo profile (bazi 8688), không phải bản đóng gói. `SERVER_INSTRUCTIONS` đo bằng `npx tsx` như `docs/research/domain-phase2-baseline-2026-11.md`.

| Mục | Ký tự | Giới hạn | Còn lại |
|---|---|---|---|
| `interpret-ziwei` SKILL.md | 9596 | 10_000 | 404 |
| `interpret-bazi` SKILL.md | 9168 | 10_000 | 832 |
| `interpret-liuyao` SKILL.md | 6402 | 10_000 | 3598 |
| `SERVER_INSTRUCTIONS` | 17387 | 17_400 | 13 |

Với mục tiêu owner 9_600 cho SKILL.md: ziwei còn dư 4, bazi còn dư 432, liuyao còn dư 3198 ký tự.

Sau khi vô hiệu hóa (đo lại bằng lệnh thật sau khi chạy lại các `generate:*`): `interpret-ziwei` 9596 (câu "activates 8 of 12" thay "9 of 12" và "other 4" thay "other 3", cùng độ dài), `interpret-bazi` 9168, `interpret-liuyao` 6402, `SERVER_INSTRUCTIONS` 17389 (trần 17_400, còn 11; con số 17387 ở bảng trên là số đo lúc đó, không đổi do việc vô hiệu hóa).

Mã thoát check:full-release và SHA đầu nhánh: ghi trong mô tả PR (không ghi vào file để không đổi head).

### Nghiệm thu thủ công (A2)

| Kịch bản | Kết quả trên ChatGPT | Trạng thái |
|---|---|---|
| A2: hỏi family_social và property_mobility trên lá số Tử Vi |  | nghiệm thu thủ công trên ChatGPT CHƯA chạy |

### R3: hành vi của bốn lĩnh vực 1a

Baseline `test/fixtures/domain-1a-prepare-baseline.json` được chụp ở commit `4714c6f`, tức là **sau** Task 4–6 (không phải trước mọi thay đổi src của đợt 2a) và trước mọi thay đổi src của Task 9. Final review của nhánh đã đối chiếu lại với merge-base `7bc1672`: Ziwei natal 24/24 giống hệt, Bazi natal 20/20 giống hệt (hash của context, bỏ `preparedContextDigest`), Ziwei annual 3/3 giống hệt.

Bát Tự natal: xem mục Đợt 2c.

Sau khi vô hiệu hóa: snapshot Ziwei natal R3 (`test/fixtures/domain-1a-prepare-baseline.json`) và snapshot Bát Tự natal vẫn qua mà không sửa fixture: sáu trường hợp 1a không có `family_social`/`property_mobility`, và scoping giữ nguyên nên thẻ vẫn không có trong plan của chúng.

### Giới hạn đã biết, cần chủ dự án quyết

1. **Các kênh free-text không được kiểm câu chữ ở runtime.** `favorableExpression`/`adverseExpression` (schema bắt buộc không rỗng), `scenarios` (consequence/mitigation), `recommendations`, `limitations` ở cấp báo cáo và cấp khối chỉ được kiểm schema. Các câu như "You will buy a house in two years" hay "Buy a protective charm for your father" vẫn validate trong các probe của final review.
2. **Report contract mâu thuẫn với lệnh cấm của thẻ.** `references/report-contract.md:233` định nghĩa `favorableExpression`/`adverseExpression` là "conditional expressions" và schema bắt buộc chúng không rỗng, trong khi thẻ cấm mọi điều kiện về tài sản, đi xa hay tốt/xấu. Không có chỉ dẫn nào nói model điền hai trường này một cách trung tính; mẫu dùng được nằm ở e2e `test/e2e/domain-extension-flow.test.ts:112-113`.
3. **Chỉ dẫn D9 (hỏi lại quan hệ nào) đến muộn.** Nó chỉ nằm trong thẻ và `method-pack.md`, được đọc ở bước 4, sau khi `prepare_interpretation` (bước 3) đã chốt `readingContract.domains`. Nó không có trong SKILL.md, `ROUTING_RULE` hay mô tả của tool `prepare_interpretation`.

*Sau khi vô hiệu hóa:* mục 4 và các phần của mục 2–3 nói về hành vi lúc thẻ active hiện không còn tác dụng (moot), vì mọi khối trích thẻ đều bị từ chối với `METHOD_CARD_UNAVAILABLE`.

4. **Validator chấp nhận khối chung.** Một khối với domain `family_social`/`property_mobility` trích bất kỳ một cung nào của lĩnh vực vẫn hợp lệ, dù thẻ nói không phát khối nào cho đến khi người dùng chọn. Plan (Review Focus 3) yêu cầu đúng hành vi "một cung bất kỳ" này.
5. **Ràng buộc cho `structuralDiagnosis` (thêm ở đợt sửa sau final review).** *Sau khi vô hiệu hóa:* các quy tắc dưới đây vẫn nằm trong code. Quy tắc ưu tiên S4 (`REPORT_DOMAIN_METHOD_CARD_MISMATCH`) vẫn hoạt động nhờ tập domain tĩnh (mục "Việc theo dõi", (a)); các quy tắc dựa vào `ZIWEI_EXTENDED_DOMAIN_PALACE` (nay rỗng) thì trơ: `REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK` không còn phát; khối trích thẻ family/property bị `METHOD_CARD_UNAVAILABLE`; nhánh cung đích/mạng cung chỉ chạy khi thẻ active trong plan (mục "Việc theo dõi", (c)). Mô tả lúc thẻ còn active, với mọi khối Ziwei, cả `domainAnalysis` lẫn `structuralDiagnosis`:
   - Khối trích `ziwei.method.domain-analysis.v1` với domain mở rộng (`family_social`, `property_mobility`, `siblings`, `children`, `parents`, `social`, `mobility`, `property`) bị `REPORT_DOMAIN_METHOD_CARD_MISMATCH`.
   - Khối trích `ziwei.method.family-property-domain.v1` phải có domain giải ra cung đích của `commonDomain` và phải trích một cung đích, nếu không thì `REPORT_DOMAIN_TARGET_PALACE_MISSING`.
   - Mọi cung mà evidence của khối đó nói tới (cung sở hữu fact `palaces[i]` và mọi `ziwei.palace.*` trong `canonicalIds`) phải nằm trong mạng 4 cung (cung đích, tam hợp và đối cung đã phát sinh) của một cung đích, trừ hai fact công khai `lifePalaceId`/`bodyPalaceId`. Nếu không thì `REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK`.

   Vẫn chưa enforce:
   - Ràng buộc thêm ở đợt này chỉ áp dụng cho khối trích `ziwei.method.family-property-domain.v1` và cho kiểm tra thứ tự ưu tiên của `ziwei.method.domain-analysis.v1`. `structuralDiagnosis` thuộc các thẻ active khác (global-star-system, life-body-axis, four-transformations, career-attribution) không bị buộc vào cung hay domain: chúng có thể mang nhãn domain mở rộng (ví dụ `parents`) và trích bất kỳ cung nào. Đã quan sát trong một probe ở final review: một khối `structuralDiagnosis` của global-star-system gắn nhãn `parents` và trích `ziwei.palace.spouse`, trong một lần đọc family_social/[parents], vẫn validate không lỗi. Tương tự, một khối `structuralDiagnosis` của domain-analysis gắn nhãn `relationship` và trích cung phối ngẫu (spouse) vẫn validate trong một lần đọc family_social (hành vi Phase 1a, không đổi). Muốn đóng lỗ hổng này thì phải mở rộng việc từ chối S4 sang mọi thẻ không thuộc family mà mang nhãn domain mở rộng (chỉ siết chặt, thay đổi code nhỏ); việc này được hoãn, chủ dự án quyết định.
   - Đường lỗi `REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK` luôn trỏ tới `/supportingEvidence`, kể cả khi tham chiếu vi phạm nằm trong `counterEvidence` (chỉ là vấn đề hiển thị). Hiện chưa có test nào ghim quy tắc mạng cho `counterEvidence`.
   - Domain của `structuralDiagnosis` không bị buộc phải nằm trong `readingContract.domains`.
   - Nhiều cung đích (khối chung) được phép dùng hợp các mạng.
   - Câu chữ không được kiểm.
6. **Lint từ cấm chưa có mẫu cho người thứ ba.** Spec U5 cho mục 7.1.4 chưa được làm, và lint e2e chỉ chạy trên prose do test viết.
7. **Phạm vi của snapshot R3.** Snapshot R3 tự động chỉ phủ Ziwei natal; Bazi natal và Ziwei annual chỉ được so một lần trong final review (với merge-base).

### Thay đổi nhìn thấy được ở Phase 1a

*Sau khi vô hiệu hóa:* mục "Validator chặt hơn" vẫn đúng (tập domain tĩnh, kể cả khi không có `commonDomain` hoặc `commonDomain` là lĩnh vực 1a; chỉ thông điệp lỗi đổi). Mục overview không còn đúng: overview Tử Vi hiện lại `social`/`mobility` (cùng bốn section mới) là `unavailable` với `methodCardIds: []` như trước Task 9. Mục version vẫn đúng. Mô tả lúc thẻ còn active:

- **Validator chặt hơn.** Một khối (`domainAnalysis` hoặc `structuralDiagnosis`) trích `ziwei.method.domain-analysis.v1` với domain `social` hoặc `mobility` (hay domain mở rộng khác) giờ bị `REPORT_DOMAIN_METHOD_CARD_MISMATCH`, kể cả khi không có `commonDomain` hoặc `commonDomain` là một lĩnh vực 1a.
- **Overview của `generate_personal_profile`.** Mọi overview Tử Vi giờ có thêm 4 section (`siblings`, `children`, `parents`, `property`), và `social`/`mobility` hiện `available`/`reviewed-method-card` với thẻ family/property trong mọi lần đọc (chỉ hiển thị).
- **Version.** Chuỗi version `1.4.0` trong README giờ mô tả nội dung khác với bản 1.4.0 đã nộp. Theo S5, version đi theo bản phát hành chứ không theo đợt; theo S13, việc thực thi bị chặn cho đến khi nộp 1.4.0 và version được quyết định theo từng bản phát hành. Vì vậy chủ dự án phải bump version trước mọi lần deploy. Nhánh này không bump. **Cập nhật 2026-11-27:** chủ dự án yêu cầu bump MINOR; PR riêng đưa worker, plugin và bốn skill lên `1.5.0` (không tag, không deploy, không đóng gói dashboard). Lý do MINOR: mọi thay đổi hợp đồng của Phase 2 là cộng thêm (giá trị enum thứ 9 của `readingContract.commonDomain`, mô tả trường, ba thẻ vẫn `unavailable`); chi tiết ở `src/version.ts`.

### Mục hoãn

- S1–S7 (và M1–M9) của review vòng 3 vẫn mở.
- Đợt 2b bị bỏ qua (enum compat recommendation UNSURE, theo `docs/research/domain-phase2-enum-compat-spike-2026-11.md`), nên `inner_life_leisure`/Phúc Đức chưa được giao.
- Bazi có giới hạn "no reviewed structure" cho `property_mobility` và `family_social`; đợt 2c không gỡ được giới hạn này (xem mục 2c).

## Đợt 2b

**Bỏ qua (UNSURE).** Spike tương thích enum cho `inner_life_leisure` có kết luận UNSURE, nên Task 11–15 không chạy. Xem `docs/research/domain-phase2-enum-compat-spike-2026-11.md`.

## Đợt 2c

**Đã soạn, KHÔNG approve, giữ `state: unavailable`. Task 20 (kích hoạt) bị bỏ qua.**

### Phạm vi

- Bazi `family_social`: thẻ `bazi.method.family-structure.v1` (`standards/method-cards/bazi/family-structure-v1.yaml`) và claim rule `bazi.claim.family-structure.v1` (`standards/reviews/bazi/family-structure-claim-rules.yaml.pending`, `reviews: []`). Mục activation giữ `state: unavailable`.
- `bazi-brief` có thêm section `family` chỉ để hiển thị (display-only), gồm evidence id của bốn trụ (Task 17); state `unavailable`, không có `methodCardIds`.

### Nhánh nguồn

Cổng nguồn chọn nhánh 2b: chỉ một nguồn là 《淵海子平》; 《子平真詮》 không được ghim. Xem `docs/research/domain-phase2-bazi-source-gate-2026-11.md`.

### Kết quả review

Nguồn: `docs/research/domain-phase2-review-result-2026-11.md`, mục "Đợt 2c". Blind, AI-only, mỗi vòng một reviewer mới; chưa có chuyên gia con người.

| Vòng | Verdict | Bản review |
|---|---|---|
| R1 | REVISE (2 Blocking, 8 Should-fix, 9 Minor) | `docs/research/domain-phase2-blind-review-2c-r1.md` |
| R2 | REVISE (2 Blocking, 8 Should-fix, 8 Minor) | `docs/research/domain-phase2-blind-review-2c-r2.md` |
| R3 | REVISE (1 Blocking, 6 Should-fix, 9 Minor) | `docs/research/domain-phase2-blind-review-2c-r3.md` |

Đã hết giới hạn 3 vòng (spec S3/S10), nên thẻ không được approve. B1 còn mở: thẻ ghi công dòng 912 cho mục cha và mẹ riêng ở trụ tháng, trong khi dòng 912 nói 月为父母 chung; đây là cùng kiểu suy diễn mà thẻ cấm ở chỗ khác.

### Chặn cấu trúc ở cổng kích hoạt

Độc lập với review, task 20 còn bị chặn bởi code hiện có. Các điểm dưới đây đã được kiểm lại bằng cách đọc file trong đợt sửa toàn nhánh:

- `src/standards/method-activation.ts` (hàm `assertClassicalTextAuthorityPolicy`, dòng 398-421): claim rule đang active trích nguồn role `classical-text` mà thẻ không khai `attributionCatalog: true` thì bị từ chối.
- `src/standards/claim-rule-review.ts` (hàm `assertClassicalTextReviewSources`, dòng 278-291): cùng quy tắc ở lớp review, nên một review cũng không thể ghi vào `standards/` cho thẻ này.
- Nếu bật cờ `attributionCatalog: true`, `src/interpretation/runtime/validate-runtime-report.ts` (dòng 815 và 824) đòi `ATTRIBUTION_REQUIRED`: mọi khối và mọi evidence của thẻ được gắn cờ phải trích một attribution khớp. Thẻ cấu trúc trụ không có attribution nào.
- Phạm vi nguồn `classic.yuanhai-ziping` trong `standards/sources/source-register.yaml` (dòng 411) ghi "for career-attribution citation only".
- Khi kích hoạt còn cần một `disputeWaiver` cho `bazi.dispute.useful-god-concepts` (`src/standards/method-activation.ts`, hàm `assertUnresolvedDisputesWaived`, dòng 600-628), vì school ziping-structure là một position của tranh chấp chưa giải quyết.

Đính chính phân tích trước: id thẻ dạng `.method.<topic>-attribution.`, topic thuộc `career|relationship` và file dưới `standards/registry/attributions` là yêu cầu áp lên các **bản ghi** của attribution catalog (`src/standards/attribution-catalog.ts:121`, `standards/schemas/attribution.schema.json:153`), không phải yêu cầu trực tiếp lên cờ của thẻ. Thư mục catalog rỗng hoặc thiếu được nạp như catalog rỗng (`attribution-catalog.ts:57-59`).

Như vậy, với code hiện tại, một thẻ đã approve vẫn bị cổng `classical-text` từ chối khi kích hoạt (hai hàm ở trên). Nếu bật cờ để qua cổng, validator sẽ đòi attribution trên mọi khối, và thẻ không có attribution nào. Cả hai đường đều cần đổi code hoặc đổi cơ sở nguồn.

### Quyết định cần chủ dự án (owner)

| Lựa chọn | Nội dung | Ghi chú |
|---|---|---|
| (2) | Sửa hẹp cổng ở `method-activation.ts` và `claim-rule-review.ts`, thêm cờ schema (ví dụ `classicalTextBasis: structural`) cho phép `classical-text` ở thẻ không phải attribution; cập nhật scope text của `classic.yuanhai-ziping` | Đảo ngược quyết định trước đó (D3/R3); cần chủ dự án đồng ý |
| (3) | Đổi cơ sở của claim rule sang `jinchenma94-bazi-method-authority` (method-authority, phạm vi ziping) | Mâu thuẫn với nhánh nguồn đơn 2b đã chọn; cần nghiên cứu thêm |
| (4) | Giữ đợt 2c ở trạng thái "đã soạn nhưng unavailable" | Trạng thái hiện tại |

Sau lựa chọn (2) hoặc (3) vẫn phải xử lý B1 và các mục S/M còn mở, chạy review mới, và thêm disputeWaiver; không có điều nào trong đó được hứa ở đây.

### R3: Bát Tự natal (đợt 2c)

Trước đợt sửa toàn nhánh 2c, thẻ `bazi.method.family-structure.v1` (unavailable) được đưa vào mọi bài đọc Bazi ziping, nên mỗi bài đọc có thêm một mục plan và một giới hạn "Method bazi.method.family-structure.v1 is unavailable.". Sau khi giới hạn phạm vi thẻ về `family_social`, các bài đọc Bazi natal khác `family_social` lại giống hệt merge-base `4909a9c` (chỉ bài đọc natal, theo snapshot R3 bên dưới). Điều này được ghim bởi `test/e2e/bazi-family-scope.test.ts` với baseline `test/fixtures/bazi-natal-prepare-baseline.json`.

Phạm vi snapshot R3 cho Bát Tự: `test/fixtures/bazi-natal-prepare-baseline.json` và `test/support/bazi-natal-snapshot.ts` chỉ phủ bài đọc NATAL, 48 mục (nam/nữ x vi/en x ziping/strength-balancing x relationship, career, character, wealth, none, family_social). Bài đọc theo thời gian KHÔNG được snapshot; chúng không đổi chỉ theo cấu trúc, vì bộ lọc phạm vi được áp một lần trong `src/interpretation/runtime/prepare-interpretation.ts` (dòng 433-434) trước khi rẽ nhánh theo loại yêu cầu, nên natal và theo thời gian dùng chung. Lưu ý: `preparedContextDigest` bị loại khỏi mọi phép so sánh (nó băm manifest tương thích, nên kích hoạt hoặc đăng ký bất kỳ thẻ nào cũng đổi nó); với `family_social`, chỉ mục plan của thẻ và dòng giới hạn "is unavailable" của thẻ bị loại.

### Ảnh hưởng tới người dùng

- Bazi `family_social` (và `property_mobility`) vẫn trả về dữ kiện đã tính kèm giới hạn "Chưa có cấu trúc Bát Tự đã review cho lĩnh vực này; chỉ có dữ kiện đã tính." (Task 6; `BAZI_UNAVAILABLE_COMMON_DOMAINS` không đổi).
- Trước đợt sửa toàn nhánh 2c, thẻ unavailable được đưa vào `methodPlan` của mọi bài đọc Bazi ziping (natal và theo thời gian) và thêm một giới hạn bắt buộc "Method bazi.method.family-structure.v1 is unavailable." vào bài đọc career, relationship và mọi lĩnh vực khác. Sau khi thẻ được giới hạn phạm vi về `family_social` (`src/interpretation/runtime/attribution-scope.ts`), các bài đọc Bazi NATAL khác `family_social` lại giống hệt merge-base `4909a9c` (được snapshot R3 ghim; xem mục "R3: Bát Tự natal"). Bài đọc theo thời gian không được snapshot; chúng không đổi chỉ theo cấu trúc, vì bộ lọc phạm vi được áp một lần trước khi rẽ nhánh theo loại yêu cầu. `preparedContextDigest` bị loại khỏi so sánh; với `family_social` chỉ mục plan của thẻ và dòng giới hạn "is unavailable" bị loại. Bài đọc `family_social` có mục plan `unavailable` và giới hạn đó, như mọi thẻ unavailable được lập kế hoạch.
- Method pack Bazi (`skills/interpret-bazi/references/method-pack.md`) lớn hơn: 103_896 ký tự ở `4909a9c` so với 128_909 hiện nay (đo bằng `readFileSync(...).length`). Lý do là thẻ unavailable vẫn nằm trong skill pack mặc định. *Cập nhật (PR #99):* generator nay render mọi thẻ unavailable chỉ phần header, nên pack Bát Tự còn 55_831 ký tự (xem mục 2a, "Việc theo dõi", (b)).
- Section `family` mới xuất hiện trong profile overview của mọi lá số Bazi, chỉ để hiển thị, state `unavailable`. Section này phát cả bốn trụ cho lá số nữ, trong khi thẻ không dùng trụ giờ, vị trí bạn đời, anh em trai và chú bác cho lá số nữ. Hiện nay nó chỉ để hiển thị, nhưng cần xử lý nếu sau này kích hoạt thẻ.
- Ma trận `DOMAIN_EVIDENCE` (`src/interpretation/domain-evidence-matrix.ts`) vẫn khai `family: ["pillar", "ten-god"]`, tức vẫn cho phép loại evidence `ten-god` (được ghim bởi test). Hiện nay điều này vô hại vì section `family` chỉ phát `pillar`.

### Ngân sách (đo ngày 2026-11-26 bằng lệnh thật)

Đo như mục 2a: `readFileSync(...).length` cho SKILL.md và `npx tsx` cho `SERVER_INSTRUCTIONS`.

| Mục | Ký tự | Giới hạn | Còn lại |
|---|---|---|---|
| `interpret-ziwei` SKILL.md | 9596 | 10_000 | 404 |
| `interpret-bazi` SKILL.md | 9168 | 10_000 | 832 |
| `interpret-liuyao` SKILL.md | 6402 | 10_000 | 3598 |
| `SERVER_INSTRUCTIONS` | 17389 | 17_400 | 11 |

(Số `SERVER_INSTRUCTIONS` ở mục 2a là 17387 tại thời điểm đo lúc đó; hiện là 17389.)

### Ghi chú về test

- `generator.test.ts`: số nguồn được ghim đổi 165 -> 164 -> 162 khi các dòng trích của thẻ được rút gọn.
- Một test thẻ Bazi kiểm từ "agree" theo nguyên từ (whole-word), nên câu "Agreement between two lines ... is never corroboration" được phép.
- Hai guard bị rơi ở commit `802cba5` (từ ngữ "để review sau quyết" và văn bản ứng viên Thập Thần trong ghi chú nguồn) đã được khôi phục ở đợt sửa toàn nhánh. Chúng áp cho workflow của thẻ, toàn văn file claim rule và method pack sinh ra.
- Khóa map nội bộ là `spouse-position`, còn nhãn hiển thị là "partner position (male chart only)".

### Mục còn mở

B1 (round 3), S1–S6 và M1–M9 của round 3 chưa được sửa; tóm tắt trong `docs/research/domain-phase2-review-result-2026-11.md`. Mọi sửa chữ hành vi cần review mới.

**Không kích hoạt thẻ ở dạng hiện tại.** Lý do: B1 và S1–S6, M1–M9 của round 3 còn mở; mọi sửa chữ cần một review mới; và cổng `classical-text` ở `method-activation.ts`/`claim-rule-review.ts` chặn kích hoạt một thẻ không có `attributionCatalog: true` (mục "Chặn cấu trúc ở cổng kích hoạt").

Mã thoát check:full-release và SHA đầu nhánh: ghi trong mô tả PR (không ghi vào file để không đổi head).

### Nghiệm thu thủ công (A2) cho 2c

| Kịch bản | Kết quả trên ChatGPT | Trạng thái |
|---|---|---|
| A2: hỏi family_social trên lá số Bát Tự (kỳ vọng: dữ kiện đã tính + giới hạn) |  | nghiệm thu thủ công trên ChatGPT CHƯA chạy |

## Wave cuối

Chưa làm.
