// CHỈ LOCAL (container supabase_db_hnm-kitchenos). Thử gọi trùng và gọi đồng thời cho
// fn_issue_ingredient_batch và fn_cancel_stock_issue. Tự nạp dữ liệu thử ZZ_IDEM và dọn sau khi xong.
// Chạy: node scripts/test-stock-rpc-idempotency-local.mjs
import { spawn, execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const ADMIN = '76491f1a-28fa-4cb2-abfa-852d6991704d'; // admin@local.test
const KEY = 'aaaaaaaa-0000-4000-8000-000000000001';
const WH = 'ZZ_IDEM_WH';
const JWT = `select set_config('request.jwt.claims','{"sub":"${ADMIN}","role":"authenticated"}',false); set role authenticated;`;
const PSQL = ['exec', '-i', 'supabase_db_hnm-kitchenos', 'psql', '-U', 'postgres', '-At', '-q', '-v', 'ON_ERROR_STOP=0'];
const sql = (q) => execFileSync('docker', PSQL, { input: q, encoding: 'utf8', stdio: ['pipe', 'pipe', 'inherit'] }).trim();
const sqlAsync = (q) => new Promise((res) => {
  const p = spawn('docker', PSQL); let out = '';
  p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
  p.on('close', () => res(out.trim())); p.stdin.end(q);
});
const issue = (key) => `${JWT} select public.fn_issue_ingredient_batch('${key}','ZZPX-'||right('${key}',2),'2026-12-16','PRODUCTION','t','${WH}','[{"ingredient_id":"ZZ_IDEM","quantity":10}]'::jsonb);`;
const stock = () => Number(sql(`select qty from public.hnm_inventory_batches where warehouse='${WH}'`));
const issues = () => Number(sql(`select count(*) from public.hnm_stock_issues where idempotency_key='${KEY}'`));
const clean = () => sql(`delete from public.hnm_stock_issue_items where issue_id in (select id from public.hnm_stock_issues where warehouse='${WH}');
  delete from public.hnm_stock_issues where warehouse='${WH}'; delete from public.hnm_inventory_batches where warehouse='${WH}'; delete from public.hnm_ingredients where ingredient_id='ZZ_IDEM';`);
const seed = () => sql(`insert into public.hnm_ingredients(ingredient_id,item_name,unit,stock_quantity,standard_price) values('ZZ_IDEM','ZZ thử','kg',100,1000);
  insert into public.hnm_inventory_batches(ingredient_id,batch_code,warehouse,qty,unit_cost,expiry_date) values('ZZ_IDEM','ZZ-L1','${WH}',100,1000,'2027-12-31');`);
const ingStock = () => Number(sql(`select stock_quantity from public.hnm_ingredients where ingredient_id='ZZ_IDEM'`));
const ok = (n) => console.log('ĐẠT  ' + n);
try {
  clean(); seed();
  assert.equal(stock(), 100);
  // 1) gọi trùng tuần tự
  sql(issue(KEY)); const o2 = sql(issue(KEY));
  assert.match(o2, /idempotent/); assert.equal(issues(), 1); assert.equal(stock(), 90); assert.equal(ingStock(), 90);
  ok('xuất kho gọi trùng cùng khoá: 1 phiếu, trừ 10 một lần');
  // 2) gọi đồng thời cùng khoá mới
  const K2 = KEY.replace(/1$/, '2');
  const r = await Promise.all([sqlAsync(issue(K2)), sqlAsync(issue(K2)), sqlAsync(issue(K2))]);
  const n2 = Number(sql(`select count(*) from public.hnm_stock_issues where idempotency_key='${K2}'`));
  assert.equal(n2, 1, 'đồng thời tạo ' + n2 + ' phiếu: ' + JSON.stringify(r));
  assert.equal(stock(), 80); assert.equal(ingStock(), 80);
  ok(`xuất kho 3 request đồng thời cùng khoá: 1 phiếu, tồn đúng 80 (kết quả: ${r.map(x => /success/.test(x) ? 'OK' : 'LỖI-có-kiểm-soát').join(',')})`);
  // 3) hủy trùng và đồng thời
  const id = sql(`select id from public.hnm_stock_issues where idempotency_key='${KEY}'`);
  const c = (i) => `${JWT} select public.fn_cancel_stock_issue('${i}','thử');`;
  await Promise.all([sqlAsync(c(id)), sqlAsync(c(id)), sqlAsync(c(id))]); sql(c(id));
  assert.equal(stock(), 90); assert.equal(ingStock(), 90);
  ok('hủy phiếu 4 lần (3 đồng thời + 1 tuần tự): hoàn kho đúng một lần (80 → 90)');
  console.log('TẤT CẢ ĐẠT');
} finally { clean(); }
