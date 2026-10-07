# Mở rộng subject (any-of Ấn, điều kiện Dương Nhận) và kết quả review (2026-10-07)

Theo quyết định của chủ repo: mở rộng subject để (1) Chính Ấn thành "Ấn thụ nói chung" và (2) Thất Sát đòi có Dương Nhận. Phần mã đã xong; **không bản ghi nào được thêm vào registry** vì blind review chưa đủ hai `approve`.

## Mã

- `ten-god-exposed` nhận `tenGodIds` (≥2, khớp bất kỳ) thay cho `tenGodId` (đúng một trong hai, schema ép `oneOf`), và `requires: [{ kind: yang-blade }]`.
- `yang-blade`: ít nhất một chi trong bốn trụ là chi 陽刃 của can ngày. Bảng ở `src/interpretation/runtime/yang-blade.ts` (甲→卯, 丙→午, 戊→午, 庚→酉, 壬→子; can âm không có), khóa vào đoạn 論陽刃 đã pin bằng `test/interpretation/yang-blade.test.ts`. Không sửa calculator: dùng `pillars[i].stemId/branchId` đã có trong evidence index. Match trích Thập Thần, can ngày và từng chi Nhận.
- Không mô hình hóa 日刃, 飛刃, trọng số vị trí (năm/tháng/ngày/giờ), hay Nhận theo chi tháng riêng; ghi trong `counterChecks`.
- Test mới: bảng và nguồn, matcher (any-of, đủ bốn trụ, nhiều chi Nhận, can âm, can bính cần 午), schema (hợp lệ và bảy trường hợp bị từ chối).

## Kết quả review (AI, reviewer mới mỗi vòng, chỉ thấy câu Hán và `attributionText`)

| Bản ghi | Nhãn thử | Kết quả |
|---|---|---|
| Thất Sát + Dương Nhận (`career-seven-killings-blade-stem`, `ditiansui` × `yuanhai-ziping`) | `agree` | K, L: **cả hai nói nhãn phải là `partial`** (điều kiện 神清氣勢特 so với 有制 khác loại; trigger không kiểm điều kiện nào; cụm 職掌…兵權 trùng ở cả hai làm yếu giả định độc lập). Theo thỏa thuận: ở staging, nhãn `partial`, không vào registry. |
| Ấn thụ nói chung (`career-resource-stem`, `sanming-tonghui`) | `single-source` | K, L: revise; M, N: revise (chủ ngữ dịch ngược chiều); O: approve, P: revise (câu ví dụ ngoài câu trích, nhận định về 《滴天髓》); Q: revise (Thiên Ấn chưa có chứng cứ từ tiêu đề mục, chú giải 皆, phạm vi đối chiếu), R: approve. **Chưa đủ hai approve không sửa**, ở lại staging. |

Vòng cuối chia đôi (một approve, một revise) và các reviewer đưa ra điểm mới ở mỗi vòng, nên tôi dừng; không đổi reviewer để lấy approve.

## Điểm đáng chú ý cho lần sau

- Điểm thực chất còn lại của Ấn thụ: có áp cho Thiên Ấn chỉ nhờ tiêu đề mục 論印綬 hay không. Mục này nêu cả 「甲日遇子月為正印亥月為偏印」, nhưng câu đó nằm ngoài câu trích; muốn dùng làm chứng cứ cần một trường nguồn thứ hai (schema hiện chỉ cho một mục nguồn với `single-source`). Cách khác: thu `tenGodIds` về Chính Ấn.
- Thất Sát: muốn `agree` phải đưa điều kiện chất lượng (有制/神清) vào trigger, mà cả hai chưa có canonical fact; hiện chỉ đạt `partial`, vốn chỉ hiện ở phần giới hạn.

## Quyết định của chủ repo (2026-10-07)

- Ấn thụ nói chung (`career-resource-stem`): **để ở staging**, không thu về Chính Ấn.
- Thất Sát + Dương Nhận (`career-seven-killings-blade-stem`): **để `partial`** ở staging; không thêm canonical fact cho điều kiện 有制/神清 trong đợt này.
