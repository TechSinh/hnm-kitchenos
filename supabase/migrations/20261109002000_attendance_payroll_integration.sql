alter table public.hnm_attendance
  add column if not exists shift_id uuid references public.shifts(shift_id) on delete set null;

create unique index if not exists hnm_attendance_staff_date_shift_unique
  on public.hnm_attendance (staff_id, work_date, shift_id)
  where shift_id is not null;

alter table public.hnm_payrolls
  add column if not exists work_days numeric default 0,
  add column if not exists early_leave_count integer default 0,
  add column if not exists base_salary numeric default 0,
  add column if not exists actual_salary numeric default 0,
  add column if not exists allowance numeric default 0,
  add column if not exists insurance numeric default 0,
  add column if not exists advance numeric default 0,
  add column if not exists penalty numeric default 0,
  add column if not exists net_salary numeric default 0;

create unique index if not exists hnm_payrolls_staff_month_unique
  on public.hnm_payrolls (staff_id, month_year);

create or replace function public.fn_calculate_monthly_payroll(p_month_year text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer := 0;
begin
  if coalesce(p_month_year, '') !~ '^\d{4}-\d{2}$' then
    raise exception 'Month year must use YYYY-MM format';
  end if;

  insert into public.hnm_payrolls (
    staff_id, month_year, work_days, early_leave_count,
    base_salary, actual_salary, allowance, insurance, advance, penalty,
    net_salary, total_salary, status
  )
  select
    staff.id,
    p_month_year,
    coalesce(att.work_days, 0),
    coalesce(att.late_count, 0),
    scale.base_salary,
    scale.base_salary / 26 * coalesce(att.work_days, 0),
    scale.allowance,
    scale.base_salary * scale.insurance_rate / 100,
    0,
    coalesce(att.late_count, 0) * 50000,
    greatest(
      scale.base_salary / 26 * coalesce(att.work_days, 0)
      + scale.allowance
      - scale.base_salary * scale.insurance_rate / 100
      - coalesce(att.late_count, 0) * 50000,
      0
    ),
    greatest(
      scale.base_salary / 26 * coalesce(att.work_days, 0)
      + scale.allowance
      - scale.base_salary * scale.insurance_rate / 100
      - coalesce(att.late_count, 0) * 50000,
      0
    ),
    'DRAFT'
  from public.hnm_staff_profiles staff
  left join lateral (
    select
      count(distinct attendance.work_date)::numeric as work_days,
      count(*) filter (where attendance.status = 'LATE') as late_count
    from public.hnm_attendance attendance
    where attendance.staff_id = staff.id
      and attendance.work_date >= (p_month_year || '-01')::date
      and attendance.work_date < ((p_month_year || '-01')::date + interval '1 month')::date
  ) att on true
  left join lateral (
    select salary.*
    from public.hnm_salary_scales salary
    where salary.job_title = staff.job_title
    order by salary.updated_at desc nulls last, salary.created_at desc nulls last
    limit 1
  ) scale on true
  where staff.status = 'Active'
    and scale.id is not null
  on conflict (staff_id, month_year) do update set
    work_days = excluded.work_days,
    early_leave_count = excluded.early_leave_count,
    base_salary = excluded.base_salary,
    actual_salary = excluded.actual_salary,
    allowance = excluded.allowance,
    insurance = excluded.insurance,
    advance = excluded.advance,
    penalty = excluded.penalty,
    net_salary = excluded.net_salary,
    total_salary = excluded.total_salary,
    created_at = public.hnm_payrolls.created_at;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke execute on function public.fn_calculate_monthly_payroll(text) from public;
grant execute on function public.fn_calculate_monthly_payroll(text) to authenticated;
