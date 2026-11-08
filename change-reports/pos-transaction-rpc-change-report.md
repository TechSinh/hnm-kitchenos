# Báo cáo thay đổi: POS ghi giao dịch qua RPC idempotent

## Phân hệ / Tệp tin tác động
- POS Căng tin: `src/features/pos/Floor2POSScreen.jsx`
- POS Remote / Bếp: `src/features/pos/PosTerminal.tsx`
- Hàm dùng chung tạo idempotency key: `src/lib/idempotency.ts`
- Hàng đợi ngoại tuyến: `src/services/posOutbox.ts`, `src/hooks/usePosOutbox.ts`, `src/components/PosOutboxStatus.jsx`
- Vòng đời tài liệu dùng chung hàm idempotency: `src/services/documentLifecycle.ts`
- RPC, xác thực catalog và quyền ghi: `supabase/migrations/20261107130000_pos_transaction_rpc.sql`
- Roadmap: `PROJECT_ROADMAP.md`

## Nội dung kỹ thuật thay đổi
- Thay insert trực tiếp vào `sales_transactions` bằng `fn_create_pos_transaction`.
- RPC chỉ cho ADMIN/CASHIER, chuẩn hóa phương thức chuyển khoản, tự lấy người dùng đăng nhập, xác nhận món còn hoạt động và lấy đơn giá từ catalog ở database.
- Tổng giao dịch và chi tiết snapshot được dựng phía server; số tiền chuyển khoản phải bằng tổng và tiền mặt không được thấp hơn tổng.
- Mỗi yêu cầu có idempotency key, khóa giao dịch trùng đồng thời và trả lại giao dịch cũ khi retry cùng payload; dùng lại key với payload khác sẽ bị từ chối.
- Thu hồi quyền ghi trực tiếp vào `sales_transactions`; giữ quyền đọc để dashboard, B1 và báo cáo tài chính tiếp tục truy vấn.
- Thêm IndexedDB outbox chỉ cho tiền mặt; mỗi bản ghi giữ payload tối thiểu, người dùng gốc và khóa chống trùng. Khi có mạng, ứng dụng gửi lại qua RPC; lỗi đồng bộ giữ nguyên hàng đợi và hiển thị rõ trên POS.
- Chuyển khoản không được xếp hàng ngoại tuyến vì chưa thể xác nhận tiền đã vào tài khoản.

## Xác nhận liên thông dữ liệu
- Giao dịch POS vẫn được lưu trong `sales_transactions`, nguồn doanh thu hiện có của Dashboard, B1 và P&L.
- POS Remote dùng catalog `hnm_menu_items`; POS Căng tin tầng 2 dùng catalog `dishes`.
- Retry sau phản hồi mạng bị mất sử dụng lại cùng idempotency key để không tạo giao dịch trùng; RPC bắt buộc đúng người dùng đã khởi tạo hàng đợi.
- Không phát sinh cập nhật tồn kho tại RPC này; hard-gate hạn dùng POS vẫn là mục chưa hoàn thành.

## Kiểm định chuẩn V3 & An toàn
- Build production thành công. ESLint riêng cho helper/service thành công; POS `.tsx` còn các lỗi lint có trước thay đổi (`no-explicit-any`, cập nhật state đồng bộ trong effect), còn cấu hình hiện tại bỏ qua file `.jsx`. Browser local tải được menu ở hai route POS; không bấm thanh toán và không ghi giao dịch Supabase.
- Chưa xác nhận migration trên PostgreSQL/staging. Cần xác nhận schema thật của `hnm_menu_items`, role và RLS trước khi áp dụng.
- Kiểm thử staging cần bao gồm tiền mặt ngoại tuyến → có mạng → đồng bộ đúng một lần, phiên người dùng khác, giá thay đổi sau khi tải menu, key dùng lại với payload khác, người dùng VIEWER, và tổng/tiền nhận không hợp lệ.
- UI không thêm emoji hoặc khẩu hiệu; định dạng in V3 không thuộc phạm vi thay đổi này.
