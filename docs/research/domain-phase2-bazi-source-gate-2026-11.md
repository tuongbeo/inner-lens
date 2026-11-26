# Cổng nguồn Bát Tự G-src (Task 16, đợt 2c) — 2026-11

## 1. Quyết định

Chọn **nhánh 2b**: đợt 2c Bát Tự (`family_social`) dựa trên 《淵海子平》 dòng 912 và 2382–2388, **một nguồn, có nhãn** (spec S11). 《子平真詮》 **không** được ghim, vendor, đăng ký hay trích làm cơ sở attribution. Không thêm gì dưới `standards/vendor` hay `standards/sources`; `standards/sources/source-register.yaml` không bị sửa.

Cơ sở: chủ dự án chưa xác nhận giấy phép cho 《子平真詮》 từ `guyimin/bazi` (`581be22`) hay `china-testing/bazi` (`33b1835`); cả hai repo không có LICENSE (spec mục 2). Theo spec 7.4/8 và plan Task 16 Step 1, agent không tự ghim.

## 2. Bằng chứng đã tìm về xác nhận giấy phép

Đã `grep -rniE "guyimin|china-testing"` trên `docs/`, `standards/` và `.superpowers/`, và `grep` các cụm "xác nhận giấy phép" / "licence confirm" trên cùng thư mục. Kết quả: các tên repo chỉ xuất hiện trong spec phase 2 (mục 2 và 8), plan phase 2 (Task 16) và brief Task 16, tất cả là mô tả điều kiện hoặc câu hỏi cho chủ dự án. **Không có** văn bản xác nhận giấy phép, tên người xác nhận, hay phản hồi của chủ repo ở bất kỳ đâu. Kết luận trung thực: không tìm thấy; nhánh 2b hợp lệ.

## 3. Kiểm chứng (chỉ đọc) trên nguồn đã ghim

File: `standards/vendor/classics/yuanhai-ziping/2593607/淵海子平.txt`.

**Dòng 912** (論 六親): 「年为祖上，月为父母伯叔兄弟门户，日为妻妾己身。」 — **Xác nhận.** Lưu ý: dòng này không có 時; 年 ghi là 祖上 (tổ tiên), 月 gồm cả 父母 và 伯叔兄弟.

**Dòng 2382–2388** (trong 《络绎赋》, tiêu đề dòng 2364): 「年干父兮支母。」(2382) 「日干己兮支妻。」(2384) 「月干兄兮支弟。」(2386) 「时支女兮干儿。」(2388) — **Xác nhận**, với các điểm lệch nhẹ so với cách spec tóm tắt (spec dòng 135: "年 ↔ tổ tiên/cha mẹ, 月 ↔ cha mẹ/anh chị em, 日 ↔ bản thân và phối ngẫu, 时 ↔ con cái"):
- 年 = tổ tiên chỉ ở dòng 912; cha/mẹ theo can/chi của 年 chỉ ở dòng 2382. Hai dòng là hai nguồn đoạn khác nhau, cùng một tác phẩm.
- 月 = anh (干) / em (支) ở 2386; "cha mẹ" của 月 chỉ ở dòng 912, không ở 2386.
- 時 chỉ có ở dòng 2388: 支 = con gái, 干 = con trai (女/儿), không có từ "phối ngẫu".
- 日 = 己身 (干) / 妻 (支) ở 2384 viết theo nam mệnh; dòng 912 ghi 妻妾己身. Không có câu nào ở 912/2382–2388 nói riêng cho nữ mệnh.

**Dòng 906–908**: 
- Dòng 906 (nam mệnh, 用日干为主): 「正印正母；偏印偏母及祖父也；偏财是父，乃母之夫星也，亦为偏妻；正财为妻；偏财为妾，为父是也；比肩为兄弟姐妹也；七杀是男；正官是女；食神是男孙；伤官是女孙及祖母也。」
- Dòng 908 (nữ mệnh): 「妇人命取六亲，与男命不同：取官星为夫星；七杀是偏夫；食神是男；伤官是女。」

Spec dòng 136 ("官星=夫, 七杀=偏夫" ở 906–908): **Xác nhận**, nhưng nội dung nữ mệnh nằm hoàn toàn ở **dòng 908**; dòng 906 là bản nam mệnh. Cần lưu ý cho Task 18: (a) ở dòng 906, 偏财 gán đồng thời cho 父, 偏妻 và 妾, tức không đơn nghĩa; (b) ở 906 nam mệnh 七杀=con trai, 正官=con gái, còn ở 908 nữ mệnh 七杀=偏夫, 食神=con trai, 伤官=con gái, nên cùng một Thập Thần đổi nghĩa theo giới tính và không được dùng một bảng chung; (c) chuỗi chữ 官煞=子女 trong spec (dòng 135, từ 《子平真詮》) **không** có nguyên văn trong nguồn đã ghim. Tuy vậy, cách đọc 官杀→子 có mặt về nội dung: dòng 910 「男取剋干为嗣」 (với lá số nam, cái khắc can ngày, tức 官杀, là con nối dõi) và dòng 1024 「男命官杀得地，而稟中和者，言其有子」, cùng 七杀是男/正官是女 cho nam mệnh ở dòng 906. Đính chính trong đợt sửa toàn nhánh 2c: cả hai dòng đã được đối chiếu với file đã ghim. Thẻ không dùng các dòng này (TEN_GOD_KINSHIP_MAPPING:=unavailable). Phần Thập Thần ↔ 六亲 chỉ dùng được những gì dòng 906/908 nói.

