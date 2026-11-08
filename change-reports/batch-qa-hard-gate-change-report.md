# Báo cáo thay đổi: Liên kết QA với mẻ Bếp B1 trước bàn giao

## Phân hệ / Tệp tin tác động
- QA - Giám sát CCP: `src/features/qa/CCPMonitor.jsx`
- QA - Kiểm thực 3 bước: `src/features/qa/ThreeStepInspector.jsx`
- Bếp B1 - Điều hành và mở khóa tạm thời: `src/features/b1-routing/ProductionCommandCenter.jsx`
- Bếp B1 - Hard gate bàn giao: `supabase/migrations/20261109006000_batch_qa_hard_gate.sql`
- Roadmap: `PROJECT_ROADMAP.md`

## Nội dung kỹ thuật thay đổi
- Khi ghi CCP nhiệt độ tâm thức ăn, bắt buộc chọn mẻ B1 đang hoạt động; các phép đo môi trường khác vẫn không bắt buộc gắn mẻ.
- Khi ghi kiểm thực, bắt buộc chọn mẻ B1; tên món được điền từ mẻ đã chọn và có thể hiệu chỉnh.
- Chuyển ghi CCP, ghi kiểm thực và hủy mẫu sang RPC; khóa idempotency được giữ lại khi thử lại, ngày hết hạn lưu mẫu được tính tại database.
- RPC CCP xác thực danh mục điểm kiểm soát và ngưỡng đo phía database, không tin cậy ngưỡng do client gửi.
- Hard gate chỉ công nhận CCP đạt tại điểm nhiệt độ món chín và đủ ba bước lưu mẫu còn hiệu lực.
- RPC bàn giao xác thực vai trò ADMIN/CHEF/QA trước khi cập nhật trạng thái mẻ.
- Bổ sung bảng QA/override nền, RLS đọc, publication Realtime; override chỉ dành cho ADMIN/CHEF, yêu cầu lý do tối thiểu 10 ký tự, lưu snapshot và hết hạn sau 30 phút. B1 cho nhập lý do và chọn loại chốt khi bàn giao bị chặn.
- RPC bàn giao lưu idempotency key riêng trên mẻ để retry không bàn giao trùng.
- Giới hạn số lượng bàn giao chung theo target của mẻ, thay vì số dòng y lệnh đại diện.
- Cập nhật roadmap về trạng thái migration QA, staging còn chờ và chốt chưa liên kết y lệnh bệnh lý.

## Xác nhận liên thông dữ liệu
- Giao diện gửi `production_batch_id` để các nhật ký CCP và kiểm thực có thể được đối chiếu với `production_batches` khi migration được áp dụng.
- Migration dự kiến thu hồi quyền insert/update trực tiếp trên bảng QA và chỉ cho phép ghi qua RPC có role check/idempotency.
- Bàn giao B1 qua `fn_deliver_production_batch` vẫn bị chặn nếu thiếu nhật ký QA hợp lệ.
- Override được tiêu thụ trong cùng transaction bàn giao và lưu người duyệt, vai trò, lý do, snapshot, thời hạn.
- Luồng cập nhật trực tiếp y lệnh bệnh lý `hnm_therapeutic_orders` chưa gắn `production_batch_id`; vẫn cần tích hợp cổng QA trước Go-Live.
- Không áp dụng migration, không ghi dữ liệu Supabase và không xác nhận schema/RLS staging.

## Kiểm định chuẩn V3 & An toàn
- Build Vite và `git diff --check` được chạy sau thay đổi.
- `supabase db lint --schema public --level error` chưa chạy được vì Supabase local DB không hoạt động tại `127.0.0.1:54322`; không thử kết nối remote hoặc khởi động Docker.
- Chưa kiểm thử thao tác ghi trên staging; trước khi triển khai cần xác nhận bảng QA tồn tại, khóa ngoại, RLS và quyền vai trò.
- Giao diện giữ thuật ngữ tiếng Việt và cảnh báo rõ khi không tải được mẻ để tránh ghi QA rời khỏi mẻ.
