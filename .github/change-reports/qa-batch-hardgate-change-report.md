# Báo cáo thay đổi Hard-gate QA theo mẻ sản xuất

## Thay đổi
- Gắn `production_batch_id` vào nhật ký CCP và bảng Kiểm thực 3 bước.
- Thêm lựa chọn mẻ sản xuất trong màn hình CCP và Kiểm thực 3 bước.
- Thêm RPC `fn_deliver_production_batch` bảo vệ bàn giao mẻ sản xuất.
- Thêm trigger `enforce_batch_delivery_qa` kiểm tra server-side:
  - Có ít nhất một nhật ký CCP đạt của đúng mẻ.
  - Có đủ 3 bước Kiểm thực thuộc đúng mẻ.

## Xác minh
- Migration production áp dụng thành công.
- Cột liên kết đã tồn tại trên hai bảng QA.
- Trigger bàn giao đã tồn tại trên `production_batches`.
- Frontend production build thành công.
