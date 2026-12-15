-- Giữ quyền gọi trực tiếp fn_create_pos_transaction đúng như 20261109032000: chỉ gọi qua fn_create_pos_transaction_device
-- (xác thực thiết bị POS). 20261213130000 cuối file có `grant execute ... to authenticated` mở lại đường gọi thẳng, bỏ qua kiểm thiết bị.
-- Áp NGAY SAU 20261213130000 (cùng lượt, mỗi file một lần). Idempotent. Hoàn tác: grant execute ... to authenticated (chỉ khi biết rõ lý do).
-- Client hiện chỉ gọi fn_create_pos_transaction_device (src/services/posOutbox.ts:268, src/features/pos/Floor2POSScreen.jsx:370).
revoke execute on function public.fn_create_pos_transaction(text, jsonb, text, numeric, text, smallint, text, uuid, uuid)
  from public, anon, authenticated;

notify pgrst, 'reload schema';
