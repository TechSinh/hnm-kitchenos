create function public.fn_get_dish_bom_snapshot()
returns jsonb
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $$
declare
  snapshot jsonb;
  exceeds_limit boolean;
begin
  if auth.uid() is null then
    raise exception 'Yêu cầu đăng nhập để xem BOM';
  end if;

  with
  dish_rows as materialized (
    select id as dish_id, dish_name, name from public.dishes order by id limit 100001
  ),
  ingredient_rows as materialized (
    select ingredient_id, item_name, unit from public.ingredients order by ingredient_id limit 100001
  ),
  version_rows as materialized (
    select id, dish_id, version, status, created_by, created_at, approved_by, approved_at
      from public.dish_bom_versions order by id limit 100001
  ),
  item_rows as materialized (
    select bom_version_id, ingredient_id, quantity_per_serving, unit, waste_percent
      from public.dish_bom_items order by bom_version_id, ingredient_id limit 100001
  ),
  aggregates as (
    select
      (select count(*) from dish_rows) as dish_count,
      (select count(*) from ingredient_rows) as ingredient_count,
      (select count(*) from version_rows) as version_count,
      (select count(*) from item_rows) as item_count
  )
  select greatest(dish_count, ingredient_count, version_count, item_count) > 100000,
         case when greatest(dish_count, ingredient_count, version_count, item_count) <= 100000
           then jsonb_build_object(
             'dishes', (select coalesce(jsonb_agg(to_jsonb(d)), '[]'::jsonb) from dish_rows d),
             'ingredients', (select coalesce(jsonb_agg(to_jsonb(i)), '[]'::jsonb) from ingredient_rows i),
             'versions', (select coalesce(jsonb_agg(to_jsonb(v)), '[]'::jsonb) from version_rows v),
             'items', (select coalesce(jsonb_agg(to_jsonb(b)), '[]'::jsonb) from item_rows b)
           )
         end
    into exceeds_limit, snapshot
    from aggregates;

  if exceeds_limit then
    raise exception 'Danh sách BOM vượt giới hạn tải an toàn; cần phân trang theo nghiệp vụ';
  end if;
  return snapshot;
end;
$$;

revoke all on function public.fn_get_dish_bom_snapshot() from public, anon;
grant execute on function public.fn_get_dish_bom_snapshot() to authenticated;
notify pgrst, 'reload schema';
