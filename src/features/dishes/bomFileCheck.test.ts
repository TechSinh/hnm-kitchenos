// Kiểm file định lượng đã điền, KHÔNG ghi gì lên server. Chạy qua: node scripts/check-bom-file.mjs <file.xlsx>
// Không có BOM_FILE thì test này bỏ qua (không ảnh hưởng qa:fast).
import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readDinhLuong, findMissingCodes } from './weeklyMenuExcel';

const file = process.env.BOM_FILE;
describe.skipIf(!file)('kiểm file định lượng', () => {
  it('đọc được, đúng định dạng, mã NVL có trong danh mục', async () => {
    const b = readFileSync(file as string);
    const { items, errors } = await readDinhLuong(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
    const sample = items.filter((i) => /VÍ DỤ/i.test(i.dish_name));
    const known = process.env.BOM_CODES && existsSync(process.env.BOM_CODES) ? new Set<string>(JSON.parse(readFileSync(process.env.BOM_CODES, 'utf8'))) : null;
    const missing = known ? findMissingCodes(items, known) : [];
    const problems = [...errors, ...(sample.length ? [`Còn ${sample.length} dòng VÍ DỤ, hãy xoá`] : []), ...(missing.length ? [`Mã NVL không có trong danh mục: ${missing.join(', ')}`] : []), ...(items.length ? [] : ['File không có dòng định lượng nào'])];
    console.log(`Đọc được ${items.length} dòng, ${new Set(items.map((i) => i.dish_name.toLowerCase())).size} món.${known ? '' : ' (chưa đối chiếu mã NVL)'}`);
    expect(problems).toEqual([]);
  });
});
