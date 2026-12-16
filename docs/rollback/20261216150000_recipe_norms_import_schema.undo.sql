-- Hoàn tác 20261216150000. MẤT dữ liệu trong hnm_yield_weighings, hnm_menu_weekday_pattern và các cột mới nếu đã nhập.
drop table if exists public.hnm_menu_weekday_pattern;
drop view if exists public.hnm_yield_summary;
drop table if exists public.hnm_yield_weighings;
alter table public.hnm_dish_bom drop constraint if exists hnm_dish_bom_weigh_state_check;
alter table public.hnm_dish_bom drop column if exists source_row, drop column if exists weigh_state;
alter table public.hnm_ingredient_prices drop constraint hnm_ingredient_prices_ingredient_id_fkey;
alter table public.hnm_ingredient_prices add constraint hnm_ingredient_prices_ingredient_id_fkey
  foreign key (ingredient_id) references public.hnm_ingredients (ingredient_id) on delete cascade;
drop index if exists public.ux_hnm_ingredient_prices_natural;
alter table public.hnm_ingredient_prices drop constraint if exists hnm_ingredient_prices_valid_range_check;
alter table public.hnm_ingredient_prices drop constraint if exists hnm_ingredient_prices_pack_size_check;
alter table public.hnm_ingredient_prices drop column if exists pack_unit, drop column if exists pack_size, drop column if exists valid_to;
alter table public.hnm_ingredients drop constraint if exists hnm_ingredients_price_basis_check;
alter table public.hnm_ingredients drop column if exists price_basis;
