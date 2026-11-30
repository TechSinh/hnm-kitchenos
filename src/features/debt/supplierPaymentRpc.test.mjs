import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const srcDir = fileURLToPath(new URL('../../', import.meta.url));
const DIRECT_WRITE = /\.from\(\s*['"](?:hnm_)?supplier_payments['"]\s*\)\s*\.(?:insert|update|upsert|delete)\b/;

async function sourceFiles(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await sourceFiles(full)));
    else if (/\.(?:jsx?|tsx?)$/.test(entry.name) && !/\.test\./.test(entry.name)) files.push(full);
  }
  return files;
}

test('giao diện không ghi trực tiếp vào bảng thanh toán nhà cung cấp', async () => {
  const offenders = [];
  for (const file of await sourceFiles(srcDir)) {
    if (DIRECT_WRITE.test(await readFile(file, 'utf8'))) offenders.push(file.slice(srcDir.length));
  }
  assert.deepEqual(offenders, []);
});

test('ghi nhận thanh toán nhà cung cấp đi qua RPC kèm khóa idempotency', async () => {
  const summary = await readFile(new URL('../inventory/DebtReconciliation.jsx', import.meta.url), 'utf8');
  const perPo = await readFile(new URL('./useDebtData.js', import.meta.url), 'utf8');
  assert.match(summary, /rpc\('fn_record_hnm_supplier_payment'/);
  assert.match(summary, /p_idempotency_key: paymentRequest\.current\.key/);
  assert.match(perPo, /rpc\('fn_record_po_supplier_payment'/);
  assert.match(perPo, /p_idempotency_key: paymentRequest\.current\.key/);
});
