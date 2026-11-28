create table public.hnm_csat_surveys (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  created_by uuid not null references auth.users(id) on delete restrict,
  channel text not null check (channel in ('CHANNEL_SABL','CHANNEL_CANTEEN_T2','CHANNEL_CANTEEN_T4','CHANNEL_MINI_MART')),
  scores integer[] not null check (array_ndims(scores)=1 and array_length(scores,1)=6 and array_position(scores,null) is null
    and scores <@ array[1,2,3,4]),
  created_at timestamptz not null default clock_timestamp()
);
create table public.hnm_csat_actions (
  survey_id uuid primary key references public.hnm_csat_surveys(id) on delete restrict,
  state integer not null default 1 check (state between 1 and 5),
  updated_at timestamptz not null default clock_timestamp(),
  updated_by uuid not null references auth.users(id) on delete restrict
);
alter table public.hnm_csat_surveys enable row level security;
alter table public.hnm_csat_actions enable row level security;
revoke all on public.hnm_csat_surveys,public.hnm_csat_actions from public,anon,authenticated;
grant select on public.hnm_csat_surveys,public.hnm_csat_actions to authenticated;
create policy csat_survey_read on public.hnm_csat_surveys for select to authenticated using (public.get_user_role(auth.uid()) in ('ADMIN','QA'));
create policy csat_action_read on public.hnm_csat_actions for select to authenticated using (public.get_user_role(auth.uid()) in ('ADMIN','QA'));

create function public.fn_record_csat_survey(p_key uuid,p_channel text,p_scores integer[])
returns public.hnm_csat_surveys language plpgsql security definer set search_path=public,pg_temp as $$
declare item public.hnm_csat_surveys;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','QA') then raise exception 'Không có quyền ghi khảo sát CSAT'; end if;
  if p_key is null or p_channel is null or p_channel not in ('CHANNEL_SABL','CHANNEL_CANTEEN_T2','CHANNEL_CANTEEN_T4','CHANNEL_MINI_MART')
    or p_scores is null or array_ndims(p_scores) is distinct from 1 or array_length(p_scores,1) is distinct from 6
    or array_position(p_scores,null) is not null or not (p_scores <@ array[1,2,3,4]) then
    raise exception 'CSAT: cần chọn kênh và đủ 6 tiêu chí từ 1 đến 4';
  end if;
  perform pg_advisory_xact_lock(29,hashtext(p_key::text));
  select * into item from public.hnm_csat_surveys where idempotency_key=p_key;
  if found then
    if item.created_by <> auth.uid() or item.channel <> p_channel or item.scores <> p_scores then raise exception 'Khóa chống trùng đã được dùng cho khảo sát khác'; end if;
    return item;
  end if;
  insert into public.hnm_csat_surveys(idempotency_key,created_by,channel,scores) values(p_key,auth.uid(),p_channel,p_scores) returning * into item;
  if 1 = any(p_scores) then insert into public.hnm_csat_actions(survey_id,updated_by) values(item.id,auth.uid()); end if;
  return item;
end $$;
create function public.fn_advance_csat_action(p_survey uuid,p_expected integer)
returns public.hnm_csat_actions language plpgsql security definer set search_path=public,pg_temp as $$
declare item public.hnm_csat_actions;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','QA') then raise exception 'Không có quyền cập nhật cải tiến CSAT'; end if;
  select * into item from public.hnm_csat_actions where survey_id=p_survey for update;
  if not found or p_expected is null or item.state <> p_expected or item.state >= 5 then raise exception 'Trạng thái CSAT đã thay đổi hoặc không thể chuyển tiếp'; end if;
  update public.hnm_csat_actions set state=state+1,updated_by=auth.uid(),updated_at=clock_timestamp() where survey_id=p_survey returning * into item;
  return item;
end $$;
revoke all on function public.fn_record_csat_survey(uuid,text,integer[]),public.fn_advance_csat_action(uuid,integer) from public,anon;
grant execute on function public.fn_record_csat_survey(uuid,text,integer[]),public.fn_advance_csat_action(uuid,integer) to authenticated;
notify pgrst, 'reload schema';
