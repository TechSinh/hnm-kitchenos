-- =====================================================================
-- MIGRATION: 20261130000011_supplier_payment_rpc.sql
-- Mục đích: Đưa việc ghi nhận thanh toán nhà cung cấp qua RPC có kiểm tra vai trò, kiểm tra dữ liệu
--           và khóa idempotency, thay cho lệnh INSERT trực tiếp từ giao diện.
-- Phạm vi:  Chỉ BỔ SUNG (cột idempotency_key, chỉ mục duy nhất, 2 hàm RPC). Chưa thu hồi quyền ghi trực tiếp
--           để giao diện cũ vẫn chạy trong lúc chuyển đổi; việc thu hồi thực hiện ở migration sau khi
--           giao diện mới đã được triển khai. Chạy lặp lại an toàn.
-- =====================================================================

begin;

alter table public.hnm_supplier_payments add column if not exists idempotency_key text;
create unique index if not exists hnm_supplier_payments_idempotency_key_idx
  on public.hnm_supplier_payments (idempotency_key)
  where idempotency_key is not null;

alter table public.supplier_payments add column if not exists idempotency_key text;
create unique index if not exists supplier_payments_idempotency_key_idx
  on public.supplier_payments (idempotency_key)
  where idempotency_key is not null;

-- ---------------------------------------------------------------------
-- 1. Thanh toán tổng hợp theo nhà cung cấp (màn hình Đối soát & Công nợ, bảng hnm_supplier_payments)
-- ---------------------------------------------------------------------
create or replace function public.fn_record_hnm_supplier_payment(
  p_supplier_name text,
  p_amount numeric,
  p_notes text,
  p_idempotency_key text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_notes text := nullif(btrim(coalesce(p_notes, '')), '');
  v_key text := btrim(coalesce(p_idempotency_key, ''));
  v_existing public.hnm_supplier_payments%rowtype;
  v_payment_id uuid := gen_random_uuid();
begin
  if auth.uid() is null
    or not public.has_any_role(array['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'FINANCE', 'KETOAN', 'ACCOUNTANT']) then
    raise exception 'Không có quyền ghi nhận thanh toán nhà cung cấp (yêu cầu vai trò Kế toán, Tài chính hoặc Quản lý).'
      using errcode = '42501';
  end if;
  if v_key = '' then
    raise exception 'Thiếu khóa idempotency cho khoản thanh toán nhà cung cấp.';
  end if;
  if btrim(coalesce(p_supplier_name, '')) = '' then
    raise exception 'Thiếu tên nhà cung cấp của khoản thanh toán.';
  end if;
  if p_amount is null
    or p_amount in ('NaN'::numeric, 'Infinity'::numeric, '-Infinity'::numeric)
    or p_amount <= 0 then
    raise exception 'Số tiền thanh toán phải là số hữu hạn lớn hơn 0.';
  end if;

  perform pg_advisory_xact_lock(hashtext('hnm_supplier_payment:' || v_key));

  select * into v_existing
  from public.hnm_supplier_payments
  where idempotency_key = v_key;

  if found then
    if v_existing.supplier_name::text <> p_supplier_name
      or v_existing.amount <> p_amount
      or v_existing.notes is distinct from v_notes then
      raise exception 'Khóa idempotency đã được dùng cho một khoản thanh toán khác. Vui lòng tải lại dữ liệu công nợ để kiểm tra trước khi ghi tiếp.';
    end if;
    return jsonb_build_object('success', true, 'payment_id', v_existing.id, 'duplicate', true);
  end if;

  -- Giữ đúng tên như trên đơn mua hàng (không cắt khoảng trắng) để bảng tổng hợp công nợ khớp theo tên.
  if not exists (select 1 from public.hnm_purchase_orders po where po.supplier_name::text = p_supplier_name)
    and not exists (select 1 from public.hnm_supplier_payments sp where sp.supplier_name::text = p_supplier_name) then
    raise exception 'Không tìm thấy nhà cung cấp "%" trong đơn mua hàng hoặc lịch sử thanh toán.', p_supplier_name;
  end if;

  insert into public.hnm_supplier_payments (id, supplier_name, amount, notes, created_at, idempotency_key)
  values (v_payment_id, p_supplier_name, p_amount, v_notes, now(), v_key);

  return jsonb_build_object('success', true, 'payment_id', v_payment_id, 'duplicate', false);
end;
$$;

-- ---------------------------------------------------------------------
-- 2. Thanh toán theo từng đơn mua hàng (bảng supplier_payments)
--    Máy chủ chưa đối chiếu số tiền với công nợ còn lại của PO; giao diện vẫn chặn vượt nợ trước khi gọi.
-- ---------------------------------------------------------------------
create or replace function public.fn_record_po_supplier_payment(
  p_po_id text,
  p_supplier_id uuid,
  p_amount numeric,
  p_payment_method text,
  p_notes text,
  p_idempotency_key text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_po_id text := btrim(coalesce(p_po_id, ''));
  v_method text := nullif(btrim(coalesce(p_payment_method, '')), '');
  v_notes text := nullif(btrim(coalesce(p_notes, '')), '');
  v_key text := btrim(coalesce(p_idempotency_key, ''));
  v_existing public.supplier_payments%rowtype;
  v_payment_id uuid := gen_random_uuid();
begin
  if auth.uid() is null
    or not public.has_any_role(array['ADMIN', 'QUẢN TRỊ VIÊN', 'MANAGER', 'CHUTICH', 'FINANCE', 'KETOAN', 'ACCOUNTANT']) then
    raise exception 'Không có quyền ghi nhận thanh toán nhà cung cấp (yêu cầu vai trò Kế toán, Tài chính hoặc Quản lý).'
      using errcode = '42501';
  end if;
  if v_key = '' then
    raise exception 'Thiếu khóa idempotency cho khoản thanh toán nhà cung cấp.';
  end if;
  if v_po_id = '' then
    raise exception 'Thiếu mã đơn mua hàng (PO) của khoản thanh toán.';
  end if;
  if p_amount is null
    or p_amount in ('NaN'::numeric, 'Infinity'::numeric, '-Infinity'::numeric)
    or p_amount <= 0 then
    raise exception 'Số tiền thanh toán phải là số hữu hạn lớn hơn 0.';
  end if;

  perform pg_advisory_xact_lock(hashtext('po_supplier_payment:' || v_key));

  select * into v_existing
  from public.supplier_payments
  where idempotency_key = v_key;

  if found then
    if v_existing.po_id is distinct from v_po_id
      or v_existing.supplier_id is distinct from p_supplier_id
      or v_existing.amount <> p_amount
      or v_existing.payment_method is distinct from v_method
      or v_existing.notes is distinct from v_notes then
      raise exception 'Khóa idempotency đã được dùng cho một khoản thanh toán khác. Vui lòng tải lại dữ liệu công nợ để kiểm tra trước khi ghi tiếp.';
    end if;
    return jsonb_build_object('success', true, 'payment_id', v_existing.id, 'duplicate', true);
  end if;

  insert into public.supplier_payments (
    id, po_id, supplier_id, amount, payment_method, payment_date, notes, created_at, idempotency_key
  )
  values (
    v_payment_id, v_po_id, p_supplier_id, p_amount, v_method,
    (now() at time zone 'Asia/Ho_Chi_Minh')::date, v_notes, now(), v_key
  );

  return jsonb_build_object('success', true, 'payment_id', v_payment_id, 'duplicate', false);
end;
$$;

revoke all on function public.fn_record_hnm_supplier_payment(text, numeric, text, text) from public, anon;
revoke all on function public.fn_record_po_supplier_payment(text, uuid, numeric, text, text, text) from public, anon;
grant execute on function public.fn_record_hnm_supplier_payment(text, numeric, text, text) to authenticated;
grant execute on function public.fn_record_po_supplier_payment(text, uuid, numeric, text, text, text) to authenticated;

notify pgrst, 'reload schema';

commit;
