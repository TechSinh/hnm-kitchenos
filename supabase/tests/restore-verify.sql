-- Kiểm tra sau khi khôi phục vào project THỬ NGHIỆM (không chạy trên production).
-- Chạy trong SQL Editor của project hnm-restore-test, rồi so số liệu với bản ghi lúc dump.
-- Chỉ SELECT, không sửa dữ liệu.

-- 1. Số dòng các bảng quan trọng
select 'sales_transactions' as bang, count(*) as so_dong from public.sales_transactions
union all select 'inventory_batches', count(*) from public.inventory_batches
union all select 'stock_exports', count(*) from public.stock_exports
union all select 'fefo_export_requests', count(*) from public.fefo_export_requests
union all select 'fefo_export_allocations', count(*) from public.fefo_export_allocations
union all select 'ingredients', count(*) from public.ingredients
union all select 'dishes', count(*) from public.dishes
union all select 'dish_bom_versions', count(*) from public.dish_bom_versions
union all select 'dish_bom_items', count(*) from public.dish_bom_items
order by bang;

-- 2. Các hàm RPC quan trọng phải còn đủ (cột con_hay_mat phải là "con")
select ten_ham,
       case when exists (
         select 1 from pg_proc p
         join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = ten_ham
       ) then 'con' else 'MAT' end as con_hay_mat
from (values
  ('fn_process_export_fefo_v2'),
  ('fn_process_export_fefo_internal'),
  ('fn_create_pos_transaction'),
  ('fn_create_pos_transaction_device'),
  ('fn_transfer_stock'),
  ('fn_create_stocktake_draft'),
  ('fn_submit_stocktake'),
  ('fn_approve_stocktake'),
  ('fn_create_dish_bom'),
  ('fn_cancel_stock_issue')
) as t(ten_ham);

-- 3. RLS phải còn bật trên các bảng nghiệp vụ (số bảng chưa bật RLS nên là 0 hoặc đã biết lý do)
select count(*) as bang_chua_bat_rls
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;

-- 4. Đối chiếu tồn: tổng lô so với tồn tổng (lệch là thông tin theo dõi, đã biết là 2 nguồn sự thật)
select count(*) as so_nguyen_lieu_lech
from public.ingredients i
left join (
  select ingredient_id, sum(qty) as tong_lo
  from public.inventory_batches
  group by ingredient_id
) b on b.ingredient_id = i.ingredient_id
where coalesce(i.stock_quantity, 0) <> coalesce(b.tong_lo, 0);

-- 5. Giao dịch mới nhất phải gần thời điểm dump
select max(created_at) as giao_dich_moi_nhat from public.sales_transactions;
