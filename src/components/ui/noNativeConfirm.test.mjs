// Chặn tái phát: mọi xác nhận phải đi qua confirmAction/useConfirm (hộp thoại chạm được, nêu chi tiết),
// không dùng window.confirm / confirm() gốc của trình duyệt (bị chặn trên kiosk/PWA, không nêu mã phiếu).
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
// Duy nhất ConfirmDialog.tsx được phép chạm window.confirm (đường lui khi chưa có ConfirmHost).
const ALLOWED = new Set([path.join('components', 'ui', 'ConfirmDialog.tsx')]);

async function collect(dir, acc = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await collect(full, acc);
    else if (/\.(jsx?|tsx?)$/.test(entry.name) && !/\.test\./.test(entry.name)) acc.push(full);
  }
  return acc;
}

test('không còn window.confirm / confirm() / prompt() / alert() gốc ngoài ConfirmDialog', async () => {
  const offenders = [];
  for (const file of await collect(SRC)) {
    const rel = path.relative(SRC, file);
    if (ALLOWED.has(rel)) continue;
    const lines = (await readFile(file, 'utf8')).split(/\r?\n/);
    lines.forEach((line, index) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
      if (/(^|[^.\w])(window\.)?confirm\(/.test(line) && !/await\s+confirm\(/.test(line) && !/\(await confirmAction\(/.test(line)) {
        offenders.push(`${rel}:${index + 1}`);
      }
      if (/(^|[^.\w])(window\.)?prompt\(/.test(line)) offenders.push(`${rel}:${index + 1} (prompt)`);
      if (/(^|[^.\w])(window\.)?alert\(/.test(line) && !/role=/.test(line)) offenders.push(`${rel}:${index + 1} (alert)`);
    });
  }
  assert.deepEqual(offenders, [], `Còn xác nhận gốc của trình duyệt: ${offenders.join(', ')}`);
});
