-- HOÀN TÁC 20261215080000: không có gì để hoàn tác. Migration chỉ tạo lại fn_checkout_mart_pos giống hệt bản đang chạy trên production
-- (đọc bằng pg_get_functiondef 2026-12-15) và đặt lại grant như ACL cũ. Không đổi dữ liệu, không đổi hành vi.
-- Không drop hàm: POS siêu thị (MartCatalog, posOutbox) đang gọi nó.
select 1;
