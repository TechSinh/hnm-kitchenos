// Kiểm file định lượng đã điền trước khi nhập (chỉ đọc; lấy danh mục mã từ production bằng dbread).
// Chạy: node scripts/check-bom-file.mjs <file.xlsx> [--offline]  (--offline: bỏ đối chiếu mã NVL)
import { spawnSync } from 'node:child_process';
import { writeFileSync, rmSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const file = process.argv[2];
if (!file || !existsSync(file)) { console.error('Cách dùng: node scripts/check-bom-file.mjs <file.xlsx> [--offline]'); process.exit(2); }
const env = { ...process.env, BOM_FILE: resolve(file) };
const codes = '.bom-codes.tmp.json';
if (!process.argv.includes('--offline')) {
  const r = spawnSync('node', ['scripts/dbread.mjs', 'select ingredient_id from public.hnm_ingredients'], { encoding: 'utf8' });
  const o = r.stdout || '';
  try { writeFileSync(codes, JSON.stringify(JSON.parse(o.slice(o.indexOf('['), o.lastIndexOf(']') + 1)).map((x) => x.ingredient_id))); env.BOM_CODES = resolve(codes); }
  catch { console.error('Không đọc được danh mục mã, chạy tiếp không đối chiếu mã'); }
}
const t = spawnSync('npx', ['vitest', 'run', 'src/features/dishes/bomFileCheck.test.ts'], { env, stdio: 'inherit', shell: true });
rmSync(codes, { force: true });
process.exit(t.status ?? 1);
