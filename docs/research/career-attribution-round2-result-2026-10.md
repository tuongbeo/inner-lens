# Kết quả triển khai A1 (vòng 2): pin 《淵海子平》, gộp lineage, review mù

Ngày: 2026-10-07. Theo lựa chọn của chủ repo: A1, gộp lineage (Q1), Thất Sát thử `agree` (Q2). Khảo sát: `docs/research/classics-survey-round2-2026-10.md`.

## Đã làm

- Pin 《淵海子平》 bằng `npm run pin:classic` (API không bị 429): `standards/vendor/classics/yuanhai-ziping/2593607/淵海子平.txt`, revid 2593607,
  SHA-256 `a4447be5d95eb073857cb8cba8f0e58a500de1c283016c76cfdedb0d1b2bb133`, **đúng bằng** giá trị đã đo ở khảo sát.
- Đăng ký `classic.yuanhai-ziping`; **gộp lineage**: `classic.sanming-tonghui` và `classic.yuanhai-ziping` cùng `lineageGroup: ziping-corpus`,
  `classic.ditiansui` giữ `ditiansui`. Gate `assertAttributionCatalog` không đổi: hai nguồn cùng nhóm không thể ghép cho `agree`.
- Thêm nguồn mới vào thẻ phương pháp, claim rule và activation của `bazi.method.career-attribution.v1`; cập nhật các test cứng; sinh lại
  `omds-catalog` và `method-pack.md`. Manifest runtime và compatibility không đổi.
- Soạn hai record (Chính Quan, Thất Sát) ghép `ditiansui` × `yuanhai-ziping` trong
  `docs/research/career-attribution-bazi-draft-round2-2026-10.yaml`. `assertAttributionCatalog` qua (quote verbatim, hai lineage khác nhau, lint văn phong);
  mọi đoạn Hán trong counterChecks đã kiểm verbatim.

## Kết quả blind review: không record nào đạt `agree`

Hai reviewer mới (không thấy ngữ cảnh), cùng kết luận `revise` cho cả hai record, và cùng nói nhãn `agree` sai, nhiều nhất là `partial`.

| Vấn đề | Chính Quan | Thất Sát |
|---|---|---|
| Điều kiện khác nhau bị gộp thành một khẳng định | 清 (A) so với 須得印綬 / 無傷官破印 / 身不弱 (B); 必貴 so với 發 và 貴命 | 神清氣勢特 (A) so với 有制 (B); A mô tả, B là điều kiện |
| Chủ đề khớp không có trong câu trích | 「lộ can」 và "Chính Quan" (câu chỉ nói 官星) | 「lộ can」; cả hai câu đòi Nhận cùng Sát, subject chỉ có Thất Sát |
| Quy đổi thuật ngữ của người soạn | 官星 → Chính Quan | 刃殺 → Dương Nhận + Thất Sát; 豸冠 chỉ có ở A |
| Độc lập | rủi ro cao: công thức nền "官清身旺" | rủi ro cao: mô-típ "刃殺 → 兵權" |

Điểm đáng chú ý nhất là **Thất Sát**: schema hiện chỉ cho subject `ten-god-exposed`, không mã hóa được điều kiện Dương Nhận, nên record sẽ khớp mọi lá số có Thất Sát lộ can,
kể cả khi không có Nhận. Đây là lỗi cấu trúc đã ghi từ vòng 1 và cả hai reviewer nêu lại; nó không sửa được bằng cách viết lại `attributionText`.
Reviewer cũng nhắc việc câu 《淵海子平》 lẫn giản thể và phồn thể là do bản chép Wikisource (đã ghi ở survey §3), không phải lỗi trích.

Tôi **không** đổi reviewer hay viết lại để xin duyệt lần nữa: hai vòng review của vòng 1 cũng kết thúc bằng `revise`, và lần này lý do chính (subject không mã hóa được Nhận;
điều kiện khác nhau) không phải lỗi câu chữ.

## Trạng thái

- Registry `standards/registry/attributions/` vẫn rỗng; không có `agree` nào. Hai record ở staging, nhãn `partial`, chưa duyệt.
- Giá trị còn lại của A1: có nguồn Tử Bình thứ hai đã ghim, lineage đã gộp đúng, và bằng chứng đo được rằng cặp `ditiansui` × `ziping-corpus` không cho `agree` ở hai subject này.

## Hướng tiếp theo (cần chủ repo chọn)

1. **Chính Quan:** viết lại thành claim hẹp "Quan tinh đi cùng thân không yếu thì hướng về quý" với nhãn `partial`; chỉ có ích nếu có chỗ hiển thị `partial` (hiện chỉ `agree` được hiển thị).
2. **Thất Sát:** chỉ làm được nếu mở rộng schema/matcher để subject mã hóa "Thất Sát lộ can + Dương Nhận" (thay đổi trong `src/`, ngoài phạm vi A1). Sau đó mới review lại.
3. **Giá trị `single-source` (Q5 của survey)** vẫn là lối duy nhất đưa nội dung career lên báo cáo trong ngắn hạn.
4. **《子平真詮》 (Q3)** nếu cho phép nguồn ngoài Wikisource.
