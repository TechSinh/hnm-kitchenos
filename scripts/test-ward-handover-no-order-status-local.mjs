// CHỈ LOCAL (container supabase_db_hnm-kitchenos). T-0197: migration 20261217170000, bàn giao khoa (PIN) chỉ lưu biên bản,
// không đổi trạng thái y lệnh. Tự gỡ về bản 080000 bằng file undo, thử (ĐỎ), áp migration, thử lại. Tự nạp/dọn dữ liệu ZZ_W.
// Chạy: node scripts/test-ward-handover-no-order-status-local.mjs
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const DEPT = 'ZZ_W_KHOA', TOKEN = 'zz-w-token', OID = '5a5a5a5a-0000-4000-8000-0000000000a1';
const N = '20261217170000_ward_handover_no_order_status_change';
const PSQL = ['exec', '-i', 'supabase_db_hnm-kitchenos', 'psql', '-U', 'postgres', '-At', '-q', '-v', 'ON_ERROR_STOP=0'];
const sql = (q) => execFileSync('docker', PSQL, { input: q, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
const run = (q) => { const r = spawnSync('docker', PSQL, { input: q, encoding: 'utf8' }); return (r.stdout || '') + (r.stderr || ''); };
const ok = (m) => console.log('ĐẠT  ' + m);
const hasErr = (s) => /ERROR/.test(s);
const FN = "public.verify_and_confirm_ward_handover(text,text[],date,text,text,text,integer,integer,text,text,text,text)";
const call = (bypass) => run(`${bypass ? "select set_config('hnm.therapeutic_delivery_rpc','on',false);" : ''}
  select public.verify_and_confirm_ward_handover('GNBL01', array['${OID}'], '2026-12-16', '${DEPT}', 'TRUA', 'T1', 3, 3, '10:00', '65', 'Y tá A', '${TOKEN}');`);
const slips = () => Number(sql(`select count(*) from public.hnm_handover_slips where department_name='${DEPT}'`));
const ostatus = () => sql(`select status from public.hnm_therapeutic_orders where id='${OID}'`);
const hasDelivered = () => sql(`select position('Delivered' in pg_get_functiondef('${FN}'::regprocedure))`) !== '0';
const origToken = sql(`select coalesce(active_session_token,'') from public.hnm_kitchen_staff_accounts where staff_code='GNBL01'`);
const clean = () => sql(`
  set session_replication_role = replica;
  delete from public.hnm_therapeutic_orders where id='${OID}';
  delete from public.hnm_handover_slips where department_name='${DEPT}';
  update public.hnm_kitchen_staff_accounts set active_session_token = nullif('${origToken}','') where staff_code='GNBL01';`);
try {
  clean();
  sql(`update public.hnm_kitchen_staff_accounts set active_session_token='${TOKEN}' where staff_code='GNBL01'`);
  sql(`insert into public.hnm_therapeutic_orders(id,status) values('${OID}','PENDING')`);
  const undo = run(readFileSync(`docs/rollback/${N}.undo.sql`, 'utf8')); assert.ok(!hasErr(undo), undo);
  assert.ok(hasDelivered()); ok('(ĐỎ trước vá) hàm bản 080000 có lệnh đổi y lệnh sang Delivered');
  assert.ok(!hasErr(call(true)) && ostatus() === 'Delivered'); ok('(ĐỎ trước vá) khi cổng QA mở, bàn giao PIN tự đổi y lệnh sang Delivered');
  sql(`set session_replication_role = replica; update public.hnm_therapeutic_orders set status='PENDING' where id='${OID}'; delete from public.hnm_handover_slips where department_name='${DEPT}'`);
  assert.ok(!hasErr(run(readFileSync(`supabase/migrations/${N}.sql`, 'utf8'))));
  assert.ok(!hasDelivered()); ok('sau vá: hàm không còn đổi trạng thái y lệnh');
  assert.ok(!hasErr(call(true)) && ostatus() === 'PENDING' && slips() === 1); ok('sau vá: kể cả khi cổng QA mở, y lệnh giữ PENDING, biên bản lưu 1 dòng');
  assert.ok(!hasErr(call(false)) && ostatus() === 'PENDING' && slips() === 1); ok('sau vá: gọi lại = 1 biên bản');
  assert.equal(sql(`select delivery_temp_c from public.hnm_handover_slips where department_name='${DEPT}'`), '65.00'); ok('sau vá: nhiệt độ và biên bản vẫn lưu đúng (không hồi quy)');
  assert.ok(!hasErr(run(readFileSync(`supabase/migrations/${N}.sql`, 'utf8')))); ok('áp migration lần 2 không lỗi');
  console.log('\nTẤT CẢ ĐẠT');
} catch (e) { console.error('LỖI', e.message); process.exitCode = 1; }
finally { clean(); }
