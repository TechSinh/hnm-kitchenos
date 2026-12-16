-- Bước 1 nhập định mức từ Excel (docs/KE_HOACH_NHAP_DINH_MUC.md, mục 4): chỉ thêm cột/bảng/ràng buộc, không hàm, không dữ liệu.
-- Hoàn tác: docs/rollback/20261216150000_recipe_norms_import_schema.undo.sql
-- Điều kiện đã kiểm trên production 2026-12-16: hnm_ingredient_prices 0 dòng, hnm_dish_bom 0 dòng, các bảng/cột mới chưa tồn tại.

-- 1. Nguyên liệu: giá mua tính cho hàng nào. Để trống cho tới khi Mua hàng khai (Q6).
alter table public.hnm_ingredients add column if not exists price_basis text;
alter table public.hnm_ingredients drop constraint if exists hnm_ingredients_price_basis_check;
alter table public.hnm_ingredients add constraint hnm_ingredients_price_basis_check
  check (price_basis is null or price_basis in ('RAW', 'TRIMMED', 'COOKED'));

-- 2. Giá NCC theo ngày: thêm hạn và quy cách; nhập lại cùng dòng không nhân đôi; xoá nguyên liệu không xoá giá.
alter table public.hnm_ingredient_prices
  add column if not exists valid_to date,
  add column if not exists pack_size numeric,
  add column if not exists pack_unit text;
alter table public.hnm_ingredient_prices drop constraint if exists hnm_ingredient_prices_pack_size_check;
alter table public.hnm_ingredient_prices add constraint hnm_ingredient_prices_pack_size_check check (pack_size is null or pack_size > 0);
alter table public.hnm_ingredient_prices drop constraint if exists hnm_ingredient_prices_valid_range_check;
alter table public.hnm_ingredient_prices add constraint hnm_ingredient_prices_valid_range_check check (valid_to is null or valid_to >= effective_date);
create unique index if not exists ux_hnm_ingredient_prices_natural
  on public.hnm_ingredient_prices (ingredient_id, coalesce(supplier_id, ''), effective_date);
alter table public.hnm_ingredient_prices drop constraint hnm_ingredient_prices_ingredient_id_fkey;
alter table public.hnm_ingredient_prices add constraint hnm_ingredient_prices_ingredient_id_fkey
  foreign key (ingredient_id) references public.hnm_ingredients (ingredient_id) on delete restrict;

-- 3. Công thức: số gam cân lúc nào. NULL được phép để hàm nhập cũ (fn_import_weekly_bom) không vỡ; hàm nhập mới sẽ bắt buộc khai.
alter table public.hnm_dish_bom add column if not exists weigh_state text;
alter table public.hnm_dish_bom add column if not exists source_row integer;
alter table public.hnm_dish_bom drop constraint if exists hnm_dish_bom_weigh_state_check;
alter table public.hnm_dish_bom add constraint hnm_dish_bom_weigh_state_check
  check (weigh_state is null or weigh_state in ('RAW', 'TRIMMED', 'COOKED'));

-- 4. Phiếu cân hao hụt. Chỉ thêm, không sửa/xoá. Ô không cân để NULL, không ghi 0.
create table if not exists public.hnm_yield_weighings (
  id uuid primary key default gen_random_uuid(),
  weigh_date date not null,
  ingredient_id varchar not null references public.hnm_ingredients (ingredient_id) on delete restrict,
  weight_before_g numeric not null check (weight_before_g > 0),
  weight_after_trim_g numeric check (weight_after_trim_g > 0),
  weight_after_cook_g numeric check (weight_after_cook_g > 0),
  note text,
  import_key text unique,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  check (weight_after_trim_g is null or weight_after_trim_g <= weight_before_g),
  check (weight_after_cook_g is null or weight_after_cook_g <= coalesce(weight_after_trim_g, weight_before_g))
);
create index if not exists ix_hnm_yield_weighings_ing on public.hnm_yield_weighings (ingredient_id, weigh_date desc);
alter table public.hnm_yield_weighings enable row level security;
revoke all on public.hnm_yield_weighings from anon, public;
grant select, insert on public.hnm_yield_weighings to authenticated;
grant all on public.hnm_yield_weighings to service_role;
drop policy if exists p_yield_weighings_read on public.hnm_yield_weighings;
create policy p_yield_weighings_read on public.hnm_yield_weighings for select to authenticated using (true);
drop policy if exists p_yield_weighings_insert on public.hnm_yield_weighings;
create policy p_yield_weighings_insert on public.hnm_yield_weighings for insert to authenticated
  with check (public.has_any_role(array['ADMIN', 'QUẢN TRỊ VIÊN', 'CHEF', 'BEP']));

-- Hao hụt trung bình: dưới 3 lần cân thì NULL (không phải 0).
create or replace view public.hnm_yield_summary with (security_invoker = true) as
select ingredient_id,
  count(weight_after_trim_g) as trim_n,
  case when count(weight_after_trim_g) >= 3
       then avg(1 - weight_after_trim_g / weight_before_g) filter (where weight_after_trim_g is not null) end as trim_loss,
  count(weight_after_cook_g) as cook_n,
  case when count(weight_after_cook_g) >= 3
       then avg(1 - weight_after_cook_g / coalesce(weight_after_trim_g, weight_before_g)) filter (where weight_after_cook_g is not null) end as cook_loss
from public.hnm_yield_weighings
group by ingredient_id;
revoke all on public.hnm_yield_summary from anon, public;
grant select on public.hnm_yield_summary to authenticated, service_role;

-- 5. Thực đơn theo thứ: weekdays 1 = Thứ 2 ... 7 = Chủ Nhật. Trọng số = số ngày / 7.
create table if not exists public.hnm_menu_weekday_pattern (
  id uuid primary key default gen_random_uuid(),
  dish_id uuid not null references public.hnm_dishes (id) on delete cascade,
  weekdays smallint[] not null,
  label text,
  created_at timestamptz not null default now(),
  unique (dish_id),
  check (weekdays <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[] and cardinality(weekdays) between 1 and 7)
);
alter table public.hnm_menu_weekday_pattern enable row level security;
revoke all on public.hnm_menu_weekday_pattern from anon, public;
grant select, insert, update, delete on public.hnm_menu_weekday_pattern to authenticated;
grant all on public.hnm_menu_weekday_pattern to service_role;
drop policy if exists p_weekday_pattern_read on public.hnm_menu_weekday_pattern;
create policy p_weekday_pattern_read on public.hnm_menu_weekday_pattern for select to authenticated using (true);
drop policy if exists p_weekday_pattern_write on public.hnm_menu_weekday_pattern;
create policy p_weekday_pattern_write on public.hnm_menu_weekday_pattern for all to authenticated
  using (public.has_any_role(array['ADMIN', 'QUẢN TRỊ VIÊN', 'CHEF']))
  with check (public.has_any_role(array['ADMIN', 'QUẢN TRỊ VIÊN', 'CHEF']));
