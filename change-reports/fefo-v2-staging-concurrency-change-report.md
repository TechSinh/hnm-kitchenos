# Báo cáo thay đổi: RPC xuất FEFO thử nghiệm

## Phân hệ / Tệp tin tác động
- `supabase/migrations/20261109009000_fefo_export_v2.sql`
- `supabase/tests/fefo-v2-staging-prefix.sql`, `supabase/tests/fefo-v2-staging-suffix.sql`
- `supabase/tests/fefo-v2-concurrent-first.sql`, `supabase/tests/fefo-v2-concurrent-second.sql`
- `supabase/tests/fefo-v2-concurrent-lot-first.sql`, `supabase/tests/fefo-v2-concurrent-lot-second.sql`, `supabase/tests/fefo-v2-staging-cleanup.sql`
- `PROJECT_ROADMAP.md`

## Nội dung kỹ thuật thay đổi
- Thêm RPC `fn_process_export_fefo_v2`, chỉ cho ADMIN/CHEF/WAREHOUSE, yêu cầu idempotency key, chuẩn hóa và gộp nguyên liệu trùng, khóa nguyên liệu và lô theo thứ tự cố định. Không xuất lô hết hạn tại ngày hiện tại hoặc ngày phiếu, tính giá trị theo từng lô và ghi `fefo_export_allocations`.
- Nếu thiếu tồn tổng, thiếu lô hoặc thiếu đơn giá hợp lệ, toàn giao dịch rollback. Retry cùng nội dung và người tạo trả lại cùng phiếu; key dùng cho nội dung khác bị từ chối. Các bảng request và phân bổ không cho ghi trực tiếp bởi `authenticated`.
- RPC mới không thay thế `fn_process_export` hoặc `fn_start_production`, không được giao diện gọi và chưa dùng BOM. Đây là phần nền thử nghiệm, không phải hoàn thiện luồng B1–FEFO.

## Xác nhận liên thông dữ liệu
- Đầu vào hiện là danh mục nguyên liệu, tồn tổng và lô kho; đầu ra là `stock_exports`, `fefo_export_requests`, `fefo_export_allocations` và biến động kho trong cùng transaction. Chưa liên kết y lệnh, số suất, BOM được duyệt hoặc hạch toán P&L.
- Production vẫn có RPC xuất cũ và chính sách `inventory_batches_authenticated`/`stock_exports_authenticated` cho phép ghi trực tiếp. Các đường đó chưa đồng bộ với RPC mới; không thể khẳng định tính toàn vẹn kho toàn hệ thống. Schema staging chỉ là fixture rút gọn theo cột quan sát, không thay thế schema/RLS/trigger production.
- Migration yêu cầu khóa nguyên liệu UUID và `stock_exports.export_id` UUID; nhánh migration nền và BOM trước đó giả định kiểu khác. Chưa áp dụng migration vào production hoặc thiết lập lịch sử migration staging.

## Kiểm định chuẩn V3 & An toàn
- PostgreSQL 17 staging, dữ liệu tổng hợp: hai dòng cùng nguyên liệu được gộp; 5 kg xuất 3 kg từ lô gần hạn và 2 kg từ lô tiếp theo, bỏ qua lô hết hạn; giá trị 70, retry không xuất trùng. Kiểm tra thiếu hàng rollback cả phiếu/tồn, sai quyền, thiếu dòng, số lượng quá ba chữ số thập phân, và chặn ghi trực tiếp bảng phân bổ.
- Hai phiên đồng thời cùng yêu cầu 8 kg khi chỉ có 10 kg lô khả dụng: một phiên thành công, phiên còn lại bị từ chối. Lặp lại với tồn tổng giả lập dư nhưng tồn lô thiếu: phiên thứ hai báo thiếu lô, không tạo phiếu hay trừ tồn. Không coi thử nghiệm giới hạn này là chứng minh tương thích với các đường ghi cũ.
- Test fixture có guard, đã xóa riêng các bảng/RPC và tài khoản tổng hợp sau kiểm thử; truy vấn độc lập xác nhận không còn fixture. Không ghi dữ liệu production. Không thay đổi giao diện hoặc bản in V3; không thêm emoji/khẩu hiệu.
