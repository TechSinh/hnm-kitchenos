-- Báo cáo doanh thu từ file Excel tổng hợp (T-xxxx): bảng dòng doanh thu + RPC nhập (idempotent) + RPC báo cáo.
-- Đọc: ADMIN, MANAGER, FINANCE. Ghi (nhập file): chỉ ADMIN, FINANCE, và chỉ qua RPC.
-- Dòng bán ra, không đụng RM/AC và tồn kho. Hoàn tác: docs/rollback/20261215030000_revenue_import_report.undo.sql

create table public.hnm_revenue_lines (
  id bigint generated always as identity primary key,
  source_file text not null check (btrim(source_file) <> ''),
  source_row integer not null check (source_row > 0),
  sale_date date not null,
  counted boolean not null,
  item_code text not null check (btrim(item_code) <> ''),
  item_name text not null default '',
  raw_group text not null default '',
  business_block text not null default '',
  unit text not null default '',
  qty numeric(14,3) not null,
  unit_price numeric(18,2) not null,
  amount numeric(18,2) not null,
  imported_by uuid,
  imported_at timestamptz not null default now(),
  constraint hnm_revenue_lines_source_key unique (source_file, source_row)
);
create index hnm_revenue_lines_sale_date_idx on public.hnm_revenue_lines (sale_date);

alter table public.hnm_revenue_lines enable row level security;
revoke all on public.hnm_revenue_lines from public, anon, authenticated;
grant select on public.hnm_revenue_lines to authenticated;
create policy hnm_revenue_lines_read on public.hnm_revenue_lines for select to authenticated
  using ((select public.has_any_role(array['ADMIN','MANAGER','FINANCE'])));

create or replace function public.fn_import_revenue_lines(p_rows jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_inserted integer;
  v_updated integer;
begin
  if not public.has_any_role(array['ADMIN','FINANCE']) then
    raise exception 'Chỉ ADMIN hoặc FINANCE được nhập doanh thu' using errcode = '42501';
  end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) not between 1 and 500 then
    raise exception 'p_rows phải là mảng 1 đến 500 dòng';
  end if;

  -- Cùng khoá trong một lần gửi: dòng sau thắng, tránh lỗi "cannot affect row a second time".
  with src as (
    select distinct on (r.source_file, r.source_row) r.*
    from jsonb_array_elements(p_rows) with ordinality as e(obj, ord),
      lateral jsonb_to_record(e.obj) as r(
        source_file text, source_row integer, sale_date date, counted boolean,
        item_code text, item_name text, raw_group text, business_block text, unit text,
        qty numeric, unit_price numeric, amount numeric)
    order by r.source_file, r.source_row, e.ord desc
  ), checked as (
    select * from src
    where source_file is null or btrim(source_file) = '' or source_row is null or source_row <= 0
       or sale_date is null or counted is null or item_code is null or btrim(item_code) = ''
       or qty is null or unit_price is null or amount is null
       or abs(qty * unit_price - amount) > 1
  )
  select count(*) into v_updated from checked;
  if v_updated > 0 then
    raise exception 'Có % dòng thiếu dữ liệu bắt buộc hoặc thành tiền lệch SL x đơn giá', v_updated;
  end if;

  with src as (
    select distinct on (r.source_file, r.source_row) r.*
    from jsonb_array_elements(p_rows) with ordinality as e(obj, ord),
      lateral jsonb_to_record(e.obj) as r(
        source_file text, source_row integer, sale_date date, counted boolean,
        item_code text, item_name text, raw_group text, business_block text, unit text,
        qty numeric, unit_price numeric, amount numeric)
    order by r.source_file, r.source_row, e.ord desc
  ), up as (
    insert into public.hnm_revenue_lines as t (
      source_file, source_row, sale_date, counted, item_code, item_name, raw_group,
      business_block, unit, qty, unit_price, amount, imported_by, imported_at)
    select source_file, source_row, sale_date, counted, btrim(item_code), coalesce(item_name, ''),
      coalesce(raw_group, ''), coalesce(business_block, ''), coalesce(unit, ''),
      qty, unit_price, amount, auth.uid(), now()
    from src
    on conflict (source_file, source_row) do update set
      sale_date = excluded.sale_date, counted = excluded.counted, item_code = excluded.item_code,
      item_name = excluded.item_name, raw_group = excluded.raw_group,
      business_block = excluded.business_block, unit = excluded.unit, qty = excluded.qty,
      unit_price = excluded.unit_price, amount = excluded.amount,
      imported_by = excluded.imported_by, imported_at = excluded.imported_at
    returning (xmax = 0) as is_insert
  )
  select count(*) filter (where is_insert), count(*) filter (where not is_insert)
    into v_inserted, v_updated from up;

  return jsonb_build_object('inserted', v_inserted, 'updated', v_updated);
