# Báo cáo thay đổi: Nền phiên bản và phê duyệt BOM

## Phân hệ / Tệp tin tác động
- `supabase/migrations/20261109007000_dish_bom_versions.sql`
- `supabase/tests/dish-bom-pglite.mjs`
- `PROJECT_ROADMAP.md`

## Nội dung kỹ thuật thay đổi
- Bổ sung `dish_bom_versions` và `dish_bom_items`, khóa ngoại tới `dishes.dish_id` và `ingredients.ingredient_id`. Mỗi món có nhiều phiên bản, tối đa một phiên bản được duyệt hiện hành; phiên bản cũ được lưu với trạng thái thay thế.
- `fn_create_dish_bom` tạo phiên bản nháp và các dòng nguyên liệu trong một giao dịch. `fn_approve_dish_bom` duyệt một bước bởi ADMIN, CHEF hoặc QA, lưu người và thời gian duyệt. Người tạo được phép duyệt nếu có một trong các vai trò này; chưa đặt yêu cầu hai người khác nhau.
- Cả hai RPC kiểm tra vai trò phía database, yêu cầu idempotency key và từ chối sử dụng lại key với nội dung/người khác. Ghi trực tiếp bị thu hồi đối với `authenticated`; RLS cho phép đọc.
- Định lượng và hao hụt tối đa sáu chữ số thập phân. Đơn vị của dòng BOM phải khớp chính xác `ingredients.unit`; không tự chuyển đổi đơn vị hay suy ra hao hụt từ tỷ lệ thu hồi net/gross.
- Duyệt kiểm tra lại đơn vị kho, từ chối duyệt nháp cũ hơn phiên bản hiện hành và giữ nguyên phiên bản hiện hành nếu duyệt thất bại. Migration dừng khi schema nền khác kiểu khóa đã xác định.

## Xác nhận liên thông dữ liệu
- Đầu vào hiện là danh mục món và nguyên liệu; đầu ra là dữ liệu phiên bản BOM được duyệt để tích hợp sau.
- Chưa có giao diện nhập hoặc duyệt, chưa nối RPC trạng thái lâm sàng/B1, chưa tính nhu cầu chính thức và chưa tạo phiếu xuất hay trừ kho FEFO. Đặc biệt, đơn vị kho có thể thay đổi sau khi duyệt; quy trình xuất tương lai phải kiểm tra lại và không được tự chuyển đổi.
- Migration kho cũ trong repository có giả định khác nhau về kiểu mã nguyên liệu và khóa phiếu xuất; cần xác minh schema Supabase thực, khóa đồng thời và kế toán trước khi tích hợp. Không tự tạo định lượng y tế hoặc ghi kho thật.

## Kiểm định chuẩn V3 & An toàn
- PGlite biệt lập với dữ liệu tổng hợp: kiểm tra BOM rỗng, nguyên liệu trùng/không tồn tại, đơn vị sai hoặc đổi trước khi duyệt, định lượng và hao hụt không hợp lệ, hoàn tác, vai trò không có quyền, chống ghi trực tiếp, retry, phiên bản cũ và duy nhất một bản hiện hành. Kiểm thử lâm sàng/QA PGlite hiện có cũng chạy đạt.
- Ví dụ công thức dự kiến: 50 suất × 0,1 kg/suất × (1 + 5/100) = 5,25 kg. Đây chỉ là phép tính thử trên dữ liệu giả lập, không phải định mức lâm sàng.
- Chưa chạy PostgreSQL/Supabase staging, RLS với JWT thật hoặc nhiều phiên đồng thời; chưa áp dụng migration và chưa ghi dữ liệu production. Không thay đổi giao diện hay bản in V3; không bổ sung emoji hoặc khẩu hiệu.
- Chạy lại khi có PGlite 0.5.15 trong thư mục kiểm thử riêng: đặt `PGLITE_MODULE` tới `@electric-sql/pglite/dist/index.js`, sau đó chạy `node supabase\tests\dish-bom-pglite.mjs` và `node supabase\tests\therapeutic-batch-pglite.mjs`.
