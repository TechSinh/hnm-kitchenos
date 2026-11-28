import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const { PGlite } = await import(process.env.PGLITE_MODULE ? pathToFileURL(resolve(process.env.PGLITE_MODULE)).href : '@electric-sql/pglite');
const db = new PGlite();
const exec = sql => db.exec(sql);
const scalar = async sql => (await db.query(sql)).rows[0];
try {
  await exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('00000000-0000-0000-0000-000000000001');
    create function auth.uid() returns uuid language sql as $$ select '00000000-0000-0000-0000-000000000001'::uuid $$;
    create function public.get_user_role(uuid) returns text language sql as $$ select current_setting('test.role',true) $$;
    create table public.waste_records(id uuid primary key,quantity numeric,unit text,record_date date,created_by uuid,estimated_loss_value numeric);
    alter table public.waste_records enable row level security;
    create policy waste_authenticated on public.waste_records for all to authenticated using (true) with check (true);
    create policy kitchen_write on public.waste_records for all to authenticated using (true) with check (true);
    grant select,insert,update,delete on public.waste_records to authenticated;
    insert into public.waste_records values ('10000000-0000-0000-0000-000000000001',2,'kg','2026-01-01','00000000-0000-0000-0000-000000000001',100);
    select set_config('test.role','ADMIN',false);`);
  for (const migration of ['20261109030000_waste_reporting.sql','20261109040000_waste_archive_guard.sql','20261109041000_waste_quantity_revision.sql']) {
    await exec(await readFile(resolve('supabase','migrations',migration),'utf8'));
  }
  await exec('set role authenticated');
  await assert.rejects(exec('delete from public.waste_records'), /permission denied/);
  await assert.rejects(exec('update public.waste_records set quantity=5'), /permission denied/);
  const revise = `select public.fn_revise_waste_quantity('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001',1,3,'Cân lại')`;
  await exec(revise); await exec(revise);
  const updated = await scalar(`select quantity, estimated_loss_value, revision from public.waste_records`);
  assert.equal(Number(updated.quantity), 3); assert.equal(Number(updated.estimated_loss_value), 150); assert.equal(updated.revision, 2);
  assert.equal((await scalar(`select count(*)::int as n from public.hnm_waste_revisions`)).n, 1);
  await assert.rejects(exec(`select public.fn_revise_waste_quantity('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001',1,4,'Cân lại')`), /chống trùng/);
  await assert.rejects(exec(`select public.fn_revise_waste_quantity(gen_random_uuid(),'10000000-0000-0000-0000-000000000001',1,4,'Cân lại')`), /đã thay đổi/);
  await assert.rejects(exec(`select public.fn_revise_waste_quantity(gen_random_uuid(),'10000000-0000-0000-0000-000000000001',2,0.0001,'Cân lại')`), /không hợp lệ/);
  await assert.rejects(exec(`select public.fn_archive_waste('10000000-0000-0000-0000-000000000001','')`), /lý do/);
  const archive = `select public.fn_archive_waste('10000000-0000-0000-0000-000000000001','Ghi trùng')`;
  await exec(archive); await exec(archive);
  await assert.rejects(exec(`select public.fn_archive_waste('10000000-0000-0000-0000-000000000001','Khác')`), /yêu cầu khác/);
  assert.equal((await scalar(`select count(*)::int as n from public.hnm_waste_archive_log`)).n, 1);
  const result = (await scalar(`select public.fn_management_waste_summary('2026-01-01','2026-01-01') as value`)).value;
  assert.equal(result.total_records, 0);
  await exec(`select set_config('test.role','VIEWER',false)`);
  await assert.rejects(exec(`select public.fn_revise_waste_quantity(gen_random_uuid(),'10000000-0000-0000-0000-000000000001',2,4,'Cân lại')`), /quyền/);
  await assert.rejects(exec(`select public.fn_archive_waste('10000000-0000-0000-0000-000000000001','Ghi trùng')`), /quyền/);
  await assert.rejects(exec(`insert into public.waste_records(id,quantity,unit,record_date,created_by) values ('10000000-0000-0000-0000-000000000002',1,'kg','2026-01-01','00000000-0000-0000-0000-000000000001')`), /row-level security/);
  console.log('Hao hụt: lưu trữ mềm, phân quyền, chống lặp và báo cáo đạt.');
} finally { await db.close(); }