end;
$$;

create or replace function public.fn_revenue_report(p_from date default null, p_to date default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_result jsonb;
begin
  if not public.has_any_role(array['ADMIN','MANAGER','FINANCE']) then
    raise exception 'Không có quyền xem báo cáo doanh thu' using errcode = '42501';
  end if;

  with scoped as (
    select * from public.hnm_revenue_lines
    where (p_from is null or sale_date >= p_from) and (p_to is null or sale_date <= p_to)
  ), counted as (select * from scoped where counted),
  day_files as (
    select sale_date, sum(amount) amount, count(*) lines, count(distinct source_file) files
    from counted group by sale_date
  ), total as (select coalesce(sum(amount), 0) amount from counted)
  select jsonb_build_object(
    'total_amount', (select amount from total),
    'line_count', (select count(*) from counted),
    'day_count', (select count(*) from day_files),
    'by_day', coalesce((select jsonb_agg(jsonb_build_object('date', sale_date, 'amount', amount, 'lines', lines, 'files', files) order by sale_date) from day_files), '[]'::jsonb),
    'by_block', coalesce((select jsonb_agg(jsonb_build_object('block', b, 'amount', a) order by a desc, b)
      from (select business_block b, sum(amount) a from counted group by business_block) x), '[]'::jsonb),
    'top_amount', coalesce((select jsonb_agg(to_jsonb(t) order by t.amount desc, t.item_code, t.unit) from (
      select item_code, max(item_name) item_name, unit, sum(qty) qty, sum(amount) amount
      from counted group by item_code, unit order by sum(amount) desc, item_code, unit limit 15) t), '[]'::jsonb),
    'top_qty', coalesce((select jsonb_agg(to_jsonb(t) order by t.qty desc, t.item_code, t.unit) from (
      select item_code, max(item_name) item_name, unit, sum(qty) qty, sum(amount) amount
      from counted group by item_code, unit order by sum(qty) desc, item_code, unit limit 15) t), '[]'::jsonb),
    'warnings', jsonb_build_object(
      'excluded_files', coalesce((select jsonb_agg(f order by f) from (select distinct source_file f from scoped where not counted) x), '[]'::jsonb),
      'multi_file_days', coalesce((select jsonb_agg(sale_date order by sale_date) from day_files where files > 1), '[]'::jsonb),
      'missing_days', coalesce((select jsonb_agg(d::date order by d)
        from (select min(sale_date) lo, max(sale_date) hi from day_files) r,
             generate_series(r.lo::timestamp, r.hi::timestamp, interval '1 day') d
        where r.lo is not null and not exists (select 1 from day_files f where f.sale_date = d::date)), '[]'::jsonb),
      'ungrouped_amount', coalesce((select sum(amount) from counted where business_block = 'Chưa phân nhóm'), 0)
    )
  ) into v_result;
  return v_result;
end;
$$;

revoke all on function public.fn_import_revenue_lines(jsonb) from public, anon;
grant execute on function public.fn_import_revenue_lines(jsonb) to authenticated;
revoke all on function public.fn_revenue_report(date, date) from public, anon;
grant execute on function public.fn_revenue_report(date, date) to authenticated;
notify pgrst, 'reload schema';
