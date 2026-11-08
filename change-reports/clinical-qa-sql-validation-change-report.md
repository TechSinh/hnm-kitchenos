# Báo cáo thay đổi: Kiểm thử SQL lâm sàng và cổng QA biệt lập

## Phân hệ / Tệp tin tác động
- Migration QA/CCP: `supabase/migrations/20261109006000_batch_qa_hard_gate.sql`
- Migration mẻ và bàn giao lâm sàng: `supabase/migrations/20261107140000_therapeutic_order_batch_qa.sql`
- Kiểm thử SQL: `supabase/tests/therapeutic-batch-pglite.mjs`
- Roadmap: `PROJECT_ROADMAP.md`

## Nội dung kỹ thuật thay đổi
- Sửa cú pháp biểu thức `CASE` trong hàm ghi CCP; PostgreSQL báo lỗi biên dịch trước thay đổi.
- Tắt lại cờ transaction `hnm.therapeutic_status_rpc` sau cập nhật trạng thái y lệnh.
- Thêm kiểm thử chạy hai migration trên PGlite trong bộ nhớ với bảng nền và tài khoản giả lập; không đọc cấu hình Supabase hoặc dữ liệu bệnh nhân thật.

## Xác nhận liên thông dữ liệu
- Trên schema giả lập: y lệnh khớp món được gom vào mẻ; tên không khớp hoặc trùng món không tự gắn mẻ. Giao một phần giữ các y lệnh còn lại và retry cùng khóa không ghi hai lần.
- Cổng QA thiếu hoặc bị tắt từ chối bàn giao; thiếu CCP/kiểm thực gây rollback. Override được tiêu thụ cho từng lần giao; nếu chốt còn lại chưa đạt, transaction rollback cả trạng thái tiêu thụ.
- RPC giao mẻ chung bị từ chối với mẻ lâm sàng; VIEWER giả lập bị từ chối chuyển trạng thái. Khấu trừ BOM/FEFO chưa được triển khai hoặc xác nhận trong kiểm thử này.
- Rà soát điểm nối kế tiếp: màn món chưa lưu chi tiết công thức; màn hao hụt dựa trên tên nguyên liệu; schema tạo bảng BOM chưa có trong repository. `fn_start_production` hiện chưa được frontend gọi, chưa có idempotency và không tạo `stock_exports`; không coi việc chuyển trạng thái y lệnh là đã xuất kho.

## Cách chạy kiểm thử
- Yêu cầu Node.js và `@electric-sql/pglite` phiên bản `0.5.15`. Nếu chưa có gói, có thể cài vào một thư mục thử nghiệm riêng bằng `npm install --prefix <thư-mục-thử-nghiệm> --no-save --no-package-lock @electric-sql/pglite@0.5.15`.
- Trên PowerShell, đặt `$env:PGLITE_MODULE` tới tệp `node_modules\@electric-sql\pglite\dist\index.js` trong thư mục đó, sau đó chạy `node supabase\tests\therapeutic-batch-pglite.mjs` từ gốc dự án. Cũng có thể cài gói theo cách thông thường và chạy trực tiếp mà không đặt biến.

## Kiểm định chuẩn V3 & An toàn
- PGlite là PostgreSQL chạy trong WASM với schema giả lập và một kết nối; kết quả không xác nhận schema production, Supabase RLS, Realtime, khóa đồng thời hoặc hành vi nhiều phiên.
- PostgreSQL local/staging chưa được kiểm thử; chưa áp dụng migration hay ghi dữ liệu production. Không thay đổi giao diện hoặc định dạng in V3, không thêm emoji/khẩu hiệu.
