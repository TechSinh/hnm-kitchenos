create table public.hnm_visual_quiz_questions (
  id uuid primary key default gen_random_uuid(),
  prompt text not null,
  options text[] not null,
  correct_index integer not null check (correct_index between 0 and 3),
  revision integer not null default 1,
  archived_at timestamptz,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default clock_timestamp()
);
create table public.hnm_visual_quiz_changes (
  idempotency_key uuid primary key,
  created_by uuid not null references auth.users(id),
  request jsonb not null,
  result jsonb not null
);
create table public.hnm_visual_quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  staff_code text not null,
  assessed_by uuid not null references auth.users(id),
  answers jsonb not null,
  snapshot jsonb not null,
  correct_answers integer not null check (correct_answers between 0 and 10),
  result text not null check (result in ('PASSED', 'REMINDER_NEEDED', 'FAILED_RETRAIN')),
  created_at timestamptz not null default clock_timestamp()
);
alter table public.hnm_visual_quiz_questions enable row level security;
alter table public.hnm_visual_quiz_changes enable row level security;
alter table public.hnm_visual_quiz_attempts enable row level security;
revoke all on public.hnm_visual_quiz_questions, public.hnm_visual_quiz_changes,
  public.hnm_visual_quiz_attempts from public, anon, authenticated;

create function public.fn_list_visual_quiz_questions()
returns setof public.hnm_visual_quiz_questions
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'QA') then
    raise exception 'Chỉ ADMIN hoặc QA được xem ngân hàng câu hỏi Visual A1';
  end if;
  return query select * from public.hnm_visual_quiz_questions order by created_at, id;
end $$;

create function public.fn_save_visual_quiz_question(
  p_key uuid, p_id uuid, p_revision integer, p_prompt text, p_options text[], p_correct integer, p_archive boolean
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare item public.hnm_visual_quiz_questions; previous public.hnm_visual_quiz_changes; request jsonb; answer jsonb;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'QA') then
    raise exception 'Chỉ ADMIN hoặc QA được quản lý câu hỏi Visual A1';
  end if;
  if p_key is null or p_id is null or p_revision is null or p_revision < 0
    or p_prompt is null or length(btrim(p_prompt)) not between 1 and 2000
    or p_options is null or array_ndims(p_options) is distinct from 1
    or array_lower(p_options, 1) <> 1 or array_length(p_options, 1) is distinct from 4
    or exists (select 1 from unnest(p_options) opt where opt is null or length(btrim(opt)) not between 1 and 500)
    or p_correct is null or p_correct not between 0 and 3 or p_archive is null then
    raise exception 'Câu hỏi cần nội dung, bốn đáp án và đáp án đúng hợp lệ';
  end if;
  request := jsonb_build_object('id',p_id,'revision',p_revision,'prompt',p_prompt,
    'options',p_options,'correct',p_correct,'archive',p_archive);
  perform pg_advisory_xact_lock(37, hashtext(p_key::text));
  select * into previous from public.hnm_visual_quiz_changes where idempotency_key = p_key;
  if found then
    if previous.created_by <> auth.uid() or previous.request <> request then
      raise exception 'Khóa chống trùng đã được dùng cho câu hỏi khác';
    end if;
    return previous.result;
  end if;
  select * into item from public.hnm_visual_quiz_questions where id = p_id for update;
  if found then
    if item.archived_at is not null or item.revision <> p_revision then
      raise exception 'Câu hỏi đã thay đổi hoặc đã lưu trữ; tải lại';
    end if;
    update public.hnm_visual_quiz_questions set prompt = btrim(p_prompt), options = p_options,
      correct_index = p_correct, revision = revision + 1,
      archived_at = case when p_archive then clock_timestamp() else null end
      where id = p_id returning * into item;
  else
    if p_revision <> 0 or p_archive then raise exception 'Không tìm thấy câu hỏi'; end if;
    insert into public.hnm_visual_quiz_questions(id,prompt,options,correct_index,created_by)
      values(p_id,btrim(p_prompt),p_options,p_correct,auth.uid()) returning * into item;
  end if;
  answer := to_jsonb(item);
  insert into public.hnm_visual_quiz_changes values(p_key,auth.uid(),request,answer);
  return answer;
