-- Che đáp án đúng (correct_index) khỏi MANAGER, CHEF (và tên cũ BEP) khi xem ngân hàng câu hỏi Visual A1.
-- Lý do: 20261214000000 cho các role này xem danh sách bằng `select *`, trả luôn correct_index; bếp trưởng thấy đáp án
-- của bài kiểm tra mà nhân viên bếp phải làm (phát hiện khi review T-0068..T-0070).
-- Chỉ ADMIN và QA thấy correct_index; role khác nhận NULL ở cột đó (vẫn thấy prompt, options, revision...).
-- Dùng bản ghi cả dòng rồi đặt NULL, không liệt kê cột, nên thêm cột mới sau này không làm vỡ hàm.
-- Idempotent (create or replace, giữ chữ ký, kiểu trả về, security definer, search_path, grant).
-- Thiếu bảng thì báo notice rồi bỏ qua (baseline giả lập của check:migrations không có bảng này; production có).
-- Hoàn tác: áp lại thân hàm trong 20261214000000_visual_quiz_list_manager_chef.sql (return query select *).

do $outer$
begin
  if to_regclass('public.hnm_visual_quiz_questions') is null then
    raise notice 'Bỏ qua: chưa có bảng public.hnm_visual_quiz_questions';
    return;
  end if;

  execute $fn$
    create or replace function public.fn_list_visual_quiz_questions()
    returns setof public.hnm_visual_quiz_questions
    language plpgsql security definer set search_path = public, pg_temp as $body$
    declare
      v_role text := coalesce(public.get_user_role(auth.uid()), '');
      r public.hnm_visual_quiz_questions;
    begin
      if auth.uid() is null or v_role not in ('ADMIN', 'QA', 'MANAGER', 'CHEF', 'BEP') then
        raise exception 'Chỉ ADMIN, QA, MANAGER hoặc CHEF được xem ngân hàng câu hỏi Visual A1';
      end if;
      for r in select * from public.hnm_visual_quiz_questions order by created_at, id loop
        if v_role not in ('ADMIN', 'QA') then
          r.correct_index := null;
        end if;
        return next r;
      end loop;
      return;
    end $body$
  $fn$;

  revoke all on function public.fn_list_visual_quiz_questions() from public, anon;
  grant execute on function public.fn_list_visual_quiz_questions() to authenticated;
end
$outer$;

notify pgrst, 'reload schema';
