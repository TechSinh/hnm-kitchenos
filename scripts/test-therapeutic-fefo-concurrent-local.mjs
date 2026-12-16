// CHỈ LOCAL (container supabase_db_hnm-kitchenos). Hai mẻ lâm sàng cùng món, tồn đủ cho 1 mẻ (10 kg, mỗi mẻ cần 8 kg):
// gọi đồng thời fn_prepare_therapeutic_orders_bom_fefo phải thành đúng 1, mẻ kia bị từ chối, tồn không âm.
// Tên kho lấy đúng literal trong thân hàm (trong DB literal này đang bị lỗi mã hoá, receive và FEFO dùng cùng một chuỗi).
// Gọi trùng cùng khoá phải không trừ thêm. Tự nạp/dọn dữ liệu ZZ. Chạy: node scripts/test-therapeutic-fefo-concurrent-local.mjs
import { spawn, execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const ADMIN = '76491f1a-28fa-4cb2-abfa-852d6991704d'; // admin@local.test
const D = '30000000-0000-4000-8000-0000000000aa', ING = '10000000-0000-4000-8000-0000000000aa';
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
const stock = () => n(`select stock_quantity from public.ingredients where ingredient_id='${ING}'`);
const lot = () => n(`select coalesce(sum(qty),0) from public.inventory_batches where ingredient_id='${ING}'`);
const exportsCount = () => n(`select count(*) from public.therapeutic_bom_exports where batch_id in ('${PB[0]}','${PB[1]}')`);
const clean = () => sql(`
  set session_replication_role = replica;
  create temp table zz_pb as select production_batch_id as id from public.hnm_therapeutic_orders where id in ('${OR[0]}','${OR[1]}') and production_batch_id is not null;
  create temp table zz_exp as select export_id from public.therapeutic_bom_exports where batch_id in (select id from zz_pb);
  delete from public.therapeutic_bom_exports where batch_id in (select id from zz_pb);
  delete from public.therapeutic_status_requests where idempotency_key in ('${K[0]}','${K[1]}');
  delete from public.fefo_export_allocations where export_id in (select export_id from zz_exp);
  delete from public.fefo_export_requests where idempotency_key in ('${K[0]}','${K[1]}');
  delete from public.stock_exports where id in (select export_id from zz_exp);
  delete from public.hnm_therapeutic_orders where id in ('${OR[0]}','${OR[1]}');
  delete from public.production_batches where batch_id in (select id from zz_pb);
  delete from public.dish_bom_items where bom_version_id in (select id from public.dish_bom_versions where dish_id='${D}');
  delete from public.dish_bom_versions where dish_id='${D}';
  delete from public.inventory_batches where ingredient_id='${ING}';
  delete from public.ingredients where ingredient_id='${ING}';
  delete from public.dishes where id='${D}';`);
const seed = () => {
  sql(`
  set hnm.therapeutic_delivery_rpc = 'on';
  insert into public.dishes(id,dish_id,name,dish_name,status) values('${D}','${D}','ZZ Chao','ZZ Chao','ACTIVE');
  insert into public.ingredients(ingredient_id,item_name,unit,stock_quantity) values('${ING}','ZZ Gao','kg',10);
  insert into public.inventory_batches(ingredient_id,batch_code,warehouse,qty,unit_cost,expiry_date) select '${ING}','ZZ-L1',(select substring(pg_get_functiondef(p.oid) from 'array\\[''B1'', ''([^'']*)''\\]') from pg_proc p where proname='fn_update_therapeutic_order_status' and pronargs=4),10,1000,current_date+30;
  insert into public.hnm_therapeutic_orders(id,order_date,meal_session,diet_code,status) values
    ('${OR[0]}',current_date,'Trua','ZZChao','Pending'),('${OR[1]}',current_date,'Chieu','ZZChao','Pending');
  update public.production_batches set therapeutic_recipe_id='${D}' where batch_id in (select production_batch_id from public.hnm_therapeutic_orders where id in ('${OR[0]}','${OR[1]}'));`);
  PB = sql(`select production_batch_id from public.hnm_therapeutic_orders where id in ('${OR[0]}','${OR[1]}') order by id`).split('\n');
  assert.equal(new Set(PB).size, 2, 'cần 2 mẻ khác nhau: ' + PB);
  sql(`
  insert into public.dish_bom_versions(id,dish_id,version,status,created_by,approved_by,approved_at,create_key,create_payload,approval_key)
    values('70000000-0000-4000-8000-0000000000aa','${D}',1,'DRAFT','${ADMIN}',null,null,'70000000-0000-4000-8000-0000000000ab','[]',null);
  update public.dish_bom_versions set status='APPROVED',approved_by='${ADMIN}',approved_at=now(),approval_key='70000000-0000-4000-8000-0000000000ac' where id='70000000-0000-4000-8000-0000000000aa';
  insert into public.dish_bom_items values('70000000-0000-4000-8000-0000000000aa','${ING}',8,'kg',0);`);
};
try {
  clean(); seed();
  assert.equal(stock(), 10);
  const r = await Promise.all([sqlAsync(fn(0)), sqlAsync(fn(1))]);
  const fails = r.filter((x) => /ERROR/.test(x));
  assert.equal(exportsCount(), 1, JSON.stringify(r));
  assert.equal(fails.length, 1, JSON.stringify(r));
  assert.equal(stock(), 2); assert.equal(lot(), 2);
  assert.equal(n(`select count(*) from public.hnm_therapeutic_orders where id in ('${OR[0]}','${OR[1]}') and status='Processing'`), 1);
  ok('2 mẻ đồng thời, tồn chỉ đủ 1: đúng 1 phiếu xuất, 1 mẻ bị từ chối (' + fails[0].split('\n').find((l) => /ERROR/.test(l)).slice(0, 80) + '), tồn 10 -> 2');
  const winner = r[0].includes('ERROR') ? 1 : 0;
  const again = await Promise.all([sqlAsync(fn(winner)), sqlAsync(fn(winner))]);
  assert.equal(exportsCount(), 1, JSON.stringify(again)); assert.equal(stock(), 2); assert.equal(lot(), 2);
  ok('gọi lại cùng khoá (2 đồng thời): không thêm phiếu, không trừ thêm (' + again.map((x) => x.split('\n').filter((l) => /ERROR/.test(l))[0] ?? 'ok').join(' | ').slice(0, 120) + ')');
  console.log('XONG - TẤT CẢ ĐẠT');
} finally { clean(); }
