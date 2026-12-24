-- Quay lui T-0212: đưa fn_create_dish_bom về bản đang chạy trên production (có lỗi varchar = uuid).
create or replace function public.fn_create_dish_bom(p_dish_id uuid, p_items jsonb, p_idempotency_key text default null)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_bom_id uuid;
  v_item record;
  v_ingredient_id varchar;
  v_quantity numeric;
  v_unit varchar;
  v_waste numeric;
begin
  if not public.has_any_role('{ADMIN,"QUẢN TRỊ VIÊN",MANAGER,CHUTICH,BEP,CHEF,QA,FINANCE,KETOAN,ACCOUNTANT}'::text[]) then
    raise exception 'Không đủ quyền' using errcode = '42501';
  end if;
  insert into public.hnm_bom_versions (dish_id, version, status, created_by)
  values (p_dish_id, (select coalesce(max(version), 0) + 1 from public.hnm_bom_versions where dish_id = p_dish_id), 'DRAFT', auth.uid())
  returning id into v_bom_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_ingredient_id := v_item.value->>'ingredient_id';
    v_quantity := (v_item.value->>'quantity_per_serving')::numeric;
    v_unit := v_item.value->>'unit';
    v_waste := (v_item.value->>'waste_percent')::numeric;
    insert into public.hnm_dish_bom (bom_version_id, ingredient_id, quantity_per_serving, unit, waste_percent)
    values (v_bom_id, v_ingredient_id, v_quantity, v_unit, v_waste);
  end loop;
  return v_bom_id::text;
end;
$$;