end $$;

create function public.fn_submit_visual_quiz(p_key uuid, p_staff text, p_answers jsonb)
returns public.hnm_visual_quiz_attempts language plpgsql security definer set search_path = public, pg_temp as $$
declare
  previous public.hnm_visual_quiz_attempts; item public.hnm_visual_quiz_questions;
  entry jsonb; snapshots jsonb := '[]'::jsonb; score integer := 0;
  question_id uuid; selected integer; expected_revision integer;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'QA') then
    raise exception 'Chỉ ADMIN hoặc QA được ghi bài Visual A1';
  end if;
  if p_key is null or nullif(btrim(p_staff),'') is null or jsonb_typeof(p_answers) is distinct from 'array' then
    raise exception 'Bài Visual A1 cần nhân sự và 10 câu trả lời';
  end if;
  if jsonb_array_length(p_answers) <> 10 then raise exception 'Bài Visual A1 cần đúng 10 câu trả lời'; end if;
  perform pg_advisory_xact_lock(38, hashtext(p_key::text));
  select * into previous from public.hnm_visual_quiz_attempts where idempotency_key = p_key;
  if found then
    if previous.assessed_by <> auth.uid() or previous.staff_code <> btrim(p_staff) or previous.answers <> p_answers then
      raise exception 'Khóa chống trùng đã được dùng cho bài khác';
    end if;
    return previous;
  end if;
  if not exists (select 1 from public.staff where staff_code = btrim(p_staff)) then
    raise exception 'Không tìm thấy nhân sự trong danh mục';
  end if;
  if (select count(distinct lower(value->>'id')) from jsonb_array_elements(p_answers)) <> 10 then
    raise exception 'Bài Visual A1 phải có 10 câu khác nhau';
  end if;
  for entry in select value from jsonb_array_elements(p_answers) order by value->>'id' loop
    if jsonb_typeof(entry) is distinct from 'object' or jsonb_typeof(entry->'id') is distinct from 'string'
      or jsonb_typeof(entry->'revision') is distinct from 'number'
      or jsonb_typeof(entry->'answer') is distinct from 'number'
      or (entry->>'revision') !~ '^[1-9][0-9]{0,8}$' or (entry->>'answer') !~ '^[0-3]$' then
      raise exception 'Câu trả lời Visual A1 không hợp lệ';
    end if;
    begin question_id := (entry->>'id')::uuid;
    exception when invalid_text_representation then raise exception 'Mã câu hỏi Visual A1 không hợp lệ'; end;
    selected := (entry->>'answer')::integer;
    expected_revision := (entry->>'revision')::integer;
    select * into item from public.hnm_visual_quiz_questions where id = question_id for share;
    if not found or item.archived_at is not null or item.revision <> expected_revision then
      raise exception 'Câu hỏi đã thay đổi hoặc đã lưu trữ; tải lại bài';
    end if;
    if selected = item.correct_index then score := score + 1; end if;
    snapshots := snapshots || jsonb_build_array(jsonb_build_object('id',item.id,'revision',item.revision,
      'prompt',item.prompt,'options',item.options,'correct',item.correct_index,'answer',selected));
  end loop;
  insert into public.hnm_visual_quiz_attempts(idempotency_key,staff_code,assessed_by,answers,snapshot,correct_answers,result)
    values(p_key,btrim(p_staff),auth.uid(),p_answers,snapshots,score,
      case when score >= 8 then 'PASSED' when score >= 5 then 'REMINDER_NEEDED' else 'FAILED_RETRAIN' end)
    returning * into previous;
  return previous;
end $$;
revoke all on function public.fn_list_visual_quiz_questions(),
  public.fn_save_visual_quiz_question(uuid,uuid,integer,text,text[],integer,boolean),
  public.fn_submit_visual_quiz(uuid,text,jsonb) from public, anon;
grant execute on function public.fn_list_visual_quiz_questions(),
  public.fn_save_visual_quiz_question(uuid,uuid,integer,text,text[],integer,boolean),
  public.fn_submit_visual_quiz(uuid,text,jsonb) to authenticated;
notify pgrst, 'reload schema';
