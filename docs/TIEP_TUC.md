# TIẾP TỤC (ghi bởi /luu, 2026-12-16)

## ĐÃ XONG
- `572b286f`, `1091f8ff`, `bdfa1122`: CLAUDE.md thêm mục "Chế độ tự chạy" (không hỏi lặt vặt, gom push một lần, luôn có "XEM Ở ĐÂU").
- T-0136/T-0138: migration `20261216030000` (6 nguyên liệu thiếu: BC059, BR043_LMM, BR_DUACHUA, BR_DUDU, BR_LANOM, BT171) ĐÃ ÁP production theo lệnh `áp prod 20261216030000`. Kiểm bằng truy vấn chỉ đọc: 6 mã có, tổng 404 dòng, version có trong `schema_migrations`.
- T-0137/T-0139: migration `20261216040000` (sửa `fn_checkout_mart_pos`: khoá chống trùng cùng lúc, duyệt giỏ theo `product_id`, kiểm số lượng nguyên) ĐÃ ÁP production theo lệnh `áp prod 20261216040000` sau `/kiem-migration` (AN TOÀN). Kiểm lại: version 1, thân hàm có khoá, anon không gọi được.
- T-0140 (`20ec3129`): `npm run dev:local` (`scripts/dev-local.mjs`, cổng 5174): Supabase local trong Docker, nạp `supabase/schema_dump.sql` rồi áp 49 migration sau `20261201000004`, tạo `admin@local.test` (ADMIN) và `chef@local.test` (CHEF), nạp 161 nguyên liệu và 68 món từ file Excel. Đã chạy: 49/49 migration không lỗi, đăng nhập 2 tài khoản trả 200, Vite 5174 trả 200.
- Đã chạy: `npm run qa:fast` 5/5 XANH (hai lần), `npm run check:migrations`, test PGlite hai migration.
- Thử cho lệnh đọc `supabase` tự chạy: không thành công, đã hoàn nguyên; anh dặn không thử lại.

## ĐANG DỞ
- Không có file code dở. Cây làm việc sạch.
- Commit `20ec3129` chưa lên `origin` (nhánh "ahead 1" lúc kiểm cuối); lần đẩy nền chưa xác nhận xong.

## BƯỚC TIẾP
- Không có việc tự làm được. Chờ anh báo kết quả thử `http://localhost:5174/menu-manager`; nếu lỗi giao diện thì sửa `src/features/dishes/MenuManager.tsx` hoặc `WeeklyOrderPanel.tsx`.

## CHƯA XÁC MINH
- Chưa mở giao diện bằng trình duyệt thật ở 5174, chỉ kiểm bằng API.
- Cổng 5173 có thể đang đọc production: `src/lib/supabase.ts:5-6` rơi về URL production khi thiếu `VITE_SUPABASE_URL`; em không đọc được `.env` nên chưa xác minh.
- Hai request đồng thời thật cho `fn_checkout_mart_pos` chưa thử (PGlite một kết nối).
- T-0124 và T-0127 chưa deploy nên POS siêu thị chưa dùng đường offline mới.
- Việc còn trong `docs/CHO_ANH.md`: `fn_create_dish_bom` bỏ qua khoá chống trùng (câu 5), kho POS và PR #6/#8 (câu 7). Code chết chưa xoá: `src/features/inventory/ExportManager.jsx:48`, `PurchaseOrderManager.jsx:66`, `SupermarketWarehouse.jsx:41`.

## ANH PHẢI LÀM
1. Mở `http://localhost:5174/menu-manager`, đăng nhập `admin@local.test`, mật khẩu `Local#Preview1` (chỉ cho bản local), thử nhập sheet `Dinh_Luong`. Nếu trang không mở: `npm run dev:local -- --keep`.
2. Deploy Vercel cho T-0124 và T-0127 khi muốn POS siêu thị dùng bản mới (em không tự làm được).
3. Tự xem lại giá "Móng giò heo kinh tế" 19.000 đồng/kg trong Excel.
