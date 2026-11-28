import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
try {
  const migration = await readFile('supabase/migrations/20261107110000_ingredient_uuid_preflight.sql', 'utf8');
  await db.exec(`create table public.ingredients(ingredient_id text primary key);
    create table public.inventory_batches(id int primary key, ingredient_id text references public.ingredients(ingredient_id));
    insert into public.ingredients values ('RICE-01');
    insert into public.inventory_batches values (1,'RICE-01');`);
  await assert.rejects(() => db.exec(migration), /không phải UUID/);
  assert.equal((await db.query('select ingredient_id from public.inventory_batches')).rows[0].ingredient_id, 'RICE-01');
  await db.exec(`delete from public.inventory_batches; delete from public.ingredients;
    insert into public.ingredients values ('10000000-0000-0000-0000-000000000001');
    insert into public.inventory_batches values (1,'10000000-0000-0000-0000-000000000001');`);
  await db.exec(migration);
  await db.exec(migration);
  const result = await db.query(`select pg_typeof(ingredient_id)::text as type, ingredient_id::text as value from public.inventory_batches`);
  assert.deepEqual(result.rows[0], { type: 'uuid', value: '10000000-0000-0000-0000-000000000001' });
  await assert.rejects(() => db.exec(`insert into public.inventory_batches values (2,'10000000-0000-0000-0000-000000000002')`), /foreign key/);
  console.log('Chuyển UUID: giữ khóa ngoại, chống mã cũ không hợp lệ và chạy lặp đạt.');
} finally {
  await db.close();
}
