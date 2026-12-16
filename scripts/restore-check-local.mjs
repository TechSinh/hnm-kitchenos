// Thử khôi phục bản backup mới nhất vào Postgres LOCAL (Docker) rồi đối chiếu số dòng từng bảng với chính file data.sql.
// Chạy: node scripts/restore-check-local.mjs [thư-mục-backup] [--keep]
// An toàn: chỉ tạo/xoá database tạm "restore_check" trong container supabase_db_hnm-kitchenos; KHÔNG đụng database
// "postgres" của local dev, KHÔNG kết nối production, không in nội dung dữ liệu (chỉ tên bảng và số dòng).
// Cần Docker + `npx supabase start` đang chạy. Backup chứa dữ liệu nhạy cảm: script chỉ đọc file, không sao chép đi đâu.
import { readdirSync, readFileSync, existsSync, createReadStream } from 'node:fs';
import { join } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

const CONTAINER = 'supabase_db_hnm-kitchenos';
const ROOT = 'C:/HNM_Backups';
const KEEP = process.argv.includes('--keep');
const argDir = process.argv.slice(2).find((a) => !a.startsWith('--'));

const latest = () =>
  readdirSync(ROOT, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^\d{4}-\d{2}-\d{2}$/.test(d.name) && existsSync(join(ROOT, d.name, 'data.sql')))
    .map((d) => d.name).sort().pop();
const dir = argDir || (latest() && join(ROOT, latest()));
if (!dir || !existsSync(join(dir, 'data.sql'))) { console.error('Không tìm thấy bản backup (cần data.sql + schema.sql).'); process.exit(2); }
console.log('Bản backup:', dir);

const psql = (db, args, stdin) =>
  new Promise((resolve) => {
    const p = spawn('docker', ['exec', '-i', CONTAINER, 'psql', '-U', 'postgres', '-d', db, '-X', '-q', ...args], { stdio: [stdin ? 'pipe' : 'ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (err += d));
    if (stdin) createReadStream(stdin).pipe(p.stdin);
    p.on('close', (code) => resolve({ code, out, err }));
  });

if (spawnSync('docker', ['exec', CONTAINER, 'true']).status !== 0) { console.error(`Container ${CONTAINER} chưa chạy (npx supabase start).`); process.exit(2); }

// 1) Số dòng mong đợi: đếm trong các khối COPY của data.sql
const expected = new Map();
let cur = null;
for (const line of readFileSync(join(dir, 'data.sql'), 'utf8').split('\n')) {
  const m = line.match(/^COPY ((?:"?[\w]+"?)\.(?:"?[\w]+"?)) \(/);
  if (m) { cur = m[1].replace(/"/g, ''); expected.set(cur, 0); continue; }
  if (cur && line === '\\.') { cur = null; continue; }
  if (cur) expected.set(cur, expected.get(cur) + 1);
}
console.log(`data.sql có ${expected.size} bảng, ${[...expected.values()].reduce((a, b) => a + b, 0)} dòng.`);

// 2) Khôi phục vào database tạm
await psql('postgres', ['-c', 'drop database if exists restore_check']);
const created = await psql('postgres', ['-c', 'create database restore_check']);
if (created.code !== 0) { console.error('Không tạo được restore_check:', created.err.slice(0, 300)); process.exit(2); }
// Khung Supabase (schema auth/storage + extension) sao từ local để schema.sql/data.sql có chỗ bám; không có dữ liệu.
await psql('restore_check', ['-c', 'create schema if not exists extensions; create extension if not exists pgcrypto with schema extensions; create extension if not exists "uuid-ossp" with schema extensions; create schema if not exists vault;']);
const scaffold = spawnSync('docker', ['exec', CONTAINER, 'sh', '-c', 'pg_dump -U postgres -s -n auth -n storage postgres | psql -U postgres -d restore_check -q -v ON_ERROR_STOP=0'], { encoding: 'utf8' });
console.log('Dựng khung auth/storage:', scaffold.status === 0 ? 'xong' : 'lỗi ' + String(scaffold.stderr).slice(0, 120));
const errors = [];
for (const f of ['roles.sql', 'schema.sql', 'data.sql']) {
  const file = join(dir, f);
  if (!existsSync(file)) continue;
  const r = await psql('restore_check', ['-v', 'ON_ERROR_STOP=0'], file);
  const errs = r.err.split('\n').filter((l) => /ERROR:/.test(l));
  errors.push(...errs.map((e) => `${f}: ${e.replace(/^.*ERROR:\s*/, '').slice(0, 140)}`));
  console.log(`Nạp ${f}: ${errs.length} lỗi`);
}
if (errors.length) console.log('Lỗi mẫu (tối đa 8, thường do schema Supabase quản lý khác bản local):\n  ' + [...new Set(errors)].slice(0, 8).join('\n  '));

// 3) Đối chiếu số dòng
let bad = 0;
for (const [table, want] of expected) {
  const [schema, name] = table.split('.');
  const r = await psql('restore_check', ['-tA', '-c', `select count(*) from "${schema}"."${name}"`]);
  const got = r.code === 0 ? Number(r.out.trim()) : null;
  if (got !== want) { bad++; console.log(`LỆCH ${table}: backup ${want}, sau khôi phục ${got ?? 'không có bảng'}`); }
}
console.log(bad === 0 ? `ĐẠT: ${expected.size}/${expected.size} bảng khớp số dòng.` : `KHÔNG ĐẠT: ${bad}/${expected.size} bảng lệch.`);
if (!KEEP) await psql('postgres', ['-c', 'drop database if exists restore_check']);
process.exit(bad === 0 ? 0 : 1);
