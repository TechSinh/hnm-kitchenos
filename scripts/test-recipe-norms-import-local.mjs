// CHỈ LOCAL (container supabase_db_hnm-kitchenos). Kiểm fn_import_recipe_norms (migration 20261216160000 + 20261217090000): xem trước không ghi, lỗi theo dòng
// không ghi gì, ghi BOM nháp/giá/phiếu cân/ghép tên, gọi lại không thêm, đổi định lượng thành bản nháp mới, 3 request đồng thời = 1 kết quả.
// Tự nạp/dọn dữ liệu ZZ. Chạy: node scripts/test-recipe-norms-import-local.mjs
import { spawnSync, spawn } from 'node:child_process';
import assert from 'node:assert/strict';

const CHEF = 'dfb0d91c-e606-4fa8-bf2e-246e11efda8a', NOBODY = '99999999-9999-4999-8999-999999999999';
const ARGS = ['exec', '-i', 'supabase_db_hnm-kitchenos', 'psql', '-U', 'postgres', '-At', '-q', '-v', 'ON_ERROR_STOP=0'];
const as = (uid) => `select set_config('request.jwt.claims','{"sub":"${uid}","role":"authenticated"}',false); set role authenticated;`;
const run = (q) => { const r = spawnSync('docker', ARGS, { input: q, encoding: 'utf8' }); return (r.stdout || '') + (r.stderr || ''); };
const runAsync = (q) => new Promise((res) => { const p = spawn('docker', ARGS); let o = ''; p.stdout.on('data', (d) => (o += d)); p.stderr.on('data', (d) => (o += d)); p.on('close', () => res(o)); p.stdin.end(q); });
const val = (q) => run(q).trim().split('\n').filter((l) => !/^(ERROR|NOTICE|DETAIL|HINT|CONTEXT|psql)/.test(l)).pop();
const call = (uid, payload, dry) => `${as(uid)} select public.fn_import_recipe_norms($j$${JSON.stringify(payload)}$j$::jsonb, ${dry});`;
const res = (out) => { const l = out.split('\n').find((x) => x.startsWith('{') && x.includes('"ok"')); assert.ok(l, 'không có JSON: ' + out.slice(0, 300)); return JSON.parse(l); };
const ok = (m) => console.log('ĐẠT  ' + m);
const clean = () => run(`reset role; set session_replication_role = replica;
  delete from public.hnm_dish_bom where bom_version_id in (select v.id from public.hnm_bom_versions v join public.hnm_dishes d on d.id::text = v.dish_id where d.dish_name like 'ZZIMP%');
  delete from public.hnm_bom_versions where dish_id in (select id::text from public.hnm_dishes where dish_name like 'ZZIMP%');
  delete from public.hnm_menu_weekday_pattern where dish_id in (select id from public.hnm_dishes where dish_name like 'ZZIMP%');
  delete from public.dishes where dish_name like 'ZZIMP%';
  delete from public.hnm_dishes where dish_name like 'ZZIMP%';
  delete from public.hnm_ingredient_prices where ingredient_id like 'ZZIMP%'; delete from public.hnm_yield_weighings where ingredient_id like 'ZZIMP%';
  delete from public.hnm_ingredient_mappings where temp_name like 'ZZIMP%'; delete from public.hnm_ingredients where ingredient_id like 'ZZIMP%';`);

const row = (n, ing, q, unit, st) => ({ source_row: n, ingredient_id: ing, quantity: q, unit, weigh_state: st });
const recipe = (name, rows, extra = {}) => ({ dish_name: name, category: 'Bệnh lý', ...extra, rows });
const good = () => ({
  recipes: [recipe('ZZIMP BT10-06 | Thứ 2+6', [row(8, 'ZZIMP1', 21, 'g', 'RAW'), row(9, 'ZZIMP2', 2, 'Qủa', 'RAW')], { weekdays: [1, 5], weekday_label: 'Thứ 2+6' })],
  prices: [{ source_row: 8, ingredient_id: 'ZZIMP1', price: 15900, effective_date: '2026-12-01', supplier_id: 'NCC1', pack_size: 10, pack_unit: 'kg' }],
  weighings: [{ source_row: 7, ingredient_id: 'ZZIMP1', weigh_date: '2026-12-16', before_g: 1000, after_trim_g: 920, after_cook_g: null }],
  mappings: [{ source_row: 1, temp_name: 'ZZIMP Gạo  Nếp ', ingredient_id: 'ZZIMP1', conversion_factor: null }],
});
const counts = () => run(`select (select count(*) from public.hnm_dishes where dish_name like 'ZZIMP%')||'/'||(select count(*) from public.hnm_bom_versions where dish_id in (select id::text from public.hnm_dishes where dish_name like 'ZZIMP%'))||'/'||(select count(*) from public.hnm_ingredient_prices where ingredient_id like 'ZZIMP%')||'/'||(select count(*) from public.hnm_yield_weighings where ingredient_id like 'ZZIMP%')||'/'||(select count(*) from public.hnm_ingredient_mappings where temp_name like 'ZZIMP%')`).trim().split('\n').pop();

