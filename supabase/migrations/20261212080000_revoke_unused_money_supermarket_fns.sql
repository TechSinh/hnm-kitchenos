-- T-0008/T-0012: thu hồi quyền gọi 3 hàm không còn ai dùng (rà 2026-12-12).
--  * fn_supermarket_import, fn_supermarket_sale: ghi cột item_id/notes không có trên hnm_supermarket_transactions
--    (bảng có product_id/note) nên sẽ lỗi khi chạy; giao diện chỉ dùng fn_supermarket_transaction_v2.
--  * fn_record_supplier_payment: chỉ 3 hook không ai import gọi nó (useSupplierDebts.js x2, useDebtReconciliation.js);
--    giao diện thật dùng fn_record_hnm_supplier_payment / fn_record_po_supplier_payment (đã idempotent).
--    Bản này không idempotent, không kiểm role, nhận số tiền âm.
-- Không hàm public nào khác tham chiếu tới chúng. Chỉ thu hồi quyền, không xoá; hoàn tác bằng GRANT EXECUTE.
do $$
declare
  v_sig text;
begin
  foreach v_sig in array array[
    'public.fn_supermarket_import(uuid,numeric,numeric,text)',
    'public.fn_supermarket_sale(uuid,numeric,text)',
    'public.fn_record_supplier_payment(uuid,numeric,text,text)'
  ]
  loop
    if to_regprocedure(v_sig) is not null then
      execute format('revoke all on function %s from public, anon, authenticated', v_sig);
    end if;
  end loop;
end;
$$;
