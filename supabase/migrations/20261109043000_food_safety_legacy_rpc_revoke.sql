-- RPC v2 vẫn gọi được hàm cũ qua quyền chủ sở hữu; người dùng không được bỏ qua kiểm tra SOP v2.
revoke all on function public.fn_record_three_step_inspection(uuid, integer, text, uuid, text, numeric, numeric, text) from public, anon, authenticated;
revoke all on function public.fn_dispose_three_step_sample(uuid, uuid) from public, anon, authenticated;
notify pgrst, 'reload schema';
