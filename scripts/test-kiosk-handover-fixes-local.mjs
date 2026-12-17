// CHỈ LOCAL (container supabase_db_hnm-kitchenos). T-0192..T-0196 (lỗi review T-0176: nhiệt độ, meal_session rỗng, đơn vị gõ sai, kiosk không đổi trạng thái y lệnh, BVD101).
// Tự gỡ về bản 110000 bằng các file undo, thử từng lỗi (phải ĐỎ), áp từng migration rồi thử lại (phải XANH).
// Tự nạp/dọn dữ liệu ZZ_H. Chạy: node scripts/test-kiosk-handover-fixes-local.mjs
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const WARD = 'ZZ_H_GN', TOKEN = 'zz-h-token', DEPT = 'ZZ_H_KHOA', DATE = '2026-12-16';
const PSQL = ['exec', '-i', 'supabase_db_hnm-kitchenos', 'psql', '-U', 'postgres', '-At', '-q', '-v', 'ON_ERROR_STOP=0'];
const sql = (q) => execFileSync('docker', PSQL, { input: q, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
const run = (q) => { const r = spawnSync('docker', PSQL, { input: q, encoding: 'utf8' }); return (r.stdout || '') + (r.stderr || ''); };
const n = (q) => Number(sql(q));
const ok = (m) => console.log('ĐẠT  ' + m);
const file = (p) => readFileSync(p, 'utf8');
const M = (s) => `supabase/migrations/${s}.sql`, U = (s) => `docs/rollback/${s}.undo.sql`;
const A = '20261217120000_kiosk_handover_temp_validation', C = '20261217130000_kiosk_handover_update_by_slip_id', D = '20261217140000_normalize_ingredient_unit_typos',
  E = '20261217150000_kiosk_handover_no_order_status_change', G = '20261217160000_fix_glove_unit_bvd101';
const hasErr = (s) => /ERROR/.test(s);
const hv = (p) => run(`select public.fn_kiosk_confirm_ward_handover('${WARD}','${TOKEN}','${JSON.stringify({ department_name: DEPT, meal_session: 'TRUA', handover_date: DATE, received_by: 'Y tá A', total_delivered: 3, ...p })}'::jsonb);`);
const slips = () => n(`select count(*) from public.hnm_handover_slips where department_name='${DEPT}'`);
const clean = () => sql(`
  delete from public.hnm_station_audit_logs where station_code='${WARD}';
  delete from public.hnm_station_sessions where station_code='${WARD}';
  delete from public.hnm_mobile_stations where station_code='${WARD}';
  delete from public.hnm_handover_slips where department_name='${DEPT}';
  delete from public.hnm_therapeutic_orders where id::text like '5a5a5a5a-%';
  delete from public.hnm_ingredients where ingredient_id like 'ZZHU%';`);
const seed = () => sql(`
  insert into public.hnm_mobile_stations(station_code,station_name,allowed_module,pin_hash) values('${WARD}','ZZ giao','DELIVERY_HANDOVER','x');
  insert into public.hnm_station_sessions(station_code,session_token_hash,actor_name,expires_at) values('${WARD}',public.fn_station_token_hash('${TOKEN}'),'ZZ actor',now()+interval '1 hour');`);
try {
  clean(); seed();
  // về bản 110000
  for (const x of [E, C, A]) assert.ok(!hasErr(run(file(U(x)))), 'undo ' + x);

  // ---- T-0192 nhiệt độ ----
  hv({ delivery_temp: 'abc' });
  assert.equal(sql(`select coalesce(delivery_temp_c::text,'NULL') from public.hnm_handover_slips where department_name='${DEPT}'`), 'NULL');
  ok('(ĐỎ trước vá) nhiệt độ "abc" bị nuốt thành null, biên bản vẫn lưu');
  sql(`delete from public.hnm_handover_slips where department_name='${DEPT}'`);
  assert.ok(!hasErr(run(file(M(A)))));
  assert.ok(hasErr(hv({ delivery_temp: 'abc' })) && slips() === 0); ok('sau vá: "abc" bị từ chối, không lưu biên bản');
  assert.ok(hasErr(hv({ delivery_temp: '130' })) && slips() === 0); ok('sau vá: 130 độ bị từ chối');
  assert.ok(!hasErr(hv({ delivery_temp: '36,5 °C' })));
  assert.equal(n(`select delivery_temp_c from public.hnm_handover_slips where department_name='${DEPT}'`), 36.5); ok('sau vá: "36,5 °C" -> 36.5');
  assert.ok(!hasErr(hv({}))); ok('sau vá: không gửi nhiệt độ vẫn qua');
  sql(`delete from public.hnm_handover_slips where department_name='${DEPT}'`);

  // ---- T-0193 meal_session rỗng ----
  const seedSlips = () => sql(`insert into public.hnm_handover_slips(handover_date,department_name,meal_session,status,delivered_by) values('${DATE}','${DEPT}','SANG','PENDING','ban đầu'),('${DATE}','${DEPT}','TRUA','PENDING','ban đầu')`);
  const changed = () => n(`select count(*) from public.hnm_handover_slips where department_name='${DEPT}' and delivered_by<>'ban đầu'`);
  seedSlips(); hv({ meal_session: '' });
  assert.equal(changed(), 2); ok('(ĐỎ trước vá) meal_session rỗng ghi đè người giao lên CẢ 2 biên bản SANG và TRUA');
  sql(`delete from public.hnm_handover_slips where department_name='${DEPT}'`);
  assert.ok(hasErr(hv({ meal_session: '' }))); ok('(ĐỎ trước vá) meal_session rỗng khi chưa có biên bản: lệnh chèn vỡ vì cột NOT NULL');
  assert.ok(!hasErr(run(file(M(C)))));
  assert.ok(!hasErr(hv({ meal_session: '' })) && n(`select count(*) from public.hnm_handover_slips where department_name='${DEPT}' and meal_session='ALL'`) === 1); ok('sau vá: meal_session rỗng chưa có biên bản -> tạo biên bản khung ALL');
  sql(`delete from public.hnm_handover_slips where department_name='${DEPT}'`);
  seedSlips(); assert.ok(!hasErr(hv({ meal_session: '' })));
  assert.equal(changed(), 1); ok('sau vá: meal_session rỗng chỉ cập nhật 1 biên bản');
  sql(`delete from public.hnm_handover_slips where department_name='${DEPT}'`);
  assert.ok(!hasErr(hv({ meal_session: 'TRUA' })) && !hasErr(hv({ meal_session: 'TRUA' })) && slips() === 1); ok('sau vá: khung TRUA gọi 2 lần = 1 biên bản (không hồi quy)');

  // ---- T-0195 kiosk không đổi trạng thái y lệnh ----
  sql(`delete from public.hnm_handover_slips where department_name='${DEPT}'`);
  const oid = '5a5a5a5a-0000-4000-8000-000000000001';
  sql(`insert into public.hnm_therapeutic_orders(id,status) values('${oid}','PENDING')`);
  const ostatus = () => sql(`select status from public.hnm_therapeutic_orders where id='${oid}'`);
  assert.ok(hasErr(hv({ order_ids: [oid] })) && slips() === 0); ok('(ĐỎ trước vá) kiosk gửi order_ids: bị trigger từ chối và mất cả biên bản');
  assert.ok(!hasErr(run(file(M(E)))));
  assert.ok(!hasErr(hv({ order_ids: [oid] })) && slips() === 1 && ostatus() === 'PENDING'); ok('sau vá: kiosk gửi order_ids vẫn lưu biên bản, y lệnh giữ nguyên trạng thái');
  assert.ok(!hasErr(hv({ order_ids: [oid] })) && slips() === 1); ok('sau vá: gọi lại = 1 biên bản');
  sql(`delete from public.hnm_handover_slips where department_name='${DEPT}'`);

  // ---- T-0196 BVD101 ----
  const hadGlove = n(`select count(*) from public.hnm_ingredients where ingredient_id='BVD101'`) > 0;
  if (!hadGlove) sql(`insert into public.hnm_ingredients(ingredient_id,item_name,unit,stock_quantity,standard_price) values('BVD101','ZZ găng','ươ',0,1)`);
  else sql(`update public.hnm_ingredients set unit='ươ' where ingredient_id='BVD101'`);
  const gl = () => sql(`select unit from public.hnm_ingredients where ingredient_id='BVD101'`);
  assert.equal(gl(), 'ươ');
  assert.ok(!hasErr(run(file(M(G))))); assert.equal(gl(), 'đôi'); ok('BVD101 "ươ" -> "đôi"');
  assert.ok(!hasErr(run(file(M(G))))); assert.equal(gl(), 'đôi'); ok('áp lần 2 không đổi gì thêm');
  if (!hadGlove) sql(`delete from public.hnm_ingredients where ingredient_id='BVD101'`);

  // ---- T-0194 đơn vị gõ sai ----
  const ins = (id, u) => sql(`insert into public.hnm_ingredients(ingredient_id,item_name,unit,stock_quantity,standard_price) values('${id}','ZZ ${id}','${u}',0,1)`);
  const unit = (id) => sql(`select unit from public.hnm_ingredients where ingredient_id='${id}'`);
  run(`drop trigger if exists trg_normalize_ingredient_unit on public.hnm_ingredients`);
  ins('ZZHU1', 'cai'); assert.equal(unit('ZZHU1'), 'cai'); ok('(ĐỎ trước vá) đơn vị "cai" được lưu nguyên');
  assert.ok(!hasErr(run(file(M(D)))));
  assert.equal(unit('ZZHU1'), 'cái'); ok('sau vá: dòng "cai" có sẵn được sửa thành "cái"');
  ins('ZZHU2', 'Qủa'); ins('ZZHU3', ' qủa '); ins('ZZHU4', 'kg'); ins('ZZHU5', 'ươ');
  assert.deepEqual([unit('ZZHU2'), unit('ZZHU3'), unit('ZZHU4'), unit('ZZHU5')], ['Quả', 'quả', 'kg', 'ươ']); ok('sau vá: Qủa->Quả, qủa->quả, kg giữ nguyên, "ươ" không đoán');
  sql(`update public.hnm_ingredients set unit='Cai' where ingredient_id='ZZHU4'`); assert.equal(unit('ZZHU4'), 'Cái'); ok('sau vá: sửa đơn vị "Cai" -> "Cái"');
  assert.ok(!hasErr(run(file(M(D))))); ok('áp migration đơn vị lần 2 không lỗi');
  console.log('\nTẤT CẢ ĐẠT');
} catch (e) { console.error('LỖI', e.message); process.exitCode = 1; }
finally { clean(); }
