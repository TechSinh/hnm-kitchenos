create table public.hnm_canteen_pos_reconciliations (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  created_by uuid not null references auth.users(id) on delete restrict,
  shift_date date not null,
  floor smallint not null check (floor in (2,4)),
  opening_cash numeric(14,0) not null check (opening_cash >= 0),
  counted_cash numeric(14,0) not null check (counted_cash >= 0),
  transfer_amount numeric(14,0) not null check (transfer_amount >= 0),
  pos_revenue numeric(16,2) not null,
  transaction_count bigint not null,
  unassigned_count bigint not null,
  variance_amount numeric(16,2) not null,
  created_at timestamptz not null default clock_timestamp()
);
alter table public.hnm_canteen_pos_reconciliations enable row level security;
revoke all on public.hnm_canteen_pos_reconciliations from public, anon, authenticated;
grant select on public.hnm_canteen_pos_reconciliations to authenticated;
create policy canteen_reconciliation_read on public.hnm_canteen_pos_reconciliations for select to authenticated
  using (public.get_user_role(auth.uid()) in ('ADMIN','CASHIER'));

create function public.fn_canteen_pos_summary(p_date date,p_floor smallint)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare revenue numeric; n bigint; unassigned bigint; invalid_count bigint;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','CASHIER') then
    raise exception 'Không có quyền xem doanh thu đối soát POS';
  end if;
  if p_date is null or not isfinite(p_date) or p_floor is null or p_floor not in (2,4) then raise exception 'Ngày hoặc tầng đối soát không hợp lệ'; end if;
  select count(*), coalesce(sum(total_gross_amount),0), count(*) filter (where total_gross_amount is null or total_gross_amount < 0)
    into n,revenue,invalid_count from public.sales_transactions
    where status='COMPLETED' and floor=p_floor
      and created_at >= ((p_date + time '11:00') at time zone 'Asia/Ho_Chi_Minh')
      and created_at < ((p_date + time '13:00') at time zone 'Asia/Ho_Chi_Minh');
  if invalid_count > 0 then raise exception 'Doanh thu POS có giao dịch thiếu hoặc sai số tiền'; end if;
  select count(*) into unassigned from public.sales_transactions
    where status='COMPLETED' and floor is null
      and created_at >= ((p_date + time '11:00') at time zone 'Asia/Ho_Chi_Minh')
      and created_at < ((p_date + time '13:00') at time zone 'Asia/Ho_Chi_Minh');
  return jsonb_build_object('revenue',revenue::text,'transaction_count',n,'unassigned_count',unassigned);
end $$;

create function public.fn_record_canteen_reconciliation(p_key uuid,p_date date,p_floor smallint,p_opening numeric,p_cash numeric,p_transfer numeric)
returns public.hnm_canteen_pos_reconciliations language plpgsql security definer set search_path=public,pg_temp as $$
declare item public.hnm_canteen_pos_reconciliations; summary jsonb; revenue numeric;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','CASHIER') then raise exception 'Không có quyền ghi đối soát POS'; end if;
  if p_key is null or p_date is null or not isfinite(p_date) or p_floor is null or p_floor not in (2,4)
    or p_opening is null or p_cash is null or p_transfer is null
    or p_opening::text in ('NaN','Infinity','-Infinity') or p_cash::text in ('NaN','Infinity','-Infinity') or p_transfer::text in ('NaN','Infinity','-Infinity')
    or p_opening < 0 or p_cash < 0 or p_transfer < 0 or p_opening > 1000000000000 or p_cash > 1000000000000 or p_transfer > 1000000000000
    or p_opening <> trunc(p_opening) or p_cash <> trunc(p_cash) or p_transfer <> trunc(p_transfer) then raise exception 'Ngày, tầng hoặc số tiền đối soát không hợp lệ'; end if;
  perform pg_advisory_xact_lock(28,hashtext(p_key::text));
  select * into item from public.hnm_canteen_pos_reconciliations where idempotency_key=p_key;
  if found then
    if item.created_by <> auth.uid() or item.shift_date <> p_date or item.floor <> p_floor or item.opening_cash <> p_opening or item.counted_cash <> p_cash or item.transfer_amount <> p_transfer then
      raise exception 'Khóa chống trùng đã được dùng cho phiếu khác';
    end if;
    return item;
  end if;
  if clock_timestamp() < ((p_date + time '13:00') at time zone 'Asia/Ho_Chi_Minh') then raise exception 'Chỉ ghi đối soát sau khi kết thúc ca trưa 13:00'; end if;
  summary := public.fn_canteen_pos_summary(p_date,p_floor);
  revenue := (summary->>'revenue')::numeric;
  insert into public.hnm_canteen_pos_reconciliations(idempotency_key,created_by,shift_date,floor,opening_cash,counted_cash,transfer_amount,pos_revenue,transaction_count,unassigned_count,variance_amount)
    values(p_key,auth.uid(),p_date,p_floor,p_opening,p_cash,p_transfer,revenue,(summary->>'transaction_count')::bigint,(summary->>'unassigned_count')::bigint,p_cash-p_opening+p_transfer-revenue)
    returning * into item;
  return item;
end $$;
revoke all on function public.fn_canteen_pos_summary(date,smallint), public.fn_record_canteen_reconciliation(uuid,date,smallint,numeric,numeric,numeric) from public,anon;
grant execute on function public.fn_canteen_pos_summary(date,smallint), public.fn_record_canteen_reconciliation(uuid,date,smallint,numeric,numeric,numeric) to authenticated;
notify pgrst, 'reload schema';
