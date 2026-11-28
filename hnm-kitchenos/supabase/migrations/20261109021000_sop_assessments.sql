create table public.hnm_sop_assessments (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  staff_code text not null,
  assessed_by uuid not null references auth.users(id) on delete restrict,
  total_questions integer not null check (total_questions between 15 and 20),
  correct_answers integer not null check (correct_answers between 0 and total_questions),
  practical_checklist boolean[] not null check (array_ndims(practical_checklist) = 1 and array_length(practical_checklist, 1) = 6 and array_position(practical_checklist, null) is null),
  knockout boolean not null,
  result text not null check (result in ('PASSED', 'FAILED')),
  created_at timestamptz not null default clock_timestamp()
);
alter table public.hnm_sop_assessments enable row level security;
revoke all on public.hnm_sop_assessments from public, anon, authenticated;
grant select on public.hnm_sop_assessments to authenticated;
create policy sop_assessments_read on public.hnm_sop_assessments for select to authenticated
  using (public.get_user_role(auth.uid()) in ('ADMIN', 'QA'));

create function public.fn_record_sop_assessment(p_key uuid, p_staff_code text, p_total integer, p_correct integer, p_checklist boolean[], p_knockout boolean)
returns public.hnm_sop_assessments language plpgsql security definer set search_path = public, pg_temp as $$
declare item public.hnm_sop_assessments; result_value text;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','QA') then
    raise exception 'Chỉ ADMIN hoặc QA được ghi sát hạch SOP';
  end if;
  if p_key is null or nullif(btrim(p_staff_code),'') is null or p_total is null or p_total not between 15 and 20
    or p_correct is null or p_correct not between 0 and p_total or p_knockout is null
    or p_checklist is null or array_ndims(p_checklist) <> 1 or array_length(p_checklist,1) <> 6
    or array_position(p_checklist,null) is not null then
    raise exception 'Sát hạch SOP: dữ liệu lý thuyết hoặc 6 tiêu chí thực hành không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(22, hashtext(p_key::text));
  select * into item from public.hnm_sop_assessments where idempotency_key = p_key;
  if found then
    if item.assessed_by <> auth.uid() or item.staff_code <> btrim(p_staff_code) or item.total_questions <> p_total
      or item.correct_answers <> p_correct or item.practical_checklist <> p_checklist or item.knockout <> p_knockout then
      raise exception 'Khóa chống trùng đã được dùng cho sát hạch khác';
    end if;
    return item;
  end if;
  if not exists (select 1 from public.staff where staff_code = btrim(p_staff_code)) then
    raise exception 'Không tìm thấy mã nhân sự trong danh mục staff';
  end if;
  result_value := case when not p_knockout and p_correct * 5 >= p_total * 4 and array_position(p_checklist,false) is null then 'PASSED' else 'FAILED' end;
  insert into public.hnm_sop_assessments(idempotency_key, staff_code, assessed_by, total_questions, correct_answers, practical_checklist, knockout, result)
  values(p_key, btrim(p_staff_code), auth.uid(), p_total, p_correct, p_checklist, p_knockout, result_value) returning * into item;
  return item;
end $$;
revoke all on function public.fn_record_sop_assessment(uuid,text,integer,integer,boolean[],boolean) from public, anon;
grant execute on function public.fn_record_sop_assessment(uuid,text,integer,integer,boolean[],boolean) to authenticated;
notify pgrst, 'reload schema';