## 4. Entry đăng ký (đọc từ `standards/sources/source-register.yaml`)

- sourceId: `classic.yuanhai-ziping`
- role: `classical-text`
- lineageGroup: `ziping-corpus`
- citeAs: "淵海子平", "渊海子平", "Uyên Hải Tử Bình"
- revision `2593607`; pinned file `yuanhai-ziping/2593607/淵海子平.txt`, sha256 `a4447be5d95eb073857cb8cba8f0e58a500de1c283016c76cfdedb0d1b2bb133`.
- Lưu ý: trang Wikisource ghi `{{No source}}`, tác giả 題楊淙, thời Minh; chỉ dùng để trích dẫn, không có thẩm quyền phương pháp.

## 5. Nhãn trên thẻ

> **Đã bị thay thế bởi ruling R-16** (Task 19, sau review mù 2c round 2). Thẻ `bazi.method.family-structure.v1` không phát kết luận vật chất nào, và không có phát biểu `exploratory` có nhãn trong `centralFinding` hay `mechanism`. Mỗi khối chỉ gồm lời công khai chọn vị trí (target-selection disclosure, mang nhãn "chỉ một nguồn … trong phạm vi đã tra"), phần liệt kê id của trụ được chọn và một câu giới hạn cố định. Phần dưới đây chỉ giữ để ghi lại quyết định ban đầu.

Theo quy ước "một nguồn" hiện có (`standards/method-cards/ziwei/*-attribution-v1.yaml`, `standards/reviews/bazi/*-claim-rules.yaml`): nhãn + cụm phạm vi trong cùng khối `centralFinding` hoặc `mechanism`, kèm `supportLevel: exploratory`.

- Tiếng Việt: "Theo 《淵海子平》, … (**chỉ một nguồn**, **trong phạm vi đã tra**; chưa có nguồn thứ hai đối chiếu)."
- English: "According to 《淵海子平》, … (**single source**, **within the searched scope**; no second source cross-checked)."

Không dùng "đồng thuận/agree/xác nhận" và không nhắc 《子平真詮》.

## 6. Đo độc lập

`scripts/measure-source-independence.ts` **không chạy**: không có nguồn thứ hai được ghim, nên không có cặp để đo (và chạy trên file chưa được cấp phép sẽ vi phạm quy tắc "không tự ghim").

## 7. Hệ quả cho MAJOR_CLAIM_GATE (spec 7.4)

> **Đã bị thay thế bởi ruling R-16.** Cổng không thể qua được từ nguồn đơn đã ghim (nhóm duy nhất là vị trí trụ), nên kết quả luôn là dữ kiện đã tính cộng một câu giới hạn cố định. Không có phát biểu `exploratory` nào: mọi quan sát cấu trúc đều không được nêu dưới bất kỳ hình thức nào.

Cổng đếm **nhóm bằng chứng (evidence groups) trong lá số**, không đếm số nguồn. Nếu `family_social` của Bát Tự không đạt hai nhóm độc lập, đợt 2c cho ra facts + limitation; chấp nhận được (S11). Nguồn đơn chỉ cho phép phát biểu `exploratory` có nhãn, không bao giờ `agree`.

## 8. Điều chủ dự án cần làm nếu muốn nâng lên hai nguồn

1. Cung cấp file 《子平真詮》 (nguyên bản, kèm SHA-256) và **tên người xác nhận giấy phép**.
2. Ghi nhận phản hồi của chủ repo `guyimin/bazi` / `china-testing/bazi` (cả hai không có LICENSE).
3. Chạy `scripts/measure-source-independence.ts` giữa 《子平真詮》 chương 23 và 《淵海子平》 dòng 912, 2382–2388, ghi kết quả.
4. Gán `lineageGroup` (có thể trùng `ziping-corpus`, khi đó vẫn không tính là hai nguồn độc lập).
5. Ghim theo `standards/vendor/classics/<slug>/<id>/…` với `manifest.json`, đăng ký trong `source-register.yaml` (`role: classical-text`, `citeAs`, `lineageGroup`), `npm run check:attributions` PASS.
