// Kiểm thử migration supabase/migrations/20261213130000_pos_hnm_fefo_deduction.sql trên PGlite.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const U = '11111111-1111-1111-1111-111111111111';
const ING_A = 'aaaaaaaa-0000-0000-0000-00000000000a'; // BGV001, 10 000 đ/đv
const ING_B = 'bbbbbbbb-0000-0000-0000-00000000000b'; // BGV002
const ING_GHOST = 'cccccccc-0000-0000-0000-00000000000c'; // không có trong hnm_ingredients
const DISH_OK = 'd0000000-0000-0000-0000-000000000001';
const DISH_NOBOM = 'd0000000-0000-0000-0000-000000000002';
const DISH_GHOST = 'd0000000-0000-0000-0000-000000000003';
const k = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;

const sale = (dish, qty, key) => db.query(
  `select public.fn_create_pos_transaction('DISH', $1::jsonb, 'CASH', 100000000, 'Nhân viên', 2::smallint, null, '${U}', '${key}') id`,
  [JSON.stringify([{ item_id: dish, quantity: qty }])]);
const deduction = async (id) => (await db.query(`select status, issue_id, detail from public.pos_stock_deductions where transaction_id = $1`, [id])).rows[0];
const stock = async (code) => Number((await db.query(`select stock_quantity s from public.hnm_ingredients where ingredient_id=$1`, [code])).rows[0].s);
const lots = async (code) => (await db.query(`select batch_code, qty::float8 q from public.hnm_inventory_batches where ingredient_id=$1 order by batch_code`, [code])).rows;

