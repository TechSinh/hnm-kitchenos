// CHỈ LOCAL (container supabase_db_hnm-kitchenos). T-0204: bản nháp docs/drafts-migration-hermes/20261217190000_restrict_money_read_authenticated.sql.
// Gỡ về policy `true` bằng undo (ĐỎ), áp bản nháp (XANH), áp lần 2, kiểm từng vai thấy/không thấy từng bảng. Tự nạp/dọn dữ liệu ZZ.
// Chạy: node scripts/test-restrict-money-read-local.mjs
import { spawnSync, execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const N = '20261217190000_restrict_money_read_authenticated';
const PSQL = ['exec', '-i', 'supabase_db_hnm-kitchenos', 'psql', '-U', 'postgres', '-At', '-q', '-v', 'ON_ERROR_STOP=0'];
const run = (q) => { const r = spawnSync('docker', PSQL, { input: q, encoding: 'utf8' }); return (r.stdout || '') + (r.stderr || ''); };
const sql = (q) => execFileSync('docker', PSQL, { input: q, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
const ok = (m) => console.log('ĐẠT  ' + m);
const ROLES = ['ADMIN', 'MANAGER', 'FINANCE', 'KETOAN', 'KHO', 'BEP', 'COURIER', 'QA', 'CASHIER', 'VIEWER'];
const uid = (i) => `5a5a5a5a-0000-4000-8000-0000000001${String(i).padStart(2, '0')}`;
const ID = '5a5a5a5a-0000-4000-8000-0000000009ff';
const T = {
  hnm_hospital_invoices: `insert into public.hnm_hospital_invoices(id,billing_period,invoice_date,invoice_number,total_amount) values('${ID}','ZZ','2026-12-01','ZZ-1',1)`,
  hnm_hospital_payments: `insert into public.hnm_hospital_payments(id,amount,payment_date) values('${ID}',1,'2026-12-01')`,
  hnm_bonus_payouts: `insert into public.hnm_bonus_payouts(amount,employee_id,employee_name,payout_code,period_id,status) values(1,'ZZ','ZZ','ZZ-1','${ID}','PAID')`,
  hnm_kpi_employee_scores: `insert into public.hnm_kpi_employee_scores(employee_id,employee_name,period_id) values('ZZ','ZZ','${ID}')`,
  daily_operating_costs: `insert into public.daily_operating_costs(id) values('${ID}')`,
  hnm_contracts: `insert into public.hnm_contracts(id,contract_code,partner_name) values('${ID}','ZZ-1','ZZ')`,
  hnm_contract_addenda: `insert into public.hnm_contract_addenda(id,addendum_code,contract_id,created_by,description,effective_from,idempotency_key,title) values('${ID}','ZZ-1','${ID}','${ID}','ZZ','2026-12-01','${ID}','ZZ')`,
};
const PERIOD = `insert into public.hnm_kpi_periods(period_id,period_code,period_name,start_date,end_date,fund_amount) values('${ID}','ZZ-1','ZZ','2026-12-01','2026-12-31',100)`;
const KEY = { hnm_bonus_payouts: 'period_id', hnm_kpi_employee_scores: 'period_id' }; // hai bảng không có cột id
const FIN = ['ADMIN', 'MANAGER', 'FINANCE', 'KETOAN'];
const WANT = { // vai nào thấy bảng sau khi áp bản nháp
  hnm_hospital_invoices: FIN, hnm_hospital_payments: FIN, hnm_bonus_payouts: FIN, daily_operating_costs: FIN,
  hnm_kpi_employee_scores: ['ADMIN', 'MANAGER', 'FINANCE'], hnm_contracts: [...FIN, 'KHO'], hnm_contract_addenda: [...FIN, 'KHO'],
};
const seen = (role, i, t) => {
  const out = run(`begin; set local role authenticated; select set_config('request.jwt.claim.sub','${uid(i)}',true), set_config('request.jwt.claim.role','authenticated',true); select count(*) from public.${t}; rollback;`);
  return Number(out.split('\n').filter((l) => /^\d+$/.test(l)).pop() || 0) > 0;
};
const asRole = (i, q) => run(`begin; set local role authenticated; select set_config('request.jwt.claim.sub','${uid(i)}',true), set_config('request.jwt.claim.role','authenticated',true); ${q}; rollback;`);
// view security_invoker: kỳ (periods) ai cũng thấy, nên view KHÔNG rỗng mà đếm/tổng về 0 khi vai không đọc được bảng gốc.
const fund = (i) => asRole(i, `select 'F:'||evaluated_count||':'||paid_total from public.v_kpi_fund_summary where period_id='${ID}'`).match(/F:(\d+):([\d.]+)/)?.slice(1).map(Number);
const unified = (i) => asRole(i, `select 'U:'||count(*) from public.v_kpi_unified_view where period_id='${ID}' and score_id is not null`).match(/U:(\d+)/)?.[1] * 1;
const clean = () => {
  let q = 'set session_replication_role = replica;';
  for (const t of Object.keys(T)) q += `delete from public.${t} where ${KEY[t] ?? 'id'}='${ID}';`;
  q += `delete from public.hnm_kpi_periods where period_id='${ID}';`;
  q += `delete from public.user_roles where id::text like '5a5a5a5a-0000-4000-8000-0000000001%';`;
  sql(q);
};
try {
  clean();
  sql(`set session_replication_role = replica;` + ROLES.map((r, i) => `insert into public.user_roles(id, role) values('${uid(i)}','${r}');`).join('') + PERIOD + ';' + Object.values(T).join(';'));
  const undo = run(readFileSync(`docs/drafts-migration-hermes/${N}.undo.sql`, 'utf8')); assert.ok(!/ERROR/.test(undo), undo);
  for (const t of Object.keys(T)) assert.ok(seen('BEP', 5, t), `${t} phải đọc được bởi BEP trước vá`);
  ok('(ĐỎ trước vá) vai BEP đọc được cả 7 bảng tiền');
  const w = run(`begin; set local role authenticated; select set_config('request.jwt.claim.sub','${uid(5)}',true), set_config('request.jwt.claim.role','authenticated',true); insert into public.hnm_hospital_invoices(billing_period,invoice_date,invoice_number,total_amount) values('ZZ','2026-12-01','ZZ-W',1); rollback;`);
  assert.ok(!/ERROR/.test(w), w); ok('(ĐỎ trước vá) vai BEP ghi được hóa đơn bệnh viện');
  const ap = run(readFileSync(`docs/drafts-migration-hermes/${N}.sql`, 'utf8')); assert.ok(!/ERROR/.test(ap), ap);
  for (const [t, who] of Object.entries(WANT)) for (const [i, r] of ROLES.entries())
    assert.equal(seen(r, i, t), who.includes(r), `${t}: vai ${r} ${who.includes(r) ? 'phải thấy' : 'không được thấy'}`);
  ok('sau vá: đúng ma trận vai x 7 bảng (' + ROLES.length * 7 + ' phép thử)');
  for (const [i, r] of ROLES.entries()) {
    const [ev, paid] = fund(i); assert.equal(ev > 0, WANT.hnm_kpi_employee_scores.includes(r), `v_kpi_fund_summary evaluated_count: vai ${r}`);
    assert.equal(paid > 0, FIN.includes(r), `v_kpi_fund_summary paid_total: vai ${r}`);
    assert.equal(unified(i) > 0, WANT.hnm_kpi_employee_scores.includes(r), `v_kpi_unified_view điểm từng người: vai ${r}`);
  }
  ok('sau vá: 2 view KPI (security_invoker) khớp ma trận, vai ngoài ma trận thấy kỳ nhưng đếm/tổng = 0 (' + ROLES.length * 3 + ' phép thử)');
  const w2 = run(`begin; set local role authenticated; select set_config('request.jwt.claim.sub','${uid(5)}',true), set_config('request.jwt.claim.role','authenticated',true); insert into public.hnm_hospital_invoices(billing_period,invoice_date,invoice_number,total_amount) values('ZZ','2026-12-01','ZZ-W',1); rollback;`);
  assert.ok(/row-level security|ERROR/.test(w2), w2); ok('sau vá: vai BEP không còn ghi được hóa đơn bệnh viện');
  const w3 = run(`begin; set local role authenticated; select set_config('request.jwt.claim.sub','${uid(2)}',true), set_config('request.jwt.claim.role','authenticated',true); insert into public.hnm_hospital_invoices(billing_period,invoice_date,invoice_number,total_amount) values('ZZ','2026-12-01','ZZ-W',1); rollback;`);
  assert.ok(!/ERROR/.test(w3), w3); ok('sau vá: vai FINANCE vẫn ghi được hóa đơn (không hồi quy)');
  const ap2 = run(readFileSync(`docs/drafts-migration-hermes/${N}.sql`, 'utf8')); assert.ok(!/ERROR/.test(ap2), ap2); ok('áp bản nháp lần 2 không lỗi');
  const un2 = run(readFileSync(`docs/drafts-migration-hermes/${N}.undo.sql`, 'utf8')); assert.ok(!/ERROR/.test(un2), un2);
  assert.ok(seen('BEP', 5, 'hnm_contracts')); ok('undo trả lại như cũ');
  console.log('\nTẤT CẢ ĐẠT');
} catch (e) { console.error('LỖI', e.message); process.exitCode = 1; }
finally { try { run(readFileSync(`docs/drafts-migration-hermes/${N}.undo.sql`, 'utf8')); } catch {} clean(); }
