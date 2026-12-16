-- Hoàn tác T-0172: bỏ ép ::text ở 4 phép so sánh.
do $m$
declare def text; ok boolean;
begin
  if to_regprocedure('public.fn_update_therapeutic_order_status(uuid,uuid[],text,uuid)') is null then raise notice 'skip, function missing: public.fn_update_therapeutic_order_status(uuid,uuid[],text,uuid)'; else
  def := pg_get_functiondef('public.fn_update_therapeutic_order_status(uuid,uuid[],text,uuid)'::regprocedure);
  if position('g.ingredient_id = i.ingredient_id::text' in def) > 0 then def := replace(def, 'g.ingredient_id = i.ingredient_id::text', 'g.ingredient_id = i.ingredient_id'); elsif position('g.ingredient_id = i.ingredient_id' in def) = 0 then raise exception 'Pattern to patch not found: g.ingredient_id = i.ingredient_id::text'; end if;
  execute def; end if;
  if to_regprocedure('public.fn_process_export_fefo_internal(uuid,text,date,text,text,jsonb,text[])') is null then raise notice 'skip, function missing: public.fn_process_export_fefo_internal(uuid,text,date,text,text,jsonb,text[])'; else
  def := pg_get_functiondef('public.fn_process_export_fefo_internal(uuid,text,date,text,text,jsonb,text[])'::regprocedure);
  if position('where ingredient_id = ing_id::text for update' in def) > 0 then def := replace(def, 'where ingredient_id = ing_id::text for update', 'where ingredient_id = ing_id for update'); elsif position('where ingredient_id = ing_id for update' in def) = 0 then raise exception 'Pattern to patch not found: where ingredient_id = ing_id::text for update'; end if;
  if position('where b.ingredient_id = ing_id::text' in def) > 0 then def := replace(def, 'where b.ingredient_id = ing_id::text', 'where b.ingredient_id = ing_id'); elsif position('where b.ingredient_id = ing_id' in def) = 0 then raise exception 'Pattern to patch not found: where b.ingredient_id = ing_id::text'; end if;
  if position('where ingredient_id = ing_id::text;' in def) > 0 then def := replace(def, 'where ingredient_id = ing_id::text;', 'where ingredient_id = ing_id;'); elsif position('where ingredient_id = ing_id;' in def) = 0 then raise exception 'Pattern to patch not found: where ingredient_id = ing_id::text;'; end if;
  execute def; end if;
end $m$;
