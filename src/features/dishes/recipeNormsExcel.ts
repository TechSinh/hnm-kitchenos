// Đọc sheet NHAP_CONG_THUC của file định mức V5 thành payload cho fn_import_recipe_norms; không ghi gì lên server.
import { normName } from './weeklyOrder';

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export type Category = 'Bệnh lý' | 'Căn tin';
export interface NormRow { source_row: number; ingName: string; quantity: number; unit: string; weigh_state: string }
export interface NormDish { dish_name: string; category: Category; weekdays: number[] | null; weekday_label: string | null; rows: NormRow[] }

const WEIGH: Record<string, string> = { 'sống chưa sơ chế': 'RAW', 'đã sơ chế': 'TRIMMED', 'đã nấu chín': 'COOKED' };

// "Thứ 2+6" -> [1,6]; "Chủ Nhật" -> [7]; không đổi được ra thứ (TĐ1, Sheet1...) -> null, không đoán.
export function parseWeekdays(label: string): number[] | null {
  const parts = normName(label).replace(/^thứ\s*/, '').split(/[+\-;,\s]+/).filter((p) => p && p !== 'nhật');
  const days = parts.map((p) => (p === 'cn' || p === 'chủ' ? 7 : /^[2-7]$/.test(p) ? Number(p) - 1 : NaN));
  if (!days.length || days.some(Number.isNaN)) return null;
  return [...new Set(days)].sort((x, y) => x - y);
}

export function parseNormSheet(sheet: unknown[][], category: Category) {
  const dishes = new Map<string, NormDish>();
  const warnings: string[] = [];
  const h = sheet.findIndex((r) => normName(r?.[1]) === 'nguyên liệu');
  if (h < 0) return { dishes: [], warnings, errors: ['Thiếu dòng tiêu đề (cột B "Nguyên liệu")'] };
  sheet.slice(h + 1).forEach((r, i) => {
    const line = h + 2 + i;
    const a = String(r?.[0] ?? '').replace(/\s+/g, ' ').trim();
    const ing = String(r?.[1] ?? '').replace(/\s+/g, ' ').trim();
    if (!a && !ing) return;
    if (a.toLowerCase().includes('(ví dụ)')) return;
    const m = category === 'Bệnh lý' ? /thực đơn\s*([^)]+)\)/i.exec(String(r?.[6] ?? '')) : null;
    const label = m ? m[1].trim().replace(/;$/, '') : null;
    const weekdays = label ? parseWeekdays(label) : null;
    if (label && !weekdays) warnings.push(`Dòng ${line}: nhãn thực đơn "${label}" không đổi được ra thứ, bỏ qua mẫu thứ`);
    const name = label ? `${a} (${label})` : a;
    const unit = String(r?.[7] ?? '').trim();
    const d = dishes.get(name) ?? { dish_name: name, category, weekdays, weekday_label: label, rows: [] };
    d.rows.push({
      source_row: line, ingName: ing, quantity: Number(r?.[2]),
      unit: unit.toLowerCase() === 'kg' ? 'g' : unit, // file ghi số gam, cột H là đơn vị kho
      weigh_state: WEIGH[normName(r?.[3])] ?? '',
    });
    dishes.set(name, d);
  });
  return { dishes: [...dishes.values()], warnings, errors: [] as string[] };
}

export async function readNormFile(buf: ArrayBuffer, category: Category) {
  if (buf.byteLength > MAX_FILE_BYTES) return { dishes: [], warnings: [], errors: ['File quá 5 MB'] };
  const XLSX = await import('xlsx');
  const ws = XLSX.read(buf, { type: 'array' }).Sheets['NHAP_CONG_THUC'];
  if (!ws) return { dishes: [], warnings: [], errors: ['Thiếu sheet NHAP_CONG_THUC'] };
  return parseNormSheet(XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' }), category);
}

export function buildPayload(dishes: NormDish[], idByName: Record<string, string>) {
  const mappings = Object.entries(idByName).filter(([, id]) => id).map(([k, id]) => ({ temp_name: k, ingredient_id: id }));
  const recipes = dishes.map((d) => ({
    ...d, rows: d.rows.map((r) => ({ ...r, ingredient_id: idByName[r.ingName] ?? '' })),
  }));
  return { recipes, mappings };
}
