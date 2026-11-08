# Báo cáo thay đổi: Snapshot BOM và kiểm tra điều kiện B1–FEFO

## Phân hệ / Tệp tin tác động
- `supabase/migrations/20261109008000_dish_bom_snapshot.sql`
- `src/features/dishes/DishBomManager.tsx`
- `supabase/tests/dish-bom-pglite.mjs`
- `supabase/tests/bom-staging-prefix.sql`, `supabase/tests/bom-staging-suffix.sql`
- `PROJECT_ROADMAP.md`

## Nội dung kỹ thuật thay đổi
- `fn_get_dish_bom_snapshot` đọc danh mục món, nguyên liệu, phiên bản và dòng BOM trong một câu lệnh PostgreSQL, dùng snapshot của câu lệnh. Hàm `STABLE SECURITY INVOKER` và quyền SELECT/RLS của người gọi, không dùng quyền chủ sở hữu để vượt RLS.
- Giới hạn tối đa 100.000 dòng mỗi danh sách; vượt giới hạn trả lỗi thay vì trả danh sách thiếu. Giao diện gọi RPC một lần, kiểm tra bốn mảng kết quả và báo lỗi nếu không tải được; không ghép dữ liệu từ nhiều trang.
- Không sửa schema nghiệp vụ hiện tại, không tự đổi khóa hay bật FEFO.

## Xác nhận liên thông dữ liệu và kiểm tra production chỉ đọc
- CLI Supabase xác định database liên kết là production; không có nhánh preview hiện hữu. Metadata xác nhận `dishes.id` UUID là khóa chính, `ingredients.ingredient_id` UUID là khóa chính và `inventory_batches.ingredient_id` khóa ngoại UUID; migration BOM trong repository giả định `dishes.dish_id` và khóa nguyên liệu text.
- Metadata lịch sử migration cho thấy `20261109006000` đã được ghi nhận; `20261107140000`, `20261109007000` và `20261109008000` chưa được ghi nhận. Chỉ đọc metadata, không áp dụng migration hay ghi dữ liệu production.
- RPC `fn_process_export` hiện kiểm tra tồn trước khi khóa, sau vòng trừ không kiểm tra `v_remaining`. Hai yêu cầu đồng thời hoặc nguyên liệu trùng có thể vượt lượng lô thực tế nhưng vẫn ghi phiếu; cần transaction mới có khóa, kiểm tra lại sau khóa, idempotency và kiểm thử đồng thời. RPC cũ `fn_start_production` không phải giải pháp BOM–FEFO đã nghiệm thu.
- Người dùng xác nhận `TechSinh's Project` là staging và cho phép tạo schema, dữ liệu thử. Staging ban đầu không có bảng nghiệp vụ `public` hay lịch sử migration. Đã tạo fixture tạm với dữ liệu tổng hợp, chạy hai migration BOM/snapshot và kiểm thử trong cùng transaction, sau đó rollback; kiểm tra độc lập xác nhận không còn bảng, RPC hoặc tài khoản thử. Fixture này không tương đương schema production.
- Lâm sàng → B1 → BOM → kho/COGS chưa được nối. Không xem snapshot này là chứng nhận FEFO, RLS thật hoặc thành công trên production.

## Kiểm định chuẩn V3 & An toàn
- PGlite: chạy migration BOM/snapshot, thử dữ liệu, RLS giả lập theo người gọi, từ chối thiếu SELECT/anon/chưa đăng nhập và giới hạn chính xác 100.000/100.001. Các kiểm thử lâm sàng/QA hiện có cũng đạt.
- PostgreSQL 17 staging: trong transaction thử tạo BOM, retry cùng key, duyệt, tính 50 × 0,1 × 1,05 = 5,25 và kiểm tra RLS snapshot/khóa ghi trực tiếp. Toàn bộ fixture đã rollback. Chưa thử nhiều phiên, JWT thật, schema production hoặc FEFO.
- Trình duyệt `/dishes`: với snapshot giả lập 1.201 dòng, thấy dòng cuối; mọi REST khác bị chặn trong thử nghiệm. Trên production chỉ đọc, RPC chưa tồn tại và màn báo lỗi rõ, không cho tạo BOM.
- Build Vite, ESLint mục tiêu và kiểm thử Node đạt. TypeScript toàn dự án còn lỗi nền; không thấy diagnostic của component BOM.
- Không thay đổi bản in V3, không thêm emoji/khẩu hiệu. Cần môi trường staging được xác định và kiểm thử PostgreSQL/Supabase nhiều phiên trước khi đề xuất áp dụng.
