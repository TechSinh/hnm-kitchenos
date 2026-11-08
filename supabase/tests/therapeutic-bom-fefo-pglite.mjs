import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const modulePath = process.env.PGLITE_MODULE;
const { PGlite } = await import(modulePath
  ? pathToFileURL(resolve(modulePath)).href
  : '@electric-sql/pglite');
const db = new PGlite();
const files = [
  'tests/therapeutic-bom-fefo-staging-prefix.sql',
  'migrations/20261107140000_therapeutic_order_batch_qa.sql',
  'migrations/20261109006000_batch_qa_hard_gate.sql',
  'migrations/20261109007000_dish_bom_versions.sql',
  'migrations/20261109009000_fefo_export_v2.sql',
  'migrations/20261109010000_therapeutic_bom_fefo.sql',
  'tests/therapeutic-bom-fefo-staging-suffix.sql',
];

try {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
  `);
  const sql = await Promise.all(files.map((file) => readFile(resolve('supabase', file), 'utf8')));
  for (const part of sql.slice(0, 5)) await db.exec(part);
  const rejected = async (setup, message) => {
    await db.exec(`savepoint guard_test; ${setup}`);
    await assert.rejects(() => db.exec(sql[5]), message);
    await db.exec('rollback to savepoint guard_test; release savepoint guard_test');
  };
  await rejected('grant update on public.ingredients to authenticated', /khóa quyền ghi kho trực tiếp/);
  await rejected(
    `create function public.fn_process_export() returns void language plpgsql as $$ begin return; end $$;
     grant execute on function public.fn_process_export() to authenticated`,
    /khóa các đường ghi kho cũ/,
  );
  await rejected(
    `create function public.fn_deduct_stock_on_sale() returns trigger language plpgsql as $$ begin return new; end $$;
     create trigger old_stock_trigger after update on public.ingredients for each row execute function public.fn_deduct_stock_on_sale()`,
    /hợp nhất trigger trừ kho/,
  );
  await db.exec(sql[5]);
  await db.exec(sql[6]);
  console.log('Clinical BOM FEFO QA transaction checks passed');
} finally {
  await db.close();
}
