// Kiểm 20261225120000_handover_slip_write_roles.sql trên PGlite (vai x thao tác, áp 2 lần, undo). CHỈ LOCAL.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const sql = (p) => readFile(new URL(p, import.meta.url), 'utf8');
const db = new PGlite();
const FN = 'public.fn_verify_and_confirm_ward_handover';
const call = () => db.query(`select ${FN}(gen_random_uuid(),'a','b','c','d') r`);
const as = (role) => db.exec(`select set_config('test.role','${role}',false)`);
const n = async (q) => (await db.query(`${q} returning 1`)).rows.length;

try {
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create function auth.role() returns text language sql as $$ select 'authenticated'::text $$;
    create function auth.uid() returns uuid language sql as $$ select '00000000-0000-0000-0000-000000000001'::uuid $$;
    create function public.has_any_role(a text[]) returns boolean language sql stable as $$ select current_setting('test.role', true) = any(a) $$;
    create table public.hnm_handover_slips(id serial primary key, note text);
    grant usage on schema auth, public to authenticated;
    grant select, insert, update, delete on public.hnm_handover_slips to authenticated;
    grant usage on sequence public.hnm_handover_slips_id_seq to authenticated;
    create function ${FN}(p_slip_id uuid, p_nurse_name text, p_signature_url text, p_signature_hash text, p_device_token text,
      p_overdue_reason text default null) returns jsonb language sql security definer as $$ select '{"success":true}'::jsonb $$;
    insert into public.hnm_handover_slips(note) values ('seed');
  `);
  const up = await sql('../migrations/20261225120000_handover_slip_write_roles.sql');
  await db.exec(up);
  await db.exec(up);
  await db.exec('set role authenticated');

  for (const role of ['ADMIN', 'MANAGER', 'CHEF', 'BEP', 'COURIER', 'QA']) {
    await as(role);
    assert.equal(await n(`insert into public.hnm_handover_slips(note) values ('${role}')`), 1, role);
    assert.ok((await n(`update public.hnm_handover_slips set note = note`)) > 0, role);
    assert.ok((await call()).rows[0].r.success, role);
  }
  for (const role of ['KHO', 'CASHIER', 'FINANCE', 'VIEWER', '']) {
    await as(role);
    assert.ok((await db.query('select * from public.hnm_handover_slips')).rows.length > 0, `${role} đọc`);
    await assert.rejects(() => db.query(`insert into public.hnm_handover_slips(note) values ('x')`), /row-level security/, role);
    assert.equal(await n(`update public.hnm_handover_slips set note = 'x'`), 0, role);
    assert.equal(await n('delete from public.hnm_handover_slips'), 0, role);
    await assert.rejects(call, /FORBIDDEN_HANDOVER_ROLE/, role);
  }
  await as('CHEF');
  assert.equal(await n('delete from public.hnm_handover_slips'), 0, 'CHEF không xoá');
  await assert.rejects(() => db.query(`select ${FN}_core(gen_random_uuid(),'a','b','c','d')`), /permission denied/);
  await as('ADMIN');
  assert.ok((await n('delete from public.hnm_handover_slips')) > 0);

  await db.exec('reset role');
  await db.exec(await sql('../../docs/rollback/20261225120000_handover_slip_write_roles.undo.sql'));
  await db.exec('set role authenticated');
  await as('KHO');
  assert.equal(await n(`insert into public.hnm_handover_slips(note) values ('undo')`), 1);
  assert.ok((await call()).rows[0].r.success);
  console.log('PASS handover slip write roles');
} finally {
  await db.close();
}
