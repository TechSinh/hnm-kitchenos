// Đọc production CHỈ ĐỌC: node scripts/dbread.mjs "<SQL>"   hoặc   node scripts/dbread.mjs -f <file.sql>
// Luôn gọi `supabase db query --remote --read-only` (cứng trong mã, không có cách bỏ cờ), từ chối câu có từ khoá ghi,
// rồi in các dòng kết quả dạng JSON gọn (UTF-8, bỏ \r). Chỉ một câu lệnh mỗi lần.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';

const args = process.argv.slice(2);
const sql = args[0] === '-f' ? readFileSync(args[1], 'utf8') : args.join(' ');
if (!sql.trim()) { console.error('Cách dùng: node scripts/dbread.mjs "<SQL>" | -f <file.sql>'); process.exit(2); }

// Bỏ chuỗi '...' và chú thích trước khi dò từ khoá, để ilike '%create%' vẫn được phép.
const bare = sql.replace(/'(?:[^']|'')*'/g, "''").replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
const bad = bare.match(/\b(insert|update|delete|drop|alter|create|grant|revoke|truncate|copy|call|do|vacuum|reindex|comment|set|reset|lock|notify|listen|refresh|merge|execute|security\s+label)\b/i);
if (bad) { console.error(`Từ chối: câu có từ khoá ghi/đổi "${bad[0]}". Script này chỉ đọc.`); process.exit(2); }
if (bare.replace(/;\s*$/, '').includes(';')) { console.error('Từ chối: chỉ một câu lệnh mỗi lần.'); process.exit(2); }

// Windows: supabase là .cmd nên cần shell, mà shell làm vỡ dấu cách/% trong SQL -> đưa SQL qua file tương đối (không có dấu cách).
const tmp = `.dbread-${process.pid}.sql`;
writeFileSync(tmp, sql);
const r = spawnSync('supabase', ['db', 'query', '--remote', '--read-only', '-f', tmp], { encoding: 'utf8', shell: process.platform === 'win32', windowsHide: true });
rmSync(tmp, { force: true });
if (r.error) { console.error('Không chạy được supabase:', r.error.message); process.exit(1); }
const out = r.stdout || '';
const i = out.indexOf('{'), j = out.lastIndexOf('}');
if (r.status !== 0 || i < 0) { console.error((r.stderr || out).slice(0, 1500)); process.exit(r.status || 1); }
const { rows } = JSON.parse(out.slice(i, j + 1));
console.log(JSON.stringify(rows ?? [], (k, v) => (typeof v === 'string' ? v.replace(/\r/g, '') : v), 1));
