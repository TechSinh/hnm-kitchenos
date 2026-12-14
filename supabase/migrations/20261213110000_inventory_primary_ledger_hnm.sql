-- T-0017: chốt SỔ CHÍNH tồn kho = bộ legacy hnm_ingredients / hnm_inventory_batches. File viết 2026-12-13, CHƯA apply production.
--
-- Căn cứ (truy vấn chỉ đọc production + grep src/ 2026-12-13): nhập phiếu v2 (fn_receive_ingredient_batch_v2 ->
-- fn_internal_receive_hnm_batch), nhập PO, xuất kho (fn_issue_ingredient_batch: FEFO, FOR UPDATE, khoá chống trùng),
-- chuyển kho, hao hụt, sản xuất, dashboard và kiểm kê đều đọc/ghi bộ hnm_*. Bộ live (ingredients / inventory_batches)
-- 0 lô, chỉ còn fn_process_export_fefo_v2/internal (không có nơi gọi trong src/) ghi vào đó -> nguy cơ ghi nhầm sổ.
--
-- 1. CHECK không âm trên bộ chính (production: 0 giá trị âm ở cả hai bảng).
-- 2. Thu hồi quyền fn_process_export_fefo_v2 / fn_process_export_fefo_internal (hoàn tác = GRANT EXECUTE ... TO authenticated).
-- 3. Ghi chú trên bảng live: dự phòng, không dùng.
-- Không xoá bảng/hàm, không đụng dữ liệu. Chạy lặp được. Không sửa migration cũ.

-- 1
do $$
begin
  if to_regclass('public.hnm_ingredients') is not null
     and not exists (select 1 from pg_constraint where conname = 'ck_hnm_ingredients_stock_nonneg'
                     and conrelid = 'public.hnm_ingredients'::regclass) then
    alter table public.hnm_ingredients
      add constraint ck_hnm_ingredients_stock_nonneg check (stock_quantity >= 0);
  end if;
  if to_regclass('public.hnm_inventory_batches') is not null
     and not exists (select 1 from pg_constraint where conname = 'ck_hnm_inventory_batches_qty_nonneg'
                     and conrelid = 'public.hnm_inventory_batches'::regclass) then
    alter table public.hnm_inventory_batches
      add constraint ck_hnm_inventory_batches_qty_nonneg check (qty >= 0);
  end if;
end $$;

-- 2
do $$
begin
  if to_regprocedure('public.fn_process_export_fefo_v2(uuid,text,date,text,text,jsonb,text[])') is not null then
    revoke all on function public.fn_process_export_fefo_v2(uuid, text, date, text, text, jsonb, text[])
      from public, anon, authenticated;
  end if;
  if to_regprocedure('public.fn_process_export_fefo_internal(uuid,text,date,text,text,jsonb,text[])') is not null then
    revoke all on function public.fn_process_export_fefo_internal(uuid, text, date, text, text, jsonb, text[])
      from public, anon, authenticated;
  end if;
end $$;

-- 3
do $$
begin
  if to_regclass('public.ingredients') is not null then
    comment on table public.ingredients is
      'DỰ PHÒNG, KHÔNG DÙNG (T-0017): sổ chính tồn kho là hnm_ingredients/hnm_inventory_batches.';
  end if;
  if to_regclass('public.inventory_batches') is not null then
    comment on table public.inventory_batches is
      'DỰ PHÒNG, KHÔNG DÙNG (T-0017): sổ chính tồn kho là hnm_ingredients/hnm_inventory_batches.';
  end if;
end $$;

notify pgrst, 'reload schema';
