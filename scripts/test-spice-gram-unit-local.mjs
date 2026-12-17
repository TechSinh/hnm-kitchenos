// CHỈ LOCAL (container supabase_db_hnm-kitchenos). T-0187: migration 20261217100000 đổi tồn kho gia vị Kg -> g.
// (1) trước khi đổi: gia vị 0,3 g tính Kg bị mẻ bệnh lý từ chối (lỗi gốc); (2) lô tồn của gia vị Kg thì migration từ chối, không đổi gì;
// (3) đổi đúng nhóm gia vị Kg, chai/lít và nhóm khác giữ nguyên; chạy lặp không nhân 1000 lần nữa;
// (4) sau khi đổi: mẻ cần 0,3 g xuất được, tồn 100 g -> 99,7 g, gọi lại cùng khoá không trừ thêm.
// Tự nạp/dọn dữ liệu ZZ. Chạy: node scripts/test-spice-gram-unit-local.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const CHEF = 'dfb0d91c-e606-4fa8-bf2e-246e11efda8a';
const D = '30000000-0000-4000-8000-0000000000ba', HD = '30000000-0000-4000-8000-0000000000bb', BV = '70000000-0000-4000-8000-0000000000bd';
const OR = '50000000-0000-4000-8000-0000000000b1', KEY = '20000000-0000-4000-8000-0000000000b1';
const SP = 'ZZSP1', CHAI = 'ZZSP2', RAU = 'ZZSP3', SPG = 'ZZSP4';
const CAT = 'Gia vị & Phụ gia';
const MIG = readFileSync(new URL('../supabase/migrations/20261217100000_spice_stock_unit_gram.sql', import.meta.url), 'utf8');
const JWT = `select set_config('request.jwt.claims','{"sub":"${CHEF}","role":"authenticated"}',false); set role authenticated;`;
const run = (q) => execFileSync('docker', ['exec', '-i', 'supabase_db_hnm-kitchenos', 'psql', '-U', 'postgres', '-At', '-q', '-v', 'ON_ERROR_STOP=1'],
  { input: q, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
const tryRun = (q) => { try { return { out: run(q) }; } catch (e) { return { err: String(e.stderr || e.message) }; } };
const val = (q) => run(q).split('\n').pop();
const ok = (m) => console.log('ĐẠT  ' + m);
const row = (id) => val(`select unit||'|'||stock_quantity||'|'||min_stock_level||'|'||standard_price from public.hnm_ingredients where ingredient_id='${id}'`);
let PB;
const clean = () => run(`
  set session_replication_role = replica;
  create temp table zz_pb as select production_batch_id as id from public.hnm_therapeutic_orders where id='${OR}' and production_batch_id is not null;
  delete from public.therapeutic_bom_exports where batch_id in (select id from zz_pb);
  delete from public.therapeutic_status_requests where idempotency_key='${KEY}';
  delete from public.hnm_stock_issue_items where issue_id in (select id from public.hnm_stock_issues where idempotency_key='${KEY}');
  delete from public.hnm_stock_issues where idempotency_key='${KEY}';
  delete from public.hnm_therapeutic_orders where id='${OR}';
  delete from public.production_batches where batch_id in (select id from zz_pb);
  delete from public.hnm_dish_bom where bom_version_id='${BV}';
  delete from public.hnm_bom_versions where id='${BV}';
  delete from public.hnm_inventory_batches where ingredient_id like 'ZZSP%';
  delete from public.hnm_ingredients where ingredient_id like 'ZZSP%';
  delete from public.dishes where id='${D}';
  delete from public.hnm_dishes where id='${HD}';`);
const prepare = () => `${JWT} select public.fn_prepare_therapeutic_orders_bom_fefo('${PB}','{${OR}}'::uuid[],'${KEY}');`;
try {
  clean();
  run(`
  set hnm.therapeutic_delivery_rpc = 'on';
  insert into public.hnm_dishes(id,dish_name,category,status) values('${HD}','ZZ Chao gia vi','Bệnh lý','ACTIVE');
  insert into public.dishes(id,dish_id,name,dish_name,status) values('${D}','${HD}','ZZ Chao gia vi','ZZ Chao gia vi','ACTIVE');
  insert into public.hnm_ingredients(ingredient_id,item_name,unit,category_large,stock_quantity,min_stock_level,standard_price) values
    ('${SP}','ZZ Muoi','Kg','${CAT}',0,2,45000),('${CHAI}','ZZ Nuoc mam','Chai','${CAT}',0,3,30000),
    ('${RAU}','ZZ Rau','Kg','Rau củ quả tươi',0,2,12000),('${SPG}','ZZ Tieu','g','${CAT}',0,500,40);
  insert into public.hnm_therapeutic_orders(id,order_date,meal_session,diet_code,status) values('${OR}',current_date,'Trua','ZZChao','Pending');
  update public.production_batches set therapeutic_recipe_id='${D}' where batch_id in (select production_batch_id from public.hnm_therapeutic_orders where id='${OR}');`);
  PB = val(`select production_batch_id from public.hnm_therapeutic_orders where id='${OR}'`);
  run(`insert into public.hnm_bom_versions(id,dish_id,version,status,created_by,approved_by,approved_at) values('${BV}','${HD}',1,'APPROVED',null,null,now());
       insert into public.hnm_dish_bom(bom_version_id,ingredient_id,quantity_per_serving,unit) values('${BV}','${SP}',0.3,'g');`);

  // (1) lỗi gốc: gia vị 0,3 g tính Kg -> 0,0003 Kg làm tròn về 0
  const before = tryRun(prepare());
  assert.ok(before.err && /phải lớn hơn 0/.test(before.err), 'trước khi đổi phải bị từ chối: ' + JSON.stringify(before));
  ok('trước khi đổi: gia vị 0,3 g tính Kg bị từ chối ("sau làm tròn phải lớn hơn 0")');

  // (2) có lô tồn của gia vị Kg thì từ chối, không đổi gì
  run(`insert into public.hnm_inventory_batches(ingredient_id,batch_code,warehouse,qty,unit_cost,expiry_date) values('${SP}','ZZ-SP-L0','Kho khô',1,1000,current_date+30)`);
  const blocked = tryRun(MIG);
  assert.ok(blocked.err && /lô tồn/.test(blocked.err), 'phải từ chối khi còn lô: ' + JSON.stringify(blocked));
  assert.equal(row(SP), 'Kg|0.00|2|45000.00'); assert.equal(row(RAU), 'Kg|0.00|2|12000.00');
  run(`delete from public.hnm_inventory_batches where ingredient_id='${SP}'`);
  ok('còn lô tồn của gia vị Kg: migration từ chối và không đổi dòng nào');

  // (3) đổi đúng nhóm
  run(MIG);
  assert.equal(row(SP), 'g|0.00|2000|45.00'); ok('muối: Kg -> g, tồn tối thiểu 2 Kg -> 2000 g, giá 45000 đ/Kg -> 45 đ/g');
  assert.equal(row(CHAI), 'Chai|0.00|3|30000.00'); assert.equal(row(RAU), 'Kg|0.00|2|12000.00'); assert.equal(row(SPG), 'g|0.00|500|40.00');
  ok('chai, rau củ (nhóm khác) và gia vị đã tính g: giữ nguyên');
  run(MIG); run(MIG);
  assert.equal(row(SP), 'g|0.00|2000|45.00'); assert.equal(row(SPG), 'g|0.00|500|40.00');
  ok('chạy lại 2 lần: không nhân 1000 thêm');

  // (4) mẻ cần 0,3 g xuất được
  run(`insert into public.hnm_inventory_batches(ingredient_id,batch_code,warehouse,qty,unit_cost,expiry_date) values('${SP}','ZZ-SP-L1','Kho khô',100,1,current_date+30);
       update public.hnm_ingredients set stock_quantity=100 where ingredient_id='${SP}';`);
  const after = tryRun(prepare());
  assert.ok(!after.err, 'sau khi đổi phải xuất được: ' + JSON.stringify(after));
  assert.equal(val(`select stock_quantity from public.hnm_ingredients where ingredient_id='${SP}'`), '99.70');
  assert.equal(val(`select sum(qty) from public.hnm_inventory_batches where ingredient_id='${SP}'`), '99.70');
  ok('sau khi đổi: mẻ 0,3 g xuất được, tồn 100 g -> 99,70 g');
  const again = tryRun(prepare());
  assert.ok(!again.err, JSON.stringify(again));
  assert.equal(val(`select stock_quantity from public.hnm_ingredients where ingredient_id='${SP}'`), '99.70');
  assert.equal(val(`select count(*) from public.hnm_stock_issues where idempotency_key='${KEY}'`), '1');
  ok('gọi lại cùng khoá: không thêm phiếu, không trừ thêm');
  console.log('XONG - TẤT CẢ ĐẠT');
} finally { clean(); }
