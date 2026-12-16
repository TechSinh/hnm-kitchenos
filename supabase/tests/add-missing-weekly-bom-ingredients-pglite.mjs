import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const sql = await readFile('supabase/migrations/20261216030000_add_missing_weekly_bom_ingredients.sql', 'utf8');

test('thêm 6 mã, chạy lại không đè và không nhân đôi', async () => {
  const db = new PGlite();
  await db.exec(`create table public.hnm_ingredients(ingredient_id varchar primary key, item_name varchar not null,
    unit varchar not null, storage_type varchar, standard_price numeric default 0);
    insert into public.hnm_ingredients(ingredient_id,item_name,unit,standard_price) values ('BT171','Tên cũ giữ nguyên','Kg',19000),('BT023','Thịt bò','Kg',240000);`);
  await db.exec(sql);
  await db.exec(sql);
  const n = (await db.query('select count(*)::int c from public.hnm_ingredients')).rows[0].c;
  assert.equal(n, 7); // BT023 + BT171 có sẵn + 5 mã mới
  const old = (await db.query(`select item_name, standard_price::int p from public.hnm_ingredients where ingredient_id='BT171'`)).rows[0];
  assert.deepEqual(old, { item_name: 'Tên cũ giữ nguyên', p: 19000 });
  const nw = (await db.query(`select unit, standard_price::int p from public.hnm_ingredients where ingredient_id='BR_LANOM'`)).rows[0];
  assert.deepEqual(nw, { unit: 'Kg', p: 0 });
});
