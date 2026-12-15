// Audit chi doc: kiem tra cot ingredient_code va xac thuc ket noi dich.
// Chi SELECT, khong ghi, khong in secret/connection string.
import { readFile } from 'node:fs/promises';
import pg from 'pg';

function parseEnv(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq === -1) continue;
    const k = t.slice(0, eq).trim().replace(/^\uFEFF/, '');
    out[k] = t.slice(eq + 1).trim();
  }
  return out;
}

const envLocal = parseEnv(await readFile('.env.local', 'utf8').catch(() => ''));
let envAudit = {};
try { envAudit = parseEnv(await readFile('.env.audit.local', 'utf8')); } catch { /* chưa co file */ }
const envTest = parseEnv(await readFile('.env.test', 'utf8').catch(() => ''));

const prodUrl = envLocal.VITE_SUPABASE_URL || '';
// Uu tien AUDIT_DATABASE_URL (production) khi co; khong dung .env.test lam mac dinh.
const testDbUrl = envAudit.AUDIT_DATABASE_URL || '';
const prodRef = (prodUrl.match(/https:\/\/([a-z0-9]+)\.supabase\.co/) || [])[1] || 'unknown';
const dbHostHint = (() => {
  try {
    const u = new URL(testDbUrl.replace(/^postgresql:\/\//, 'http://'));
    return u.hostname.replace(/^[a-z0-9]+(?=\.supabase\.co)/, '<ref>');
  } catch { return 'unparsable'; }
})();

console.log('prod ref from .env.local:', prodRef);
console.log('AUDIT_DATABASE_URL host (redacted):', dbHostHint);
console.log('audit var present:', Boolean(envAudit.AUDIT_DATABASE_URL));

if (!testDbUrl) {
  console.error('NO_AUDIT_DATABASE_URL: chua co .env.audit.local (AUDIT_DATABASE_URL). Khong dung .env.test thay the.');
  process.exit(2);
}

const client = new pg.Client({ connectionString: testDbUrl, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  const idRes = await client.query(`select current_database() as db, (select count(*) from public.ingredients) as ingredients_n`);
  console.log('identity:', JSON.stringify(idRes.rows));

  const cols = await client.query(`
    select table_name, column_name, data_type, udt_name, is_nullable
    from information_schema.columns
    where table_schema = 'public'
      and table_name in ('ingredients','inventory_batches','dish_bom_items','dish_bom_versions','fefo_export_allocations','fefo_export_requests','stock_exports')
      and column_name in ('ingredient_id','ingredient_code','bom_version_id','batch_id','export_id','qty','stock_quantity')
    order by table_name, ordinal_position
  `);
  console.log('columns:'); for (const r of cols.rows) console.log(' ', r.table_name, r.column_name, r.data_type, '(' + r.udt_name + ')', 'nullable=' + r.is_nullable);

  const counts = await client.query(`
    select (select count(*) from public.ingredients) as ingredients,
           (select count(*) from public.inventory_batches) as batches,
           (select count(*) from public.dish_bom_items) as bom_items,
           (select count(*) from public.fefo_export_allocations) as fefo_allocs,
           (select count(*) from public.dishes) as dishes
  `);
  console.log('counts:', JSON.stringify(counts.rows[0]));

  const fk = await client.query(`
    select conrelid::regclass::text as bang_con, conname, pg_get_constraintdef(oid) as dinh_nghia
    from pg_constraint
    where confrelid = 'public.ingredients'::regclass and contype = 'f'
    order by bang_con
  `);
  console.log('FK into ingredients:', fk.rows.length, 'rows');
  for (const r of fk.rows) console.log(' ', r.bang_con, r.conname);

  const pk = await client.query(`
    select tc.table_name, kcu.column_name, kcu.ordinal_position
    from information_schema.table_constraints tc
    join information_schema.key_column_usage kcu
      on tc.constraint_name = kcu.constraint_name and tc.table_schema = kcu.table_schema
    where tc.constraint_type = 'PRIMARY KEY' and tc.table_schema = 'public'
      and tc.table_name in ('dish_bom_items','fefo_export_allocations','ingredients','inventory_batches')
    order by tc.table_name, kcu.ordinal_position
  `);
  console.log('PKs:'); for (const r of pk.rows) console.log(' ', r.table_name, '#'+r.ordinal_position, r.column_name);
} finally {
  await client.end();
}
