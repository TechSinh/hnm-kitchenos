// Chặn tái phát: cột lương/PII của `staff` và `hnm_staff_profiles.base_salary` không còn đọc được bằng
// quyền người dùng (migration 20261213150000). `select('*')` hay select cột cấm sẽ lỗi quyền ở production.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BLOCKED = /base_salary|net_income|agree_income|allowances|ot_total_amount|bank_|tax|insurance|id_number|phone|email|hire_date|contract_type|address|dob|birth/;

async function collect(dir, acc = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await collect(full, acc);
    else if (/\.(jsx?|tsx?)$/.test(entry.name) && !/\.test\./.test(entry.name)) acc.push(full);
  }
  return acc;
}

test("đọc staff / hnm_staff_profiles phải liệt kê cột an toàn, không select('*') hay cột lương/PII", async () => {
  const offenders = [];
  for (const file of await collect(SRC)) {
    const text = await readFile(file, 'utf8');
    for (const m of text.matchAll(/\.from\(\s*['"](staff|hnm_staff_profiles)['"]\s*\)\s*\.select\(\s*(?:(['"`])([^'"`]*)\2)?\s*[,)]/g)) {
      const cols = m[3];
      if (cols === undefined || cols.trim() === '*' || BLOCKED.test(cols)) {
        offenders.push(`${path.relative(SRC, file)}: ${m[0].replace(/\s+/g, ' ')}`);
      }
    }
    // Sau .from('staff') / .from('hnm_staff_profiles') xuống dòng rồi mới .select(...)
    for (const m of text.matchAll(/\.from\(\s*['"](staff|hnm_staff_profiles)['"]\s*\)\s*[\r\n]+\s*\.select\(\s*(['"`])([^'"`]*)\2/g)) {
      if (m[3].trim() === '*' || BLOCKED.test(m[3])) offenders.push(`${path.relative(SRC, file)}: ${m[0].replace(/\s+/g, ' ')}`);
    }
  }
  assert.deepEqual(offenders, [], `Còn đọc cột bị chặn: ${offenders.join(' | ')}`);
});

test('nhập nhân sự đi qua fn_upsert_staff, không upsert trực tiếp vào staff', async () => {
  for (const file of await collect(SRC)) {
    const text = await readFile(file, 'utf8');
    assert.ok(!/\.from\(\s*['"]staff['"]\s*\)\s*\.upsert/.test(text), `${path.relative(SRC, file)} upsert trực tiếp vào staff`);
  }
});
