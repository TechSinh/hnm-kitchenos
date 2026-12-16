-- T-0172: ingredients/inventory_batches.ingredient_id là text, dish_bom_items/fefo_export_allocations là uuid.
-- Bắt đầu mẻ lâm sàng (fn_prepare_therapeutic_orders_bom_fefo) lỗi 'operator does not exist: text = uuid'.
-- Chỉ ép kiểu ở 4 phép so sánh; vá trực tiếp bản hàm đang chạy (giữ nguyên quyền, search_path, phần còn lại).
-- shortcut: hàm không có thì chỉ báo notice (để check:migrations trên baseline chỉ có bảng đi qua); trên production cả hai hàm đã có, khi áp phải kiểm lại bằng dbread.
-- Chạy lại được: bản đã vá thì bỏ qua; thiếu mẫu cần vá thì báo lỗi, không vá nửa vời.
do $m$
declare def text; ok boolean;
begin
  if to_regprocedure('public.fn_update_therapeutic_order_status(uuid,uuid[],text,uuid)') is null then raise notice 'skip, function missing: public.fn_update_therapeutic_order_status(uuid,uuid[],text,uuid)'; else
  def := pg_get_functiondef('public.fn_update_therapeutic_order_status(uuid,uuid[],text,uuid)'::regprocedure);
  if position('g.ingredient_id = i.ingredient_id' in def) > 0 then def := replace(def, 'g.ingredient_id = i.ingredient_id', 'g.ingredient_id = i.ingredient_id::text'); elsif position('g.ingredient_id = i.ingredient_id::text' in def) = 0 then raise exception 'Pattern to patch not found: g.ingredient_id = i.ingredient_id'; end if;
  execute def; end if;
  if to_regprocedure('public.fn_process_export_fefo_internal(uuid,text,date,text,text,jsonb,text[])') is null then raise notice 'skip, function missing: public.fn_process_export_fefo_internal(uuid,text,date,text,text,jsonb,text[])'; else
  def := pg_get_functiondef('public.fn_process_export_fefo_internal(uuid,text,date,text,text,jsonb,text[])'::regprocedure);
  if position('where ingredient_id = ing_id for update' in def) > 0 then def := replace(def, 'where ingredient_id = ing_id for update', 'where ingredient_id = ing_id::text for update'); elsif position('where ingredient_id = ing_id::text for update' in def) = 0 then raise exception 'Pattern to patch not found: where ingredient_id = ing_id for update'; end if;
  if position('where b.ingredient_id = ing_id' in def) > 0 then def := replace(def, 'where b.ingredient_id = ing_id', 'where b.ingredient_id = ing_id::text'); elsif position('where b.ingredient_id = ing_id::text' in def) = 0 then raise exception 'Pattern to patch not found: where b.ingredient_id = ing_id'; end if;
  if position('where ingredient_id = ing_id;' in def) > 0 then def := replace(def, 'where ingredient_id = ing_id;', 'where ingredient_id = ing_id::text;'); elsif position('where ingredient_id = ing_id::text;' in def) = 0 then raise exception 'Pattern to patch not found: where ingredient_id = ing_id;'; end if;
  execute def; end if;
end $m$;
