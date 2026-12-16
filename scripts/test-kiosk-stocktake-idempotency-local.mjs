// CHỈ LOCAL (container supabase_db_hnm-kitchenos). Thử gọi trùng và đồng thời cho 3 hàm kiosk,
// fn_create_issues_from_allocation và kiểm kê (duyệt). Tự nạp dữ liệu ZZ_K và dọn sau khi xong.
// Chạy: node scripts/test-kiosk-stocktake-idempotency-local.mjs
import { spawn, execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const ADMIN = '76491f1a-28fa-4cb2-abfa-852d6991704d'; // admin@local.test
const WH = 'ZZ_K_WH', ING = 'ZZ_K', TOKEN = 'zz-k-token', KIOSK = 'ZZ_K_KHO', WARD = 'ZZ_K_GN';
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
const hasErr = (s) => /ERROR/.test(s);
const clean = () => sql(`
  delete from public.hnm_station_audit_logs where station_code in ('${KIOSK}','${WARD}');
  delete from public.hnm_station_sessions where station_code in ('${KIOSK}','${WARD}');
  delete from public.hnm_mobile_stations where station_code in ('${KIOSK}','${WARD}');
  delete from public.hnm_handover_slips where department_name='ZZ_K_KHOA';
  delete from public.hnm_stocktake_lines where session_id in (select id from public.hnm_stocktake_sessions where warehouse='${WH}');
  delete from public.hnm_stocktake_sessions where warehouse='${WH}';
  delete from public.hnm_stock_issue_items where ingredient_id='${ING}';
  delete from public.hnm_stock_issues where warehouse='${WH}';
  delete from public.hnm_ingredient_requisitions where dept_code like 'ZZ_K%';
  delete from public.hnm_inventory_batches where ingredient_id='${ING}';
  delete from public.hnm_stock_receipt_items where ingredient_id='${ING}';
  delete from public.hnm_stock_receipts where id not in (select receipt_id from public.hnm_stock_receipt_items) and receipt_code like 'PN-%' and idempotency_key::text like 'dddddddd-%';
  delete from public.hnm_ingredients where ingredient_id='${ING}';`);
const seed = () => sql(`
  insert into public.hnm_ingredients(ingredient_id,item_name,unit,stock_quantity,standard_price,storage_type) values('${ING}','ZZ kiosk','kg',100,1000,'${WH}');
  insert into public.hnm_inventory_batches(ingredient_id,batch_code,warehouse,qty,unit_cost,expiry_date) values('${ING}','ZZ-K-L1','${WH}',100,1000,'2027-12-31');
  insert into public.hnm_mobile_stations(station_code,station_name,allowed_module,pin_hash) values('${KIOSK}','ZZ kho','WAREHOUSE_KIOSK','x'),('${WARD}','ZZ giao','DELIVERY_HANDOVER','x');
  insert into public.hnm_station_sessions(station_code,session_token_hash,actor_name,expires_at) values
    ('${KIOSK}',public.fn_station_token_hash('${TOKEN}'),'ZZ actor',now()+interval '1 hour'),
    ('${WARD}',public.fn_station_token_hash('${TOKEN}W'),'ZZ actor',now()+interval '1 hour');`);
const ingStock = () => n(`select stock_quantity from public.hnm_ingredients where ingredient_id='${ING}'`);
const batchQty = () => n(`select coalesce(sum(qty),0) from public.hnm_inventory_batches where ingredient_id='${ING}' and warehouse='${WH}'`);
try {
  clean(); seed(); 
  assert.equal(ingStock(), 100);

  // 1) fn_kiosk_warehouse_receive_batch: gọi trùng + đồng thời
  const D1 = 'dddddddd-0000-4000-8000-000000000001', D2 = D1.replace(/1$/, '2');
  const kr = (k) => `select public.fn_kiosk_warehouse_receive_batch('${KIOSK}','${TOKEN}','${k}','${ING}','ZZ-K-L2',5,'2027-12-31',1000);`;
  sql(kr(D1)); sql(kr(D1));
  assert.equal(ingStock(), 105); assert.equal(n(`select count(*) from public.hnm_station_audit_logs where action_type='WAREHOUSE_RECEIVE_BATCH' and station_code='${KIOSK}'`), 1);
  ok('kiosk nhập lô gọi trùng: +5 một lần, 1 dòng nhật ký');
  const rr = await Promise.all([sqlAsync(kr(D2)), sqlAsync(kr(D2)), sqlAsync(kr(D2))]);
  assert.equal(ingStock(), 110, JSON.stringify(rr));
  assert.equal(n(`select count(*) from public.hnm_station_audit_logs where action_type='WAREHOUSE_RECEIVE_BATCH' and station_code='${KIOSK}'`), 2);
  ok('kiosk nhập lô 3 request đồng thời: +5 một lần, nhật ký không nhân đôi');

  // 2) fn_kiosk_warehouse_confirm_issue: gọi trùng + đồng thời
  const KI = 'eeeeeeee-0000-4000-8000-000000000001';
  sql(`${JWT} select public.fn_issue_ingredient_batch('${KI}','ZZPX-K','2026-12-16','PRODUCTION','t','${WH}','[{"ingredient_id":"${ING}","quantity":10}]'::jsonb);`);
  const issueId = sql(`select id from public.hnm_stock_issues where idempotency_key='${KI}'`);
  const ci = `select public.fn_kiosk_warehouse_confirm_issue('${KIOSK}','${TOKEN}','${issueId}','ZZ','ghi chú');`;
  const co = await Promise.all([sqlAsync(ci), sqlAsync(ci), sqlAsync(ci)]); console.log("  [confirm_issue] issue=" + issueId + " -> " + co[0].slice(0,300)); sql(ci);
  assert.equal(n(`select count(*) from public.hnm_station_audit_logs where action_type='WAREHOUSE_CONFIRM_ISSUE' and station_code='${KIOSK}'`), 1);
  assert.equal(n(`select (length(notes)-length(replace(notes,'Kiosk THU_KHO','')))/length('Kiosk THU_KHO') from public.hnm_stock_issues where id='${issueId}'`), 1);
  ok('kiosk xác nhận phiếu xuất 4 lần (3 đồng thời + 1): ghi xác nhận và nhật ký đúng một lần');

  // 3) fn_kiosk_confirm_ward_handover: kiểm tra chạy được và gọi trùng
  const hv = `select public.fn_kiosk_confirm_ward_handover('${WARD}','${TOKEN}W','{"department_name":"ZZ_K_KHOA","meal_session":"TRUA","handover_date":"2026-12-16","received_by":"Y tá A","total_delivered":3}'::jsonb);`;
  const h1 = await sqlAsync(hv);
  console.log('  [ward_handover lần 1] ' + h1.slice(0, 200));
  if (hasErr(h1)) { console.log('LỖI  kiosk bàn giao khoa không chạy được (xem dòng trên)'); process.exitCode = 2; }
  else {
    await Promise.all([sqlAsync(hv), sqlAsync(hv), sqlAsync(hv)]);
    assert.equal(n(`select count(*) from public.hnm_handover_slips where department_name='ZZ_K_KHOA'`), 1);
    ok('kiosk bàn giao khoa gọi trùng/đồng thời: 1 biên bản');
  }

  // 4) fn_create_issues_from_allocation: gọi trùng + đồng thời
  const mkReq = (code, dept = 'ZZ_K') => sql(`insert into public.hnm_ingredient_requisitions(requisition_code,usage_date,dept_code,dept_name,requester_name,allocated_items,fulfillment_status)
    values('${code}','2026-12-16','${dept}','ZZ khoa','t','[{"ingredient_id":"${ING}","from_stock_qty":10}]'::jsonb,'ALLOCATED')`);
  const reqId = (code) => sql(`select id from public.hnm_ingredient_requisitions where requisition_code='${code}'`);
  mkReq('ZZ-REQ-1'); const r1 = reqId('ZZ-REQ-1');
  const ia = (id, key) => `${JWT} select public.fn_create_issues_from_allocation('${id}','${WH}','2026-12-16','${key}');`;
  const AK = 'ffffffff-0000-4000-8000-000000000001';
  const q0 = batchQty();
  sql(ia(r1, AK)); const again = sql(ia(r1, AK));
  assert.equal(batchQty(), q0 - 10);
  console.log('  [phát hành lại cùng khoá] ' + (hasErr(again) ? 'bị từ chối: ' + again.split('\n')[0].slice(0, 120) : again.slice(0, 120)));
  ok('phát hành xuất kho theo phiếu gọi trùng: trừ kho đúng một lần (-10)');
  mkReq('ZZ-REQ-2', 'ZZ_K2'); const r2 = reqId('ZZ-REQ-2'); const q1 = batchQty();
  const cc = await Promise.all([1, 2, 3].map((i) => sqlAsync(ia(r2, AK.replace(/1$/, String(i + 1))))));
  assert.equal(batchQty(), q1 - 10, JSON.stringify(cc));
  assert.equal(n(`select count(*) from public.hnm_stock_issues where requisition_id='${r2}'`), 1);
  ok('phát hành xuất kho 3 request đồng thời (khoá khác nhau): đúng 1 phiếu, trừ -10 một lần');

  // 5) kiểm kê: duyệt trùng và đồng thời
  const sid = sql(`${JWT} select public.fn_create_stocktake_draft('ZZ-KK-1','2026-12-16','${WH}','t');`).split('\n').pop();
  const bid = sql(`select id from public.hnm_inventory_batches where ingredient_id='${ING}' and warehouse='${WH}' order by qty desc limit 1`);
  sql(`${JWT} select public.fn_save_stocktake_counts('${sid}', (select jsonb_agg(jsonb_build_object('batch_id',batch_id,'actual_qty',case when batch_id='${bid}' then system_qty-3 else system_qty end)) from public.hnm_stocktake_lines where session_id='${sid}'));`);
  sql(`${JWT} select public.fn_submit_stocktake('${sid}');`);
  const s0 = ingStock();
  const ap = `${JWT} select public.fn_approve_stocktake('${sid}');`;
  const ao = await Promise.all([sqlAsync(ap), sqlAsync(ap), sqlAsync(ap)]); console.log("  [approve] sid=" + sid + " status=" + sql(`select status from public.hnm_stocktake_sessions where id='${sid}'`) + " " + ao.map(x => x.split("\n").filter(l => /ERROR/.test(l)).join(" ").slice(0, 160)).join(" | ")); sql(ap);
  assert.equal(ingStock(), s0 - 3);
  ok('duyệt kiểm kê 4 lần (3 đồng thời + 1): điều chỉnh tồn đúng một lần (-3)');
  console.log('XONG' + (process.exitCode ? ' (CÓ LỖI, xem trên)' : ' - TẤT CẢ ĐẠT'));
} finally { clean(); }
