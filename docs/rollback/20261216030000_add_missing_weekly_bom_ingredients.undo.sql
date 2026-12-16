-- Hoàn tác: chỉ xoá 6 mã vừa thêm nếu chưa có bản định lượng hay phiếu kho nào dùng. Chạy tay, kiểm trước.
delete from public.hnm_ingredients i
where i.ingredient_id in ('BC059','BR043_LMM','BR_DUACHUA','BR_DUDU','BR_LANOM','BT171')
  and not exists (select 1 from public.hnm_dish_bom b where b.ingredient_id = i.ingredient_id);
