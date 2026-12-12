-- T-0012: siết role cho record_hospital_payment_v2 (người dùng duyệt 2026-12-12): ADMIN, MANAGER, FINANCE, KETOAN,
-- cùng tập role duyệt đề xuất (20261212020000). Chỉ thêm kiểm role vào bản v2 chưa có người dùng thật;
-- bản cũ record_hospital_payment chưa đổi (thu hồi quyền sau khi người dùng deploy frontend).

create or replace function public.record_hospital_payment_v2(
  p_invoice_id uuid,
  p_amount numeric,
  p_payment_date date,
  p_method text,
  p_reference text,
  p_idempotency_key text
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_key text := trim(coalesce(p_idempotency_key, ''));
  v_hash text;
  v_cached jsonb;
  v_invoice_total numeric;
  v_paid_before numeric;
  v_total_paid numeric;
  v_status text;
  v_payment_id uuid;
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;
  if not public.has_any_role(array['ADMIN', 'MANAGER', 'FINANCE', 'KETOAN']) then
    raise exception 'Không có quyền ghi nhận thu tiền' using errcode = '42501';
  end if;
  if v_key = '' then
    raise exception 'Thiếu khoá idempotency';
  end if;
  if p_invoice_id is null then
    raise exception 'Thiếu hoá đơn';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Số tiền không hợp lệ';
  end if;

  v_hash := md5(p_invoice_id::text || '|' || p_amount::text || '|' || coalesce(p_method, '') || '|' || coalesce(p_reference, ''));
  v_cached := public._hnm_idem_claim('record_hospital_payment_v2', v_uid::text, v_key, v_hash);
  if v_cached is not null then
    return v_cached;
  end if;

  select total_amount into v_invoice_total
  from public.hnm_hospital_invoices
  where id = p_invoice_id
  for update;
  if not found then
    raise exception 'Không tìm thấy hoá đơn';
  end if;

  select coalesce(sum(amount), 0) into v_paid_before
  from public.hnm_hospital_payments
  where invoice_id = p_invoice_id;

  if v_paid_before + p_amount > v_invoice_total then
    raise exception 'Số tiền thu (%) vượt phần còn lại của hoá đơn (%)', p_amount, v_invoice_total - v_paid_before;
  end if;

  insert into public.hnm_hospital_payments (invoice_id, amount, payment_date, payment_method, reference_number)
  values (p_invoice_id, p_amount, coalesce(p_payment_date, current_date), coalesce(nullif(trim(p_method), ''), 'TRANSFER'), p_reference)
  returning id into v_payment_id;

  v_total_paid := v_paid_before + p_amount;
  v_status := case when v_total_paid >= v_invoice_total then 'PAID' else 'PARTIAL' end;

  update public.hnm_hospital_invoices set status = v_status where id = p_invoice_id;

  v_result := jsonb_build_object(
    'success', true, 'payment_id', v_payment_id, 'status', v_status,
    'total_paid', v_total_paid, 'remaining', v_invoice_total - v_total_paid
  );
  perform public._hnm_idem_store('record_hospital_payment_v2', v_uid::text, v_key, v_result);
  return v_result;
end;
$$;

revoke all on function public.record_hospital_payment_v2(uuid, numeric, date, text, text, text) from public, anon;
grant execute on function public.record_hospital_payment_v2(uuid, numeric, date, text, text, text) to authenticated;
