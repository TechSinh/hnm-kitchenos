-- Áp NGAY SAU 20261213130000 trên production. 20261215000000 (cùng nội dung) đã áp TRƯỚC 20261213130000, nên
-- `grant execute ... to authenticated` ở cuối 20261213130000 sẽ mở lại đường gọi thẳng, bỏ qua kiểm thiết bị POS.
-- Thu hồi lại để chỉ gọi qua fn_create_pos_transaction_device (xác thực thiết bị), như 20261109032000. Idempotent.
-- Hoàn tác: grant execute ... to authenticated (chỉ khi biết rõ lý do).
revoke execute on function public.fn_create_pos_transaction(text, jsonb, text, numeric, text, smallint, text, uuid, uuid)
  from public, anon, authenticated;

notify pgrst, 'reload schema';
