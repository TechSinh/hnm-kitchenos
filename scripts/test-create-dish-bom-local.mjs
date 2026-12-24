// CHỈ LOCAL (container supabase_db_hnm-kitchenos). T-0212: migration supabase/migrations/20261218100000_fix_create_dish_bom_type_idempotent.sql (undo ở docs/rollback).
// Kiểm: bản gốc lỗi varchar = uuid (ĐỎ); bản sửa tạo được BOM, gọi lại cùng khóa = 1 BOM (kể cả đồng thời), khác nội dung bị từ chối,
// hai người đồng thời cùng món không trùng số phiên bản, phân quyền, anon không gọi được. Kết thúc để bản nháp ĐÃ ÁP trong DB local.
// Chạy: node scripts/test-create-dish-bom-local.mjs
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const N = '20261218100000_fix_create_dish_bom_type_idempotent';
const PSQL = ['exec', '-i', 'supabase_db_hnm-kitchenos', 'psql', '-U', 'postgres', '-At', '-q', '-v', 'ON_ERROR_STOP=0'];
const run = (q) => { const r = spawnSync('docker', PSQL, { input: q, encoding: 'utf8' }); return (r.stdout || '') + (r.stderr || ''); };
const runAsync = (q) => new Promise((res) => { let o = ''; const p = spawn('docker', PSQL); p.stdout.on('data', (d) => (o += d)); p.stderr.on('data', (d) => (o += d)); p.on('close', () => res(o)); p.stdin.end(q); });
const ok = (m) => console.log('ĐẠT  ' + m);
const uid = (i) => `5a5a5a5a-0000-4000-8000-0000000003${String(i).padStart(2, '0')}`;
const as = (i, q) => `begin; set local role authenticated; select set_config('request.jwt.claim.sub','${uid(i)}',true), set_config('request.jwt.claim.role','authenticated',true); ${q}; commit;`;
const apply = (f) => { const o = run(readFileSync(f ? `docs/rollback/${N}${f}.sql` : `supabase/migrations/${N}.sql`, 'utf8')); assert.ok(!/ERROR/.test(o), o); };
const clean = (dish) => run(`set session_replication_role = replica; delete from public.hnm_dish_bom where bom_version_id in (select id from public.hnm_bom_versions where dish_id='${dish}'); delete from public.hnm_bom_versions where dish_id='${dish}'; delete from public.hnm_rpc_idempotency where rpc='fn_create_dish_bom' and scope like '5a5a5a5a-0000-4000-8000-0000000003%'; delete from public.user_roles where id::text like '5a5a5a5a-0000-4000-8000-0000000003%';`);
const dish = run(`select id from public.hnm_dishes limit 1`).trim();
const ing = run(`select ingredient_id from public.hnm_ingredients limit 1`).trim();
assert.match(dish, /^[0-9a-f-]{36}$/, 'DB local không có món: ' + dish); assert.ok(ing, 'DB local không có nguyên liệu');
const items = (q = 150) => JSON.stringify([{ ingredient_id: ing, unit: 'g', quantity_per_serving: q, waste_percent: 5 }]).replace(/'/g, "''");
const sql = (i, key, q = 150, d = dish) => as(i, `select 'ID:'||public.fn_create_dish_bom('${d}'::uuid, '${items(q)}'::jsonb, ${key ? `'${key}'` : 'null'})`);
const call = (...a) => run(sql(...a));
const id = (o) => o.match(/ID:([0-9a-f-]{36})/)?.[1];
const versions = () => Number(run(`select count(*) from public.hnm_bom_versions where dish_id='${dish}'`).trim());
const lines = () => Number(run(`select count(*) from public.hnm_dish_bom where bom_version_id in (select id from public.hnm_bom_versions where dish_id='${dish}')`).trim());

try {
  apply('.undo'); clean(dish);
  run(`set session_replication_role = replica; insert into public.user_roles(id, role) values('${uid(0)}','CHEF'),('${uid(1)}','ADMIN'),('${uid(2)}','CASHIER');`);
  const red = call(0, 'zz-red');
  assert.ok(/character varying = uuid/.test(red), 'bản gốc phải lỗi varchar = uuid: ' + red); assert.equal(versions(), 0); ok('ĐỎ trước vá: bản gốc lỗi "character varying = uuid", không ghi gì');

  apply(''); clean(dish);
  run(`set session_replication_role = replica; insert into public.user_roles(id, role) values('${uid(0)}','CHEF'),('${uid(1)}','ADMIN'),('${uid(2)}','CASHIER');`);
  const a = id(call(0, 'zz-1')); assert.ok(a, 'phải tạo được BOM'); assert.equal(versions(), 1); assert.equal(lines(), 1);
  assert.equal(run(`select status||':'||version||':'||dish_id from public.hnm_bom_versions where id='${a}'`).trim(), `DRAFT:1:${dish}`);
  assert.equal(run(`select unit||':'||quantity_per_serving||':'||waste_percent from public.hnm_dish_bom where bom_version_id='${a}'`).trim(), 'g:150:5'); ok('tạo BOM nháp: DRAFT v1, dish_id = uuid dạng text, dòng g/150/5');

  assert.equal(id(call(0, 'zz-1')), a); assert.equal(versions(), 1); assert.equal(lines(), 1); ok('gọi lại cùng khóa: cùng id, 1 phiên bản, 1 dòng');
  const conc = await Promise.all([1, 2, 3, 4, 5].map(() => runAsync(sql(0, 'zz-conc', 200))));
  assert.equal(new Set(conc.map(id)).size, 1); assert.ok(id(conc[0])); assert.equal(versions(), 2); ok('5 lời gọi đồng thời cùng khóa: 1 BOM mới, cùng id');
  assert.ok(/khác nội dung/.test(call(0, 'zz-1', 999))); assert.equal(versions(), 2); ok('cùng khóa khác nội dung bị từ chối, không ghi');
  const two = await Promise.all([runAsync(sql(0, 'zz-a', 10)), runAsync(sql(1, 'zz-b', 20))]);
  assert.ok(two.every(id)); const vs = run(`select string_agg(version::text, ',' order by version) from public.hnm_bom_versions where dish_id='${dish}'`).trim();
  assert.equal(vs, '1,2,3,4'); ok('2 người khác khóa đồng thời cùng món: số phiên bản 3 và 4, không trùng');
  assert.ok(/Không đủ quyền/.test(call(2, 'zz-c'))); assert.equal(versions(), 4); ok('CASHIER bị từ chối (42501)');
  assert.ok(/Cần chọn món/.test(run(as(0, `select public.fn_create_dish_bom('${dish}'::uuid,'[]'::jsonb,'zz-d')`)))); ok('danh sách nguyên liệu rỗng bị từ chối');
  const anon = run(`begin; set local role anon; select public.fn_create_dish_bom('${dish}'::uuid,'${items()}'::jsonb,'zz-e'); commit;`);
  // DB local cho anon execute (production thì không); hàm vẫn phải chặn bằng kiểm vai.
  assert.ok(/permission denied|Không đủ quyền/.test(anon)); assert.equal(versions(), 4); ok('anon bị từ chối, không ghi');
  const before = versions(); apply(''); assert.equal(versions(), before); ok('áp bản nháp lần 2 không lỗi');
  clean(dish);
  console.log('\nTẤT CẢ ĐẠT (bản nháp ĐÃ ÁP trong DB local, dữ liệu thử đã dọn)');
} catch (e) { console.error('LỖI: ' + e.message); try { clean(dish); } catch {} process.exit(1); }
