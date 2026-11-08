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
    create table public.sales_transactions(id uuid primary key default gen_random_uuid(), idempotency_key uuid unique);
    create function public.fn_create_pos_transaction(text,jsonb,text,numeric,text,smallint,text,uuid,uuid)
    returns uuid language plpgsql security definer as $$
    declare result uuid;
    begin
      select id into result from sales_transactions where idempotency_key = $9;
      if result is null then insert into sales_transactions(idempotency_key) values($9) returning id into result; end if;
      return result;
    end $$;
    grant execute on function public.fn_create_pos_transaction(text,jsonb,text,numeric,text,smallint,text,uuid,uuid) to authenticated;
    select set_config('test.role','ADMIN',false);`);
  for (const file of ['20261109031000_pos_device_registry.sql', '20261109032000_pos_device_enforcement.sql']) {
    await exec(await readFile(resolve('supabase', 'migrations', file), 'utf8'));
  }
  const device = '10000000-0000-0000-0000-000000000001';
  const other = '10000000-0000-0000-0000-000000000002';
  const actor = '00000000-0000-0000-0000-000000000001';
  const key = '20000000-0000-0000-0000-000000000001';
  const secret = 'a'.repeat(64);
  const differentSecret = 'b'.repeat(64);
  const enroll = (id, name, floor, token) => `select public.fn_enroll_pos_device('${id}','${name}',${floor}::smallint,'${token}')`;
  const sale = (id, floor, token) => `select public.fn_create_pos_transaction_device('MENU','[]'::jsonb,'CASH',0,'RETAIL',${floor}::smallint,'T2','${actor}','${key}','${id}','${token}')`;
  await exec('set role authenticated');
  await exec(enroll(device, 'Máy T2', 2, secret));
  await exec(enroll(device, 'Máy T2', 2, secret));
  await rejects(enroll(device, 'Máy T2', 2, differentSecret), /thông tin xác thực khác/);
  await rejects(sale(device, 4, secret), /tầng không hợp lệ/);
  await rejects(sale(device, 2, differentSecret), /tầng không hợp lệ/);
  await exec(sale(device, 2, secret));
  await exec(sale(device, 2, secret));
  await exec(enroll(other, 'Máy T4', 4, differentSecret));
  await rejects(sale(other, 4, differentSecret), /không thuộc/);
  await rejects(`select public.fn_create_pos_transaction('MENU','[]'::jsonb,'CASH',0,'RETAIL',2::smallint,'T2','${actor}','${key}')`, /permission denied/);
  await rejects('select * from public.hnm_pos_device_credentials', /permission denied/);
  await exec('reset role');
  assert.equal((await scalar('select count(*)::int as n from public.sales_transactions')).n, 1);
  assert.equal((await scalar('select pos_device_id from public.sales_transactions')).pos_device_id, device);
  console.log('POS: liên kết thiết bị, chặn sai tầng, chống trùng và khóa RPC cũ đạt (PGlite).');
} finally {
  await db.close();
}
