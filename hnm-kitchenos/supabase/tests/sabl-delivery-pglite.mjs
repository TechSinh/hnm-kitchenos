import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const modulePath = process.env.PGLITE_MODULE;
const { PGlite } = await import(modulePath
  ? pathToFileURL(resolve(modulePath)).href
  : '@electric-sql/pglite');

const db = new PGlite();
const actor = '00000000-0000-0000-0000-000000000001';
const batch = '10000000-0000-0000-0000-000000000001';
const secondBatch = '10000000-0000-0000-0000-000000000002';
const orders = [
  '20000000-0000-0000-0000-000000000001',
  '20000000-0000-0000-0000-000000000002',
  '20000000-0000-0000-0000-000000000003'
];
const key = (n) => `30000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const run = (sql) => db.exec(sql);
const scalar = async (sql) => (await db.query(sql)).rows[0];
const rejects = async (sql, pattern) => {
  try {
    await run(sql);
  } catch (error) {
    assert.match(error.message, pattern);
    return;
  }
  assert.fail(`Expected SQL rejection: ${pattern}`);
};

try {
  await run(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('${actor}');
    create function auth.uid() returns uuid language sql stable as $$ select '${actor}'::uuid $$;
    create function public.get_user_role(uuid) returns text language sql stable as $$ select 'ADMIN' $$;
    create table public.production_batches(batch_id uuid primary key);
    create table public.hnm_therapeutic_orders(
      id uuid primary key,
      production_batch_id uuid not null references public.production_batches(batch_id),
      patient_name text not null,
      room_bed text not null,
      diet_code text not null,
      status text not null
    );
    create function public.fn_deliver_therapeutic_orders(uuid, uuid[], uuid)
      returns uuid[] language sql as $$ select $2 $$;
    insert into public.production_batches values ('${batch}'), ('${secondBatch}');
    insert into public.hnm_therapeutic_orders values
      ('${orders[0]}','${batch}','Nguyen Van A','G.12','DD01-06','PACKAGED'),
      ('${orders[1]}','${batch}','Nguyen Van B','G.13','BT01-06','PACKAGED'),
      ('${orders[2]}','${secondBatch}','Nguyen Van C','G.14','BT01-06','PACKAGED');
  `);
  const migration = await readFile(
    resolve('supabase', 'migrations', '20261109012000_sabl_delivery_workflow.sql'),
    'utf8'
  );
  await run(migration);
  await run(await readFile(
    resolve('supabase', 'migrations', '20261109033000_sabl_finite_temperature.sql'),
    'utf8'
  ));

  const rpc = (orderId, action, payload, id) => `
    select public.fn_record_sabl_delivery(
      '${orderId}', '${action}', '${JSON.stringify(payload).replaceAll("'", "''")}'::jsonb, '${key(id)}'
    ) as result
  `;
  const dispatch = (id, temp, actionKey) => rpc(id, 'DISPATCH', {
    dispatchTemp: temp,
    vehicleCode: 'XE_03',
    vehicleType: 'CLEAN_SABL',
    cookingEndTime: new Date(Date.now() - 10 * 60_000).toISOString(),
    dietCode: id === orders[0] ? 'DD01-06' : 'BT01-06'
  }, actionKey);

  await rejects(dispatch(orders[0], 59, 1), /BLOCK_DISPATCH/);
  await rejects(dispatch(orders[0], 'NaN', 101), /sabl_dispatch_temp_finite/);
  await rejects(dispatch(orders[0], 'Infinity', 102), /sabl_dispatch_temp_finite/);
  await run(dispatch(orders[0], 60, 2));
  await run(rpc(orders[0], 'IN_TRANSIT', { route: 'Tầng 3 - ICU' }, 3));
  await rejects(rpc(orders[0], 'HANDOFF', {
    handoffTemp: 'NaN',
    nurseSignature: 'Dieu duong truc'
  }, 103), /sabl_handoff_temp_finite/);
  const recalled = await scalar(rpc(orders[0], 'HANDOFF', {
    handoffTemp: 50,
    nurseSignature: 'Dieu duong truc'
  }, 4));
  assert.equal(recalled.result.status, 'RECALLED');
  assert.equal((await scalar(`select status from sabl_delivery_records where order_id='${orders[0]}'`)).status, 'RECALLED');
  assert.equal((await scalar(`select count(*)::int as count from sabl_delivery_incidents where form_code='C.5.01-BM'`)).count, 1);
  assert.equal((await scalar(rpc(orders[0], 'HANDOFF', {
    handoffTemp: 50,
    nurseSignature: 'Dieu duong truc'
  }, 4))).result.status, 'RECALLED');
  await rejects(dispatch(orders[1], 60, 5), /đã bị thu hồi/);

  await run(dispatch(orders[2], 60, 6));
  await run(rpc(orders[2], 'IN_TRANSIT', { route: 'Tầng 2 - Nội tổng hợp' }, 7));
  await run(rpc(orders[2], 'HANDOFF', { handoffTemp: 51, nurseSignature: 'Dieu duong truc' }, 8));
  await rejects(rpc(orders[2], 'BEDSIDE', {
    isPatientPresent: true,
    waitingMinutes: 0,
    patientName: 'Nguyen Van B',
    roomBedNumber: 'G.99',
    dietCode: 'BT01-06'
  }, 9), /không khớp đầy đủ/);
  const handover = await scalar(rpc(orders[2], 'BEDSIDE', {
    isPatientPresent: false,
    waitingMinutes: 16,
    nurseNote: 'Da ban giao dieu duong bao quan'
  }, 10));
  assert.equal(handover.result.status, 'HANDOVER_TO_NURSE');
  await rejects(rpc(orders[2], 'COLLECT', {
    vehicleType: 'DIRTY_TRAY',
    vehicleCode: 'XE_03'
  }, 11), /Cấm dùng xe luồng sạch/);
  await run(rpc(orders[2], 'COLLECT', {
    vehicleType: 'DIRTY_TRAY',
    vehicleCode: 'XE_BAN_01'
  }, 12));
  assert.equal((await scalar(`select status from sabl_delivery_records where order_id='${orders[2]}'`)).status, 'COLLECTED');

  console.log('SABL delivery PostgreSQL tests passed.');
} finally {
  await db.close();
}
