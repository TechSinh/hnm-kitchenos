import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const { PGlite } = await import(process.env.PGLITE_MODULE ? pathToFileURL(resolve(process.env.PGLITE_MODULE)).href : '@electric-sql/pglite');
const db = new PGlite();
const admin = '00000000-0000-0000-0000-000000000001';
const unverified = '00000000-0000-0000-0000-000000000002';
const banned = '00000000-0000-0000-0000-000000000003';
const deleted = '00000000-0000-0000-0000-000000000004';
try {
  await db.exec(`create schema auth;
    create table auth.users(id uuid primary key, email_confirmed_at timestamptz, deleted_at timestamptz, banned_until timestamptz);
    create table public.user_roles(id uuid primary key references auth.users(id), role text not null, updated_at timestamptz default now());
    create table public.hnm_supplier_price_positions(user_id uuid primary key references auth.users(id), position_code text not null, assigned_at timestamptz default now());
    insert into auth.users values ('${admin}', now(), null, null), ('${unverified}', null, null, null),
      ('${banned}', now(), null, now() + interval '1 day'), ('${deleted}', now(), now(), null);
    insert into public.user_roles(id,role) values ('${admin}','VIEWER');`);
  const sql = await readFile(resolve('supabase', 'admin', 'provision-admin.sql'), 'utf8');
  const provision = id => db.exec(sql.replace(":'admin_user_id'", `'${id}'`));
  await provision(admin);
  await provision(admin);
  const result = await db.query(`select r.role, p.position_code from public.user_roles r join public.hnm_supplier_price_positions p on p.user_id=r.id where r.id='${admin}'`);
  assert.deepEqual(result.rows, [{ role: 'ADMIN', position_code: 'TQL_DU_AN' }]);
  for (const id of [unverified, banned, deleted, '00000000-0000-0000-0000-000000000099']) {
    await assert.rejects(provision(id), /không tồn tại, chưa xác minh/);
    await db.exec('rollback');
    const count = await db.query(`select count(*)::int as n from public.user_roles where id='${id}'`);
    assert.equal(count.rows[0].n, 0);
  }
  console.log('Cấp ADMIN/TQL_DU_AN: tài khoản đã xác minh, chống lặp và chặn tài khoản không hợp lệ đạt.');
} finally {
  await db.close();
}
