-- Siết ghi thẳng 2 bảng kho siêu thị (anh Sinh duyệt "siết 2 policy" 2026-12-15, T-0118).
-- Trước: policy ALL cho CASHIER/THUNGAN... ghi thẳng bảng, vòng qua cổng role của fn_supermarket_transaction_v2.
-- Sau: chỉ còn policy đọc cho authenticated; mọi ghi đi qua hàm security definer (chủ postgres, không FORCE RLS).
-- Frontend chỉ SELECT hai bảng này (src/features/inventory/useSupermarketWarehouse.js:14,20).
-- Hai bảng không được tạo trong chuỗi migration (chỉ có trên production), nên bọc to_regclass như 20261128000001.

do $$
declare
  t text;
begin
  foreach t in array array['hnm_supermarket_transactions', 'hnm_supermarket_items'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop policy if exists %I on public.%I',
        case t when 'hnm_supermarket_transactions' then 'rbac_supermarket_tx_write' else 'rbac_supermarket_items_write' end, t);
      execute format('revoke insert, update, delete, truncate on public.%I from public, anon, authenticated', t);
    end if;
  end loop;
end $$;
