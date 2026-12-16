// CHỈ LOCAL (container supabase_db_hnm-kitchenos). Kiểm migration 20261216150000: giá không nhân đôi/không bị xoá theo nguyên liệu,
// phiếu cân (<3 lần -> NULL, ô trống không thành 0), quyền, ràng buộc. Tự nạp/dọn dữ liệu ZZ. Chạy: node scripts/test-recipe-norms-schema-local.mjs
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

const CHEF = 'dfb0d91c-e606-4fa8-bf2e-246e11efda8a'; // chef@local.test
const NOBODY = '99999999-9999-4999-8999-999999999999';
const as = (uid, role = 'authenticated') => `select set_config('request.jwt.claims','{"sub":"${uid}","role":"${role}"}',false); set role ${role};`;
// psql in lỗi ra stderr và vẫn thoát 0 (ON_ERROR_STOP=0): gộp stdout + stderr.
const run = (q) => { const r = spawnSync('docker', ['exec', '-i', 'supabase_db_hnm-kitchenos', 'psql', '-U', 'postgres', '-At', '-q', '-v', 'ON_ERROR_STOP=0'], { input: q, encoding: 'utf8' }); return (r.stdout || '') + (r.stderr || ''); };
const fails = (q) => /ERROR|permission denied|violates/i.test(run(q));
const val = (q) => run(q).trim().split('\n').filter((l) => !/^(ERROR|NOTICE|DETAIL|HINT|psql)/.test(l)).pop();
const ok = (m) => console.log('ĐẠT  ' + m);
const clean = () => run(`reset role; delete from public.hnm_yield_weighings where ingredient_id like 'ZZNORM%'; delete from public.hnm_ingredient_prices where ingredient_id like 'ZZNORM%'; delete from public.hnm_ingredients where ingredient_id like 'ZZNORM%'; delete from public.hnm_menu_weekday_pattern where label like 'ZZ%'; delete from public.hnm_dishes where dish_name like 'ZZNORM%';`);

clean();
run(`insert into public.hnm_ingredients (ingredient_id,item_name,unit) values ('ZZNORM1','ZZ nguyên liệu 1','Kg'),('ZZNORM2','ZZ nguyên liệu 2','Kg');`);
try {
  // giá
  const price = (d, p = 100, s = 'NCC1') => `${as(CHEF)} insert into public.hnm_ingredient_prices (ingredient_id,price,effective_date,supplier_id,created_by) values ('ZZNORM1',${p},'${d}','${s}','${CHEF}');`;
  assert.ok(!fails(price('2026-12-01')), 'giá đầu tiên phải vào'); ok('ghi giá đầu tiên');
  assert.ok(fails(price('2026-12-01', 120)), 'giá trùng ngày+NCC phải bị chặn'); ok('nhập lại cùng ngày + NCC bị chặn, không nhân đôi');
  assert.ok(!fails(price('2026-12-15', 130)), 'giá mới ngày khác phải vào'); ok('giá mới là dòng mới, giá cũ còn');
  assert.equal(val(`select count(*) from public.hnm_ingredient_prices where ingredient_id='ZZNORM1'`), '2');
  assert.ok(fails(`delete from public.hnm_ingredients where ingredient_id='ZZNORM1'`), 'xoá nguyên liệu còn giá phải bị chặn'); ok('xoá nguyên liệu không xoá giá (RESTRICT)');
  assert.ok(fails(`insert into public.hnm_ingredient_prices (ingredient_id,price,effective_date,valid_to,created_by) values ('ZZNORM2',1,'2026-12-10','2026-12-01','x')`), 'hạn trước ngày bắt đầu'); ok('valid_to < effective_date bị chặn');
  // cột mới
  assert.ok(fails(`update public.hnm_ingredients set price_basis='SONG' where ingredient_id='ZZNORM2'`)); ok('price_basis ngoài 3 giá trị bị chặn');
  assert.ok(!fails(`update public.hnm_ingredients set price_basis='RAW' where ingredient_id='ZZNORM2'`)); ok('price_basis RAW được');
  // phiếu cân
  const w = (b, t, c, uid = CHEF) => `${as(uid)} insert into public.hnm_yield_weighings (weigh_date,ingredient_id,weight_before_g,weight_after_trim_g,weight_after_cook_g) values ('2026-12-16','ZZNORM1',${b},${t},${c});`;
  assert.ok(!fails(w(1000, 920, 'null')) && !fails(w(1000, 900, 'null'))); 
  const sum = () => run(`reset role; select trim_n||'|'||coalesce(trim_loss::text,'NULL')||'|'||cook_n||'|'||coalesce(cook_loss::text,'NULL') from public.hnm_yield_summary where ingredient_id='ZZNORM1'`).trim();
  assert.equal(sum(), '2|NULL|0|NULL'); ok('2 lần cân: hao hụt = NULL (không phải 0)');
  assert.ok(!fails(w(1000, 880, 800)));
  assert.equal(sum().split('|')[0], '3'); assert.ok(Math.abs(Number(sum().split('|')[1]) - 0.10) < 1e-9); ok('3 lần cân: hao hụt TB = 10%');
  assert.equal(sum().split('|')[2], '1'); assert.equal(sum().split('|')[3], 'NULL'); ok('nấu chín mới 1 lần: vẫn NULL');
  assert.ok(fails(w(1000, 1100, 'null'))); ok('cân sau > cân trước bị chặn');
  assert.ok(fails(w(1000, 0, 'null'))); ok('cân 0 bị chặn (ô trống phải là NULL)');
  assert.ok(fails(w(1000, 900, 'null', NOBODY))); ok('người không có vai không ghi được phiếu cân');
  assert.ok(fails(`${as(CHEF)} delete from public.hnm_yield_weighings where ingredient_id='ZZNORM1'`) || val(`reset role; select count(*) from public.hnm_yield_weighings where ingredient_id='ZZNORM1'`) === '3'); ok('phiếu cân không xoá được');
  assert.ok(fails(`${as('00000000-0000-0000-0000-000000000000', 'anon')} select 1 from public.hnm_yield_weighings limit 1`)); ok('anon không đọc được phiếu cân');
  // thực đơn theo thứ
  run(`insert into public.hnm_dishes (dish_name,category,status) values ('ZZNORM món','Bệnh lý','ACTIVE')`);
  const dish = val(`select id from public.hnm_dishes where dish_name='ZZNORM món'`);
  const wd = (a, uid = CHEF) => `${as(uid)} insert into public.hnm_menu_weekday_pattern (dish_id,weekdays,label) values ('${dish}','${a}','ZZ x');`;
  assert.ok(fails(wd('{8}')) && fails(wd('{}'))); ok('thứ 8 hoặc rỗng bị chặn');
  assert.ok(fails(wd('{2,6}', NOBODY))); ok('người không có vai không ghi được thực đơn theo thứ');
  assert.ok(!fails(wd('{2,6}'))); ok('Thứ 2+6 được ghi');
  assert.ok(fails(wd('{3,7}'))); ok('mỗi món một mẫu thứ (unique)');
  // cột công thức
  assert.equal(val(`select count(*) from information_schema.columns where table_name='hnm_dish_bom' and column_name in ('weigh_state','source_row')`), '2'); ok('hnm_dish_bom có weigh_state, source_row');
  console.log('TẤT CẢ ĐẠT');
} finally { clean(); }
