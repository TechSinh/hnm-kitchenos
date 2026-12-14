-- Cho MANAGER và CHEF xem ngân hàng câu hỏi Visual A1 (chỉ ĐỌC).
-- Lý do: menu /qa-aidet-visual hiện cho ADMIN, MANAGER, QA, CHEF (R_QA trong src/config/menuConfig.ts) nhưng
-- fn_list_visual_quiz_questions (20261109036000) chỉ cho ADMIN và QA nên MANAGER/CHEF mở trang là bị lỗi HTTP 400
-- (phát hiện bởi npm run smoke:menus, T-0068).
-- get_user_role trả giá trị thô trong user_roles (tài khoản bếp đang là 'BEP'), nên liệt kê cả 'BEP' cùng 'CHEF'.
-- KHÔNG đổi quyền ghi: fn_save_visual_quiz_question, fn_submit_visual_quiz vẫn chỉ ADMIN/QA.
-- Idempotent (create or replace, giữ nguyên chữ ký, kiểu trả về, security definer, search_path).
-- Bọc trong khối kiểm tra bảng tồn tại: baseline giả lập của check:migrations không có bảng này; trên production bảng có thật
-- (đã kiểm bằng information_schema 2026-12-14) nên hàm được thay bình thường. Thiếu bảng thì báo notice rồi bỏ qua.
-- Hoàn tác: create or replace lại hàm với điều kiện `not in ('ADMIN', 'QA')` như 20261109036000_visual_quiz.sql dòng 34-42.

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
    begin
      if auth.uid() is null
        or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'QA', 'MANAGER', 'CHEF', 'BEP') then
        raise exception 'Chỉ ADMIN, QA, MANAGER hoặc CHEF được xem ngân hàng câu hỏi Visual A1';
      end if;
      return query select * from public.hnm_visual_quiz_questions order by created_at, id;
    end $body$
  $fn$;

  revoke all on function public.fn_list_visual_quiz_questions() from public, anon;
  grant execute on function public.fn_list_visual_quiz_questions() to authenticated;
end
$outer$;

notify pgrst, 'reload schema';
