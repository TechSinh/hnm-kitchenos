import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const modulePath = process.env.PGLITE_MODULE;
const { PGlite } = await import(modulePath
  ? pathToFileURL(resolve(modulePath)).href
  : '@electric-sql/pglite');
const db = new PGlite();
try {
  await db.exec(`
    create role authenticated;
    create table dishes(id uuid primary key, name text);
    create table ingredients(ingredient_id uuid primary key, unit text, stock_quantity numeric(14,3));
    create table inventory_batches(id uuid primary key, ingredient_id uuid references ingredients(ingredient_id), qty numeric(14,3));
    create table stock_exports(export_id uuid primary key);
    create table production_batches(batch_id uuid primary key);
    alter table ingredients enable row level security;
    create policy test_read on ingredients for select using (true);
    grant select on ingredients to authenticated;
    create function fn_start_production(p_batch_id uuid, p_items jsonb)
      returns uuid language sql security definer as $$ select p_batch_id $$;
  `);
  const script = await readFile(resolve('supabase', 'diagnostics', 'bom_schema_preflight.sql'), 'utf8');
  const result = await db.exec(script);
  assert.equal(result.length, 7);
  const column = (table, name) => result[0].rows.find(r => r.table_name === table && r.column_name === name);
  assert.equal(column('dishes', 'id').udt_name, 'uuid');
  assert.equal(column('dishes', 'dish_id').column_status, 'MISSING');
  assert.equal(column('ingredients', 'ingredient_id').udt_name, 'uuid');
  assert.equal(column('ingredients', 'stock_quantity').numeric_scale, 3);
  assert.ok(result[1].rows.some(r => r.table_name === 'inventory_batches' && r.constraint_type === 'f'));
  assert.ok(result[2].rows.some(r => r.tablename === 'dishes'));
  assert.ok(result[3].rows.some(r => r.table_name === 'ingredients' && r.rls_enabled && r.policy_name === 'test_read'));
  assert.ok(result[4].rows.some(r => r.table_name === 'ingredients' && r.authenticated_select && !r.authenticated_update));
  assert.ok(result[6].rows.some(r => r.function_name === 'fn_start_production' && r.security_definer));
  assert.equal((await db.query('select count(*)::int as n from ingredients')).rows[0].n, 0);
  console.log('Read-only BOM schema preflight checks passed');
} finally {
  await db.close();
}
