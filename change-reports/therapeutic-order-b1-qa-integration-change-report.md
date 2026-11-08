# Báo cáo thay đổi: Liên kết y lệnh lâm sàng với mẻ Bếp B1 và cổng QA

## Phân hệ / Tệp tin tác động
- Điều hành nấu Bếp B1: `src/features/b1-routing/ProductionCommandCenter.jsx`
- Quản lý Bệnh nhân: `src/features/patients/PatientManager.jsx`
- Quản lý Suất ăn Bệnh lý: `src/features/clinical-meals/ClinicalMealsManager.jsx`
- Schema, trigger và RPC lâm sàng: `supabase/migrations/20261107140000_therapeutic_order_batch_qa.sql`
- Roadmap: `PROJECT_ROADMAP.md`

## Nội dung kỹ thuật thay đổi
- Tự gắn y lệnh vào mẻ theo ngày/buổi/chế độ ăn khi khớp chính xác một món đang hoạt động trong `dishes`; không khớp hoặc có kết quả trùng thì không tự gán.
- Thêm RPC idempotent cho tiến độ PREPARING/PACKAGED và bàn giao danh sách y lệnh đã đóng gói; kiểm tra role, mẻ, trạng thái và khóa yêu cầu.
- Bàn giao một phần cũng chuyển mẻ qua trạng thái DELIVERED trong transaction để kích hoạt hard gate QA hiện hữu; trigger đồng bộ lại trạng thái mẻ theo các y lệnh còn lại.
- Khóa cập nhật trạng thái trực tiếp và không cho y lệnh đã giao quay về trạng thái cũ hoặc bị xóa.
- B1 hiển thị mẻ được liên kết, cho chọn từng y lệnh để bàn giao một phần và chỉ gửi các y lệnh đã đóng gói.
- Màn Bệnh nhân và Suất ăn Bệnh lý không còn thao tác xác nhận giao; chỉnh sửa/import thông tin không ghi đè trạng thái vận hành hiện tại.

## Xác nhận liên thông dữ liệu
- Y lệnh từ `hnm_therapeutic_orders` liên kết đến `production_batches`; lệnh không khớp món không thể được đưa vào sản xuất hoặc bàn giao.
- Tiến độ và bàn giao được ghi trong transaction thông qua RPC; `production_batches` đồng bộ trạng thái và số lượng đã giao.
- CCP, Kiểm thực 3 bước và override tiếp tục được kiểm soát bởi trigger hard-gate hiện hữu; không xác nhận BOM hoặc khấu trừ kho trong thay đổi này.
- Chưa áp dụng migration, chạy ghi dữ liệu hoặc xác nhận schema/RLS trên staging.

## Kiểm định chuẩn V3 & An toàn
- `npm run build -- --outDir "$env:TEMP\hnm-kitchenos-therapeutic-build" --emptyOutDir` thành công; ba tệp JSX được phân tích cú pháp thành công; `git diff --check` sạch.
- ESLint không chạy được trên ba màn JSX vì `eslint.config.js` chỉ cấu hình `*.ts`/`*.tsx`; không coi kết quả ignored là lint pass.
- `supabase db lint --local --schema public --level error` chưa chạy được do PostgreSQL local không lắng nghe tại `127.0.0.1:54322`. Không khởi động Docker, không áp dụng migration và không kết nối staging/production.
- PostgreSQL/staging và E2E chưa thực hiện; cần xác minh schema thật của `hnm_therapeutic_orders`, RLS/quyền và kiểm tra đủ QA, override, partial delivery, idempotency trước Go-Live.
- Không thêm emoji, khẩu hiệu hoặc thay đổi mẫu in hành chính V3.
