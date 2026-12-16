import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const migration = await readFile('supabase/migrations/20261216020000_fn_import_weekly_bom.sql', 'utf8');
const uid = '00000000-0000-0000-0000-000000000001';

async function setup() {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create function public.get_user_role(uuid) returns text language sql stable as $$
      select current_setting('test.role', true) $$;
    create function public.has_any_role(allowed_roles text[]) returns boolean language sql stable security definer set search_path to 'public' as $$
      select auth.uid() is not null and public.get_user_role(auth.uid()) = any(allowed_roles) $$;
    create table public.hnm_ingredients(ingredient_id varchar primary key, item_name varchar);
    insert into public.hnm_ingredients values ('BT023','Thịt bò'),('BR035','Hành tây'),('BT039','Trứng cút');
    create table public.hnm_dishes(id uuid primary key default gen_random_uuid(), dish_name varchar not null,
      category varchar, status varchar, created_at timestamptz not null default now());
    create table public.hnm_bom_versions(id uuid primary key default gen_random_uuid(), dish_id varchar not null,
      version int not null default 1, status varchar not null default 'DRAFT', created_by uuid);
    create table public.hnm_dish_bom(id uuid primary key default gen_random_uuid(), bom_version_id uuid not null,
      ingredient_id varchar not null, quantity_per_serving numeric not null, unit varchar not null, waste_percent numeric);
  `);
  await db.exec(migration);
  return db;
}
const as = (db, role) => db.exec(`select set_config('request.jwt.claim.sub','${role ? uid : ''}',false), set_config('test.role','${role}',false)`);
const call = (db, items) => db.query('select public.fn_import_weekly_bom($1::jsonb) r', [JSON.stringify(items)]).then(x => x.rows[0].r);
const count = async (db, t) => Number((await db.query(`select count(*)::int c from public.${t}`)).rows[0].c);
const row = (dish_name, ingredient_id, quantity_per_serving, unit = 'g') => ({ dish_name, ingredient_id, quantity_per_serving, unit });

test('12/13. quyền: ADMIN, CHEF được; QA, anon không; anon/public không có execute', async () => {
  const db = await setup();
  const items = [row('Bò xào', 'BT023', 40)];
  await as(db, 'QA');
  await assert.rejects(call(db, items), /Không đủ quyền/);
  await as(db, '');
  await assert.rejects(call(db, items), /Không đủ quyền/);
  await as(db, 'CHEF');
  assert.equal((await call(db, items)).boms_created, 1);
  await as(db, 'ADMIN');
  assert.equal((await call(db, [row('Món B', 'BR035', 10)])).dishes_created, 1);
  const p = await db.query(`select has_function_privilege('anon','public.fn_import_weekly_bom(jsonb)','execute') a,
    has_function_privilege('authenticated','public.fn_import_weekly_bom(jsonb)','execute') b`);
  assert.deepEqual(p.rows[0], { a: false, b: true });
});

test('4. nhập lại cùng nội dung không tạo thêm; đổi định lượng tạo bản nháp mới; tên NFD/hoa thường khớp món cũ', async () => {
  const db = await setup();
  await as(db, 'ADMIN');
  const a = [row('Cá ba sa kho tộ', 'BT023', 40), row('Cá ba sa kho tộ', 'BR035', 30)];
  assert.deepEqual(await call(db, a), { dishes_created: 1, boms_created: 1, unchanged: 0 });
  assert.deepEqual(await call(db, a), { dishes_created: 0, boms_created: 0, unchanged: 1 });
  assert.deepEqual(await call(db, a.map(r => ({ ...r, dish_name: '  CÁ  BA SA KHO TỘ '.normalize('NFD') }))), { dishes_created: 0, boms_created: 0, unchanged: 1 });
  assert.equal(await count(db, 'hnm_dishes'), 1);
  assert.equal(await count(db, 'hnm_dish_bom'), 2);
  assert.deepEqual(await call(db, [row('Cá ba sa kho tộ', 'BT023', 50), a[1]]), { dishes_created: 0, boms_created: 1, unchanged: 0 });
  assert.equal((await db.query(`select max(version)::int v from public.hnm_bom_versions`)).rows[0].v, 2);
  assert.equal((await db.query(`select count(*)::int c from public.hnm_bom_versions where status <> 'DRAFT'`)).rows[0].c, 0);
});

test('5/6/10. dữ liệu sai thì không ghi gì (một giao dịch)', async () => {
  const db = await setup();
  await as(db, 'ADMIN');
  const good = row('Món tốt', 'BT023', 40);
  await assert.rejects(call(db, [good, row('Món lạ', 'KHONG_CO', 1)]), /Thiếu mã nguyên liệu: KHONG_CO/);
  await assert.rejects(call(db, [good, row('Món x', 'BT023', 0)]), /không hợp lệ/);
  await assert.rejects(call(db, [good, row('Món x', 'BT023', 100001)]), /không hợp lệ/);
  await assert.rejects(call(db, [good, row('', 'BT023', 5)]), /không hợp lệ/);
  await assert.rejects(call(db, [good, row('Món tốt', 'BT023', 5)]), /trùng/);
  await assert.rejects(call(db, []), /từ 1 đến 500/);
  await assert.rejects(call(db, Array.from({ length: 501 }, (_, i) => row(`M${i}`, 'BT023', 1))), /từ 1 đến 500/);
  assert.equal(await count(db, 'hnm_dishes'), 0);
  assert.equal(await count(db, 'hnm_dish_bom'), 0);
});
