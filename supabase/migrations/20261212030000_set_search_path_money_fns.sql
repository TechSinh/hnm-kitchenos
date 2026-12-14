-- T-0011: đặt search_path cho 5 hàm security definer chưa có (đo trên production 2026-12-12: proconfig = null).
-- Chỉ ALTER FUNCTION (không tạo overload, không đổi thân hàm). Bỏ qua hàm không tồn tại (môi trường test).
do $$
declare
  v_sig text;
begin
  foreach v_sig in array array[
    'public.fn_record_supplier_payment(uuid,numeric,text,text)',
    'public.fn_supermarket_import(uuid,numeric,numeric,text)',
    'public.fn_supermarket_sale(uuid,numeric,text)',
    'public.fn_supermarket_transaction(uuid,uuid,character varying,numeric,text)',
    'public.record_hospital_payment(uuid,numeric,date,text,text)'
  ]
  loop
    if to_regprocedure(v_sig) is not null then
      execute format('alter function %s set search_path = public, pg_temp', v_sig);
    end if;
  end loop;
end;
$$;
