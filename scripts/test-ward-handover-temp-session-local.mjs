// CHỈ LOCAL (container supabase_db_hnm-kitchenos). T-0198: migration 20261217180000, bàn giao khoa PIN: nhiệt độ sai bị từ chối,
// meal_session rỗng khi chưa có biên bản ghi 'ALL'. Tự gỡ về bản 170000 bằng file undo, thử (ĐỎ), áp migration, thử lại. Dữ liệu ZZ_T.
// Chạy: node scripts/test-ward-handover-temp-session-local.mjs
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const DEPT = 'ZZ_T_KHOA', TOKEN = 'zz-t-token', N = '20261217180000_ward_handover_temp_and_empty_session';
const PSQL = ['exec', '-i', 'supabase_db_hnm-kitchenos', 'psql', '-U', 'postgres', '-At', '-q', '-v', 'ON_ERROR_STOP=0'];
const sql = (q) => execFileSync('docker', PSQL, { input: q, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
const run = (q) => { const r = spawnSync('docker', PSQL, { input: q, encoding: 'utf8' }); return (r.stdout || '') + (r.stderr || ''); };
const ok = (m) => console.log('ĐẠT  ' + m);
const hasErr = (s) => /ERROR/.test(s);
const call = (temp, session) => run(`select public.verify_and_confirm_ward_handover('GNBL01', null, '2026-12-16', '${DEPT}', ${session === null ? 'null' : `'${session}'`}, 'T1', 3, 3, '10:00', ${temp === null ? 'null' : `'${temp}'`}, 'Y tá A', '${TOKEN}');`);
const slips = () => Number(sql(`select count(*) from public.hnm_handover_slips where department_name='${DEPT}'`));
const reset = () => sql(`delete from public.hnm_handover_slips where department_name='${DEPT}'`);
const origToken = sql(`select coalesce(active_session_token,'') from public.hnm_kitchen_staff_accounts where staff_code='GNBL01'`);
const clean = () => sql(`delete from public.hnm_handover_slips where department_name='${DEPT}'; update public.hnm_kitchen_staff_accounts set active_session_token = nullif('${origToken}','') where staff_code='GNBL01';`);
const file = (p) => readFileSync(p, 'utf8');
try {
  clean();
  sql(`update public.hnm_kitchen_staff_accounts set active_session_token='${TOKEN}' where staff_code='GNBL01'`);
  assert.ok(!hasErr(run(file(`docs/rollback/${N}.undo.sql`))));
  call('abc', 'TRUA');
  assert.equal(sql(`select coalesce(delivery_temp_c::text,'NULL') from public.hnm_handover_slips where department_name='${DEPT}'`), 'NULL'); ok('(ĐỎ trước vá) nhiệt độ "abc" bị nuốt thành null');
  reset();
  assert.ok(hasErr(call('65', ''))); ok('(ĐỎ trước vá) meal_session rỗng khi chưa có biên bản: lệnh chèn vỡ vì cột NOT NULL');
  assert.ok(!hasErr(run(file(`supabase/migrations/${N}.sql`))));
  assert.ok(hasErr(call('abc', 'TRUA')) && slips() === 0); ok('sau vá: "abc" bị từ chối, không lưu biên bản');
  assert.ok(hasErr(call('130', 'TRUA')) && slips() === 0); ok('sau vá: 130 độ bị từ chối');
  assert.ok(!hasErr(call('36,5 °C', 'TRUA')));
  assert.equal(sql(`select delivery_temp_c from public.hnm_handover_slips where department_name='${DEPT}'`), '36.50'); ok('sau vá: "36,5 °C" -> 36.5');
  assert.ok(!hasErr(call(null, 'TRUA')) && slips() === 1); ok('sau vá: không gửi nhiệt độ vẫn qua, gọi lại = 1 biên bản');
  reset();
  assert.ok(!hasErr(call('65', '')) && Number(sql(`select count(*) from public.hnm_handover_slips where department_name='${DEPT}' and meal_session='ALL'`)) === 1); ok('sau vá: meal_session rỗng chưa có biên bản -> biên bản khung ALL');
  assert.ok(!hasErr(call('65', '')) && slips() === 1); ok('sau vá: gọi lại meal_session rỗng = 1 biên bản');
  assert.ok(!hasErr(run(file(`supabase/migrations/${N}.sql`)))); ok('áp migration lần 2 không lỗi');
  console.log('\nTẤT CẢ ĐẠT');
} catch (e) { console.error('LỖI', e.message); process.exitCode = 1; }
finally { clean(); }
