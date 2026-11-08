alter table public.hnm_food_safety_incidents
  add column archived_at timestamptz,
  add column archived_by uuid references auth.users(id) on delete restrict;
alter table public.hnm_sop_assessments
  add column archived_at timestamptz,
  add column archived_by uuid references auth.users(id) on delete restrict;

create function public.fn_prevent_safety_record_delete()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  raise exception 'Không được xóa vật lý hồ sơ an toàn; sử dụng lưu trữ mềm';
end $$;

create trigger prevent_food_safety_incident_delete before delete on public.hnm_food_safety_incidents
  for each row execute function public.fn_prevent_safety_record_delete();
create trigger prevent_sop_assessment_delete before delete on public.hnm_sop_assessments
  for each row execute function public.fn_prevent_safety_record_delete();
revoke all on function public.fn_prevent_safety_record_delete() from public, anon, authenticated;

create function public.fn_archive_food_safety_incident(p_id uuid)
returns public.hnm_food_safety_incidents language plpgsql security definer set search_path = public, pg_temp as $$
declare item public.hnm_food_safety_incidents;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'QA') then
    raise exception 'Chỉ ADMIN hoặc QA được lưu trữ sự cố ATTP';
  end if;
  select * into item from public.hnm_food_safety_incidents where id = p_id for update;
  if not found then raise exception 'Không tìm thấy sự cố ATTP'; end if;
  if item.status <> 'CLOSED' then raise exception 'Chỉ lưu trữ sự cố đã kết thúc'; end if;
  if item.archived_at is null then
    update public.hnm_food_safety_incidents set archived_at = clock_timestamp(), archived_by = auth.uid()
      where id = p_id returning * into item;
  end if;
  return item;
end $$;

create function public.fn_archive_sop_assessment(p_id uuid)
returns public.hnm_sop_assessments language plpgsql security definer set search_path = public, pg_temp as $$
declare item public.hnm_sop_assessments;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'QA') then
    raise exception 'Chỉ ADMIN hoặc QA được lưu trữ sát hạch SOP';
  end if;
  select * into item from public.hnm_sop_assessments where id = p_id for update;
  if not found then raise exception 'Không tìm thấy sát hạch SOP'; end if;
  if item.archived_at is null then
    update public.hnm_sop_assessments set archived_at = clock_timestamp(), archived_by = auth.uid()
      where id = p_id returning * into item;
  end if;
  return item;
end $$;

revoke all on function public.fn_archive_food_safety_incident(uuid), public.fn_archive_sop_assessment(uuid)
  from public, anon;
grant execute on function public.fn_archive_food_safety_incident(uuid), public.fn_archive_sop_assessment(uuid)
  to authenticated;
notify pgrst, 'reload schema';
