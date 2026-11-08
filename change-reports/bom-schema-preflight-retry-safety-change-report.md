# Báo cáo thay đổi: Đối chiếu schema và an toàn gửi lại BOM

## Phân hệ / Tệp tin tác động
- `src/features/dishes/DishBomManager.tsx`
- `src/features/dishes/bomRequestDisposition.mjs`, `src/features/dishes/bomRequestDisposition.d.mts`, `src/features/dishes/bomRequestDisposition.test.mjs`
- `supabase/diagnostics/bom_schema_preflight.sql`, `supabase/tests/bom-preflight-pglite.mjs`
- `PROJECT_ROADMAP.md`

## Nội dung kỹ thuật thay đổi
- Khắc phục trường hợp yêu cầu BOM mất phản hồi, sau đó gửi lại bị từ chối: không xóa payload/idempotency key đã chờ vì lần gửi đầu có thể đã commit. Chỉ bỏ yêu cầu khi lần gửi đầu nhận được lỗi PostgreSQL xác định là từ chối. Giao diện giải thích cần đối chiếu lịch sử nếu retry không thành công.
- Thêm script chỉ đọc metadata: cột và kiểu, ràng buộc, index, chính sách RLS, quyền bảng của `authenticated`, trigger và chữ ký RPC liên quan BOM/kho/B1. Script không đọc dữ liệu nghiệp vụ và không thay đổi database.
- Không sửa migration BOM hay thay đổi schema thực; chưa đủ căn cứ để chọn khóa ngoại và thiết kế trừ kho FEFO an toàn.

## Xác nhận liên thông dữ liệu
- Qua truy vấn chỉ đọc PostgREST tại môi trường đang mở: bảng `dishes` có `id` UUID nhưng không có `dish_id`; `ingredients.ingredient_id` và `inventory_batches.ingredient_id` là UUID; `stock_exports` có `export_id`; mẫu `production_batches` không có `updated_at`. Migration BOM hiện giả định `dishes.dish_id` UUID và `ingredients.ingredient_id` text.
- Truy vấn trên không xác nhận ràng buộc duy nhất, khóa ngoại, đầy đủ RLS, loại môi trường hay cấu hình PostgreSQL. Endpoint metadata OpenAPI từ phiên hiện tại trả 401. Script preflight mới chỉ chạy trên PGlite, chưa chạy trên staging hoặc production.
- B1, y lệnh, BOM, kho và tài chính chưa được nối bằng thay đổi này. Cần xác nhận môi trường và xem kết quả metadata để thiết kế migration phù hợp; không dùng dữ liệu này làm định mức hay xuất kho.

## Kiểm định chuẩn V3 & An toàn
- `node --test src\features\dishes\bomRequestDisposition.test.mjs`: 2 kiểm thử đạt. PGlite: script preflight và kiểm thử BOM hiện có đạt. ESLint riêng component BOM và build Vite đạt; TypeScript toàn dự án còn lỗi nền, không có diagnostic của các tệp BOM liên quan.
- Trên trình duyệt `/dishes`, mô phỏng toàn bộ REST: gửi nháp 0,1 kg/suất, mất phản hồi; tải lại; lần gửi lại bị từ chối quyền; tải lại và gửi lại thành công. Cả 3 lần dùng cùng payload và key. Không có RPC ghi thực từ bài thử này.
- Chỉ xem metadata/cột qua PostgREST của môi trường đang mở; không thực thi migration hoặc ghi dữ liệu production. Không thay đổi mẫu in V3 và không thêm emoji/khẩu hiệu.
- Giới hạn: yêu cầu chờ vẫn nằm trong `sessionStorage` của tab; đóng tab hoặc xóa dữ liệu trình duyệt có thể mất dấu vết. Chưa kiểm thử quyền thật, nhiều phiên hoặc transaction PostgreSQL/Supabase.
