// CHỈ LOCAL (container supabase_db_hnm-kitchenos). T-0208: migration supabase/migrations/20261225100000_ward_meal_count_log.sql.
// Kiểm: giờ chốt, chống trùng theo khóa (kể cả đồng thời), không hủy quá số suất (kể cả đồng thời), phân quyền vai, không ghi trực tiếp.
// Kết thúc để bản nháp ĐÃ ÁP trong DB local (để xem giao diện), đã dọn dữ liệu thử.
// Chạy: node scripts/test-ward-meal-count-local.mjs
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const N = '20261225100000_ward_meal_count_log';
const PSQL = ['exec', '-i', 'supabase_db_hnm-kitchenos', 'psql', '-U', 'postgres', '-At', '-q', '-v', 'ON_ERROR_STOP=0'];
const run = (q) => { const r = spawnSync('docker', PSQL, { input: q, encoding: 'utf8' }); return (r.stdout || '') + (r.stderr || ''); };
const runAsync = (q) => new Promise((res) => { let o = ''; const p = spawn('docker', PSQL); p.stdout.on('data', (d) => (o += d)); p.stderr.on('data', (d) => (o += d)); p.on('close', () => res(o)); p.stdin.end(q); });
const ok = (m) => console.log('ĐẠT  ' + m);
const ROLES = ['ADMIN', 'MANAGER', 'CHEF', 'BEP', 'QA', 'FINANCE', 'COURIER', 'KHO', 'CASHIER', 'VIEWER'];
const WRITE = ['ADMIN', 'MANAGER', 'CHEF', 'BEP', 'QA'];
const READ = [...WRITE, 'FINANCE', 'COURIER'];
const uid = (i) => `5a5a5a5a-0000-4000-8000-0000000002${String(i).padStart(2, '0')}`;
const as = (i, q) => `begin; set local role authenticated; select set_config('request.jwt.claim.sub','${uid(i)}',true), set_config('request.jwt.claim.role','authenticated',true); ${q}; commit;`;
const call = (i, key, date, dept, ses, diet, delta) => as(i, `select 'ID:'||public.fn_report_ward_meal_count('${date}','${dept}','${ses}','${diet}',${delta},'ZZ','${key}')`);
const id = (out) => out.match(/ID:([0-9a-f-]{36})/)?.[1];
const FUT = '2099-01-02', PAST = '2020-01-02', D = 'ZZ Khoa thử', S = 'SESSION_01';
const rows = (where) => Number(run(`select count(*) from public.hnm_ward_meal_count_log where ${where}`).trim());
const clean = () => run(`set session_replication_role = replica; delete from public.hnm_ward_meal_count_log where department='${D}'; delete from public.user_roles where id::text like '5a5a5a5a-0000-4000-8000-0000000002%';`);
const apply = (f) => { const o = run(readFileSync(f ? `docs/rollback/${N}${f}.sql` : `supabase/migrations/${N}.sql`, 'utf8')); assert.ok(!/ERROR/.test(o), o); };

