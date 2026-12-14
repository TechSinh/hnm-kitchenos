-- HOÀN TÁC bước 1 (NHAP_item_master_v3_step1.sql). Chạy SAU khi đã hoàn tác bước 2. Chạy lại nhiều lần an toàn.
-- Cảnh báo: xóa bảng item_master và item_master_units. Chỉ chạy khi chưa có dữ liệu cần giữ.
do $$ begin
  if to_regclass('public.ingredients') is not null then
    alter table public.ingredients drop column if exists master_sku_id;
  end if;
  if to_regclass('public.products') is not null then
    alter table public.products drop column if exists master_sku_id;
  end if;
  if to_regclass('public.hnm_supermarket_items') is not null then
    alter table public.hnm_supermarket_items drop column if exists master_sku_id;
  end if;
end $$;

drop table if exists public.item_master_units;
drop table if exists public.item_master;
drop function if exists public.trg_item_master_guard();
