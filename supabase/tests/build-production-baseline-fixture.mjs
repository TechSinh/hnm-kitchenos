// Dựng fixture baseline CHỈ DÙNG CHO PGLITE từ kết quả của
// supabase/diagnostics/forward_migration_baseline_export.sql (xuất JSON từ SQL Editor).
// Cách dùng: node supabase/tests/build-production-baseline-fixture.mjs <đường-dẫn-tệp-json>
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const FIRST_FORWARD_MIGRATION = '20261128000001';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const migrationsDir = join(root, 'supabase', 'migrations');
const outputFile = join(root, 'supabase', 'tests', 'local-production-baseline-fixture.sql');

const inputFile = process.argv[2];
if (!inputFile) {
  console.error('Thiếu đường dẫn tệp JSON xuất từ forward_migration_baseline_export.sql.');
  process.exit(1);
}

const rows = JSON.parse((await readFile(resolve(inputFile), 'utf8')).replace(/^\uFEFF/, ''));
const parse = value => (typeof value === 'string' ? JSON.parse(value) : value) || [];
const ident = name => (/^[a-z_][a-z0-9_]*$/.test(name) ? name : `"${name.replace(/"/g, '""')}"`);

// Cột và chỉ mục do chính các migration cần kiểm tra tạo ra phải được loại khỏi baseline,
// nếu không fixture sẽ che mất lỗi của các migration đó.
const forwardNames = (await readdir(migrationsDir))
  .filter(name => name.endsWith('.sql') && name.slice(0, 14) >= FIRST_FORWARD_MIGRATION)
  .sort();
const forwardSql = (await Promise.all(forwardNames.map(name => readFile(join(migrationsDir, name), 'utf8'))))
  .join('\n')
  .replace(/--[^\n]*/g, '');
const forwardColumns = new Map();
for (const statement of forwardSql.matchAll(
  /alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?public\.([a-z_][a-z0-9_]*)([^;]*);/gi,
)) {
  const table = statement[1].toLowerCase();
  for (const column of statement[2].matchAll(/add\s+column\s+(?:if\s+not\s+exists\s+)?"?([a-z_][a-z0-9_]*)"?/gi)) {
    if (!forwardColumns.has(table)) forwardColumns.set(table, new Set());
    forwardColumns.get(table).add(column[1].toLowerCase());
  }
}

const columnType = column => (column.builtin_type ? column.type : column.is_array ? 'text[]' : 'text');
const columnSql = (column, withNotNull) =>
  `${ident(column.name)} ${columnType(column)}` +
  (column.generated ? ` generated always as (${column.generated}) stored` : '') +
  (withNotNull && column.not_null && !column.generated ? ' not null' : '');
const referencedColumns = definition =>
  (/\(([^)]*)\)/.exec(definition)?.[1] || '').split(',').map(part => part.trim().replace(/"/g, '').toLowerCase());

const output = [
  '-- CHỈ DÙNG CHO KIỂM THỬ PGLITE LOCAL. Không áp dụng lên Supabase.',
  '-- Tệp SINH TỰ ĐỘNG bởi supabase/tests/build-production-baseline-fixture.mjs từ catalog production',
  `-- (chỉ đọc). Mô phỏng cấu trúc các bảng mà migration từ ${FIRST_FORWARD_MIGRATION} trở đi tham chiếu.`,
  '-- Giới hạn: kiểu tự định nghĩa (enum) được thay bằng text; không có DEFAULT, CHECK, khóa ngoại, RLS, trigger.',
  '-- Đã loại các cột/chỉ mục do chính các migration cần kiểm tra tạo ra để xấp xỉ trạng thái trước khi chạy.',
  '',
];
const summary = { tables: 0, columns: 0, removedColumns: [], skippedIndexes: [] };

for (const row of [...rows].sort((a, b) => a.table_name.localeCompare(b.table_name))) {
  if (!row.exists_in_db) continue;
  const table = row.table_name;
  const removed = forwardColumns.get(table) || new Set();
  const columns = parse(row.columns).filter(column => {
    if (!removed.has(column.name.toLowerCase())) return true;
    summary.removedColumns.push(`${table}.${column.name}`);
    return false;
  });
  const present = new Set(columns.map(column => column.name.toLowerCase()));
  const constraints = parse(row.key_constraints).filter(definition =>
    referencedColumns(definition).every(name => present.has(name)),
  );

  summary.tables += 1;
  summary.columns += columns.length;
  output.push(`create table if not exists public.${ident(table)} (`);
  output.push([...columns.map(column => `  ${columnSql(column, true)}`), ...constraints.map(c => `  ${c}`)].join(',\n'));
  output.push(');');
  // Bảng đã có sẵn từ chuỗi migration cũ: chỉ bổ sung cột còn thiếu, không ép NOT NULL lên dữ liệu thử.
  for (const column of columns) {
    output.push(`alter table public.${ident(table)} add column if not exists ${columnSql(column, false)};`);
  }
  for (const definition of parse(row.extra_unique_indexes)) {
    const indexName = /INDEX\s+("?[^\s"]+"?)\s+ON/i.exec(definition)?.[1].replace(/"/g, '') || '';
    if (!indexName || forwardSql.includes(indexName)) {
      summary.skippedIndexes.push(indexName || definition);
      continue;
    }
    output.push(`${definition.replace(/^CREATE UNIQUE INDEX /i, 'create unique index if not exists ')};`);
  }
  output.push('');
}

await writeFile(outputFile, output.join('\n'), 'utf8');
console.log(`Đã ghi ${summary.tables} bảng, ${summary.columns} cột vào ${outputFile}`);
console.log(`Cột loại bỏ vì do migration cần kiểm tra tạo: ${summary.removedColumns.join(', ') || 'không có'}`);
console.log(`Chỉ mục bỏ qua vì do migration cần kiểm tra tạo: ${summary.skippedIndexes.join(', ') || 'không có'}`);
