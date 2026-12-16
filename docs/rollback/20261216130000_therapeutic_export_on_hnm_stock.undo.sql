-- Hoàn tác T-0175: trả fn_update_therapeutic_order_status về bản production trước 20261216130000 (đọc bằng pg_get_functiondef ngày 2026-12-16; chuỗi thông báo giữ nguyên dạng lỗi mã hoá cũ).
-- KHÔNG khôi phục khoá ngoại therapeutic_bom_exports.bom_version_id -> dish_bom_versions (đã gỡ; chỉ thêm lại được khi bảng không còn dòng trỏ hnm_bom_versions). Hàm fn_issue_ingredient_batch_core và bản fn_issue_ingredient_batch mới giữ nguyên hành vi, không cần hoàn tác.
CREATE OR REPLACE FUNCTION public.fn_update_therapeutic_order_status(p_batch_id uuid, p_order_ids uuid[], p_target_status text, p_idempotency_key uuid)
 RETURNS uuid[]
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  actor uuid := auth.uid();
  batch public.production_batches%rowtype;
  bom public.dish_bom_versions%rowtype;
  ingredient record;
  orders uuid[];
  result uuid[];
  items jsonb := '[]'::jsonb;
  amount numeric;
  export_id uuid;
BEGIN
  if not public.has_any_role('{ADMIN,"QUẢN TRỊ VIÊN",MANAGER,CHUTICH,KHO,WAREHOUSE,BEP,CHEF,QA}'::text[]) then raise exception 'Không đủ quyền' using errcode = '42501'; end if;
  if actor is null or coalesce(public.get_user_role(actor), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'KhÃ´ng cÃ³ quyá»n cáº­p nháº­t tráº¡ng thÃ¡i y lá»‡nh';
  end if;
  if p_batch_id is null or p_idempotency_key is null
    or coalesce(cardinality(p_order_ids), 0) = 0
    or p_target_status is null or p_target_status not in ('PREPARING', 'PACKAGED') then
    raise exception 'Máº», y lá»‡nh, tráº¡ng thÃ¡i vÃ  khÃ³a chá»‘ng trÃ¹ng khÃ´ng há»£p lá»‡';
  end if;
  select array_agg(id order by id) into orders from (select distinct unnest(p_order_ids) as id) selected;
  if cardinality(orders) <> cardinality(p_order_ids) or array_position(orders, null) is not null then
    raise exception 'Danh sÃ¡ch y lá»‡nh cÃ³ mÃ£ trÃ¹ng hoáº·c khÃ´ng há»£p lá»‡';
  end if;

  perform pg_advisory_xact_lock(6, hashtext(p_idempotency_key::text));
  if exists (select 1 from public.therapeutic_status_requests where idempotency_key = p_idempotency_key) then
    if p_target_status = 'PREPARING' and not exists (
      select 1 from public.therapeutic_bom_exports where status_request_key = p_idempotency_key
    ) then
      raise exception 'YÃªu cáº§u báº¯t Ä‘áº§u trÆ°á»›c khi liÃªn thÃ´ng kho cáº§n Ä‘Æ°á»£c Ä‘á»‘i soÃ¡t thá»§ cÃ´ng';
    end if;
    return public.fn_update_therapeutic_order_status_without_export(
      p_batch_id, orders, p_target_status, p_idempotency_key
    );
  end if;

  select * into batch from public.production_batches
    where batch_id = p_batch_id and therapeutic_recipe_id is not null for update;
  if not found then
    raise exception 'KhÃ´ng tÃ¬m tháº¥y máº» lÃ¢m sÃ ng cÃ³ cÃ´ng thá»©c khá»›p chÃ­nh xÃ¡c';
  end if;
  if p_target_status = 'PACKAGED' then
    if exists (
      select 1 from unnest(orders) id
      where not exists (
        select 1 from public.therapeutic_bom_exports e
        where e.batch_id = p_batch_id and id = any(e.order_ids)
      )
    ) then
      raise exception 'Y lá»‡nh chÆ°a cÃ³ phiáº¿u xuáº¥t BOM; cáº§n Ä‘á»‘i soÃ¡t trÆ°á»›c khi Ä‘Ã³ng gÃ³i';
    end if;
    return public.fn_update_therapeutic_order_status_without_export(
      p_batch_id, orders, p_target_status, p_idempotency_key
    );
  end if;
  if (select count(*) from public.hnm_therapeutic_orders o
      where o.id = any(orders) and o.production_batch_id = p_batch_id
        and upper(coalesce(o.status, '')) = 'PENDING') <> cardinality(orders) then
    raise exception 'CÃ¡c y lá»‡nh khÃ´ng thuá»™c Ä‘Ãºng máº» hoáº·c khÃ´ng á»Ÿ tráº¡ng thÃ¡i chá»';
  end if;

  perform 1 from public.dishes where id = batch.therapeutic_recipe_id for update;
  select * into bom from public.dish_bom_versions
    where dish_id = batch.therapeutic_recipe_id and status = 'APPROVED' for update;
  if not found then
    raise exception 'MÃ³n Äƒn chÆ°a cÃ³ BOM Ä‘Æ°á»£c duyá»‡t';
  end if;

  for ingredient in
    select i.ingredient_id, i.unit as bom_unit, g.unit as stock_unit,
           i.quantity_per_serving, i.waste_percent
      from public.dish_bom_items i join public.ingredients g on g.ingredient_id = i.ingredient_id::text
     where i.bom_version_id = bom.id order by i.ingredient_id for update of g
  loop
    if ingredient.bom_unit is distinct from ingredient.stock_unit then
      raise exception 'ÄÆ¡n vá»‹ kho Ä‘Ã£ thay Ä‘á»•i cho nguyÃªn liá»‡u %', ingredient.ingredient_id;
    end if;
    amount := cardinality(orders) * ingredient.quantity_per_serving * (1 + ingredient.waste_percent / 100);
    case lower(btrim(ingredient.stock_unit))
      when 'kg' then amount := round(amount, 3);
      when 'g' then amount := round(amount, 0);
      else raise exception 'ÄÆ¡n vá»‹ % chÆ°a Ä‘Æ°á»£c há»— trá»£ lÃ m trÃ²n BOM', ingredient.stock_unit;
    end case;
    if amount <= 0 then
      raise exception 'Äá»‹nh lÆ°á»£ng nguyÃªn liá»‡u % sau lÃ m trÃ²n pháº£i lá»›n hÆ¡n 0', ingredient.ingredient_id;
    end if;
    items := items || jsonb_build_array(jsonb_build_object('ingredient_id', ingredient.ingredient_id, 'quantity', amount));
  end loop;
  if jsonb_array_length(items) = 0 then
    raise exception 'BOM Ä‘Æ°á»£c duyá»‡t khÃ´ng cÃ³ nguyÃªn liá»‡u';
  end if;
  export_id := public.fn_process_export_fefo_internal(
    p_idempotency_key, 'B1-' || p_idempotency_key::text, current_date,
    'INTERNAL_B1', 'Xuáº¥t nguyÃªn liá»‡u cho máº» lÃ¢m sÃ ng ' || p_batch_id::text,
    items, array['B1', 'Háº§m B1']
  );
  result := public.fn_update_therapeutic_order_status_without_export(
    p_batch_id, orders, p_target_status, p_idempotency_key
  );
  insert into public.therapeutic_bom_exports(status_request_key, batch_id, bom_version_id, export_id, order_ids, servings, items)
    values (p_idempotency_key, p_batch_id, bom.id, export_id, orders, cardinality(orders), items);
  return result;
end;
$function$;
