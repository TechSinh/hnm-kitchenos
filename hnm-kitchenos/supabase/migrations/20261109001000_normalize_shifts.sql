-- Canonicalize shift records around hnm_staff_profiles.id.
update public.shifts
set staff_id = user_id
where staff_id is null
  and user_id is not null
  and exists (
    select 1
    from public.hnm_staff_profiles staff
    where staff.id = public.shifts.user_id
  );

delete from public.shifts a
using public.shifts b
where a.shift_id > b.shift_id
  and a.staff_id is not distinct from b.staff_id
  and a.shift_date = b.shift_date
  and a.shift_type = b.shift_type
  and a.staff_id is not null;

alter table public.shifts
  drop constraint if exists shifts_user_id_shift_date_shift_type_key;

create unique index if not exists shifts_staff_date_type_unique
  on public.shifts (staff_id, shift_date, shift_type)
  where staff_id is not null;

alter table public.shifts
  drop constraint if exists shifts_shift_type_check;

alter table public.shifts
  add constraint shifts_shift_type_check
  check (shift_type in ('SANG', 'CHIEU', 'TOI', 'TRUA'));
