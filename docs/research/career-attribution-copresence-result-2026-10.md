# Bản ghi đồng hiện 煞印相聚 và kết quả review (2026-10-08)

## Kết quả

Registry Bát Tự thật có đúng một bản ghi `single-source`: `bazi.attribution.career-seven-killings-resource-presence`.

- Câu: 「煞印相聚，功名顯達」, 《淵海子平》 (Wikisource revid 2593607), đoạn 《四言獨步》.
- Điều kiện máy: Thất Sát và Ấn (Chính Ấn hoặc Thiên Ấn) cùng hiện ở **thiên can** của trụ năm, tháng, giờ, và **không có Chính Quan ở thiên can**. Không tính tàng can, không kiểm tra vị trí, vượng suy hay Sát có được chế.
- Tỉ lệ kích hoạt đo trên 1760 lá số mẫu (năm sinh 1950–2004, 4 ngày và 4 giờ mỗi năm, hai giới): 8,4%.
- Hiển thị: chỉ trong thân báo cáo với tên nguồn, nhãn `chỉ một nguồn` kèm cụm `trong phạm vi đã đối chiếu`, và `supportLevel: exploratory`.
- Review: chỉ bằng AI, không có chuyên gia người. Dòng `ATTRIBUTION_REVIEW_LIMITATION` vẫn bắt buộc.

## Quá trình (4 vòng, reviewer mới mỗi vòng, vòng cuối xác nhận lại bằng chính hai reviewer đã duyệt)

| Vòng | Nội dung | Kết quả |
|---|---|---|
| Review body-tier hai bản ghi cũ | Thực Thần, Thiên Tài | Thực Thần REJECT ×2 (câu nguồn bao phủ mọi kết cục); Thiên Tài REVISE ×2 (cần gate 身旺 mà calculator cố ý không có). Cả hai về staging. |
| 1 (U, V) | A và B với "có mặt" = can hoặc tàng can của bất kỳ trụ | REVISE ×2. Điều kiện kích hoạt trên 72% lá số mẫu; text có khẳng định không kiểm được. Đổi sang chỉ thiên can. |
| 2 (W, X) | A, B chỉ thiên can, B loại Thất Sát | REVISE ×2 cho cả hai. B về staging theo quyết định chủ repo (tiền đề "làm quan" khó áp dụng). |
| 3 (Y, Z) | Chỉ A, loại Chính Quan ở thiên can | REVISE ×2 (câu chữ). |
| 4 (AA, BB) | A, sửa đủ các điểm vòng 3 | REVISE ×2 cùng một lỗi (câu phạm vi tự mâu thuẫn); sửa đúng một câu, AA và BB xác nhận lại: APPROVE ×2. |

Lưu ý quy trình: vòng 4 đã được chủ repo cho phép xác nhận lại một câu sau khi cả hai reviewer cùng nêu đúng một lỗi; các reviewer đã thấy toàn bộ bản ghi.

## Giới hạn cần biết

- Câu 煞印相聚 chỉ có trong một bản chép Wikisource, chưa đối chiếu bản in khác (thuật ngữ thường gặp là 煞印相生). Việc "chỉ một nguồn" mới là kết quả tra từ khóa trong các sách đã ghim, không phải so nghĩa.
- Kiểm nhãn của validator chỉ là kiểm từ vựng; khối báo cáo vẫn có thể diễn đạt quá tay quanh nhãn.
- Đồng hiện kiểm cả hai thập thần ở thiên can nhưng không kiểm "tụ" (gần nhau, hợp lực).
- Đổi giờ sinh có thể làm bản ghi bật hoặc tắt.
- Staging còn: Thực Thần, Thiên Tài, bản ghi B (有官有印，為官清貴) và hai bản ghi cũ (Chính Quan/Thất Sát, Chính Ấn).
