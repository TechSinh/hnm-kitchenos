import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const USER = '00000000-0000-0000-0000-000000000001';
const DISH = '11111111-1111-1111-1111-111111111111';
const BOM1 = '22222222-2222-2222-2222-222222222222';
const MENU_ITEM = '55555555-5555-5555-5555-555555555555';
const BATCH_A1 = '80000000-0000-0000-0000-000000000001';
const BATCH_A2 = '80000000-0000-0000-0000-000000000002';
const BATCH_B1 = '80000000-0000-0000-0000-000000000003';

function posCall({ source = 'DISH', items, amount, key, method = 'CASH' }) {
  return `select public.fn_create_pos_transaction_dish_text(
    '${source}'::text, '${JSON.stringify(items)}'::jsonb, '${method}'::text, ${amount}::numeric,
    'RETAIL'::text, 2::smallint, 'Tang 2'::text, '${USER}'::uuid, '${key}'::uuid) as tx_id`;
}

test('B1 text: DISH tru FEFO theo ingredient_code; replay khong tru doi; MENU khong tru', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth;
      create table auth.users(id uuid primary key);
      insert into auth.users values ('${USER}');
      create function auth.uid() returns uuid language sql as $$ select '${USER}'::uuid $$;
      create function public.get_user_role(uuid) returns text language sql as $$ select current_setting('test.role', true) $$;

      create table public.sales_transactions(
        id uuid primary key default gen_random_uuid(),
        items_json jsonb, method text, total_gross_amount numeric,
        amount_collected numeric, customer_type text, status text,
        floor smallint, location text, created_by uuid,
        created_at timestamptz not null default now(),
        idempotency_key uuid, idempotency_payload jsonb, pos_device_id uuid);
      create table public.dishes(
        id uuid primary key, dish_id uuid unique, name text, dish_name text,
        category text, standard_price numeric, status text not null default 'ACTIVE');
      create table public.dish_bom_versions(
        id uuid primary key, dish_id uuid not null, version int not null,
        status text not null default 'DRAFT');
      create table public.dish_bom_items(
        bom_version_id uuid not null, ingredient_id uuid,
        quantity_per_serving numeric not null, unit text not null,
        waste_percent numeric not null default 0);
      create table public.hnm_menu_items(
        id uuid primary key, item_name text not null, category text not null default '',
        station_name text not null default '', price numeric not null default 0,
        unit text not null default '', is_active boolean not null default true);
      create table public.ingredients(
        ingredient_id text primary key, stock_quantity numeric not null default 0);
      create table public.inventory_batches(
        id uuid primary key default gen_random_uuid(),
        ingredient_id text not null, qty numeric not null default 0,
        unit_cost numeric not null default 0, expiry_date date,
        received_at timestamptz not null default now(), warehouse text);
      create table public.stock_exports(
        id uuid primary key default gen_random_uuid(),
        export_code text unique, export_date date, export_type text,
        notes text, items jsonb not null default '[]', created_by uuid,
        total_value numeric not null default 0);
      create table public.fefo_export_allocations(
        export_id uuid not null, batch_id uuid not null, ingredient_id uuid,
        quantity numeric not null, unit_cost numeric not null, expiry_date date);
      create table public.fefo_export_requests(
        idempotency_key uuid primary key, created_by uuid not null,
        export_id uuid not null unique, export_code text not null,
        export_date date not null, export_type text not null, notes text,
        warehouses text[] not null, items jsonb not null);

      insert into public.dishes values ('${DISH}','${DISH}','Pho bo','Pho bo','Main',35000,'ACTIVE');
      insert into public.dish_bom_versions values ('${BOM1}','${DISH}',1,'APPROVED');
      insert into public.ingredients values ('NL001',10), ('NL002',5);
      insert into public.inventory_batches
        (id, ingredient_id, qty, unit_cost, expiry_date, warehouse) values
        ('${BATCH_A1}','NL001',0.3,10000,current_date + 5,'Hầm B1'),
        ('${BATCH_A2}','NL001',5,11000,current_date + 12,'Kho SOP'),
        ('${BATCH_B1}','NL002',2,5000,null,'Hầm B1');
      insert into public.hnm_menu_items values
        ('${MENU_ITEM}','Ca phe sua','Nuoc','Quay 1',12000,'ly',true);
    `);

    await db.exec(await readFile('docs/drafts-migration-hermes/20261211140000_pos_fefo_text_b1_draft.sql', 'utf8'));

    // kiem tra PK moi + cot text
    const pk = await db.query(`
      select kcu.column_name from information_schema.table_constraints tc
      join information_schema.key_column_usage kcu
        on tc.constraint_name = kcu.constraint_name and tc.table_schema = kcu.table_schema
      where tc.constraint_type='PRIMARY KEY' and tc.table_name='dish_bom_items'
      order by kcu.ordinal_position`);
    assert.deepEqual(pk.rows.map(r => r.column_name), ['bom_version_id', 'ingredient_code']);

    await db.exec(`
      grant usage on schema public to authenticated;
      grant usage on schema auth to authenticated;
      grant select on public.inventory_batches, public.ingredients,
        public.fefo_export_allocations, public.stock_exports,
        public.pos_stock_deductions, public.sales_transactions to authenticated;
      alter table public.pos_stock_deductions disable row level security;
    `);
    await db.exec("select set_config('test.role','CASHIER',false); set role authenticated");

    // ghi BOM text (0 dong luc doi PK nen chen thu cong de test)
    await db.exec(`
      reset role;
      insert into public.dish_bom_items(bom_version_id, ingredient_code, quantity_per_serving, unit, waste_percent) values
        ('${BOM1}','NL001',0.25,'kg',10),
        ('${BOM1}','NL002',0.1,'kg',0);
      set role authenticated;
    `);

    const batchQty = async (id) =>
      Number((await db.query(`select qty from public.inventory_batches where id='${id}'`)).rows[0].qty);
    const stockQty = async (id) =>
      Number((await db.query(`select stock_quantity from public.ingredients where ingredient_id='${id}'`)).rows[0].stock_quantity);
    const txCount = async () =>
      (await db.query(`select count(*)::int as n from public.sales_transactions`)).rows[0].n;

    const key1 = '90000000-0000-0000-0000-000000000001';
    const r1 = await db.query(posCall({ items: [{ item_id: DISH, quantity: 2 }], amount: 70000, key: key1 }));
    const tx1 = r1.rows[0].tx_id;
    assert.equal(await batchQty(BATCH_A1), 0);
    assert.equal(await batchQty(BATCH_A2), 4.75);
    assert.equal(await batchQty(BATCH_B1), 1.8);
    assert.equal(await stockQty('NL001'), 9.45);
    assert.equal(await stockQty('NL002'), 4.8);

    const alloc = await db.query(`select batch_id, ingredient_code, quantity from public.fefo_export_allocations order by batch_id`);
    assert.equal(alloc.rows.length, 3);
    assert.ok(alloc.rows.every(r => r.ingredient_code), 'alloc ghi ingredient_code');
    const exportVal = Number((await db.query(
      `select total_value from public.stock_exports where source_transaction_id='${tx1}'`)).rows[0].total_value);
    assert.equal(exportVal, 6750);

    const r2 = await db.query(posCall({ items: [{ item_id: DISH, quantity: 2 }], amount: 70000, key: key1 }));
    assert.equal(r2.rows[0].tx_id, tx1);
    assert.equal(await batchQty(BATCH_A2), 4.75);
    assert.equal(await txCount(), 1);

    await assert.rejects(
      () => db.query(posCall({ items: [{ item_id: DISH, quantity: 100 }], amount: 3500000,
        key: '90000000-0000-0000-0000-000000000002' })),
      /Không đủ tồn/,
    );
    assert.equal(await txCount(), 1);

    const r3 = await db.query(posCall({ source: 'MENU',
      items: [{ item_id: MENU_ITEM, quantity: 1 }], amount: 12000,
      key: '90000000-0000-0000-0000-000000000003' }));
    assert.ok(r3.rows[0].tx_id);
    assert.equal(await batchQty(BATCH_A2), 4.75);

    await db.exec("select set_config('test.role','CASHIER',false); reset role");
    assert.equal(await txCount(), 2);
  } finally {
    await db.close();
  }
});
