import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const { PGlite } = await import(process.env.PGLITE_MODULE
  ? pathToFileURL(resolve(process.env.PGLITE_MODULE)).href : '@electric-sql/pglite');
const db = new PGlite();
const exec = sql => db.exec(sql);
const scalar = async sql => (await db.query(sql)).rows[0];
const rejects = async (sql, pattern) => {
  try { await exec(sql); } catch (error) { assert.match(error.message, pattern); return; }
  assert.fail('Lệnh phải bị từ chối');
};

try {
  await exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('00000000-0000-0000-0000-000000000001');
    create function auth.uid() returns uuid language sql as $$ select '00000000-0000-0000-0000-000000000001'::uuid $$;
    create function public.get_user_role(uuid) returns text language sql as $$ select current_setting('test.role', true) $$;
    select set_config('test.role','ADMIN',false);`);
  await exec(await readFile(resolve('supabase', 'migrations', '20261109031000_pos_device_registry.sql'), 'utf8'));
  await exec('set role authenticated');
  const id = '10000000-0000-0000-0000-000000000001';
  const register = (key, name, floor) => `select public.fn_register_pos_device('${key}', '${name}', ${floor}::smallint)`;
  await exec(register(id, 'Quầy T2', 2));
  await exec(register(id, 'Quầy T2', 2));
  assert.equal((await scalar('select count(*)::int as n from public.fn_list_pos_devices()')).n, 1);
  await rejects(register(id, 'Quầy T2', 4), /thông tin khác/);
  await rejects(register('10000000-0000-0000-0000-000000000002', 'Quầy T4', 3), /không hợp lệ/);
  await rejects(register('10000000-0000-0000-0000-000000000002', 'quầy t2', 4), /đã được đăng ký/);
  await rejects("insert into public.hnm_pos_devices(id, device_name, floor, registered_by) values (gen_random_uuid(),'x',2,auth.uid())", /permission denied/);
  await exec("select set_config('test.role','CASHIER',false)");
  await rejects('select public.fn_list_pos_devices()', /quản trị viên/);
  await rejects(register('10000000-0000-0000-0000-000000000002', 'Quầy T4', 4), /quản trị viên/);
  console.log('POS: danh mục dự kiến, tầng, phân quyền và chống trùng đạt.');
} finally {
  await db.close();
}
