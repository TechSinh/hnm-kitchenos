import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const USER = '00000000-0000-0000-0000-000000000001';
const DISH = '11111111-1111-1111-1111-111111111111';
const DISH2 = '66666666-6666-6666-6666-666666666666';
const BOM1 = '22222222-2222-2222-2222-222222222222';
const BOM2 = '77777777-7777-7777-7777-777777777777';
const ING_A = '33333333-3333-3333-3333-333333333333';
const ING_B = '44444444-4444-4444-4444-444444444444';
const MENU_ITEM = '55555555-5555-5555-5555-555555555555';
const BATCH_A1 = '80000000-0000-0000-0000-000000000001';
const BATCH_A2 = '80000000-0000-0000-0000-000000000002';
const BATCH_B1 = '80000000-0000-0000-0000-000000000003';

function posCall({ source = 'DISH', items, amount, key, method = 'CASH' }) {
  return `select public.fn_create_pos_transaction(
    '${source}'::text, '${JSON.stringify(items)}'::jsonb, '${method}'::text, ${amount}::numeric,
    'RETAIL'::text, 2::smallint, 'Tang 2'::text, '${USER}'::uuid, '${key}'::uuid) as tx_id`;
}

test('POS DISH trừ kho FEFO theo BOM; replay không trừ đôi; MENU không trừ; tiền lẻ bị chặn', async () => {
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
        bom_version_id uuid not null, ingredient_id uuid not null,
        quantity_per_serving numeric not null, unit text not null,
        waste_percent numeric not null default 0,
        primary key (bom_version_id, ingredient_id));
      create table public.hnm_menu_items(
        id uuid primary key, item_name text not null, category text not null default '',
        station_name text not null default '', price numeric not null default 0,
        unit text not null default '', is_active boolean not null default true);
      create table public.ingredients(
        ingredient_id uuid primary key, stock_quantity numeric not null default 0);
      create table public.inventory_batches(
        id uuid primary key default gen_random_uuid(),
        ingredient_id uuid not null, qty numeric not null default 0,
        unit_cost numeric not null default 0, expiry_date date,
        received_at timestamptz not null default now(), warehouse text);
      create table public.stock_exports(
        id uuid primary key default gen_random_uuid(),
        export_code text unique, export_date date, export_type text,
        notes text, items jsonb not null default '[]', created_by uuid,
        total_value numeric not null default 0);
      create table public.fefo_export_allocations(
        export_id uuid not null, batch_id uuid not null, ingredient_id uuid not null,
        quantity numeric not null, unit_cost numeric not null, expiry_date date,
        primary key (export_id, batch_id));
      create table public.fefo_export_requests(
        idempotency_key uuid primary key, created_by uuid not null,
        export_id uuid not null unique, export_code text not null,
        export_date date not null, export_type text not null, notes text,
        warehouses text[] not null, items jsonb not null);

      insert into public.dishes values
        ('${DISH}','${DISH}','Pho bo','Pho bo','Main',35000,'ACTIVE'),
        ('${DISH2}','${DISH2}','Mon le','Mon le','Main',100.5,'ACTIVE');
      insert into public.dish_bom_versions values
        ('${BOM1}','${DISH}',1,'APPROVED'),
        ('${BOM2}','${DISH2}',1,'APPROVED');
      insert into public.dish_bom_items values
        ('${BOM1}','${ING_A}',0.25,'kg',10),
        ('${BOM1}','${ING_B}',0.1,'kg',0),
        ('${BOM2}','${ING_B}',0.01,'kg',0);
      insert into public.ingredients values ('${ING_A}',10), ('${ING_B}',5);
      insert into public.inventory_batches
        (id, ingredient_id, qty, unit_cost, expiry_date, warehouse) values
        ('${BATCH_A1}','${ING_A}',0.3,10000,current_date + 5,'Hầm B1'),
        ('${BATCH_A2}','${ING_A}',5,11000,current_date + 12,'Kho SOP'),
        ('${BATCH_B1}','${ING_B}',2,5000,null,'Hầm B1');
      insert into public.hnm_menu_items values
        ('${MENU_ITEM}','Ca phe sua','Nuoc','Quay 1',12000,'ly',true);
    `);

    await db.exec(await readFile('docs/drafts-migration-hermes/20261211130000_pos_fefo_deduction.sql', 'utf8'));
    await db.exec(`
      grant usage on schema public to authenticated;
      grant usage on schema auth to authenticated;
      grant select on public.inventory_batches, public.ingredients,
        public.fefo_export_allocations, public.stock_exports,
        public.pos_stock_deductions, public.sales_transactions to authenticated;
    `);
    await db.exec("alter table public.pos_stock_deductions disable row level security;");
    await db.exec("select set_config('test.role','CASHIER',false); set role authenticated;");

    const batchQty = async (id) =>
      Number((await db.query(`select qty from public.inventory_batches where id='${id}'`)).rows[0].qty);
    const stockQty = async (id) =>
      Number((await db.query(`select stock_quantity from public.ingredients where ingredient_id='${id}'`)).rows[0].stock_quantity);
    const txCount = async () =>
      (await db.query(`select count(*)::int as n from public.sales_transactions`)).rows[0].n;

    // 1) DISH qty 2: A cần 2*0.25*1.10=0.55; B cần 2*0.1=0.2
    const key1 = '90000000-0000-0000-0000-000000000001';
    const r1 = await db.query(posCall({
      items: [{ item_id: DISH, quantity: 2 }], amount: 70000, key: key1,
    }));
    const tx1 = r1.rows[0].tx_id;
    assert.equal(await batchQty(BATCH_A1), 0);
    assert.equal(await batchQty(BATCH_A2), 4.75);
    assert.equal(await batchQty(BATCH_B1), 1.8);
    assert.equal(await stockQty(ING_A), 9.45);
    assert.equal(await stockQty(ING_B), 4.8);

    const alloc = await db.query(`select batch_id, quantity from public.fefo_export_allocations order by batch_id`);
    assert.equal(alloc.rows.length, 3);
    const exportVal = Number((await db.query(
      `select total_value from public.stock_exports where source_transaction_id='${tx1}'`)).rows[0].total_value);
    assert.equal(exportVal, 6750); // 0.3*10000 + 0.25*11000 + 0.2*5000
    const dedRows = await db.query(`select status, export_id from public.pos_stock_deductions where transaction_id='${tx1}'::uuid`);
    assert.equal(dedRows.rows.length, 1, `pos_stock_deductions must have 1 row for tx1, got ${dedRows.rows.length}`);
    const ded = dedRows.rows[0];
    assert.equal(ded.status, 'APPLIED');
    assert.ok(ded.export_id);

    // 2) Replay cùng khóa + payload: cùng tx, không trừ đôi
    const r2 = await db.query(posCall({
      items: [{ item_id: DISH, quantity: 2 }], amount: 70000, key: key1,
    }));
    assert.equal(r2.rows[0].tx_id, tx1);
    assert.equal(await batchQty(BATCH_A2), 4.75);
    assert.equal(await stockQty(ING_A), 9.45);
    assert.equal(await txCount(), 1);

    // 3) Không đủ tồn: raise, không ghi giao dịch, không trừ kho
    await assert.rejects(
      () => db.query(posCall({
        items: [{ item_id: DISH, quantity: 100 }], amount: 3500000,
        key: '90000000-0000-0000-0000-000000000002',
      })),
      /Không đủ tồn/,
    );
    assert.equal(await txCount(), 1);
    assert.equal(await batchQty(BATCH_A2), 4.75);

    // 4) MENU: bán lẻ, không trừ kho nguyên liệu
    const r3 = await db.query(posCall({
      source: 'MENU',
      items: [{ item_id: MENU_ITEM, quantity: 1 }], amount: 12000,
      key: '90000000-0000-0000-0000-000000000003',
    }));
    assert.ok(r3.rows[0].tx_id);
    assert.equal(await batchQty(BATCH_A2), 4.75);
    assert.equal(await stockQty(ING_A), 9.45);
    const dedMenu = (await db.query(
      `select status, export_id from public.pos_stock_deductions where transaction_id='${r3.rows[0].tx_id}'`)).rows[0];
    assert.equal(dedMenu.status, 'APPLIED');
    assert.equal(dedMenu.export_id, null);

    // 5) Tổng lẻ (100.5đ): bị chặn vì tiền VND phải nguyên đồng
    await assert.rejects(
      () => db.query(posCall({
        items: [{ item_id: DISH2, quantity: 1 }], amount: 100.5,
        key: '90000000-0000-0000-0000-000000000004',
      })),
      /whole VND/,
    );

    // 6) Role không phải ADMIN/CASHIER: bị chặn
    await db.exec("select set_config('test.role','VIEWER',false)");
    await assert.rejects(
      () => db.query(posCall({
        items: [{ item_id: DISH, quantity: 1 }], amount: 35000,
        key: '90000000-0000-0000-0000-000000000005',
      })),
      /Only ADMIN or CASHIER/,
    );
    await db.exec("select set_config('test.role','CASHIER',false); reset role");

    assert.equal(await txCount(), 2);
  } finally {
    await db.close();
  }
});
