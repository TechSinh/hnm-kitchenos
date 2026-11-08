import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const modulePath = process.env.PGLITE_MODULE;
const { PGlite } = await import(modulePath
  ? pathToFileURL(resolve(modulePath)).href
  : '@electric-sql/pglite');

const db = new PGlite();
const root = process.cwd();
const u = '00000000-0000-0000-0000-000000000001';
const ids = [1, 2, 3].map((n) => `10000000-0000-0000-0000-00000000000${n}`);
const key = (n) => `20000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const array = (values) => `array[${values.map((id) => `'${id}'::uuid`).join(',')}]`;
const run = (sql) => db.exec(sql);
const scalar = async (sql) => (await db.query(sql)).rows[0];
const rejects = async (sql, pattern) => {
  try { await run(sql); } catch (error) {
    assert.match(error.message, pattern);
    return;
  }
  assert.fail(`Expected SQL rejection: ${pattern}`);
};

try {
  await run(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('${u}');
    create function auth.uid() returns uuid language sql stable as $$ select '${u}'::uuid $$;
    create function public.get_user_role(uuid) returns text language sql stable as $$
      select coalesce(nullif(current_setting('test.actor_role', true), ''), 'ADMIN')
    $$;
    create table public.dishes(id uuid primary key, dish_name text, name text, status text);
    create table public.production_batches(
      batch_id uuid primary key default gen_random_uuid(), dish_name varchar not null,
      target_qty numeric not null check(target_qty > 0),
      delivered_qty numeric not null default 0, status varchar not null default 'PENDING',
      batch_date date not null, created_at timestamptz not null default now(),
      constraint production_batches_status_check
        check (status in ('PENDING', 'PREPARING', 'PACKAGED', 'DELIVERED'))
    );
    create table public.hnm_therapeutic_orders(
      id uuid primary key, order_date date, meal_session varchar, diet_code varchar, status varchar
    );
  `);
  for (const migration of ['20261107140000_therapeutic_order_batch_qa.sql']) {
    await run(await readFile(resolve(root, 'supabase', 'migrations', migration), 'utf8'));
  }
  await run(`
    insert into dishes values ('30000000-0000-0000-0000-000000000001','Chao','Chao','ACTIVE');
    insert into hnm_therapeutic_orders(id,order_date,meal_session,diet_code,status)
    values ${ids.map((id) => `('${id}','2026-11-07','Trua','Chao','Pending')`).join(',')};
  `);
  const { batch_id: batch, qty } = await scalar(`select min(production_batch_id::text) as batch_id, count(distinct production_batch_id)::int as qty from hnm_therapeutic_orders`);
  assert.equal(qty, 1);
  assert.equal(Number((await scalar(`select target_qty from production_batches where batch_id='${batch}'`)).target_qty), 3);
  assert.equal(Number((await scalar(`select quantity from production_batches where batch_id='${batch}'`)).quantity), 3);
  await run(`insert into hnm_therapeutic_orders(id,order_date,meal_session,diet_code,status)
    values ('10000000-0000-0000-0000-000000000006','2026-11-07','Trua','Unknown','Pending')`);
  assert.equal((await scalar(`select production_batch_id from hnm_therapeutic_orders where id='10000000-0000-0000-0000-000000000006'`)).production_batch_id, null);
  await run(`insert into dishes values
    ('30000000-0000-0000-0000-000000000002','Duplicate','Duplicate','ACTIVE'),
    ('30000000-0000-0000-0000-000000000003','Duplicate','Duplicate','ACTIVE');
    insert into hnm_therapeutic_orders(id,order_date,meal_session,diet_code,status)
    values ('10000000-0000-0000-0000-000000000007','2026-11-07','Trua','Duplicate','Pending')`);
  assert.equal((await scalar(`select production_batch_id from hnm_therapeutic_orders where id='10000000-0000-0000-0000-000000000007'`)).production_batch_id, null);
  await rejects(`update production_batches set status='DELIVERED' where batch_id='${batch}'`, /chỉ được thay đổi/);
  await rejects(`update hnm_therapeutic_orders set status='Delivered' where id='${ids[0]}'`, /chỉ được chuyển/);
  const transition = (status, k) => `select fn_update_therapeutic_order_status('${batch}',${array(ids)},'${status}','${key(k)}')`;
  await run(`select set_config('test.actor_role', 'VIEWER', false)`);
  await rejects(transition('PREPARING', 1), /Không có quyền/);
  await run(`select set_config('test.actor_role', 'ADMIN', false)`);
  await run(transition('PREPARING', 1));
  await run(`update dishes set status='INACTIVE' where dish_name='Chao'`);
  await rejects(`update hnm_therapeutic_orders set diet_code='Other' where id='${ids[0]}'`, /Không thể đổi ngày/);
  await run(transition('PACKAGED', 2));
  assert.equal((await scalar(`select count(*)::int as n from hnm_therapeutic_orders where production_batch_id='${batch}'`)).n, 3);
  await run(`update dishes set status='ACTIVE' where dish_name='Chao'`);
  const delivery = (values, k) => `select fn_deliver_therapeutic_orders('${batch}',${array(values)},'${key(k)}')`;
  await rejects(delivery(ids.slice(0, 2), 3), /Chưa cài đặt hoặc chưa bật cổng QA/);
  await run(await readFile(resolve(root, 'supabase', 'migrations', '20261109006000_batch_qa_hard_gate.sql'), 'utf8'));
  await run(`alter table production_batches disable trigger enforce_batch_delivery_qa`);
  await rejects(delivery(ids.slice(0, 2), 3), /Chưa cài đặt hoặc chưa bật cổng QA/);
  await run(`alter table production_batches enable trigger enforce_batch_delivery_qa`);
  await rejects(delivery(ids.slice(0, 2), 3), /chưa có nhật ký CCP đạt/);
  assert.equal((await scalar(`select count(*)::int as n from hnm_therapeutic_orders where status='Delivered'`)).n, 0);
  const ccp = `select fn_record_ccp_log('${key(31)}','Nhiệt độ tâm thức ăn (Nấu chín)',70,100,80,true,null,'${batch}')`;
  await run(ccp);
  await run(ccp);
  assert.equal((await scalar(`select count(*)::int as n from hnm_ccp_logs where production_batch_id='${batch}'`)).n, 1);
  await rejects(`select fn_record_ccp_log('${key(32)}','Nhiệt độ tâm thức ăn (Nấu chín)',60,100,80,true,null,'${batch}')`, /ngưỡng CCP không hợp lệ/);
  for (let step = 1; step <= 3; step++) {
    await run(`select fn_record_three_step_inspection('${key(32 + step)}',${step},'Chao','${batch}','test',100,4,'test')`);
  }
  await rejects(`select fn_deliver_production_batch('${batch}',1,'${key(30)}')`, /chỉ được thay đổi/);
  await run(delivery(ids.slice(0, 2), 3));
  await run(delivery(ids.slice(0, 2), 3));
  let state = await scalar(`select status,delivered_qty from production_batches where batch_id='${batch}'`);
  assert.equal(state.status, 'PACKAGED');
  assert.equal(Number(state.delivered_qty), 2);
  await rejects(delivery([ids[2]], 3), /Khóa chống trùng/);
  await run(delivery([ids[2]], 4));
  state = await scalar(`select status,delivered_qty from production_batches where batch_id='${batch}'`);
  assert.equal(state.status, 'DELIVERED');
  assert.equal(Number(state.delivered_qty), 3);
  const secondIds = [4, 5].map((n) => `10000000-0000-0000-0000-00000000000${n}`);
  await run(`insert into hnm_therapeutic_orders(id,order_date,meal_session,diet_code,status)
    values ${secondIds.map((id) => `('${id}','2026-11-08','Trua','Chao','Pending')`).join(',')}`);
  const { batch_id: second } = await scalar(`select production_batch_id::text as batch_id from hnm_therapeutic_orders where id='${secondIds[0]}'`);
  for (const [status, k] of [['PREPARING', 5], ['PACKAGED', 6]]) {
    await run(`select fn_update_therapeutic_order_status('${second}',${array(secondIds)},'${status}','${key(k)}')`);
  }
  await run(`select fn_override_batch_qa_gate('${second}','CCP_TEMPERATURE','Test override reason','${key(7)}')`);
  const deliverSecond = (id, k) => `select fn_deliver_therapeutic_orders('${second}',${array([id])},'${key(k)}')`;
  await rejects(deliverSecond(secondIds[0], 8), /Kiểm thực 3 bước/);
  assert.equal((await scalar(`select consumed_at is null as unused from ccp_soft_gate_overrides where idempotency_key='${key(7)}'`)).unused, true);
  await run(`select fn_override_batch_qa_gate('${second}','THREE_STEP_CHECK','Test override reason','${key(9)}')`);
  await run(deliverSecond(secondIds[0], 8));
  assert.equal((await scalar(`select count(*)::int as n from ccp_soft_gate_overrides where batch_id='${second}' and consumed_at is not null`)).n, 2);
  await run(deliverSecond(secondIds[0], 8));
  await rejects(deliverSecond(secondIds[1], 10), /chưa có nhật ký CCP đạt/);
  await run(`select fn_override_batch_qa_gate('${second}','CCP_TEMPERATURE','Test override reason','${key(11)}')`);
  await run(`select fn_override_batch_qa_gate('${second}','THREE_STEP_CHECK','Test override reason','${key(12)}')`);
  await run(deliverSecond(secondIds[1], 10));
  state = await scalar(`select status,delivered_qty from production_batches where batch_id='${second}'`);
  assert.equal(state.status, 'DELIVERED');
  assert.equal(Number(state.delivered_qty), 2);
  assert.equal((await scalar(`select count(*)::int as n from ccp_soft_gate_overrides where batch_id='${second}' and consumed_at is not null`)).n, 4);
  await run(await readFile(resolve(root, 'supabase', 'migrations', '20261109013000_module3_food_safety.sql'), 'utf8'));
  await run(await readFile(resolve(root, 'supabase', 'migrations', '20261109043000_food_safety_legacy_rpc_revoke.sql'), 'utf8'));
  const third = '40000000-0000-0000-0000-000000000001';
  await run(`insert into production_batches(batch_id,dish_name,target_qty,batch_date,status) values ('${third}','Chao',1,'2026-11-09','PACKAGED')`);
  const thaw = { ingredient: 'Thit', start: '2026-01-01T00:00:00Z', end: '2026-01-01T12:00:00Z', temperature: 5, method: 'REFRIGERATOR_0_5C', bottomShelf: true, sealedContainer: true, bansConfirmed: true, roomTemp: false, unsealedWater: false, mixedCooked: false, refrozen: false, indefiniteWait: false };
  const log = (id, type, data) => `select fn_record_food_safety_log('${key(id)}','${type}','${JSON.stringify(data)}'::jsonb)`;
  await run(log(40, 'THAW', thaw));
  await run(log(40, 'THAW', thaw));
  for (const flag of ['roomTemp', 'unsealedWater', 'mixedCooked', 'refrozen', 'indefiniteWait']) await rejects(log(41, 'THAW', { ...thaw, [flag]: true }), /5 lệnh cấm/);
  await rejects(log(41, 'THAW', { ...thaw, temperature: 'NaN' }), /Nhiệt độ không hợp lệ/);
  const prep = { ingredient: 'Ca', color: 'XANH_BIEN', zone: 'ZONE_SO_CHE', handwashed: true, glovesChanged: true, seafoodZone: true, drained: true, waitMinutes: 31 };
  await run(log(42, 'PREP', prep));
  await rejects(log(43, 'PREP', { ...prep, color: 'TRANG' }), /không dùng/);
  await rejects(log(43, 'PREP', { ...prep, color: 'DO', zone: 'ZONE_CHIA_SUAT', fruitStorage: 'ROOM' }), /không quá 30 phút/);
  const { id: thawId, note } = await scalar(`select id,note from hnm_food_safety_logs where idempotency_key='${key(40)}'`);
  assert.match(note, /^Rã đông Tủ mát: \d\d:\d\d - \d\d:\d\d$/);
  const baseDetails = { foodType: 'MEAT_FISH', coreTemp: 75, sampleType: 'SOLID', sealed: true, thawLogId: thawId };
  const inspection = (id, step, amount, storage, details) => `select fn_record_three_step_inspection_v2('${key(id)}',${step},'Chao','${third}','test',${amount},${storage},'test','${JSON.stringify(details)}'::jsonb)`;
  await rejects(inspection(44, 2, 100, 4, { ...baseDetails, coreTemp: 74.9 }), /75°C/);
  await rejects(inspection(44, 2, 99, 4, baseDetails), /100g/);
  await rejects(inspection(44, 2, "'NaN'::numeric", 4, baseDetails), /100g/);
  await rejects(inspection(44, 3, 100, 4, { ...baseDetails, thawLogId: '', holdingTemp: 59.9 }), /60°C/);
  await run(inspection(44, 2, 100, 4, baseDetails));
  await run(inspection(44, 2, 100, 4, baseDetails));
  await rejects(inspection(44, 2, 100, 4, { ...baseDetails, coreTemp: 76 }), /nội dung kiểm thực khác/);
  const { id: sampleId, thaw_log_id: linked } = await scalar(`select id,thaw_log_id from hnm_three_step_inspections where idempotency_key='${key(44)}'`);
  assert.equal(linked, thawId);
  await rejects(`select fn_dispose_three_step_sample_v2('${sampleId}','${key(45)}')`, /24 giờ/);
  await run(`update hnm_three_step_inspections set expiry_time=now()-interval '1 second' where id='${sampleId}'`);
  await run(`select fn_dispose_three_step_sample_v2('${sampleId}','${key(45)}')`);
  await run(`select fn_dispose_three_step_sample_v2('${sampleId}','${key(45)}')`);
  await rejects(`select fn_dispose_three_step_sample_v2('${sampleId}','${key(46)}')`, /đã được hủy/);
  assert.equal((await scalar(`select status from hnm_three_step_inspections where id='${sampleId}'`)).status, 'Disposed');
  assert.equal((await scalar(`select has_function_privilege('authenticated','public.fn_record_three_step_inspection(uuid,integer,text,uuid,text,numeric,numeric,text)','execute') as permitted`)).permitted, false);
  assert.equal((await scalar(`select has_function_privilege('authenticated','public.fn_dispose_three_step_sample(uuid,uuid)','execute') as permitted`)).permitted, false);
  console.log('Module 3: safety RPC thresholds, retries, note linkage, disposal and legacy permissions passed.');
  console.log('Override: rollback on missing second gate, once-per-delivery consumption and retry passed.');
  console.log('Clinical migration: grouping, direct-write rejection, absent QA, QA rollback, partial delivery, retry and final delivery passed.');
} finally {
  await db.close();
}
