#!/usr/bin/env node
/**
 * Chạy TẤT CẢ file test viết bằng `node:test` (những file mà Vitest bỏ sót).
 * Tự dò trên đĩa — không cần danh sách tay, không bỏ rơi file mới thêm.
 *
 * Chạy: node qa/run-node-tests.mjs
 */
import { readdir, readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCAN_DIRS = ['src', 'supabase', 'tests'];

async function collect(dir, acc = []) {
  let entries;
  try {
    entries = await readdir(path.join(ROOT, dir), { withFileTypes: true });
  } catch {
    return acc;
  }
  for (const e of entries) {
    if (e.name === 'node_modules' || e.name === 'dist' || e.name.startsWith('.')) continue;
    const rel = path.join(dir, e.name);
    if (e.isDirectory()) {
      await collect(rel, acc);
    } else if (/\.test\.(m?js|cjs)$/.test(e.name)) {
      const src = await readFile(path.join(ROOT, rel), 'utf8');
      // Chỉ lấy file dùng node:test — file dùng vitest do Vitest phụ trách.
      if (/from\s+['"]node:test['"]/.test(src)) acc.push(rel);
    }
  }
  return acc;
}

const files = [];
for (const d of SCAN_DIRS) await collect(d, files);
files.sort();

if (files.length === 0) {
  console.log('Không tìm thấy test node:test nào.');
  process.exit(0);
}

console.log(`Chạy ${files.length} file test node:test...\n`);
const r = spawnSync(
  process.execPath,
  ['--test', '--test-reporter=spec', ...files],
  { cwd: ROOT, stdio: 'inherit', env: { ...process.env, CI: '1' } },
);
process.exit(r.status ?? 1);
