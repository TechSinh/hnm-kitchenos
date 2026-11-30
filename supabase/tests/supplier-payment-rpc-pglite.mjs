import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const FINANCE = '00000000-0000-0000-0000-000000000001';
const VIEWER = '00000000-0000-0000-0000-000000000002';
const SUPPLIER = '10000000-0000-0000-0000-000000000001';

const db = new PGlite();
const asUser = async uid => {
  await db.exec(`reset role; select set_config('test.uid', '${uid}', false); set role authenticated`);
};
const count = async table => {
  await db.exec('reset role');
  return (await db.query(`select count(*)::int as n from public.${table}`)).rows[0].n;
};
const callHnm = (supplier, amount, notes, key) =>
  db.query('select public.fn_record_hnm_supplier_payment($1, $2::numeric, $3, $4) as r', [supplier, amount, notes, key]);
const callPo = (poId, amount, method, notes, key) =>
  db.query('select public.fn_record_po_supplier_payment($1, $2::uuid, $3::numeric, $4, $5, $6) as r', [
    poId, SUPPLIER, amount, method, notes, key,
  ]);

try {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('test.uid', true), '')::uuid
    $$;
    create table public.user_roles(id uuid primary key, role text not null);
    insert into public.user_roles values ('${FINANCE}', 'ketoan'), ('${VIEWER}', 'VIEWER');
    create function public.has_any_role(allowed_roles text[]) returns boolean
    language sql stable security definer set search_path = public as $$
      select auth.uid() is not null and exists (
        select 1 from public.user_roles ur
        where ur.id = auth.uid() and upper(btrim(ur.role)) = any(allowed_roles))
    $$;
    create table public.hnm_purchase_orders (id uuid primary key default gen_random_uuid(),
      po_code varchar(50) not null unique, order_date date not null, total_amount numeric(18,2), supplier_name varchar);
    insert into public.hnm_purchase_orders (po_code, order_date, total_amount, supplier_name)
      values ('PO-1', '2026-11-30', 1000000, 'NCC Rau Sạch');
    create table public.hnm_supplier_payments (id uuid primary key, supplier_name varchar not null,
      amount numeric not null, payment_date date, notes text, created_at timestamptz);
    create table public.supplier_payments (id uuid primary key, supplier_id uuid, amount numeric, payment_date date,
      status varchar(50), note text, created_at timestamptz not null, notes text, payment_method text, po_id text);
  `);
  await db.exec(await readFile('supabase/migrations/20261130000011_supplier_payment_rpc.sql', 'utf8'));
  // Chạy lặp lại không được lỗi
  await db.exec(await readFile('supabase/migrations/20261130000011_supplier_payment_rpc.sql', 'utf8'));

  const privileges = await db.query(`select
    has_function_privilege('anon', 'public.fn_record_hnm_supplier_payment(text,numeric,text,text)', 'execute') as hnm,
    has_function_privilege('anon', 'public.fn_record_po_supplier_payment(text,uuid,numeric,text,text,text)', 'execute') as po`);
  assert.deepEqual(privileges.rows[0], { hnm: false, po: false });

  // Phân quyền
  await db.exec(`reset role; select set_config('test.uid', '', false); set role authenticated`);
  await assert.rejects(() => callHnm('NCC Rau Sạch', 100, null, 'k-anon'), /Không có quyền/);
  await asUser(VIEWER);
  await assert.rejects(() => callHnm('NCC Rau Sạch', 100, null, 'k-viewer'), /Không có quyền/);
  await assert.rejects(() => callPo('PO-1', 100, 'Chuyển khoản', null, 'k-viewer'), /Không có quyền/);

  // Kiểm tra dữ liệu
  await asUser(FINANCE);
  await assert.rejects(() => callHnm('NCC Rau Sạch', 100, null, '  '), /Thiếu khóa idempotency/);
  await assert.rejects(() => callHnm('  ', 100, null, 'k1'), /Thiếu tên nhà cung cấp/);
  for (const amount of ['0', '-5', 'NaN', 'Infinity', null]) {
    await assert.rejects(() => callHnm('NCC Rau Sạch', amount, null, 'k1'), /lớn hơn 0/);
    await assert.rejects(() => callPo('PO-1', amount, 'Tiền mặt', null, 'p1'), /lớn hơn 0/);
  }
  await assert.rejects(() => callHnm('NCC Không Có', 100, null, 'k1'), /Không tìm thấy nhà cung cấp/);
  await assert.rejects(() => callPo(' ', 100, 'Tiền mặt', null, 'p1'), /Thiếu mã đơn mua hàng/);
  assert.equal(await count('hnm_supplier_payments'), 0);
  assert.equal(await count('supplier_payments'), 0);

  // Ghi nhận, thử lại cùng khóa không ghi trùng, dùng lại khóa cho khoản khác bị chặn
  await asUser(FINANCE);
  const first = (await callHnm('NCC Rau Sạch', '250000.50', ' đợt 1 ', 'k1')).rows[0].r;
  assert.equal(first.success, true);
  assert.equal(first.duplicate, false);
  const retry = (await callHnm('NCC Rau Sạch', '250000.50', 'đợt 1', 'k1')).rows[0].r;
  assert.equal(retry.duplicate, true);
  assert.equal(retry.payment_id, first.payment_id);
  await assert.rejects(() => callHnm('NCC Rau Sạch', '999', 'đợt 1', 'k1'), /đã được dùng cho một khoản thanh toán khác/);
  assert.equal(await count('hnm_supplier_payments'), 1);
  const stored = (await db.query('select supplier_name, amount::text, notes, created_at is not null as stamped from public.hnm_supplier_payments')).rows[0];
  assert.deepEqual(stored, { supplier_name: 'NCC Rau Sạch', amount: '250000.50', notes: 'đợt 1', stamped: true });

  await asUser(FINANCE);
  const poFirst = (await callPo('PO-1', '400000', 'Chuyển khoản', '', 'p1')).rows[0].r;
  assert.equal(poFirst.duplicate, false);
  const poRetry = (await callPo('PO-1', '400000', 'Chuyển khoản', null, 'p1')).rows[0].r;
  assert.equal(poRetry.duplicate, true);
  assert.equal(poRetry.payment_id, poFirst.payment_id);
  await assert.rejects(() => callPo('PO-2', '400000', 'Chuyển khoản', null, 'p1'), /đã được dùng cho một khoản thanh toán khác/);
  assert.equal(await count('supplier_payments'), 1);
  const poStored = (await db.query(`select po_id, supplier_id::text, amount::text, payment_method, notes,
    payment_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date as vn_date from public.supplier_payments`)).rows[0];
  assert.deepEqual(poStored, {
    po_id: 'PO-1', supplier_id: SUPPLIER, amount: '400000', payment_method: 'Chuyển khoản', notes: null, vn_date: true,
  });

  console.log('Thanh toán NCC qua RPC: phân quyền, kiểm tra dữ liệu, chống ghi trùng và chạy lặp migration đạt.');
} finally {
  await db.close();
}
