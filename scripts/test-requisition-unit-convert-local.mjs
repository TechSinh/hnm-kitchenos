// CHỈ LOCAL (container supabase_db_hnm-kitchenos). T-0189: migration 20261217110000, phiếu yêu cầu bếp -> kho quy đổi kg <-> g.
// Kho tính g (sau T-0187), bếp gọi "2 kg": phải giữ/trừ 2000 g, gọi lại không giữ thêm, 2 phiếu đồng thời không vượt tồn,
// đơn vị lệch kiểu khác giữ nguyên như trước. Tự nạp/dọn dữ liệu ZZ. Chạy: node scripts/test-requisition-unit-convert-local.mjs
import { spawn, execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const ADMIN = '76491f1a-28fa-4cb2-abfa-852d6991704d'; // admin@local.test
const ING = 'ZZRQ1';
const R = ['60000000-0000-4000-8000-0000000000c1', '60000000-0000-4000-8000-0000000000c2', '60000000-0000-4000-8000-0000000000c3'];
const KEY = '20000000-0000-4000-8000-0000000000c1';
const JWT = `select set_config('request.jwt.claims','{"sub":"${ADMIN}","role":"authenticated"}',false); set role authenticated;`;
const PSQL = ['exec', '-i', 'supabase_db_hnm-kitchenos', 'psql', '-U', 'postgres', '-At', '-q', '-v', 'ON_ERROR_STOP=0'];
const sql = (q) => execFileSync('docker', PSQL, { input: q, encoding: 'utf8', stdio: ['pipe', 'pipe', 'inherit'] }).trim();
const sqlAsync = (q) => new Promise((res) => {
  const p = spawn('docker', PSQL); let out = '';
  p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
  p.on('close', () => res(out.trim())); p.stdin.end(q);
});
const n = (q) => Number(sql(q));
const ok = (m) => console.log('ĐẠT  ' + m);
const alloc = (i, unit, qty, extra = '') => `${JWT} select public.fn_allocate_requisitions('${R[i]}', '[{"ingredient_id":"${ING}","material_code":"${ING}","unit":"${unit}","requested_qty":${qty},"from_stock_qty":${qty},"order_more_qty":0${extra}}]'::jsonb);`;
const reserved = () => n(`select reserved_qty from public.hnm_ingredients where ingredient_id='${ING}'`);
const stock = () => n(`select stock_quantity from public.hnm_ingredients where ingredient_id='${ING}'`);
const saved = (i) => sql(`select (allocated_items->0->>'from_stock_qty')||'|'||(allocated_items->0->>'unit') from public.hnm_ingredient_requisitions where id='${R[i]}'`);
const clean = () => sql(`
  set session_replication_role = replica;
  delete from public.hnm_stock_issue_items where issue_id in (select id from public.hnm_stock_issues where requisition_id in ('${R.join("','")}'));
  delete from public.hnm_stock_issues where requisition_id in ('${R.join("','")}');
  delete from public.hnm_ingredient_requisitions where id in ('${R.join("','")}');
  delete from public.hnm_inventory_batches where ingredient_id='${ING}';
  delete from public.hnm_ingredients where ingredient_id='${ING}';`);
const seed = () => sql(`
  insert into public.hnm_ingredients(ingredient_id,item_name,unit,category_large,stock_quantity,reserved_qty,standard_price)
    values('${ING}','ZZ Muoi hat','g','Gia vị & Phụ gia',5000,0,5);
  insert into public.hnm_inventory_batches(ingredient_id,batch_code,warehouse,qty,unit_cost,expiry_date) values('${ING}','ZZ-RQ-L1','Kho khô',5000,5,current_date+60);
  insert into public.hnm_ingredient_requisitions(id,usage_date,dept_code,dept_name,requester_name,items,total_items_count) values
    ${R.map((id) => `('${id}',current_date,'ZZ','ZZ tổ','ZZ','[{"material_code":"${ING}","unit":"kg","requested_qty":2}]'::jsonb,1)`).join(',')};`);
try {
  clean(); seed();
  assert.equal(reserved(), 0);

  const r1 = sql(alloc(0, 'kg', 2));
  assert.ok(!/ERROR/.test(r1), r1);
  assert.equal(reserved(), 2000); assert.equal(saved(0), '2000.000|g');
  ok('"Muối hạt 2 kg" với kho tính g: giữ chỗ 2000 g, phiếu lưu 2000 g');

  sql(alloc(0, 'kg', 2));
  assert.equal(reserved(), 2000);
  ok('gọi lại cùng nội dung: vẫn giữ 2000 g, không nhân đôi');

  sql(alloc(0, 'g', 2000));
  assert.equal(reserved(), 2000); assert.equal(saved(0), '2000|g');
  ok('gửi sẵn bằng g (2000 g): không nhân 1000 lần nữa');

  sql(alloc(0, 'cái', 1));
  assert.equal(reserved(), 1); assert.equal(saved(0), '1|cái');
  ok('đơn vị lệch kiểu khác (cái): giữ nguyên như trước, không quy đổi');

  sql(alloc(0, 'kg', 2));
  const issue = sql(`${JWT} select public.fn_create_issues_from_allocation('${R[0]}','Kho khô',current_date,'${KEY}');`);
  assert.ok(!/ERROR/.test(issue), issue);
  assert.equal(stock(), 3000); assert.equal(reserved(), 0);
  assert.equal(n(`select sum(qty) from public.hnm_inventory_batches where ingredient_id='${ING}'`), 3000);
  assert.equal(n(`select i.total_amount from public.hnm_stock_issues i where i.requisition_id='${R[0]}'`), 10000);
  ok('xuất kho theo phiếu: tồn 5000 -> 3000 g, giữ chỗ về 0, thành tiền 2000 g x 5 đ/g = 10.000 đ');
  const again = sql(`${JWT} select public.fn_create_issues_from_allocation('${R[0]}','Kho khô',current_date,'${KEY}');`);
  assert.equal(stock(), 3000, again);
  ok('gọi xuất lại: không trừ thêm');

  // 2 phiếu đồng thời, mỗi phiếu 2 kg = 2000 g, khả dụng 3000 g: chỉ 1 phiếu được giữ
  const res = await Promise.all([sqlAsync(alloc(1, 'kg', 2)), sqlAsync(alloc(2, 'kg', 2))]);
  const fails = res.filter((x) => /ERROR/.test(x));
  assert.equal(fails.length, 1, JSON.stringify(res)); assert.equal(reserved(), 2000);
  ok('2 phiếu đồng thời (mỗi phiếu 2 kg, khả dụng 3000 g): 1 phiếu được giữ, 1 bị từ chối, giữ chỗ = 2000 g');
  console.log('XONG - TẤT CẢ ĐẠT');
} finally { clean(); }
