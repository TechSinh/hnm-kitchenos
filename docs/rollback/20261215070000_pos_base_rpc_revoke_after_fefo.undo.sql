-- HOÀN TÁC 20261215070000 (không chạy tự động). Mở lại đường gọi thẳng fn_create_pos_transaction cho authenticated,
-- bỏ qua kiểm thiết bị POS. Chỉ dùng khi biết rõ lý do.
grant execute on function public.fn_create_pos_transaction(text, jsonb, text, numeric, text, smallint, text, uuid, uuid) to authenticated;
