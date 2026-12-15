// Kiểm thử migration 20261215080000: fn_checkout_mart_pos (bán siêu thị tầng 1): trừ kho, chống trùng, cổng role, quyền.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const U = { cashier: '00000000-0000-0000-0000-000000000001', qa: '00000000-0000-0000-0000-000000000002' };
const K1 = '11111111-1111-1111-1111-111111111111', K2 = '22222222-2222-2222-2222-222222222222';
const db = new PGlite();
const as = (uid, role = 'authenticated') =>
  db.exec(`reset role; select set_config('test.uid','${uid ?? ''}',false); set role ${role};`);
const call = (key, items, amt = 100000, m = 'CASH') =>
  db.query(`select public.fn_checkout_mart_pos($1,$2,$3,$4::jsonb) as r`, [key, m, amt, JSON.stringify(items)]);
const stock = async () => (await db.exec('reset role'), Number((await db.query(`select stock_quantity s from public.hnm_products where product_code='A'`)).rows[0].s));

try {
  await db.exec(`
    create role anon; create role authenticated; create role service_role; create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create table public.user_roles(id uuid primary key, role text not null);
    insert into public.user_roles values ('${U.cashier}','CASHIER'),('${U.qa}','QA');
    create function public.has_any_role(r text[]) returns boolean language sql stable security definer as $$
      select exists(select 1 from public.user_roles where id = auth.uid() and role = any(r)) $$;
    create table public.hnm_products(id uuid primary key default gen_random_uuid(), product_name text, product_code text, selling_price numeric, stock_quantity numeric, unit text);
    create table public.sales_transactions(id uuid primary key default gen_random_uuid(), transaction_code text, method text, total_gross_amount numeric,
      amount_collected numeric, status text, customer_type text, floor smallint, location text, created_by uuid, items_json jsonb, idempotency_key uuid);
    create unique index sales_transactions_idempotency_key_idx on public.sales_transactions(idempotency_key) where idempotency_key is not null;
    insert into public.hnm_products(id,product_name,product_code,selling_price,stock_quantity,unit) values ('${K1}','Nước','A',10000,5,'chai');
    grant usage on schema auth, public to authenticated, anon;
    grant execute on function auth.uid(), public.has_any_role(text[]) to authenticated, anon;
  `);
  const mig = await readFile('supabase/migrations/20261215080000_recreate_fn_checkout_mart_pos.sql', 'utf8');
  await db.exec(mig);
  await db.exec(mig); // chạy lại không lỗi

  await as(U.cashier);
  let r = (await call(K2, [{ product_id: K1, quantity: 2 }])).rows[0].r;
  assert.equal(r.ok, true); assert.equal(r.duplicate, false); assert.equal(Number(r.total_gross_amount), 20000);
  assert.equal(await stock(), 3, 'trừ kho 2'); await as(U.cashier);
  r = (await call(K2, [{ product_id: K1, quantity: 2 }])).rows[0].r;
  assert.equal(r.duplicate, true); assert.equal(await stock(), 3, 'gửi trùng không trừ lần hai'); await as(U.cashier);

  await assert.rejects(call('33333333-3333-3333-3333-333333333333', [{ product_id: K1, quantity: 9 }]), /chỉ còn/);
  assert.equal(await stock(), 3, 'thiếu tồn thì không trừ'); await as(U.cashier);
  await assert.rejects(call('44444444-4444-4444-4444-444444444444', [{ product_id: K1, quantity: 1 }], 5000), /nhỏ hơn tổng/);
  assert.equal(await stock(), 3, 'thiếu tiền thì rollback kho');

  await as(U.qa);
  await assert.rejects(call('55555555-5555-5555-5555-555555555555', [{ product_id: K1, quantity: 1 }]), /Không đủ quyền/);
  await as(null, 'anon');
  await assert.rejects(call('66666666-6666-6666-6666-666666666666', [{ product_id: K1, quantity: 1 }]), /permission denied/);
  console.log('checkout-mart-pos-pglite: OK');
} finally { await db.close(); }
