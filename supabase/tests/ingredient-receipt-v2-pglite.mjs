import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const modulePath = process.env.PGLITE_MODULE;
const { PGlite } = await import(modulePath ? pathToFileURL(resolve(modulePath)).href : '@electric-sql/pglite');
const db = new PGlite();
try {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
  `);
  const paths = ['tests/ingredient-receipt-v2-prefix.sql', 'migrations/20261109011000_atomic_ingredient_receipt.sql', 'tests/ingredient-receipt-v2-suffix.sql'];
  const sql = await Promise.all(paths.map((path) => readFile(resolve('supabase', path), 'utf8')));
  await db.exec(sql.join('\n'));
  console.log('Atomic ingredient receipt SQL checks passed');
} finally {
  await db.close();
}
