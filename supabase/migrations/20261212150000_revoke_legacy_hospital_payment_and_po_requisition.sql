-- T-0008/T-0012: sau khi người dùng deploy frontend (2026-12-12), giao diện đã gọi bản v2:
--   record_hospital_payment_v2 (HospitalInvoiceManager.jsx), fn_create_po_from_requisition_v2 (MenuManager.tsx).
-- Thu hồi quyền gọi bản cũ không idempotent. Chỉ thu hồi quyền, không xoá; hoàn tác bằng GRANT EXECUTE ... TO authenticated.
-- v2 gọi bản cũ bên trong (security definer, chạy bằng chủ hàm) nên không bị ảnh hưởng.
do $$
declare
  v_sig text;
begin
  foreach v_sig in array array[
    'public.record_hospital_payment(uuid,numeric,date,text,text)',
    'public.fn_create_po_from_requisition(jsonb)'
  ]
  loop
    if to_regprocedure(v_sig) is not null then
      execute format('revoke all on function %s from public, anon, authenticated', v_sig);
    end if;
  end loop;
end;
$$;
