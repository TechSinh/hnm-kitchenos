// CHỈ LOCAL (container supabase_db_hnm-kitchenos). T-0175: mẻ bệnh lý xuất kho trên hệ hnm_* với mã nguyên liệu dạng CHUỖI (như BB006),
// BOM nhập Excel lưu gram, tồn tính Kg, người gọi là CHEF. Tồn 10 Kg, mỗi mẻ cần 8000 g = 8 Kg: 2 mẻ đồng thời -> đúng 1 thành.
// Gọi lại cùng khoá không trừ thêm. Tự nạp/dọn dữ liệu ZZ. Chạy: node scripts/test-therapeutic-hnm-export-local.mjs
import { spawn, execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const ADMIN = 'dfb0d91c-e606-4fa8-bf2e-246e11efda8a'; // chef@local.test (vai CHEF, không có trong cổng fn_issue_ingredient_batch)
const D = '30000000-0000-4000-8000-0000000000aa', HD = '30000000-0000-4000-8000-0000000000ab', BV = '70000000-0000-4000-8000-0000000000ad', ING = 'ZZBB006', ING2 = 'ZZBB007';
let PB = []; // mẻ lâm sàng do trigger tự tạo khi chèn y lệnh; lấy sau khi nạp
const OR = ['50000000-0000-4000-8000-0000000000a1', '50000000-0000-4000-8000-0000000000a2'];
const K = ['20000000-0000-4000-8000-0000000000a1', '20000000-0000-4000-8000-0000000000a2'];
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
const fn = (i) => `${JWT} select public.fn_prepare_therapeutic_orders_bom_fefo('${PB[i]}','{${OR[i]}}'::uuid[],'${K[i]}');`;
const stock = () => n(`select stock_quantity from public.hnm_ingredients where ingredient_id='${ING}'`);
const stock2 = () => n(`select stock_quantity from public.hnm_ingredients where ingredient_id='${ING2}'`);
const hdrWh = () => sql(`select warehouse from public.hnm_stock_issues where idempotency_key in ('${K[0]}','${K[1]}')`);
const lot = () => n(`select coalesce(sum(qty),0) from public.hnm_inventory_batches where ingredient_id='${ING}'`);
const exportsCount = () => n(`select count(*) from public.therapeutic_bom_exports where batch_id in ('${PB[0]}','${PB[1]}')`);
const issuesCount = () => n(`select count(*) from public.hnm_stock_issues where idempotency_key in ('${K[0]}','${K[1]}')`);
const clean = () => sql(`
  set session_replication_role = replica;
  create temp table zz_pb as select production_batch_id as id from public.hnm_therapeutic_orders where id in ('${OR[0]}','${OR[1]}') and production_batch_id is not null;
  delete from public.therapeutic_bom_exports where batch_id in (select id from zz_pb);
  delete from public.therapeutic_status_requests where idempotency_key in ('${K[0]}','${K[1]}');
  delete from public.hnm_stock_issue_items where issue_id in (select id from public.hnm_stock_issues where idempotency_key in ('${K[0]}','${K[1]}'));
  delete from public.hnm_stock_issues where idempotency_key in ('${K[0]}','${K[1]}');
  delete from public.hnm_therapeutic_orders where id in ('${OR[0]}','${OR[1]}');
  delete from public.production_batches where batch_id in (select id from zz_pb);
  delete from public.hnm_dish_bom where bom_version_id='${BV}';
  delete from public.hnm_bom_versions where id='${BV}';
  delete from public.hnm_inventory_batches where ingredient_id in ('${ING}','${ING2}');
  delete from public.hnm_ingredients where ingredient_id in ('${ING}','${ING2}');
  delete from public.dishes where id='${D}';
  delete from public.hnm_dishes where id='${HD}';`);
const seed = () => {
  sql(`
  set hnm.therapeutic_delivery_rpc = 'on';
  insert into public.hnm_dishes(id,dish_name,category,status) values('${HD}','ZZ Chao','Bệnh lý','ACTIVE');
  insert into public.dishes(id,dish_id,name,dish_name,status) values('${D}','${HD}','ZZ Chao','ZZ Chao','ACTIVE');
  insert into public.hnm_ingredients(ingredient_id,item_name,unit,stock_quantity,standard_price) values('${ING}','ZZ Gao','Kg',10,1000),('${ING2}','ZZ Thit','kg',5,2000);
  insert into public.hnm_inventory_batches(ingredient_id,batch_code,warehouse,qty,unit_cost,expiry_date) values('${ING}','ZZ-L1','Kho khô',10,1000,current_date+30),('${ING2}','ZZ-L2','Kho mát',5,2000,current_date+10);
  insert into public.hnm_therapeutic_orders(id,order_date,meal_session,diet_code,status) values
    ('${OR[0]}',current_date,'Trua','ZZChao','Pending'),('${OR[1]}',current_date,'Chieu','ZZChao','Pending');
  update public.production_batches set therapeutic_recipe_id='${D}' where batch_id in (select production_batch_id from public.hnm_therapeutic_orders where id in ('${OR[0]}','${OR[1]}'));`);
  PB = sql(`select production_batch_id from public.hnm_therapeutic_orders where id in ('${OR[0]}','${OR[1]}') order by id`).split('\n');
  assert.equal(new Set(PB).size, 2, 'cần 2 mẻ khác nhau: ' + PB);
  sql(`
  insert into public.hnm_bom_versions(id,dish_id,version,status,created_by,approved_by,approved_at) values('${BV}','${HD}',1,'APPROVED',null,null,now());
  insert into public.hnm_dish_bom(bom_version_id,ingredient_id,quantity_per_serving,unit) values('${BV}','${ING}',8000,'g'),('${BV}','${ING2}',4000,'g');`);
};
try {
  clean(); seed();
  assert.equal(stock(), 10);
  const r = await Promise.all([sqlAsync(fn(0)), sqlAsync(fn(1))]);
  const fails = r.filter((x) => /ERROR/.test(x));
  assert.equal(exportsCount(), 1, JSON.stringify(r)); assert.equal(issuesCount(), 1);
  assert.equal(fails.length, 1, JSON.stringify(r));
  assert.equal(stock(), 2); assert.equal(lot(), 2); assert.equal(stock2(), 1);
  assert.match(hdrWh(), /Kho khô, Kho mát/);
  assert.equal(n(`select count(*) from public.hnm_therapeutic_orders where id in ('${OR[0]}','${OR[1]}') and status='Processing'`), 1);
  ok('2 mẻ đồng thời, tồn chỉ đủ 1: đúng 1 phiếu xuất, 1 mẻ bị từ chối (' + fails[0].split('\n').find((l) => /ERROR/.test(l)).slice(0, 80) + '), tồn 10 -> 2 Kg và 5 -> 1 Kg, mỗi nguyên liệu ở kho riêng (Kho khô, Kho mát), mẻ bị từ chối không trừ gì');
  const winner = r[0].includes('ERROR') ? 1 : 0;
  const again = await Promise.all([sqlAsync(fn(winner)), sqlAsync(fn(winner))]);
  assert.equal(exportsCount(), 1, JSON.stringify(again)); assert.equal(stock(), 2); assert.equal(lot(), 2);
  ok('gọi lại cùng khoá (2 đồng thời): không thêm phiếu, không trừ thêm (' + again.map((x) => x.split('\n').filter((l) => /ERROR/.test(l))[0] ?? 'ok').join(' | ').slice(0, 120) + ')');
  console.log('XONG - TẤT CẢ ĐẠT');
} finally { clean(); }