try {
  apply('.undo'); apply(''); clean();
  run(`set session_replication_role = replica;` + ROLES.map((r, i) => `insert into public.user_roles(id, role) values('${uid(i)}','${r}');`).join(''));
  ok('áp bản nháp trên DB local');

  const a = id(run(call(0, 'zz-1', FUT, D, S, 'EBT-01', 10)));
  assert.ok(a, 'ADMIN ghi được'); assert.equal(run(`select after_cutoff from public.hnm_ward_meal_count_log where id='${a}'`).trim(), 'f');
  ok('báo trước giờ chốt: after_cutoff = false');
  const b = id(run(call(0, 'zz-2', PAST, D, S, 'EBT-01', 5)));
  assert.equal(run(`select after_cutoff from public.hnm_ward_meal_count_log where id='${b}'`).trim(), 't');
  assert.equal(run(`select qty||','||qty_after_cutoff||','||changes_after_cutoff from public.v_ward_meal_totals where order_date='${PAST}' and department='${D}'`).trim(), '5,5,1');
  ok('báo sau giờ chốt: after_cutoff = true, view tổng đúng (5,5,1)');
  assert.equal(run(`select public.fn_ward_meal_cutoff('${FUT}') at time zone 'Asia/Ho_Chi_Minh'`).trim(), '2099-01-01 16:30:00'); ok('giờ chốt = 16:30 ngày hôm trước (giờ VN)');

  assert.equal(id(run(call(0, 'zz-1', FUT, D, S, 'EBT-01', 10))), a); assert.equal(rows(`idempotency_key='zz-1'`), 1); ok('gọi lại cùng khóa: cùng id, 1 dòng');
  const c = await Promise.all(Array.from({ length: 5 }, () => runAsync(call(0, 'zz-conc', FUT, D, S, 'TN03', 6))));
  assert.equal(new Set(c.map(id)).size, 1); assert.equal(rows(`idempotency_key='zz-conc'`), 1); ok('5 lời gọi đồng thời cùng khóa: 1 dòng, cùng id');

  assert.ok(/Hủy quá số suất/.test(run(call(0, 'zz-over', FUT, D, S, 'EBT-01', -11)))); assert.equal(rows(`idempotency_key='zz-over'`), 0); ok('hủy quá số suất bị từ chối, không ghi');
  assert.ok(id(run(call(0, 'zz-cancel', FUT, D, S, 'EBT-01', -3)))); ok('hủy 3 trong 10: được (còn 7)');
  const d = await Promise.all([1, 2, 3, 4, 5].map((k) => runAsync(call(0, 'zz-race' + k, FUT, D, S, 'EBT-01', -4))));
  assert.equal(d.filter(id).length, 1);
  assert.equal(run(`select qty from public.v_ward_meal_totals where order_date='${FUT}' and department='${D}' and diet_code='EBT-01'`).trim(), '3'); ok('5 lần hủy 4 đồng thời trên 7 suất: đúng 1 lần thành công, tổng 3, không âm');
  assert.ok(/Thiếu hoặc sai/.test(run(call(0, 'zz-0', FUT, D, S, 'EBT-01', 0)))); assert.ok(/violates check|ERROR/.test(run(call(0, 'zz-s', FUT, D, 'SESSION_09', 'EBT-01', 1)))); ok('delta 0 và khung giờ lạ bị từ chối');

  for (const [i, r] of ROLES.entries()) {
    const w = id(run(call(i, 'zz-role-' + r, FUT, D, 'SESSION_02', 'BT10', 1)));
    assert.equal(!!w, WRITE.includes(r), `ghi: vai ${r}`);
    const n = Number(run(as(i, `select count(*) from public.hnm_ward_meal_count_log where department='${D}'`)).split('\n').find((l) => /^\d+$/.test(l)));
    assert.equal(n > 0, READ.includes(r), `đọc: vai ${r}`);
  }
  ok('phân quyền: ghi chỉ ADMIN/MANAGER/CHEF/BEP/QA; đọc thêm FINANCE/COURIER; KHO/CASHIER/VIEWER không đọc, không ghi (' + ROLES.length * 2 + ' phép thử)');
  assert.ok(/permission denied|row-level/.test(run(as(0, `insert into public.hnm_ward_meal_count_log(order_date,department,meal_session,diet_code,delta,after_cutoff,reported_by,idempotency_key) values('${FUT}','${D}','SESSION_01','X',1,false,'${uid(0)}','zz-direct')`)))); ok('ADMIN cũng không ghi trực tiếp vào bảng');
  apply(''); ok('áp bản nháp lần 2 không lỗi');
  console.log('\nTẤT CẢ ĐẠT');
} catch (e) { console.error('LỖI', e.message); process.exitCode = 1; }
finally { clean(); }
