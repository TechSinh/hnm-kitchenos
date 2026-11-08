import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('FEFO nhận ba mã kho và tên kho, chống trùng và giữ đúng lô', async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;`);
    for (const file of [
      'supabase/tests/therapeutic-bom-fefo-staging-prefix.sql',
      'supabase/migrations/20261109009000_fefo_export_v2.sql',
      'supabase/migrations/20261109044000_warehouse_catalog.sql',
      'supabase/migrations/20261109049000_finance_warehouse_forward.sql',
      'supabase/migrations/20261109049000_finance_warehouse_forward.sql',
    ]) await db.exec(await readFile(file, 'utf8'));
    await db.exec(`
      insert into public.ingredients values ('10000000-0000-0000-0000-000000000001','Gạo','kg',30);
      insert into public.inventory_batches values
        ('40000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001',10,current_date+1,now(),1,'Hầm B1'),
        ('40000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001',10,current_date+1,now(),1,'Kho SOP'),
        ('40000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000001',10,current_date+1,now(),1,'Kho chia suất');
    `);
    for (const [i, code, name] of [[1, 'HAM_B1', 'Hầm B1'], [2, 'KHO_SOP', 'Kho SOP'], [3, 'KHO_CHIA', 'Kho chia suất']]) {
      const call = warehouse => `select public.fn_process_export_fefo_v2(
        '20000000-0000-0000-0000-00000000000${i}', 'EXP-${i}', current_date, 'INTERNAL_B1', null,
        '[{"ingredient_id":"10000000-0000-0000-0000-000000000001","quantity":1}]',
        array['${warehouse}']) as id`;
      const first = (await db.query(call(code))).rows[0].id;
      assert.equal((await db.query(call(name))).rows[0].id, first);
      const allocation = await db.query(`select batch_id from public.fefo_export_allocations where export_id = '${first}'`);
      assert.equal(allocation.rows[0].batch_id, `40000000-0000-0000-0000-00000000000${i}`);
    }
    assert.deepEqual((await db.query('select qty::int as qty from public.inventory_batches order by id')).rows.map(row => row.qty), [9, 9, 9]);
  } finally {
    await db.close();
  }
});
