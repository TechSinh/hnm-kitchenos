# Kế hoạch nhập định mức từ Excel vào KitchenOS (Bước 1)

Ngày 2026-12-16. Chỉ là thiết kế. Chưa có migration, chưa có code, chưa ghi gì lên production.
Nhãn: ĐÃ KIỂM = có lệnh đã chạy trong phiên này. CHƯA XÁC MINH = chưa kiểm, kèm lý do.

## 0. Hai file V5 CÓ trên máy này (khác với ghi chú "chưa có")
Thư mục: `C:\Users\ANH SINH RAU\tmp\ANH DONG - SAP XEP\10_CLAUDE\`
- `HNM_BEP_BENH_LY_DINH_MUC_V5.xlsx` (bếp bệnh lý)
- `HNM_BEP_CHINH_CANTIN_DINH_MUC_V5.xlsx` (bếp chính căn tin)
- Cùng thư mục: `PHAN_MEM_DINH_MUC_GIA_VON_DAT_HANG.md` (bản giải thích 5 nhóm, em đã đọc).
- Có thêm bản cũ: `BEP BENH LY\HNM_BEP_BENH_LY_DINH_MUC_V5.xlsx` (533.302 byte, khác bản mới 538.116 byte; CHƯA so nội dung) và `BEP THUONG\...CANTIN_DINH_MUC_V4.xlsx`.
- Không cần chép gì vào repo. File chứa giá và công thức thật nên để NGOÀI git. Khi viết test thì dùng file mẫu nhỏ tự dựng.
- Em đã thử mở và đếm bằng script chỉ đọc trong thư mục tạm của phiên (`python -I`, `openpyxl`).

## 1. Production hiện có (ĐÃ KIỂM bằng `node scripts/dbread.mjs`, 2026-12-16)
| Bảng | Số dòng | Ghi chú |
|---|---|---|
| `hnm_ingredients` | 404 | khoá `ingredient_id` (varchar); có `recovery_rate`, `waste_rate` phẳng, chưa dùng được cho "cân lúc nào" |
| `hnm_ingredient_prices` | 0 | cột: ingredient_id, price, effective_date, supplier_id (text), invoice_ref, note, created_by. Khoá ngoại tới `hnm_ingredients` là `ON DELETE CASCADE` (xoá nguyên liệu là mất giá). Không có ràng buộc duy nhất, nên nhập lại file sẽ nhân đôi dòng |
| `hnm_suppliers`, `hnm_supplier_contracts`, `hnm_ingredient_mappings`, `hnm_bom_versions`, `hnm_dish_bom` | 0 | |
| `hnm_diet_bom_items` | 265 | 103 mã `diet_code_full` (VD `BT01-11`), 3 giá trị `meal_session_code`, phần lớn rỗng. Khoá theo chữ, không nối với `hnm_bom_versions` |
| `hnm_dishes` | 25 | toàn món "Bệnh lý" (`BT-01`, `DD-01`...), cột `dish_id` rỗng ở 8 dòng đã xem |
| `hnm_daily_menus`, `hnm_waste_records` | 0 | |

Đơn vị trong `hnm_ingredients.unit` (ĐÃ KIỂM): `Kg` 205, `kg` 83, `Cái` 27, `cái` 20, `Chai`/`chai`, `Hộp`/`hộp`, `Quả`/`quả`, `Qủa` 1, `cai` 1, `ươ` 1... Lẫn hoa/thường và 3 giá trị sai chính tả.

Chuỗi liên kết xuất kho bệnh lý đã áp (migration 130000/140000): `production_batches.therapeutic_recipe_id` -> `dishes.id` -> `dishes.dish_id` (= `hnm_dishes.id`) -> `hnm_bom_versions.dish_id` (chữ) trạng thái `APPROVED` -> `hnm_dish_bom`. Vậy mỗi "mã + bữa" muốn trừ kho được phải có một dòng `hnm_dishes` và một dòng `dishes` trỏ vào nó (xem câu hỏi Q4).

`fn_import_weekly_bom` (migration 020000, đã có) nhập BOM NHÁP theo TÊN món: cột vào chỉ gồm `dish_name, ingredient_id, quantity_per_serving, unit`. Nó chưa có trạng thái cân, chưa có giá, chưa có hao hụt, chưa có thứ trong tuần. Giữ nguyên, không sửa; làm hàm mới nếu cần.

## 2. Hai file V5 có gì (ĐÃ KIỂM bằng script đếm)
Sheet: `NHAP_CONG_THUC`, `CAN_THU`, `GIA`, `KET_QUA`, `LISTS`; bệnh lý thêm `KHAY_MAU_BV`, `DOI_CHIEU`; căn tin thêm `HUONG_DAN`.
- `NHAP_CONG_THUC` cột: A = mã+bữa (bệnh lý) hoặc tên món (căn tin), B nguyên liệu, C số gam (quả: số quả), D cân lúc nào, E tiền (máy tính), F còn thiếu gì, G tên món/thành phần kèm "(thực đơn Thứ 2+6)", H đơn vị.
- Bệnh lý: 1.218 dòng công thức, 80 mã-bữa, 91 tên nguyên liệu. Mọi dòng ghi "Sống chưa sơ chế" (em điền sẵn theo cách file Cost đang tính, bếp trưởng chưa xác nhận).
- Căn tin: 116 dòng, 61 món, 43 tên nguyên liệu. Không có nhãn thứ.
- `CAN_THU`: cả 2 file chỉ có đúng 1 dòng là dòng ví dụ "Thịt bò mông (ví dụ)". Tức là 0 lần cân thật. Theo quy tắc từ 3 lần mới tin: chưa nguyên liệu nào đủ, tất cả để trống hao hụt, không điền 0%.
- `GIA`: 362 dòng (bệnh lý), 198 dòng (căn tin). Chỉ có "giá tạm" báo giá tháng 8; cột NCC mới, "giá này tính cho hàng", "từ ngày" còn trống.
- `KET_QUA` ghi: bệnh lý 15/138 suất tính được tiền, căn tin 51/61 món (con số của file, em không tự tính lại).
- `DOI_CHIEU` (bệnh lý): 13 dòng mã-bữa mà 2 bản file Cost lệch nhau, bếp trưởng phải chốt bản nào.

Nhãn thực đơn theo thứ trong cột G rất lộn xộn (ĐÃ KIỂM): 30 nhãn khác nhau, 247 tổ hợp (mã-bữa, nhãn). Có dạng chuẩn (`Thứ 2+6`, `Thứ 3+5+7`, `Chủ Nhật`, `Thứ 2-3-4-5-6-7-CN`), dạng lệch (`3+5+7`, `Thứ 6;`) và dạng không phải thứ (`TĐ1`..`TĐ4`, `DD03-TĐ1`..`DD03-TĐ7`, `Sheet1`). Phần "TĐ" và "Sheet1" không đổi được ra thứ nếu không hỏi bếp trưởng.

## 3. Ghép tên nguyên liệu (ĐÃ KIỂM, so sánh bỏ hoa/thường và khoảng trắng thừa)
- Số em đếm khác số anh đưa: hợp hai file có 119 tên khác nhau (không phải 110), trong đó 15 tên có ở cả hai file.
- Khớp đúng `item_name`: 87 (anh ghi 78). Không khớp: 32 (khớp với số anh ghi).
- Chưa rõ vì sao 110/78 lệch 119/87; có thể anh đếm theo cách khác. CHƯA XÁC MINH, không ảnh hưởng thiết kế.
- Có 10 tên "khớp" nhưng tên đó ứng với hơn 1 mã trong `hnm_ingredients`: Bí xanh, Cá rô phi, Củ cải, Hành lá, Khoai tây, Ngô, Thịt gà, Tim lợn, Trứng gà, Ức gà file. Trên production có 16 tên bị trùng như vậy. Khớp theo tên một mình là không đủ; phải chọn mã.
- 32 tên không khớp: Bí ngô, Chuối xanh, Cua đồng xay, Cá ba sa ĐL nguyên con làm sạch, Cá nục (gai) làm sạch ĐL, Cá trắm cỏ, Cải chíp, Cải ngọt, Dầu đậu nành nhãn hiệu Simply, Giá đỗ (BR034), Giò lụa Meatdeli chuẩn ngon 1kg, Gạo nếp thơm, Khoai tây (mã BR038.1, dòng 1), Móng giò heo nguyên cái, Móng giò kinh tế, Nạc vai heo nguyên tảng..., Nấm hương (nấm đông cô) sấy khô, Phở tươi, Quả chanh, Quả su su, Rau cải canh, Thịt ba chỉ đl, Thịt gà (mã BT028, dòng 1), Thịt heo xay/mọc, Thịt lợn ba chỉ không xương có da ĐL..., Thịt lợn có xương ĐL (Sườn...), Thịt vai heo, Thịt vai heo đông lạnh, Thịt xay (BT0166), Đùi gà góc tư ĐL, Ớt chuông đỏ, Ức gà file (mã BT095, dòng 1).
- Một số tên có kèm mã trong ngoặc ("(mã BT028, dòng 1)", "(BR034)", "(BT0166)"). Em KHÔNG tự đoán đó là mã `ingredient_id` nào; chỉ gợi ý để người duyệt.

Đề xuất: ghép qua `hnm_ingredient_mappings` (đã có, 0 dòng, `temp_code` duy nhất, có `canonical_ingredient_id`, `conversion_factor`).
- Khoá `temp_code` = tên trong file đã chuẩn hoá (NFC, bỏ khoảng trắng thừa, chữ thường), `temp_name` = tên gốc.
- Màn xem trước chia 3 nhóm: (a) khớp 1 mã -> tự nhận; (b) khớp nhiều mã hoặc không khớp -> người duyệt chọn mã từ danh sách (có ô gợi ý gần giống); (c) mã mới -> chỉ ADMIN/CHEF được tạo.
- Một lần chọn lưu vào `hnm_ingredient_mappings`, các lần nhập sau tự dùng lại.
- `conversion_factor` chỉ dùng khi đơn vị file khác đơn vị mã (VD file ghi hộp, kho tính kg); để trống nếu chưa biết, không mặc định 1.

## 4. Lưu 5 nhóm: dùng lại cái đã có, thêm tối thiểu
Mọi bảng mới bật RLS có policy; hàm security definer đặt `search_path`, không grant `anon`; nhập lại cùng file phải ra cùng kết quả (idempotent).

| Nhóm | Dùng lại | Cần thêm (đề xuất) |
|---|---|---|
| 1. Nguyên liệu | `hnm_ingredients` | cột `price_basis` (`RAW`/`TRIMMED`/`COOKED`: giá mua tính cho hàng nào), mặc định để TRỐNG (không ép "sống"). Chuẩn hoá đơn vị ở lớp nhập, KHÔNG sửa 404 dòng cũ khi chưa duyệt |
| 2. Giá NCC theo ngày | `hnm_ingredient_prices` (có `effective_date`, `supplier_id`, `invoice_ref`), `hnm_suppliers` | cột `valid_to`, `pack_size`, `pack_unit`; ràng buộc duy nhất (ingredient_id, supplier_id, effective_date) để nhập lại không nhân đôi; đổi khoá ngoại sang `ON DELETE RESTRICT`; chỉ có thêm dòng mới, không có đường xoá/sửa giá cũ qua màn hình. `supplier_id` đang là chữ, cần kiểm kiểu khi viết migration |
| 3. Công thức + cân lúc nào | `hnm_bom_versions` (DRAFT -> APPROVED), `hnm_dish_bom` | cột `weigh_state` trên `hnm_dish_bom` (`RAW`/`TRIMMED`/`COOKED`, NOT NULL, không mặc định để file buộc phải khai), cột `source_row` để báo lỗi theo dòng |
| 4. Phiếu cân hao hụt | `hnm_waste_records` KHÔNG hợp (đó là phế phẩm/nhà bếp, 0 dòng) | bảng mới `hnm_yield_weighings` (ngày, ingredient_id, cân trước, cân sau sơ chế, cân sau nấu - cho phép null, người cân). Hao hụt trung bình tính bằng view; `n < 3` thì trả NULL và cờ "thiếu số liệu", không trả 0. Cột trống không được ghi 0 |
| 5. Thực đơn, số suất, đơn hàng | `hnm_daily_menus`, `hnm_menu_forecast`, `hnm_purchase_orders`, `hnm_therapeutic_orders` | bảng mẫu theo thứ (xem dưới). Số suất và đơn hàng là Bước 2 và 3, không làm bây giờ |

Căn tin tính theo MÓN: BOM gắn vào `hnm_dishes` (category căn tin).
Bệnh lý tính theo mã + giờ bữa (VD `BT10-06`), kèm nhóm thứ của thực đơn. Một mã-bữa có thể có nhiều thực đơn (VD `Thứ 2+6` và `Thứ 3+7`), mỗi thực đơn một BOM.
Bảng thêm: `hnm_menu_weekday_pattern` (mã-bữa hoặc dish_id, tập thứ 1..7, số ngày = trọng số/7). Ví dụ `Thứ 2+6` = 2/7. Tiền trung bình của mã-bữa = tổng (tiền thực đơn x số ngày) / 7. Nếu 7 ngày chưa phủ đủ thì báo "thiếu ngày", không chia cho 7 một cách tự tin.

Tách hai dòng hàng: định mức chỉ dùng mã `RM/AC` (nguyên liệu bếp). Nếu file có mã `FB/RT/MD` thì báo lỗi dòng đó, không nhận.

Cách tính tiền (đúng ví dụ trong file giải thích): gam cân ở trạng thái S, giá tính cho trạng thái P. Chuyển S -> P bằng hệ số hao hụt từ phiếu cân. Thiếu hệ số (n < 3) hoặc `price_basis` rỗng -> tiền = trống + lý do "thiếu hao hụt"/"thiếu giá cho hàng nào". Không tự điền.

## 5. Màn hình nhập (Bước 1)
Dùng lại: `fn_import_weekly_bom` làm mẫu, `src/features/dishes/DishBomManager.tsx` (duyệt BOM nháp -> `fn_approve_dish_bom`), `bomFileCheck.test.ts` và `scripts/check-bom-file.mjs` (logic kiểm file), trình đọc Excel đã có ở `src/features/clinical-meals/parseExcelFile`. Em CHƯA đọc `DishBomManager.tsx` và `WeeklyOrderPanel.tsx`, nên chưa biết gắn màn mới vào đâu (CHƯA XÁC MINH); đọc khi bắt đầu làm.

Luồng một trang, quyền ADMIN/CHEF:
1. Chọn file `.xlsx` (đúng mẫu V5). Đọc ngay trên trình duyệt, chưa gửi gì.
2. Xem trước: bảng theo sheet; tổng số dòng, số mã-bữa/món, số nguyên liệu.
3. Báo lỗi từng dòng (sheet, số dòng, cột, lý do), chặn nút Lưu nếu còn lỗi chặn:
   - nguyên liệu chưa ghép mã (nhóm b/c ở phần 3);
   - số gam rỗng, <= 0 hoặc quá lớn; cột "cân lúc nào" ngoài 3 giá trị;
   - đơn vị lạ (ngoài danh sách chuẩn hoá);
   - trùng (mã-bữa, nguyên liệu) hoặc mã `FB/RT/MD`;
   - nhãn thực đơn không đổi được ra thứ (`TĐ1`, `Sheet1`...): hỏi, không đoán;
   - cân thử: dòng có ghi 0 hoặc âm; dòng ví dụ bị bỏ.
   Cảnh báo (không chặn): mã-bữa thuộc `DOI_CHIEU` chưa chốt; ít hơn 3 lần cân.
4. Lưu: một hàm RPC, một giao dịch, tất cả hoặc không gì. Tạo BOM NHÁP mới (không duyệt tự động, không đè BOM đã duyệt), ghi giá thành dòng mới, ghi phiếu cân. Có khoá chống chạy đồng thời và khoá idempotent theo băm nội dung file, để bấm lưu hai lần hay mất mạng gửi lại vẫn ra một kết quả.
5. Kết quả: "tạo X nháp, Y giữ nguyên, Z dòng giá mới", rồi dẫn sang màn duyệt BOM.

Giới hạn và rủi ro biết trước: `fn_import_weekly_bom` giới hạn 500 dòng/lần; bệnh lý có 1.218 dòng nên phải chia lô theo món hoặc hàm mới không giới hạn đó (quyết định khi làm).

## 6. Thứ tự làm đề xuất (mỗi bước một phiếu, có test local trước)
1. Migration A (chỉ thêm cột/bảng/ràng buộc nói ở phần 4, chưa có dữ liệu), kèm file hoàn tác. `/kiem-migration`, anh gõ `áp prod` từng file.
2. Hàm RPC nhập (dry-run + ghi) và test đồng thời/idempotent trên DB local (`npm run dev:local`).
3. Trình đọc file + màn xem trước/báo lỗi (test bằng file mẫu nhỏ dựng tay).
4. Chạy thật bằng file V5 của anh trên bản local trước, rồi mới production.

Chưa làm gì trong 4 bước này.

## 7. Câu hỏi cần anh/bếp trưởng quyết (em KHÔNG đoán)
Q1. Đơn vị `ươ` (1 nguyên liệu) và `cai`, `Qủa`: em có sửa không? Chỉ được sửa khi anh cho biết `ươ` là gì. Đề xuất (khuyên dùng): để nguyên 404 dòng cũ, chuẩn hoá chỉ ở lớp nhập, ghi 3 trường hợp sai vào danh sách cho anh sửa tay.
Q2. 10 tên khớp nhiều mã (Thịt gà, Trứng gà, Hành lá...): mã nào là mã chuẩn cho định mức? Đề xuất: màn xem trước bắt người duyệt chọn một lần, lưu vào `hnm_ingredient_mappings`.
Q3. Nhãn `TĐ1..TĐ4`, `DD03-TĐ1..7`, `Sheet1` là thứ nào trong tuần? Cần bếp trưởng nói.
Q4. Mỗi mã-bữa (VD `BT10-06`) tạo một dòng `hnm_dishes` mới + một dòng `dishes` trỏ vào, hay gắn vào 25 món bệnh lý đang có (`BT-01`...)? Hai bên đặt tên khác nhau (`BT01-11` và `BT-01`), em chưa thấy cách ánh xạ chắc chắn. Đề xuất: tạo mới theo mã-bữa+nhóm thứ, không đụng 25 món cũ.
Q5. 13 dòng `DOI_CHIEU` (2 bản Cost lệch nhau): bếp trưởng chốt bản nào? Đến lúc đó phải để cờ "chưa chốt".
Q6. `price_basis` mặc định "sống" chỉ là quy ước tạm trong file. Em đề xuất để TRỐNG cho tới khi Mua hàng khai; đồng ý chứ?
Q7. Bản V5 nào là bản dùng: `10_CLAUDE\` (22:42 hôm nay) hay `BEP BENH LY\` (18:09)? Em mặc định bản mới nhất.

## 8. Chưa kiểm được
- Chưa bấm thử màn nào trên giao diện; chưa đọc `DishBomManager.tsx`, `WeeklyOrderPanel.tsx`.
- Chưa kiểm RLS policy cụ thể của 6 bảng (chỉ biết số policy: `hnm_bom_versions` 2, `hnm_dish_bom` 3, `hnm_ingredient_mappings` 1, `hnm_ingredient_prices` 2, `hnm_supplier_contracts` 1, `hnm_suppliers` 2).
- Chưa kiểm kiểu và dữ liệu `hnm_ingredient_prices.supplier_id` so với `hnm_suppliers.supplier_id`.
- Chưa so nội dung 2 bản V5 cũ/mới; chưa tính lại `KET_QUA` của file.
- Số 110/78 anh đưa chưa khớp với số em đếm (119/87).
