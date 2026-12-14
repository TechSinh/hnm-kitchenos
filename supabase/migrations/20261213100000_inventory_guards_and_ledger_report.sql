-- T-0015 (giai đoạn 2, phần không cần quyết định nghiệp vụ). Chỉ có file, CHƯA apply production.
--
-- 1. Thu hồi quyền fn_start_production: hàm cũ trừ tồn tổng bằng greatest(..., 0) nên che lệch giữa
--    tồn tổng và tổng lô; không có nơi gọi trong src/ (kiểm bằng grep 2026-12-13). Hoàn tác = GRANT EXECUTE.
-- 2. Đặt search_path cho fn_process_export_fefo_v2 (production hiện không có cấu hình này).
-- 3. CHECK không âm trên bộ bảng đang sống (ingredients, inventory_batches). Production 2026-12-13:
--    398 mã, 0 lô, không có số âm, nên thêm ràng buộc không làm hỏng dữ liệu hiện có.
-- 4. fn_inventory_ledger_report(): báo cáo CHỈ ĐỌC so sánh tồn tổng với tổng lô ở CẢ HAI bộ bảng
--    (live: ingredients/inventory_batches; legacy: hnm_ingredients/hnm_inventory_batches), vì
--    nhập/xuất kho ghi bộ live còn kiểm kê ghi bộ legacy.
-- Không sửa file migration cũ. Chạy lặp được.

-- 1
do $$
begin
  if to_regprocedure('public.fn_start_production(uuid,jsonb)') is not null then
    revoke all on function public.fn_start_production(uuid, jsonb) from public, anon, authenticated;
  end if;
end $$;

-- 2
do $$
begin
  if to_regprocedure('public.fn_process_export_fefo_v2(uuid,text,date,text,text,jsonb,text[])') is not null then
    alter function public.fn_process_export_fefo_v2(uuid, text, date, text, text, jsonb, text[])
      set search_path = public, pg_temp;
  end if;
end $$;

-- 3
do $$
begin
  if to_regclass('public.ingredients') is not null
     and not exists (select 1 from pg_constraint where conname = 'ck_ingredients_stock_nonneg'
                     and conrelid = 'public.ingredients'::regclass) then
    alter table public.ingredients
      add constraint ck_ingredients_stock_nonneg check (stock_quantity >= 0);
  end if;
  if to_regclass('public.inventory_batches') is not null
     and not exists (select 1 from pg_constraint where conname = 'ck_inventory_batches_qty_nonneg'
                     and conrelid = 'public.inventory_batches'::regclass) then
    alter table public.inventory_batches
      add constraint ck_inventory_batches_qty_nonneg check (qty >= 0);
  end if;
end $$;

-- 4
create or replace function public.fn_inventory_ledger_report()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_live jsonb;
  v_legacy jsonb;
begin
  if auth.uid() is null
     or not public.has_any_role(array['ADMIN', 'MANAGER', 'FINANCE', 'KETOAN', 'KHO']) then
    raise exception 'Không có quyền xem báo cáo đối soát tồn kho';
  end if;

  if to_regclass('public.ingredients') is not null and to_regclass('public.inventory_batches') is not null then
    select jsonb_build_object(
      'ingredients', (select count(*) from public.ingredients),
      'batches', (select count(*) from public.inventory_batches),
      'stock_sum', (select coalesce(sum(stock_quantity), 0) from public.ingredients),
      'batch_sum', (select coalesce(sum(qty), 0) from public.inventory_batches),
      'drift_rows', (select count(*) from (
          select i.ingredient_id from public.ingredients i
          where abs(coalesce(i.stock_quantity, 0)
                - coalesce((select sum(b.qty) from public.inventory_batches b where b.ingredient_id = i.ingredient_id), 0)) > 0.0001) d),
      'drift_sample', coalesce((select jsonb_agg(x) from (
          select i.ingredient_id::text as ingredient_id, i.stock_quantity,
                 coalesce((select sum(b.qty) from public.inventory_batches b where b.ingredient_id = i.ingredient_id), 0) as batch_sum
          from public.ingredients i
          where abs(coalesce(i.stock_quantity, 0)
                - coalesce((select sum(b.qty) from public.inventory_batches b where b.ingredient_id = i.ingredient_id), 0)) > 0.0001
          order by 1 limit 50) x), '[]'::jsonb))
    into v_live;
  end if;

  if to_regclass('public.hnm_ingredients') is not null and to_regclass('public.hnm_inventory_batches') is not null then
    select jsonb_build_object(
      'ingredients', (select count(*) from public.hnm_ingredients),
      'batches', (select count(*) from public.hnm_inventory_batches),
      'stock_sum', (select coalesce(sum(stock_quantity), 0) from public.hnm_ingredients),
      'batch_sum', (select coalesce(sum(qty), 0) from public.hnm_inventory_batches),
      'drift_rows', (select count(*) from (
          select i.ingredient_id from public.hnm_ingredients i
          where abs(coalesce(i.stock_quantity, 0)
                - coalesce((select sum(b.qty) from public.hnm_inventory_batches b where b.ingredient_id = i.ingredient_id), 0)) > 0.0001) d),
      'drift_sample', coalesce((select jsonb_agg(x) from (
          select i.ingredient_id::text as ingredient_id, i.stock_quantity,
                 coalesce((select sum(b.qty) from public.hnm_inventory_batches b where b.ingredient_id = i.ingredient_id), 0) as batch_sum
          from public.hnm_ingredients i
          where abs(coalesce(i.stock_quantity, 0)
                - coalesce((select sum(b.qty) from public.hnm_inventory_batches b where b.ingredient_id = i.ingredient_id), 0)) > 0.0001
          order by 1 limit 50) x), '[]'::jsonb))
    into v_legacy;
  end if;

  return jsonb_build_object('live', v_live, 'legacy_hnm', v_legacy, 'generated_at', clock_timestamp());
end;
$$;

revoke all on function public.fn_inventory_ledger_report() from public, anon;
grant execute on function public.fn_inventory_ledger_report() to authenticated;

notify pgrst, 'reload schema';