try {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
    create function public.get_user_role(uuid) returns text language sql as $$ select current_setting('app.role', true) $$;
    create function public.has_any_role(text[]) returns boolean language sql as $$ select current_setting('app.role', true) = any($1) $$;

    create table public.dishes (id uuid primary key, dish_id uuid, dish_name text, name text, category text, standard_price numeric, status text);
    create table public.hnm_menu_items (id uuid primary key, item_name text, category text, station_name text, price numeric, unit text, is_active boolean);
    create table public.dish_bom_versions (id uuid primary key default gen_random_uuid(), dish_id uuid references public.dishes(id), version int, status text);
    create table public.dish_bom_items (bom_version_id uuid references public.dish_bom_versions(id), ingredient_id uuid, quantity_per_serving numeric, unit text, waste_percent numeric default 0, primary key (bom_version_id, ingredient_id));
    create table public.hnm_ingredients (ingredient_id varchar(50) primary key, id uuid, stock_quantity numeric(10,2) default 0, standard_price numeric, updated_at timestamptz,
      constraint ck_hnm_ingredients_stock_nonneg check (stock_quantity >= 0));
    create table public.hnm_inventory_batches (id uuid primary key default gen_random_uuid(), ingredient_id varchar(50), warehouse text, batch_code text, expiry_date date, qty numeric(10,2) default 0, unit_cost numeric, created_at timestamptz default now(),
      constraint ck_hnm_inventory_batches_qty_nonneg check (qty >= 0));
    create table public.hnm_stock_issues (id uuid primary key default gen_random_uuid(), export_code varchar unique, export_date date, export_type varchar, warehouse varchar not null, notes text, total_amount numeric, idempotency_key uuid, created_by uuid);
    create unique index uq_issue_idem on public.hnm_stock_issues(idempotency_key);
    create table public.hnm_stock_issue_items (id uuid primary key default gen_random_uuid(), issue_id uuid references public.hnm_stock_issues(id) on delete cascade, ingredient_id varchar references public.hnm_ingredients(ingredient_id), batch_id uuid references public.hnm_inventory_batches(id), quantity numeric check (quantity > 0), unit_cost numeric, total_cost numeric);
    create table public.sales_transactions (id uuid primary key default gen_random_uuid(), transaction_code text unique, items_json jsonb, method text, total_gross_amount numeric, amount_collected numeric, customer_type text, status text, floor smallint, location text, created_by uuid, idempotency_key uuid unique, idempotency_payload jsonb);

    insert into public.dishes values
      ('${DISH_OK}','${DISH_OK}','Món có BOM',null,'Cơm',30000,'ACTIVE'),
      ('${DISH_NOBOM}','${DISH_NOBOM}','Món chưa BOM',null,'Cơm',20000,'ACTIVE'),
      ('${DISH_GHOST}','${DISH_GHOST}','Món BOM hỏng',null,'Cơm',25000,'ACTIVE');
    insert into public.hnm_ingredients values ('BGV001','${ING_A}',0,10000,now()), ('BGV002','${ING_B}',0,5000,now());
    -- BGV001: lô hết hạn (phải bỏ qua), lô hạn gần (trừ trước), lô hạn xa. Tổng dùng được = 3 + 10 = 13
    insert into public.hnm_inventory_batches (ingredient_id, warehouse, batch_code, expiry_date, qty, unit_cost) values
      ('BGV001','Kho mát / Đông','EXPIRED','2020-01-01',50,1),
      ('BGV001','Kho mát / Đông','NEAR',current_date + 3,3,9000),
      ('BGV001','Kho mát / Đông','FAR',current_date + 30,10,11000),
      ('BGV002','Kho mát / Đông','B2-ONLY',current_date + 10,100,5000);
    update public.hnm_ingredients set stock_quantity = 63 where ingredient_id='BGV001';
    update public.hnm_ingredients set stock_quantity = 100 where ingredient_id='BGV002';

    -- BOM: món OK dùng 0.5 BGV001/suất + 1 BGV002/suất; món BOM hỏng trỏ nguyên liệu không tồn tại
    insert into public.dish_bom_versions (id, dish_id, version, status) values
      ('b0000000-0000-0000-0000-000000000001','${DISH_OK}',1,'APPROVED'),
      ('b0000000-0000-0000-0000-000000000003','${DISH_GHOST}',1,'APPROVED');
    insert into public.dish_bom_items values
      ('b0000000-0000-0000-0000-000000000001','${ING_A}',0.5,'kg',0),
      ('b0000000-0000-0000-0000-000000000001','${ING_B}',1,'kg',0),
      ('b0000000-0000-0000-0000-000000000003','${ING_GHOST}',1,'kg',0);
    set app.uid = '${U}'; set app.role = 'CASHIER';
  `);

  const draft = await readFile('supabase/migrations/20261213130000_pos_hnm_fefo_deduction.sql', 'utf8');
  await db.exec(draft);
  await db.exec(draft); // chạy lặp không lỗi
  const revoke = await readFile('supabase/migrations/20261215070000_pos_base_rpc_revoke_after_fefo.sql', 'utf8');
  await db.exec(revoke);
  await db.exec(revoke); // idempotent

  // 1. Bán 10 suất món OK: cần 5 BGV001 (NEAR 3 trước, rồi FAR 2) + 10 BGV002
  const r1 = (await sale(DISH_OK, 10, k(1))).rows[0].id;
  const d1 = await deduction(r1);
  assert.equal(d1.status, 'APPLIED');
  assert.deepEqual(await lots('BGV001'), [
    { batch_code: 'EXPIRED', q: 50 }, { batch_code: 'FAR', q: 8 }, { batch_code: 'NEAR', q: 0 }]);
  assert.equal(await stock('BGV001'), 58);
  assert.equal(await stock('BGV002'), 90);
  const items = (await db.query(`select ingredient_id, quantity::float8 q, batch_id is not null has_batch from public.hnm_stock_issue_items where issue_id=$1 order by ingredient_id, q desc`, [d1.issue_id])).rows;
  assert.equal(items.length, 3); // BGV001 NEAR + FAR, BGV002
  assert.ok(Number((await db.query(`select total_amount a from public.hnm_stock_issues where id=$1`, [d1.issue_id])).rows[0].a) > 0);

  // 2. Replay cùng khóa: cùng đơn, KHÔNG trừ lần hai
  const r1b = (await sale(DISH_OK, 10, k(1))).rows[0].id;
  assert.equal(r1b, r1);
  assert.equal(await stock('BGV001'), 58);
  assert.equal((await db.query(`select count(*)::int c from public.pos_stock_deductions`)).rows[0].c, 1);
  assert.equal((await db.query(`select count(*)::int c from public.hnm_stock_issues`)).rows[0].c, 1);

  // 3. Món chưa có BOM: vẫn bán được, status NO_BOM, kho không đổi
  const r3 = (await sale(DISH_NOBOM, 2, k(3))).rows[0].id;
  assert.equal((await deduction(r3)).status, 'NO_BOM');
  assert.equal(await stock('BGV001'), 58);

  // 4. Thiếu tồn: còn BGV001 dùng được = 8 (FAR), cần 0.5 x 40 = 20 -> SHORTAGE, đơn vẫn có, kho KHÔNG đổi (rollback sạch)
  const r4 = (await sale(DISH_OK, 40, k(4))).rows[0].id;
  assert.ok(r4);
  const d4 = await deduction(r4);
  assert.equal(d4.status, 'SHORTAGE');
  assert.match(d4.detail.error, /BGV001|Thiếu|check/i);
  assert.equal(d4.issue_id, null);
  assert.equal(await stock('BGV001'), 58);
  assert.equal(await stock('BGV002'), 90, 'phần trừ dở của BGV002 phải được rollback');
  assert.deepEqual(await lots('BGV001'), [
    { batch_code: 'EXPIRED', q: 50 }, { batch_code: 'FAR', q: 8 }, { batch_code: 'NEAR', q: 0 }]);
  assert.equal((await db.query(`select count(*)::int c from public.hnm_stock_issues`)).rows[0].c, 1, 'không để lại phiếu xuất mồ côi');

  // 5. BOM trỏ nguyên liệu không tồn tại trong hnm_ingredients: SHORTAGE, không báo APPLIED giả
  const r5 = (await sale(DISH_GHOST, 1, k(5))).rows[0].id;
  const d5 = await deduction(r5);
  assert.equal(d5.status, 'SHORTAGE');
  assert.match(d5.detail.error, /không khớp hnm_ingredients/);

  // 6. Quyền: anon không gọi được hàm trừ kho và không đọc được bảng đối soát; vai trò không phải ADMIN/CASHIER bị từ chối
  const p = (await db.query(`select has_function_privilege('anon','public.fn_pos_deduct_stock_hnm(uuid,uuid,jsonb,jsonb)','execute') a,
    has_function_privilege('authenticated','public.fn_pos_deduct_stock_hnm(uuid,uuid,jsonb,jsonb)','execute') u,
    has_function_privilege('anon','public.fn_create_pos_transaction(text,jsonb,text,numeric,text,smallint,text,uuid,uuid)','execute') c_anon,
    has_function_privilege('authenticated','public.fn_create_pos_transaction(text,jsonb,text,numeric,text,smallint,text,uuid,uuid)','execute') c_auth,
    has_table_privilege('anon','public.pos_stock_deductions','select') t_anon`)).rows[0];
  assert.deepEqual(p, { a: false, u: false, c_anon: false, c_auth: false, t_anon: false });
  assert.equal((await db.query(`select relrowsecurity r from pg_class where oid='public.pos_stock_deductions'::regclass`)).rows[0].r, true);
  await db.exec(`set app.role = 'VIEWER'`);
  await assert.rejects(() => sale(DISH_OK, 1, k(6)), /Only ADMIN or CASHIER/);

  console.log('pos-hnm-deduction-pglite: OK');
} finally {
  await db.close();
}
