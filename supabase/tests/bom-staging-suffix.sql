do $$
declare
  bom uuid;
  retried uuid;
  snapshot jsonb;
begin
  select public.fn_create_dish_bom(
    '10000000-0000-0000-0000-000000000001',
    '[{"ingredient_id":"30000000-0000-0000-0000-000000000001","unit":"kg","quantity_per_serving":0.1,"waste_percent":5}]'::jsonb,
    '20000000-0000-0000-0000-000000000001'
  ) into bom;
  select public.fn_create_dish_bom(
    '10000000-0000-0000-0000-000000000001',
    '[{"ingredient_id":"30000000-0000-0000-0000-000000000001","unit":"kg","quantity_per_serving":0.1,"waste_percent":5}]'::jsonb,
    '20000000-0000-0000-0000-000000000001'
  ) into retried;
  if bom is distinct from retried then raise exception 'Duplicate create request'; end if;
  perform public.fn_approve_dish_bom(bom, '20000000-0000-0000-0000-000000000002');
  perform public.fn_approve_dish_bom(bom, '20000000-0000-0000-0000-000000000002');
  select public.fn_get_dish_bom_snapshot() into snapshot;
  if jsonb_array_length(snapshot->'versions') <> 1
     or snapshot->'versions'->0->>'status' <> 'APPROVED'
     or jsonb_array_length(snapshot->'items') <> 1
     or ((snapshot->'items'->0->>'quantity_per_serving')::numeric * 50 * 1.05) <> 5.25 then
    raise exception 'Unexpected BOM snapshot or calculation';
  end if;
end;
$$;

alter table public.dishes enable row level security;
alter table public.ingredients enable row level security;
grant select on public.dishes, public.ingredients to authenticated;
create policy fixture_dishes_read on public.dishes for select to authenticated using (true);
create policy fixture_ingredients_read on public.ingredients for select to authenticated using (ingredient_id <> '30000000-0000-0000-0000-000000000002');
set local role authenticated;
do $$
declare
  snapshot jsonb;
begin
  snapshot := public.fn_get_dish_bom_snapshot();
  if jsonb_array_length(snapshot->'ingredients') <> 1
     or snapshot->'ingredients'->0->>'ingredient_id' <> '30000000-0000-0000-0000-000000000001' then
    raise exception 'Snapshot did not respect caller RLS';
  end if;
  begin
    update public.dish_bom_items set quantity_per_serving = 5;
    raise exception 'Direct BOM write was unexpectedly permitted';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;
rollback;
select 'Synthetic BOM staging transaction passed and rolled back' as result;
