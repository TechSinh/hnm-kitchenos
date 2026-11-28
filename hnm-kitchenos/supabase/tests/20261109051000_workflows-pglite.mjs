import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const migration = await readFile('supabase/migrations/20261109051000_inventory_count_contract_addenda_pos_recovery.sql', 'utf8');

test('Kiểm kê theo lô chỉ lưu bản nháp, phụ lục có idempotency và POS phục hồi khóa thiết bị', async () => {
  const db = new PGlite();
  const adminId = '00000000-0000-0000-0000-000000000001';
  const warehouseId = '00000000-0000-0000-0000-000000000002';
  const viewerId = '00000000-0000-0000-0000-000000000003';
  const batchId = '00000000-0000-0000-0000-000000000010';
  const contractId = '00000000-0000-0000-0000-000000000020';
  const deviceId = '00000000-0000-0000-0000-000000000030';
  const addendumKey = '00000000-0000-0000-0000-000000000050';
  try {
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth;
      create table auth.users(id uuid primary key);
      insert into auth.users values ('${adminId}'),('${warehouseId}'),('${viewerId}');
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
      create function public.get_user_role(uuid) returns text language sql stable as $$
        select current_setting('test.role', true)
      $$;
      create function public.sha256(bytea) returns bytea language sql immutable as $$
        select decode(repeat('b',64),'hex')
      $$;
      grant usage on schema auth to authenticated;
      create table public.inventory_batches(
        id uuid primary key, batch_code text, ingredient_id text, qty numeric,
        expiry_date date, unit_cost numeric, name text, unit text
      );
      grant select on public.inventory_batches to authenticated;
      insert into public.inventory_batches(id,batch_code,ingredient_id,qty,expiry_date,name,unit)
      values ('${batchId}','LOT-001','ING-001',12.500,'2026-12-01','Gạo','kg');
      create table public.hnm_contracts(id uuid primary key);
      insert into public.hnm_contracts values ('${contractId}');
      create table public.hnm_pos_devices(
        id uuid primary key, device_name text not null, floor smallint not null,
        registered_by uuid not null references auth.users(id), registered_at timestamptz not null default now()
      );
      create table public.hnm_pos_device_credentials(
        device_id uuid primary key references public.hnm_pos_devices(id),
        credential_hash text not null, enrolled_by uuid not null references auth.users(id)
      );
      insert into public.hnm_pos_devices(id,device_name,floor,registered_by)
      values ('${deviceId}','POS T2',2,'${adminId}');
      insert into public.hnm_pos_device_credentials values ('${deviceId}',repeat('a',64),'${adminId}');
    `);
    await db.exec(migration);
    await db.exec(migration);
    await db.exec(`select set_config('request.jwt.claim.sub','${warehouseId}',false), set_config('test.role','WAREHOUSE',false); set role authenticated`);
    const sessionId = (await db.query(`
      select public.fn_create_stocktake_draft('KK-TEST-01','2026-11-08','__UNASSIGNED__','Kiểm kê thử') as id
    `)).rows[0].id;
    assert.ok(sessionId);
    const lines = await db.query('select id,batch_id,system_qty,actual_qty from public.hnm_stocktake_lines where session_id=$1', [sessionId]);
    assert.equal(lines.rows.length, 1);
    assert.equal(Number(lines.rows[0].system_qty), 12.5);
    await db.query('select public.fn_save_stocktake_counts($1,$2::jsonb)', [
      sessionId, JSON.stringify([{ batch_id: batchId, actual_qty: '11.250' }]),
    ]);
    assert.equal(Number((await db.query('select actual_qty from public.hnm_stocktake_lines where session_id=$1', [sessionId])).rows[0].actual_qty), 11.25);
    assert.equal(Number((await db.query('select qty from public.inventory_batches where id=$1', [batchId])).rows[0].qty), 12.5);
    await assert.rejects(() => db.query('select public.fn_save_stocktake_counts($1,$2::jsonb)', [
      sessionId, JSON.stringify([{ batch_id: batchId, actual_qty: '-1' }]),
    ]), /không âm/);
    await db.exec('reset role');

    await db.exec(`select set_config('request.jwt.claim.sub','${adminId}',false), set_config('test.role','ADMIN',false)`);
    const addendumId = (await db.query(`
      select public.fn_record_contract_addendum(
        '${contractId}','${addendumKey}','PL-01','Điều chỉnh phạm vi','2026-11-08',null,1000,'Ghi chú phụ lục'
      ) as id
    `)).rows[0].id;
    const retryId = (await db.query(`
      select public.fn_record_contract_addendum(
        '${contractId}','${addendumKey}','PL-01','Điều chỉnh phạm vi','2026-11-08',null,1000,'Ghi chú phụ lục'
      ) as id
    `)).rows[0].id;
    assert.equal(retryId, addendumId);
    await assert.rejects(() => db.query(`delete from public.hnm_contracts where id='${contractId}'`), /foreign key/i);
    await assert.rejects(() => db.query(`
      select public.fn_record_contract_addendum(
        '${contractId}','${addendumKey}','PL-02','Khác','2026-11-08',null,1000,'Ghi chú phụ lục'
      )
    `), /chống trùng/);
    const recovered = await db.query(`select (public.fn_recover_pos_device('${deviceId}','${'b'.repeat(64)}')).id as id`);
    assert.equal(recovered.rows[0].id, deviceId);
    const expectedHash = (await db.query(`select encode(sha256(convert_to('${'b'.repeat(64)}','UTF8')),'hex') as hash`)).rows[0].hash;
    assert.equal((await db.query(`select credential_hash from public.hnm_pos_device_credentials where device_id='${deviceId}'`)).rows[0].credential_hash, expectedHash);

    await db.exec(`select set_config('request.jwt.claim.sub','${viewerId}',false), set_config('test.role','VIEWER',false); set role authenticated`);
    await assert.rejects(() => db.query(`select public.fn_create_stocktake_draft('KK-VIEW','2026-11-08','__UNASSIGNED__',null)`), /Chỉ ADMIN hoặc PHỤ TRÁCH KHO/);
    assert.equal((await db.query('select count(*)::int as n from public.hnm_stocktake_sessions')).rows[0].n, 0);
  } finally {
    await db.close();
  }
});
