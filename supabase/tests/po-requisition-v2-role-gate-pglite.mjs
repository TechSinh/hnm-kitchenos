// Kiểm thử 20261213170000_po_requisition_v2_role_gate trên PGlite (hàm phụ thuộc được giả lập).
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const as = (role, appRole, uid = '00000000-0000-0000-0000-0000000000aa') =>
  db.exec(`reset role; select set_config('test.role','${appRole}',false), set_config('test.uid','${uid}',false); set role ${role}`);
const call = (k = 'k1') => db.query(`select public.fn_create_po_from_requisition_v2('[{"x":1}]'::jsonb, '${k}') r`);

try {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create function public.has_any_role(r text[]) returns boolean language sql stable as $$
      select auth.uid() is not null and current_setting('test.role', true) = any(r) $$;
    create table idem(k text primary key, v jsonb);
    create function public._hnm_idem_claim(f text, u text, key text, h text) returns jsonb language sql as $$ select idem.v from idem where idem.k = f||u||key $$;
    create function public._hnm_idem_store(f text, u text, key text, val jsonb) returns void language sql as $$ insert into idem values (f||u||key, val) $$;
    create function public.fn_create_po_from_requisition(p jsonb) returns jsonb language sql as $$ select jsonb_build_object('po', gen_random_uuid()) $$;
    grant usage on schema auth, public to authenticated, anon;
    grant all on all tables in schema public to authenticated;
  `);
  await db.exec(await readFile('supabase/migrations/20261213170000_po_requisition_v2_role_gate.sql', 'utf8'));

  for (const ok of ['ADMIN', 'MANAGER', 'KHO', 'BEP', 'FINANCE', 'KETOAN']) {
    await as('authenticated', ok);
    assert.ok((await call(`k-${ok}`)).rows[0].r.po, `${ok} phải tạo được`);
  }
  for (const no of ['CASHIER', 'VIEWER', 'COURIER', 'QA']) {
    await as('authenticated', no);
    await assert.rejects(() => call(`k-${no}`), /Không đủ quyền/, `${no} phải bị từ chối`);
  }
  // Idempotent: cùng khóa, cùng người → cùng PO, không tạo thêm.
  await as('authenticated', 'KHO');
  assert.equal((await call('same')).rows[0].r.po, (await call('same')).rows[0].r.po);
  // Không đăng nhập: bị từ chối; anon không có quyền gọi hàm.
  await as('authenticated', 'ADMIN', '');
  await assert.rejects(() => call('x'), /Unauthorized/);
  await as('anon', 'ADMIN');
  await assert.rejects(() => call('y'), /permission denied/);
  console.log('po-requisition-v2-role-gate: đạt');
} finally {
  await db.close();
}
