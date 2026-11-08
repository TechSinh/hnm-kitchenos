import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const modulePath = process.env.PGLITE_MODULE;
const { PGlite } = await import(modulePath
  ? pathToFileURL(resolve(modulePath)).href
  : '@electric-sql/pglite');
const db = new PGlite();
const user = '00000000-0000-0000-0000-000000000001';
const otherUser = '00000000-0000-0000-0000-000000000002';
const dish = '10000000-0000-0000-0000-000000000001';
const rice = '30000000-0000-0000-0000-000000000001';
const salt = '30000000-0000-0000-0000-000000000002';
const missing = '30000000-0000-0000-0000-000000000003';
const key = (n) => `20000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const run = (sql) => db.exec(sql);
const scalar = async (sql) => (await db.query(sql)).rows[0];
const rejects = async (sql, pattern) => {
  try { await run(sql); } catch (error) {
    assert.match(error.message, pattern);
    return;
  }
  assert.fail(`Expected SQL rejection: ${pattern}`);
};
const item = (id = rice, unit = 'kg', qty = 0.1, waste = 5) =>
  ({ ingredient_id: id, unit, quantity_per_serving: qty, waste_percent: waste });
const create = (items, n, dishId = dish) =>
  `select fn_create_dish_bom('${dishId}', '${JSON.stringify(items)}'::jsonb, '${key(n)}') as id`;
const approve = (id, n) => `select fn_approve_dish_bom('${id}', '${key(n)}')`;

try {
  await run(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('${user}'), ('${otherUser}');
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('test.user_id', true), '')::uuid
    $$;
    create function public.get_user_role(uuid) returns text language sql stable as $$
      select coalesce(nullif(current_setting('test.actor_role', true), ''), 'VIEWER')
    $$;
    create table public.dishes(id uuid primary key, dish_name text, name text);
    create table public.ingredients(ingredient_id uuid primary key, item_name text, unit varchar not null);
    insert into public.dishes values ('${dish}', 'Chao', 'Chao');
    insert into public.ingredients values ('${rice}', 'Rice', 'kg'), ('${salt}', 'Salt', 'kg');
    grant usage on schema auth to authenticated;
    grant execute on function auth.uid() to authenticated;
    select set_config('test.user_id', '${user}', false);
    select set_config('test.actor_role', 'CHEF', false);
  `);
  await run(await readFile(resolve('supabase', 'migrations', '20261109007000_dish_bom_versions.sql'), 'utf8'));
  await run(await readFile(resolve('supabase', 'migrations', '20261109008000_dish_bom_snapshot.sql'), 'utf8'));

  await rejects(create([], 1), /ít nhất một/);
  await rejects(create([item(rice), item(rice)], 2), /bị trùng/);
  await rejects(create([item(rice, 'g')], 3), /phải khớp đơn vị kho/);
  await rejects(create([item(missing)], 4), /không tồn tại/);
  await rejects(create([item('')], 18), /UUID/);
  await rejects(create([item('ingredient-does-not-exist')], 19), /UUID/);
  await rejects(create([item(rice, 'kg', 0)], 5), /không hợp lệ/);
  await rejects(create([item(rice, 'kg', 0.0000001)], 6), /tối đa 6/);
  await rejects(create([item(rice, 'kg', 0.1, -1)], 15), /không hợp lệ/);
  await rejects(create([{ ...item(), waste_percent: '5' }], 16), /Dòng BOM/);
  assert.equal((await scalar('select count(*)::int as n from dish_bom_versions')).n, 0);

  const first = (await scalar(create([item()], 7))).id;
  assert.equal((await scalar(`select version from dish_bom_versions where id='${first}'`)).version, 1);
  assert.equal((await scalar(create([item()], 7))).id, first);
  await rejects(create([item(rice, 'kg', 0.2)], 7), /Idempotency key/);
  await run(`select set_config('test.actor_role', 'VIEWER', false)`);
  await rejects(approve(first, 8), /Không có quyền/);
  await rejects(create([item()], 17), /Không có quyền/);
  await run(`select set_config('test.user_id', '', false)`);
  await rejects(approve(first, 8), /Không có quyền/);
  await run(`select set_config('test.user_id', '${user}', false)`);
  await run(`select set_config('test.actor_role', 'QA', false)`);
  await run(approve(first, 8));
  await run(approve(first, 8));
  assert.equal((await scalar(`select status from dish_bom_versions where id='${first}'`)).status, 'APPROVED');
  await run(`select set_config('test.user_id', '${otherUser}', false)`);
  await rejects(approve(first, 8), /Idempotency key/);
  await run(`select set_config('test.user_id', '${user}', false)`);

  const second = (await scalar(create([item(rice), item(salt, 'kg', 0.002, 0)], 9))).id;
  await run(`update ingredients set unit='g' where ingredient_id='${salt}'`);
  await rejects(approve(second, 10), /Đơn vị kho đã thay đổi/);
  assert.equal((await scalar(`select status from dish_bom_versions where id='${first}'`)).status, 'APPROVED');
  await run(`update ingredients set unit='kg' where ingredient_id='${salt}'`);
  await run(approve(second, 10));
  assert.equal((await scalar(`select status from dish_bom_versions where id='${first}'`)).status, 'SUPERSEDED');
  await run(approve(first, 8));
  const third = (await scalar(create([item()], 11))).id;
  const fourth = (await scalar(create([item()], 12))).id;
  await run(approve(fourth, 13));
  await rejects(approve(third, 14), /phiên bản cũ hơn/);
  assert.equal((await scalar(`select count(*)::int as n from dish_bom_versions where status='APPROVED'`)).n, 1);
  const calculated = await scalar(`select 50 * quantity_per_serving * (1 + waste_percent / 100) as needed
    from dish_bom_items where bom_version_id='${fourth}' and ingredient_id='${rice}'`);
  assert.equal(Number(calculated.needed), 5.25);
  await run(`
    alter table dishes enable row level security;
    alter table ingredients enable row level security;
    grant select on dishes, ingredients to authenticated;
    create policy dish_read on dishes for select to authenticated using (true);
    create policy ingredient_read on ingredients for select to authenticated using (ingredient_id <> '${salt}');
    set role authenticated
  `);
  await rejects(`insert into dish_bom_items values ('${fourth}', '${salt}', 1, 'kg', 0)`, /permission denied/);
  await rejects(`update dish_bom_items set quantity_per_serving=5 where bom_version_id='${fourth}'`, /permission denied/);
  await rejects(`update dish_bom_versions set status='APPROVED' where id='${third}'`, /permission denied/);
  assert.equal((await scalar('select count(*)::int as n from dish_bom_versions')).n, 4);
  const { snapshot } = await scalar('select fn_get_dish_bom_snapshot() as snapshot');
  assert.equal(snapshot.dishes.length, 1);
  assert.deepEqual(snapshot.ingredients.map(row => row.ingredient_id), [rice]);
  assert.equal(snapshot.versions.length, 4);
  assert.equal(snapshot.items.length, 5);
  await run('reset role; revoke select on ingredients from authenticated; set role authenticated');
  await rejects('select fn_get_dish_bom_snapshot()', /permission denied/);
  await run('reset role');
  await run('set role anon');
  await rejects('select public.fn_get_dish_bom_snapshot()', /permission denied/);
  await run('reset role');
  await run(`insert into ingredients(ingredient_id, item_name, unit)
    select md5('generated-' || n)::uuid, 'Synthetic ingredient', 'kg' from generate_series(1, 99998) as n`);
  assert.equal((await scalar(`select jsonb_array_length(fn_get_dish_bom_snapshot()->'ingredients') as n`)).n, 100000);
  await run(`insert into ingredients values (md5('generated-overflow')::uuid, 'Synthetic ingredient', 'kg')`);
  await rejects('select fn_get_dish_bom_snapshot()', /vượt giới hạn tải an toàn/);
  await run(`select set_config('test.user_id', '', false)`);
  await rejects('select public.fn_get_dish_bom_snapshot()', /Yêu cầu đăng nhập/);
  console.log('Dish BOM SQL checks passed');
} finally {
  await db.close();
}