clean();
run(`insert into public.hnm_ingredients (ingredient_id,item_name,unit,id) values ('ZZIMP1','ZZIMP gạo','Kg',gen_random_uuid()),('ZZIMP2','ZZIMP trứng','quả',gen_random_uuid());`);
try {
  assert.match(run(call(NOBODY, good(), true)), /Không đủ quyền|42501/); ok('người không có vai bị từ chối');
  let r = res(run(call(CHEF, good(), true)));
  assert.equal(r.ok, true); assert.equal(r.dry_run, true);
  assert.deepEqual([r.summary.dishes_new, r.summary.boms_new, r.summary.prices_new, r.summary.weighings_new, r.summary.mappings_new, r.summary.weekday_patterns], [1, 1, 1, 1, 1, 1]);
  assert.equal(r.summary.dishes_rows_new, 1);
  assert.equal(counts(), '0/0/0/0/0'); assert.equal(val(`select count(*) from public.dishes where dish_name like 'ZZIMP%'`), '0'); ok('xem trước (mặc định): báo đúng số lượng, không ghi gì');

  const bad = good();
  bad.recipes[0].rows.push(row(10, 'KHONGCO', 5, 'g', 'RAW'), row(11, 'ZZIMP1', 0, 'g', 'RAW'), row(12, 'ZZIMP2', 3, 'g', 'RAW'), row(13, 'ZZIMP1', 5, 'g', 'SONG'));
  bad.weighings.push({ source_row: 9, ingredient_id: 'ZZIMP1', weigh_date: '2026-12-17', before_g: 1000, after_trim_g: 0, after_cook_g: null });
  r = res(run(call(CHEF, bad, false)));
  assert.equal(r.ok, false);
  const has = (sec, n, re) => r.errors.some((e) => e.section === sec && e.row === n && re.test(e.message));
  assert.ok(has('recipes', 10, /Chưa có mã/) && has('recipes', 11, /lớn hơn 0/) && has('recipes', 12, /không khớp đơn vị kho/) && has('recipes', 13, /RAW, TRIMMED/) && has('weighings', 9, /TRỐNG/), JSON.stringify(r.errors));
  assert.equal(counts(), '0/0/0/0/0'); ok('lỗi báo đúng từng dòng (mục + số dòng); một dòng sai thì không ghi gì');

  r = res(run(call(CHEF, good(), false)));
  assert.equal(r.ok, true); assert.equal(counts(), '1/1/1/1/1'); ok('ghi thật: 1 món, 1 BOM, 1 giá, 1 phiếu cân, 1 ghép tên');
  const dq = `select count(*) from public.dishes d join public.hnm_dishes h on h.id = d.dish_id where h.dish_name like 'ZZIMP%' and d.category = 'Bệnh lý'`;
  assert.equal(val(dq), '1'); ok('Q4: món Bệnh lý có thêm dòng dishes trỏ đúng hnm_dishes.id');
  assert.equal(val(`select status||'|'||version from public.hnm_bom_versions where dish_id in (select id::text from public.hnm_dishes where dish_name like 'ZZIMP%')`), 'DRAFT|1'); ok('BOM lưu ở trạng thái NHÁP');
  assert.equal(val(`select string_agg(ingredient_id||':'||unit||':'||weigh_state||':'||source_row, ',' order by source_row) from public.hnm_dish_bom where bom_version_id in (select id from public.hnm_bom_versions where dish_id in (select id::text from public.hnm_dishes where dish_name like 'ZZIMP%'))`), 'ZZIMP1:g:RAW:8,ZZIMP2:quả:RAW:9'); ok('đơn vị Qủa chuẩn hoá thành quả; ghi cân lúc nào + số dòng nguồn');
  assert.equal(val(`select weekdays::text from public.hnm_menu_weekday_pattern where dish_id in (select id from public.hnm_dishes where dish_name like 'ZZIMP%')`), '{1,5}'); ok('Thứ 2+6 lưu {1,5}');
  assert.equal(val(`select weight_after_cook_g is null from public.hnm_yield_weighings where ingredient_id='ZZIMP1'`), 't'); ok('ô cân sau nấu để trống vẫn là NULL');
  assert.equal(val(`select temp_code from public.hnm_ingredient_mappings where temp_name like 'ZZIMP%'`), 'zzimp gạo nếp'); ok('tên ghép được chuẩn hoá (bỏ khoảng trắng thừa, chữ thường)');

  r = res(run(call(CHEF, good(), false)));
  assert.deepEqual([r.summary.boms_unchanged, r.summary.boms_new, r.summary.prices_existing, r.summary.prices_new, r.summary.weighings_existing, r.summary.mappings_updated], [1, 0, 1, 0, 1, 1]);
  assert.equal(counts(), '1/1/1/1/1'); assert.equal(r.summary.dishes_rows_new, 0); assert.equal(val(dq), '1'); ok('gọi lại cùng nội dung: không thêm gì (kể cả dòng dishes)');

  const chg = good(); chg.recipes[0].rows[0].quantity = 25;
  r = res(run(call(CHEF, chg, false)));
  assert.equal(r.summary.boms_new, 1); assert.equal(val(`select max(version) from public.hnm_bom_versions where dish_id in (select id::text from public.hnm_dishes where dish_name like 'ZZIMP%')`), '2'); ok('đổi định lượng: thêm bản NHÁP 2, bản 1 còn nguyên');
  run(`reset role; update public.hnm_bom_versions set status='APPROVED', approved_at=now() where version=2 and dish_id in (select id::text from public.hnm_dishes where dish_name like 'ZZIMP%')`);
  const chg2 = good(); chg2.recipes[0].rows[0].quantity = 30;
  res(run(call(CHEF, chg2, false)));
  assert.equal(val(`select status from public.hnm_bom_versions where version=2 and dish_id in (select id::text from public.hnm_dishes where dish_name like 'ZZIMP%')`), 'APPROVED'); ok('bản đã duyệt không bị đè (bản mới là bản 3 nháp)');

  const px = good(); px.prices[0].price = 20000;
  r = res(run(call(CHEF, px, false)));
  assert.equal(r.ok, false); assert.ok(r.errors.some((e) => e.section === 'prices' && /Đã có giá khác/.test(e.message))); ok('cùng NCC + ngày nhưng giá khác: báo lỗi, không sửa giá cũ');
  px.prices[0].effective_date = '2026-12-20';
  assert.equal(res(run(call(CHEF, px, false))).ok, true); assert.equal(val(`select count(*) from public.hnm_ingredient_prices where ingredient_id='ZZIMP1'`), '2'); ok('giá mới ngày khác: thêm dòng mới, giá cũ còn');

  const conc = { recipes: [recipe('ZZIMP đồng thời', [row(2, 'ZZIMP1', 40, 'g', 'RAW')])], prices: [{ source_row: 2, ingredient_id: 'ZZIMP2', price: 3000, effective_date: '2026-12-02', supplier_id: 'NCC9' }], weighings: [{ source_row: 3, ingredient_id: 'ZZIMP2', weigh_date: '2026-12-02', before_g: 500, after_trim_g: 450, after_cook_g: null }] };
  const outs = await Promise.all([1, 2, 3].map(() => runAsync(call(CHEF, conc, false))));
  assert.ok(outs.every((o) => res(o).ok), outs.join('\n'));
  assert.equal(val(`select (select count(*) from public.hnm_dishes where dish_name='ZZIMP đồng thời')||'/'||(select count(*) from public.hnm_bom_versions where dish_id in (select id::text from public.hnm_dishes where dish_name='ZZIMP đồng thời'))||'/'||(select count(*) from public.hnm_ingredient_prices where ingredient_id='ZZIMP2')||'/'||(select count(*) from public.hnm_yield_weighings where ingredient_id='ZZIMP2')`), '1/1/1/1'); ok('3 request đồng thời cùng nội dung: 1 món, 1 BOM, 1 giá, 1 phiếu cân');
  console.log('TẤT CẢ ĐẠT');
} finally { clean(); }
