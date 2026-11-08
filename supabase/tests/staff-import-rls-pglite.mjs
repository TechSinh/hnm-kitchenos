import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const { PGlite } = await import(process.env.PGLITE_MODULE ? pathToFileURL(resolve(process.env.PGLITE_MODULE)).href : '@electric-sql/pglite');
const db = new PGlite();
const exec = sql => db.exec(sql);
try {
  await exec(`create role anon; create role authenticated; create schema auth;
    grant usage on schema auth, public to anon, authenticated;
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('test.uid', true), '')::uuid
    $$;
    create function public.get_user_role(uuid) returns text language sql stable as $$
      select current_setting('test.role', true)
    $$;
    create table public.staff (staff_code text primary key, full_name text not null);
    create table public.hnm_staff_profiles (employee_code text primary key, full_name text not null);
    select set_config('test.uid','00000000-0000-0000-0000-000000000001',false);
    select set_config('test.role','ADMIN',false);`);
  await exec(await readFile(resolve('supabase', 'migrations', '20261109042000_staff_import_admin_rls.sql'), 'utf8'));
  await exec(`set role authenticated;
    insert into public.staff values ('NV01','Nhân viên') on conflict (staff_code) do update set full_name=excluded.full_name;
    insert into public.staff values ('NV01','Đã sửa') on conflict (staff_code) do update set full_name=excluded.full_name;
    insert into public.hnm_staff_profiles values ('NV01','Nhân viên') on conflict (employee_code) do update set full_name=excluded.full_name;
    update public.hnm_staff_profiles set full_name='Đã sửa' where employee_code='NV01';`);
  assert.equal((await db.query(`select full_name from public.staff where staff_code='NV01'`)).rows[0].full_name, 'Đã sửa');
  assert.equal((await db.query(`select full_name from public.hnm_staff_profiles where employee_code='NV01'`)).rows[0].full_name, 'Đã sửa');
  await exec(`select set_config('test.role','VIEWER',false)`);
  await assert.rejects(exec(`insert into public.staff values ('NV02','Không quyền')`), /row-level security/i);
  await assert.rejects(exec(`insert into public.staff values ('NV01','Không quyền') on conflict (staff_code) do update set full_name=excluded.full_name`), /row-level security/i);
  await assert.rejects(exec(`insert into public.hnm_staff_profiles values ('NV02','Không quyền')`), /row-level security/i);
  assert.equal((await db.query(`update public.hnm_staff_profiles set full_name='Không quyền' returning employee_code`)).rows.length, 0);
  await exec(`select set_config('test.uid','',false); select set_config('test.role','ADMIN',false)`);
  await assert.rejects(exec(`insert into public.staff values ('NV03','Không phiên')`), /row-level security/i);
  await exec('reset role; set role anon');
  await assert.rejects(exec(`insert into public.staff values ('NV04','Ẩn danh')`), /permission denied/i);
  console.log('Import nhân sự: ADMIN INSERT/UPSERT, hồ sơ và từ chối VIEWER/ẩn danh đạt.');
} finally {
  await db.close();
}
