# Báo cáo thay đổi: tương thích schema BOM và mẻ lâm sàng

## Phân hệ / Tệp tin tác động
- `supabase/migrations/20261109007000_dish_bom_versions.sql`
- `supabase/migrations/20261109008000_dish_bom_snapshot.sql`
- `supabase/migrations/20261107140000_therapeutic_order_batch_qa.sql`
- `supabase/migrations/20261109009000_fefo_export_v2.sql`, `supabase/tests/fefo-v2-*.sql`
- `supabase/tests/dish-bom-pglite.mjs`, `supabase/tests/bom-staging-prefix.sql`, `supabase/tests/bom-staging-suffix.sql`
- `supabase/tests/therapeutic-batch-pglite.mjs`, `supabase/tests/therapeutic-schema-staging-prefix.sql`, `supabase/tests/therapeutic-schema-staging-suffix.sql`
- `PROJECT_ROADMAP.md`

## Nội dung kỹ thuật thay đổi
- BOM dùng khóa ngoại `dishes.id` và `ingredients.ingredient_id` kiểu UUID; snapshot tiếp tục trả tên trường API `dish_id`. Kiểm tra đơn vị chấp nhận `text` hoặc `varchar`; mã nguyên liệu sai định dạng được báo lỗi.
- Migration mẻ lâm sàng dùng `dishes.id`, chấp nhận các cột `varchar`, bổ sung `quantity` và `updated_at` nếu thiếu, đồng bộ `quantity` với `target_qty` khi số y lệnh thay đổi. Check trạng thái chỉ được mở rộng thêm `CANCELLED` nếu định nghĩa khớp chính xác constraint đã quan sát tại production và không có constraint trạng thái bổ sung; trường hợp khác dừng để kiểm tra thủ công.
- FEFO v2 yêu cầu danh sách kho không rỗng, lọc lô theo danh sách đó và đưa danh sách kho đã chuẩn hóa vào payload chống trùng. Hàm lõi không cấp quyền gọi trực tiếp cho `authenticated`; RPC xuất thủ công vẫn chỉ cho ADMIN/CHEF/WAREHOUSE.
- Đây là chỉnh sửa các migration chưa được ghi nhận trên production qua lần đối chiếu trước, không phải lệnh triển khai; môi trường khác đã áp dụng các version này cần migration bổ sung riêng, không áp dụng lại hoặc giả định lịch sử giống production.

## Xác nhận liên thông dữ liệu
- Migration liên thông mới và giao diện bắt đầu mẻ lâm sàng đã được bổ sung sau bước tương thích schema; chi tiết và các giới hạn tại `clinical-b1-bom-fefo-transaction-change-report.md`. Chưa áp dụng production.
- Đã xem thống kê nhãn kho production, không đọc chi tiết lô: `B1`, `Hầm B1`, `T1`, `T4`. Người dùng chọn cả `B1` và `Hầm B1` cho xuất Bếp B1, cho phép QA bắt đầu mẻ lâm sàng nhưng không mở quyền xuất thủ công. RPC xuất cũ và các đường ghi trực tiếp vẫn còn; migration liên thông chặn triển khai khi các đường ghi cũ đã xác định còn được phép.
- Quy tắc được người dùng xác nhận: kg ba số lẻ, g số nguyên, làm tròn gần nhất, đơn vị khác từ chối. Quy tắc đã được áp dụng trong migration liên thông thử nghiệm.

## Kiểm định chuẩn V3 & An toàn
- PGlite: kiểm thử BOM/snapshot, quyền mô phỏng, biên dữ liệu và ID UUID; kiểm thử nhóm y lệnh, số lượng mẻ, chuyển trạng thái, QA, bàn giao một phần và retry với schema giả lập kiểu production.
- PostgreSQL 17 staging: hai fixture độc lập chạy trong transaction và rollback. Fixture lâm sàng kiểm tra 50 y lệnh cùng mẻ, chuyển trạng thái, retry và hủy mẻ rỗng; fixture BOM kiểm tra tạo, duyệt, retry và quyền giả lập. Fixture chỉ đại diện các cột cần thiết, không chứng minh toàn bộ schema, trigger hay JWT production.
- Fixture FEFO staging kiểm tra lấy lô ở cả hai kho B1 theo FEFO, bỏ qua lô T1 gần hạn hơn, từ chối thiếu hàng trong phạm vi kho, retry và chặn gọi trực tiếp hàm lõi; rollback toàn bộ fixture. Kiểm thử đồng thời cũ chưa được chạy lại trên phiên bản bổ sung lọc kho.
- Không áp dụng migration, không ghi dữ liệu production. Chưa nghiệm thu trên schema và dữ liệu production, các writer cũ, POS hay tính chính xác tồn thực tế. Không thay đổi bản in V3 và không thêm emoji hoặc khẩu hiệu.
