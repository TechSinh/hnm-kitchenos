create table public.hnm_training_catalog (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  kind text not null check (kind in ('SCENARIO','POSTER')),
  code text not null check (char_length(btrim(code)) between 1 and 50),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text not null check (char_length(btrim(description)) between 1 and 4000),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default clock_timestamp(),
  unique (kind, code)
);

create table public.hnm_aidet_evaluations (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  staff_code text not null,
  scenario_id uuid not null references public.hnm_training_catalog(id) on delete restrict,
  steps boolean[] not null check (array_ndims(steps) = 1 and array_length(steps,1) = 5 and array_position(steps,null) is null),
  assessed_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default clock_timestamp()
);

create table public.hnm_visual_a1_scores (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  staff_code text not null,
  correct_answers integer not null check (correct_answers between 0 and 10),
  result text not null check (result in ('PASSED','REMINDER_NEEDED','FAILED_RETRAIN')),
  assessed_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default clock_timestamp(),
  check (result = case when correct_answers >= 8 then 'PASSED' when correct_answers >= 5 then 'REMINDER_NEEDED' else 'FAILED_RETRAIN' end)
);

alter table public.hnm_training_catalog enable row level security;
alter table public.hnm_aidet_evaluations enable row level security;
alter table public.hnm_visual_a1_scores enable row level security;
revoke all on public.hnm_training_catalog, public.hnm_aidet_evaluations, public.hnm_visual_a1_scores from public, anon, authenticated;
grant select on public.hnm_training_catalog, public.hnm_aidet_evaluations, public.hnm_visual_a1_scores to authenticated;
create policy training_catalog_read on public.hnm_training_catalog for select to authenticated using (public.get_user_role(auth.uid()) in ('ADMIN','QA'));
create policy aidet_evaluations_read on public.hnm_aidet_evaluations for select to authenticated using (public.get_user_role(auth.uid()) in ('ADMIN','QA'));
create policy visual_scores_read on public.hnm_visual_a1_scores for select to authenticated using (public.get_user_role(auth.uid()) in ('ADMIN','QA'));

create function public.fn_add_training_catalog(p_key uuid, p_kind text, p_code text, p_title text, p_description text)
returns public.hnm_training_catalog language plpgsql security definer set search_path = public, pg_temp as $$
declare item public.hnm_training_catalog;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','QA') then raise exception 'Chỉ ADMIN hoặc QA được quản lý danh mục đào tạo'; end if;
  if p_key is null or p_kind is null or p_kind not in ('SCENARIO','POSTER') or p_code is null or p_title is null or p_description is null
    or char_length(btrim(p_code)) not between 1 and 50 or char_length(btrim(p_title)) not between 1 and 200
    or char_length(btrim(p_description)) not between 1 and 4000 then raise exception 'Danh mục cần loại, mã, tên và nội dung hợp lệ'; end if;
  perform pg_advisory_xact_lock(30,hashtext(p_key::text));
  select * into item from public.hnm_training_catalog where idempotency_key = p_key;
  if found then
    if item.created_by <> auth.uid() or item.kind <> p_kind or item.code <> btrim(p_code) or item.title <> btrim(p_title) or item.description <> btrim(p_description) then raise exception 'Khóa chống trùng đã được dùng cho dữ liệu khác'; end if;
    return item;
  end if;
  if exists (select 1 from public.hnm_training_catalog where kind = p_kind and code = btrim(p_code)) then raise exception 'Mã danh mục đã tồn tại'; end if;
  insert into public.hnm_training_catalog(idempotency_key,kind,code,title,description,created_by)
    values(p_key,p_kind,btrim(p_code),btrim(p_title),btrim(p_description),auth.uid()) returning * into item;
  return item;
end $$;

create function public.fn_record_aidet_evaluation(p_key uuid, p_staff_code text, p_scenario uuid, p_steps boolean[])
returns public.hnm_aidet_evaluations language plpgsql security definer set search_path = public, pg_temp as $$
declare item public.hnm_aidet_evaluations;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','QA') then raise exception 'Chỉ ADMIN hoặc QA được ghi đánh giá AIDET'; end if;
  if p_key is null or nullif(btrim(p_staff_code),'') is null or p_scenario is null or p_steps is null
    or array_ndims(p_steps) is distinct from 1 or array_length(p_steps,1) is distinct from 5 or array_position(p_steps,null) is not null then
    raise exception 'Checklist AIDET phải có nhân sự, tình huống và đủ 5 bước'; end if;
  perform pg_advisory_xact_lock(31,hashtext(p_key::text));
  select * into item from public.hnm_aidet_evaluations where idempotency_key = p_key;
  if found then
    if item.assessed_by <> auth.uid() or item.staff_code <> btrim(p_staff_code) or item.scenario_id <> p_scenario or item.steps <> p_steps then raise exception 'Khóa chống trùng đã được dùng cho dữ liệu khác'; end if;
    return item;
  end if;
  if not exists (select 1 from public.staff where staff_code = btrim(p_staff_code)) then raise exception 'Không tìm thấy nhân sự trong danh mục'; end if;
  if not exists (select 1 from public.hnm_training_catalog where id = p_scenario and kind = 'SCENARIO') then raise exception 'Không tìm thấy tình huống AIDET'; end if;
  insert into public.hnm_aidet_evaluations(idempotency_key,staff_code,scenario_id,steps,assessed_by)
    values(p_key,btrim(p_staff_code),p_scenario,p_steps,auth.uid()) returning * into item;
  return item;
end $$;

create function public.fn_record_visual_a1_score(p_key uuid, p_staff_code text, p_correct integer)
returns public.hnm_visual_a1_scores language plpgsql security definer set search_path = public, pg_temp as $$
declare item public.hnm_visual_a1_scores; result_value text;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','QA') then raise exception 'Chỉ ADMIN hoặc QA được ghi điểm Visual A1'; end if;
  if p_key is null or nullif(btrim(p_staff_code),'') is null or p_correct is null or p_correct not between 0 and 10 then raise exception 'Số câu đúng phải là số nguyên từ 0 đến 10 và có nhân sự'; end if;
  perform pg_advisory_xact_lock(32,hashtext(p_key::text));
  select * into item from public.hnm_visual_a1_scores where idempotency_key = p_key;
  if found then
    if item.assessed_by <> auth.uid() or item.staff_code <> btrim(p_staff_code) or item.correct_answers <> p_correct then raise exception 'Khóa chống trùng đã được dùng cho dữ liệu khác'; end if;
    return item;
  end if;
  if not exists (select 1 from public.staff where staff_code = btrim(p_staff_code)) then raise exception 'Không tìm thấy nhân sự trong danh mục'; end if;
  result_value := case when p_correct >= 8 then 'PASSED' when p_correct >= 5 then 'REMINDER_NEEDED' else 'FAILED_RETRAIN' end;
  insert into public.hnm_visual_a1_scores(idempotency_key,staff_code,correct_answers,result,assessed_by)
    values(p_key,btrim(p_staff_code),p_correct,result_value,auth.uid()) returning * into item;
  return item;
end $$;
revoke all on function public.fn_add_training_catalog(uuid,text,text,text,text), public.fn_record_aidet_evaluation(uuid,text,uuid,boolean[]), public.fn_record_visual_a1_score(uuid,text,integer) from public, anon;
grant execute on function public.fn_add_training_catalog(uuid,text,text,text,text), public.fn_record_aidet_evaluation(uuid,text,uuid,boolean[]), public.fn_record_visual_a1_score(uuid,text,integer) to authenticated;
notify pgrst, 'reload schema';
