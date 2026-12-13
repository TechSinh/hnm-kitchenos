// Khóa ranh giới hai dòng hàng: RM/AC (nguyên liệu bếp, theo BOM) KHÔNG được xuất hiện trên POS;
// POS chỉ bán FB/RT/MD. Ranh giới tách theo bảng: màn POS không được truy vấn bảng nguyên liệu.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';

const POS_DIR = new URL('./', import.meta.url);
const INGREDIENT_TABLES = ['ingredients', 'hnm_ingredients', 'inventory_batches', 'hnm_inventory_batches'];

test('màn hình POS không truy vấn bảng nguyên liệu RM/AC', async () => {
  const files = (await readdir(POS_DIR)).filter((name) => /\.(jsx?|tsx?)$/.test(name) && !/\.test\./.test(name));
  assert.ok(files.length > 0, 'phải tìm thấy file POS để kiểm');

  const violations = [];
  for (const file of files) {
    const source = await readFile(new URL(file, POS_DIR), 'utf8');
    for (const table of INGREDIENT_TABLES) {
      if (new RegExp(`\\.from\\(\\s*['"\`]${table}['"\`]\\s*\\)`).test(source)) violations.push(`${file} -> ${table}`);
    }
  }
  assert.deepEqual(violations, [], `POS đang đọc bảng nguyên liệu: ${violations.join(', ')}`);
});

test('POS lấy danh mục bán lẻ từ hnm_menu_items và hnm_products', async () => {
  const sources = await Promise.all(
    ['PosTerminal.tsx', 'Floor2POSScreen.jsx', 'MartCatalog.jsx'].map((f) => readFile(new URL(f, POS_DIR), 'utf8')),
  );
  const joined = sources.join('\n');
  assert.match(joined, /\.from\('hnm_menu_items'\)/);
  assert.match(joined, /\.from\('hnm_products'\)/);
});
