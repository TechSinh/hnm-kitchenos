-- Supabase advisor duplicate_index (production 2026-12-14): 5 cặp chỉ mục UNIQUE trùng hệt nhau (cùng bảng, cùng cột/biểu thức, cùng điều kiện).
-- Mỗi cặp xóa bản KHÔNG gắn ràng buộc, giữ bản có ràng buộc (pkey/unique constraint) hoặc bản được ON CONFLICT dùng.
-- Đã truy vấn production trước khi viết: các bản bị xóa có conname = null (không phải ràng buộc), không dòng pg_depend loại 'n'.
-- Không cascade: nếu có FK nào phụ thuộc thì lệnh lỗi và cả migration rollback, không đứt ngầm. Vẫn còn đúng 1 chỉ mục unique mỗi cặp nên ràng buộc duy nhất không hở.
-- Idempotent (if exists).
-- Hoàn tác (định nghĩa chính xác trên production):
--   create unique index hnm_approval_requests_code_uidx on public.hnm_approval_requests (request_code);
--   create unique index uq_hnm_diet_bom_item_clean on public.hnm_diet_bom_items (upper(btrim(diet_code_full)), upper(btrim(dish_name)), upper(btrim(material_code)));
--   create unique index uq_hnm_dishes_id on public.hnm_dishes (id);
--   create unique index products_product_id_unique on public.products (product_id);
--   create unique index idx_sales_transactions_idempotency_key on public.sales_transactions (idempotency_key) where idempotency_key is not null;
drop index if exists public.hnm_approval_requests_code_uidx;
drop index if exists public.uq_hnm_diet_bom_item_clean;
drop index if exists public.uq_hnm_dishes_id;
drop index if exists public.products_product_id_unique;
drop index if exists public.idx_sales_transactions_idempotency_key;
