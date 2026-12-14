-- HOÀN TÁC bước 2 (NHAP_item_master_v3_step2_protein.sql). Chạy lại nhiều lần an toàn.
-- Chỉ gỡ liên kết và xóa 15 mã RM-PR-001..015-KG; không đụng dữ liệu ingredients khác.
update public.ingredients i
   set master_sku_id = null
  from public.item_master im
 where i.master_sku_id = im.id
   and im.sku_code ~ '^RM-PR-0(0[1-9]|1[0-5])-KG$';

delete from public.item_master
 where sku_code ~ '^RM-PR-0(0[1-9]|1[0-5])-KG$'
   and status = 'DRAFT';
