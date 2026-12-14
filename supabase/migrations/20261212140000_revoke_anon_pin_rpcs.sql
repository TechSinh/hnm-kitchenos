-- T-0006 (phương án b), bước 2: thu hồi anon của hai RPC dùng PIN. CHỈ apply sau khi frontend gọi
-- fn_kiosk_approve_leftover_meal / fn_kiosk_verify_meal_sample_stage đã được deploy (kiosk anon không còn gọi hàm gốc).
-- Người dùng đăng nhập (authenticated) vẫn gọi được hàm gốc.
-- ROLLBACK: grant execute on function ... to anon;

revoke all on function public.fn_approve_leftover_meal_with_pin(uuid, text, text, text) from public, anon;
revoke all on function public.fn_verify_meal_sample_stage(uuid, text, text, text, text) from public, anon;
grant execute on function public.fn_approve_leftover_meal_with_pin(uuid, text, text, text) to authenticated;
grant execute on function public.fn_verify_meal_sample_stage(uuid, text, text, text, text) to authenticated;
