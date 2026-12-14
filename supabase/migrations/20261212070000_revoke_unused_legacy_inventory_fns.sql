-- T-0012/T-0008: thu hồi quyền gọi 3 hàm kho cũ không còn ai dùng (rà 2026-12-12).
-- Căn cứ:
--  * src/ không gọi fn_process_export, fn_receive_ingredient_batch (giao diện dùng fn_receive_ingredient_batch_v2
--    và fn_process_export_fefo_v2); fn_consume_batch chỉ có wrapper consumeBatch() trong traceabilityService.ts, không nơi nào gọi.
--  * Không hàm public nào khác tham chiếu tới chúng (pg_proc.prosrc); supabase/functions, api, scripts, tests không gọi.
--  * Rủi ro nếu để mở: fn_consume_batch nhận p_performed_by từ client (giả mạo người xuất), không kiểm role, không idempotent;
--    fn_process_export không idempotent (trùng mã phiếu mới lỗi, nhưng thử lại với mã khác sẽ trừ kho hai lần);
--    fn_receive_ingredient_batch sinh mã lô ngẫu nhiên nên gọi lại sẽ nhập kho hai lần.
-- Chỉ thu hồi quyền (hoàn tác bằng GRANT EXECUTE ... TO authenticated); không xoá hàm.
do $$
declare
  v_sig text;
begin
  foreach v_sig in array array[
    'public.fn_consume_batch(text,numeric,character varying,uuid,uuid,text)',
    'public.fn_process_export(text,date,text,text,jsonb)',
    'public.fn_receive_ingredient_batch(text,text,numeric,date,numeric,timestamp with time zone)'
  ]
  loop
    if to_regprocedure(v_sig) is not null then
      execute format('revoke all on function %s from public, anon, authenticated', v_sig);
    end if;
  end loop;
end;
$$;
