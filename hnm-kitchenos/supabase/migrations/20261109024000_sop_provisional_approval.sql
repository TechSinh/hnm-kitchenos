create table public.hnm_sop_provisional_approvals (
  assessment_id uuid primary key references public.hnm_sop_assessments(id) on delete restrict,
  approved_by uuid not null references auth.users(id) on delete restrict,
  approved_at timestamptz not null default clock_timestamp()
);
alter table public.hnm_sop_provisional_approvals enable row level security;
revoke all on public.hnm_sop_provisional_approvals from public, anon, authenticated;
grant select on public.hnm_sop_provisional_approvals to authenticated;
create policy sop_provisional_read on public.hnm_sop_provisional_approvals for select to authenticated
  using (public.get_user_role(auth.uid()) in ('ADMIN','QA'));

create function public.fn_approve_sop_provisional(p_assessment uuid)
returns public.hnm_sop_provisional_approvals language plpgsql security definer set search_path = public, pg_temp as $$
declare item public.hnm_sop_provisional_approvals; assessment public.hnm_sop_assessments;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','QA') then
    raise exception 'Chỉ QA hoặc ADMIN được ghi nhận phê duyệt tạm';
  end if;
  select * into assessment from public.hnm_sop_assessments where id=p_assessment for update;
  if not found then raise exception 'Không tìm thấy sát hạch'; end if;
  if assessment.result <> 'PASSED' or assessment.knockout or assessment.correct_answers * 5 < assessment.total_questions * 4
    or array_position(assessment.practical_checklist,false) is not null then
    raise exception 'Không thể phê duyệt sát hạch không đạt';
  end if;
  select * into item from public.hnm_sop_provisional_approvals where assessment_id=p_assessment;
  if found then return item; end if;
  insert into public.hnm_sop_provisional_approvals(assessment_id,approved_by) values(p_assessment,auth.uid()) returning * into item;
  return item;
end $$;
revoke all on function public.fn_approve_sop_provisional(uuid) from public, anon;
grant execute on function public.fn_approve_sop_provisional(uuid) to authenticated;
notify pgrst, 'reload schema';
