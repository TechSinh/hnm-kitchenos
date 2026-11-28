alter table public.hnm_csat_surveys
  add column revision integer not null default 1,
  add column archived_at timestamptz;

create table public.hnm_csat_corrections (
  idempotency_key uuid primary key,
  survey_id uuid not null references public.hnm_csat_surveys(id) on delete restrict,
  created_by uuid not null references auth.users(id) on delete restrict,
  reason text not null,
  request jsonb not null,
  before_data jsonb not null,
  after_data jsonb not null,
  created_at timestamptz not null default clock_timestamp()
);
alter table public.hnm_csat_corrections enable row level security;
revoke all on public.hnm_csat_corrections from public, anon, authenticated;

create or replace function public.fn_record_csat_survey(p_key uuid,p_channel text,p_scores integer[])
returns public.hnm_csat_surveys language plpgsql security definer set search_path=public,pg_temp as $$
declare item public.hnm_csat_surveys; original jsonb;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','QA') then raise exception 'Không có quyền ghi khảo sát CSAT'; end if;
  if p_key is null or p_channel is null or p_channel not in ('CHANNEL_SABL','CHANNEL_CANTEEN_T2','CHANNEL_CANTEEN_T4','CHANNEL_MINI_MART')
    or p_scores is null or array_ndims(p_scores) is distinct from 1 or array_length(p_scores,1) is distinct from 6
    or array_position(p_scores,null) is not null or not (p_scores <@ array[1,2,3,4]) then
    raise exception 'CSAT: cần chọn kênh và đủ 6 tiêu chí từ 1 đến 4';
  end if;
  perform pg_advisory_xact_lock(29,hashtext(p_key::text));
  select * into item from public.hnm_csat_surveys where idempotency_key=p_key for update;
  if found then
    select before_data into original from public.hnm_csat_corrections
      where survey_id=item.id order by (before_data->>'revision')::integer limit 1;
    if item.created_by <> auth.uid()
      or coalesce(original->>'channel',item.channel) <> p_channel
      or coalesce(original->'scores',to_jsonb(item.scores)) <> to_jsonb(p_scores) then
      raise exception 'Khóa chống trùng đã được dùng cho khảo sát khác';
    end if;
    return item;
  end if;
  insert into public.hnm_csat_surveys(idempotency_key,created_by,channel,scores) values(p_key,auth.uid(),p_channel,p_scores) returning * into item;
  if 1 = any(p_scores) then insert into public.hnm_csat_actions(survey_id,updated_by) values(item.id,auth.uid()); end if;
  return item;
end $$;

create function public.fn_correct_csat_survey(
  p_key uuid, p_id uuid, p_revision integer, p_channel text, p_scores integer[],
  p_archive boolean, p_reason text
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare item public.hnm_csat_surveys; previous public.hnm_csat_corrections;
  request jsonb; before_value jsonb; after_value jsonb;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'QA') then
    raise exception 'Chỉ ADMIN hoặc QA được điều chỉnh khảo sát CSAT';
  end if;
  if p_key is null or p_id is null or p_revision is null or p_revision < 1 or p_archive is null
    or p_channel is null or p_channel not in ('CHANNEL_SABL','CHANNEL_CANTEEN_T2','CHANNEL_CANTEEN_T4','CHANNEL_MINI_MART')
    or p_scores is null or array_ndims(p_scores) is distinct from 1
    or array_length(p_scores, 1) is distinct from 6 or array_position(p_scores, null) is not null
    or not (p_scores <@ array[1,2,3,4]) or p_reason is null or length(btrim(p_reason)) not between 1 and 2000 then
    raise exception 'CSAT: cần kênh, 6 điểm hợp lệ và lý do điều chỉnh';
  end if;
  request := jsonb_build_object('id',p_id,'revision',p_revision,'channel',p_channel,
    'scores',p_scores,'archive',p_archive,'reason',btrim(p_reason));
  perform pg_advisory_xact_lock(39, hashtext(p_key::text));
  select * into previous from public.hnm_csat_corrections where idempotency_key = p_key;
  if found then
    if previous.created_by <> auth.uid() or previous.request <> request then
      raise exception 'Khóa chống trùng đã được dùng cho điều chỉnh khác';
    end if;
    return previous.after_data;
  end if;
  select * into item from public.hnm_csat_surveys where id = p_id for update;
  if not found then raise exception 'Không tìm thấy khảo sát'; end if;
  if item.revision <> p_revision or item.archived_at is not null then
    raise exception 'Khảo sát đã thay đổi hoặc đã lưu trữ; tải lại trước khi sửa';
  end if;
  before_value := to_jsonb(item);
  update public.hnm_csat_surveys set channel = p_channel, scores = p_scores, revision = revision + 1,
    archived_at = case when p_archive then clock_timestamp() else null end
    where id = p_id returning * into item;
  if 1 = any(p_scores) then
    insert into public.hnm_csat_actions(survey_id,updated_by) values (p_id,auth.uid())
      on conflict (survey_id) do nothing;
  end if;
  after_value := to_jsonb(item);
  insert into public.hnm_csat_corrections(idempotency_key,survey_id,created_by,reason,request,before_data,after_data)
    values(p_key,p_id,auth.uid(),btrim(p_reason),request,before_value,after_value);
  return after_value;
end $$;
revoke all on function public.fn_correct_csat_survey(uuid,uuid,integer,text,integer[],boolean,text) from public, anon;
grant execute on function public.fn_correct_csat_survey(uuid,uuid,integer,text,integer[],boolean,text) to authenticated;
notify pgrst, 'reload schema';
