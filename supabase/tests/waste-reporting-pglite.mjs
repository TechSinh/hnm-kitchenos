import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const { PGlite } = await import(process.env.PGLITE_MODULE ? pathToFileURL(resolve(process.env.PGLITE_MODULE)).href : '@electric-sql/pglite');
const db = new PGlite();
const run = sql => db.exec(sql);
const scalar = async sql => (await db.query(sql)).rows[0];
const rejects = async (sql, pattern) => {
  try { await run(sql); } catch (error) { assert.match(error.message, pattern); return; }
  assert.fail('Lệnh phải bị từ chối');
};
try {
  await run(`create role anon; create role authenticated; create schema auth;
    create function auth.uid() returns uuid language sql as $$ select '00000000-0000-0000-0000-000000000001'::uuid $$;
    create function public.get_user_role(uuid) returns text language sql as $$ select current_setting('test.role', true) $$;
    create table public.waste_records(quantity numeric, unit text, reason_category text, record_date date);
    insert into public.waste_records values (2,'kg','EXPIRED','2026-01-01'),(500,' G ','OVERCOOKED','2026-01-02'),(3,'lít','OTHER','2026-01-03'),(4,'kg','OTHER','2026-02-01');
    select set_config('test.role','ADMIN',false);`);
  await run(await readFile(resolve('supabase','migrations','20261109030000_waste_reporting.sql'),'utf8'));
  const result = (await scalar(`select fn_management_waste_summary('2026-01-01','2026-01-07') as value`)).value;
  assert.equal(Number(result.converted_kg),2.5);
  assert.equal(result.total_records,3); assert.equal(result.converted_records,2); assert.equal(result.excluded_records,1);
  const empty = (await scalar(`select fn_management_waste_summary('2026-01-10','2026-01-10') as value`)).value;
  assert.equal(empty.total_records,0);
  await rejects(`select fn_management_waste_summary('2026-01-01','2026-02-02')`,/không hợp lệ/);
  await run(`select set_config('test.role','QA',false); set role authenticated`);
  await rejects(`select fn_management_waste_summary('2026-01-01','2026-01-07')`,/ADMIN/);
  console.log('Hao hụt: chuyển kg/g, loại đơn vị khác, kỳ và phân quyền đạt.');
} finally { await db.close(); }
