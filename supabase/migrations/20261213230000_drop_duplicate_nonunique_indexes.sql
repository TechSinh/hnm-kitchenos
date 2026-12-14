-- Supabase advisor duplicate_index (production 2026-12-14): 5 chỉ mục không-unique trùng hệt một chỉ mục unique/khóa chính cùng cột.
-- Chỉ mục trùng làm chậm ghi và tốn dung lượng, không có lợi cho đọc vì bản unique đã phục vụ cùng truy vấn.
-- Chỉ xóa bản KHÔNG unique (không thể là ràng buộc nên không đứt FK/ON CONFLICT). Các cặp cùng unique (hnm_approval_requests, hnm_dishes,
-- products, sales_transactions, hnm_diet_bom_items) được giữ nguyên vì có thể đang chống một ràng buộc hoặc FK.
-- Idempotent (if exists). Hoàn tác: create index <tên> on <bảng>(<cột>) (định nghĩa xem ở migration đã tạo chỉ mục đó).
drop index if exists public.idx_hnm_ingredients_id;
drop index if exists public.idx_hnm_staff_profiles_emp;
drop index if exists public.idx_issues_code;
drop index if exists public.idx_issues_date;
drop index if exists public.idx_hnm_ingredient_mappings_temp;
