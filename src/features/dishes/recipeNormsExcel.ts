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

export interface PriceRow { source_row: number; ingName: string; price: number; effective_date: string; supplier_id: string | null; note: string | null }
export interface WeighRow { source_row: number; ingName: string; weigh_date: string; before_g: number; after_trim_g: number | null; after_cook_g: number | null }

// Ô ngày: Date, số serial Excel, hoặc chữ dd/mm/yyyy. Không đọc được thì trả '' (hàm nhập báo lỗi dòng đó).
export function parseDate(v: unknown): string {
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  if (v instanceof Date) return iso(new Date(Date.UTC(v.getFullYear(), v.getMonth(), v.getDate())));
  if (typeof v === 'number' && v > 20000 && v < 80000) return iso(new Date(Math.round((v - 25569) * 86400000)));
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(String(v ?? '').trim());
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : '';
}
const num = (v: unknown) => (String(v ?? '').trim() === '' ? null : Number(String(v).replace(',', '.')));
const clean = (v: unknown) => String(v ?? '').replace(/\s+/g, ' ').trim();
const isExample = (t: string) => t.toLowerCase().includes('(ví dụ)');

// Sheet GIA: chỉ nhận dòng có "Giá NCC mới" (cột D). Giá tạm (cột C) không có ngày/NCC nên không nhập.
export function parsePriceSheet(sheet: unknown[][]) {
  const prices: PriceRow[] = []; const warnings: string[] = [];
  const h = sheet.findIndex((r) => normName(r?.[0]) === 'nguyên liệu');
  if (h < 0) return { prices, warnings: ['Sheet GIA: thiếu dòng tiêu đề "Nguyên liệu", bỏ qua sheet'] };
  let noDate = 0;
  sheet.slice(h + 1).forEach((r, i) => {
    const name = clean(r?.[0]);
    if (!name || isExample(name) || String(r?.[3] ?? '').trim() === '') return;
    const date = parseDate(r?.[6]);
    if (!date) { noDate++; return; }
    prices.push({ source_row: h + 2 + i, ingName: name, price: Number(num(r[3])), effective_date: date, supplier_id: clean(r[4]) || null, note: clean(r[7]) || null });
  });
  if (noDate) warnings.push(`Sheet GIA: ${noDate} dòng có giá NCC mới nhưng thiếu "Từ ngày", chưa nhập`);
  return { prices, warnings };
}

// Sheet CAN_THU: dòng chưa có ngày và số cân trước thì bỏ qua (ô để trống, không ghi 0).
export function parseWeighSheet(sheet: unknown[][]) {
  const weighings: WeighRow[] = []; const warnings: string[] = [];
  const h = sheet.findIndex((r) => normName(r?.[0]) === 'ngày cân');
  if (h < 0) return { weighings, warnings: ['Sheet CAN_THU: thiếu dòng tiêu đề "Ngày cân", bỏ qua sheet'] };
  sheet.slice(h + 1).forEach((r, i) => {
    const name = clean(r?.[1]);
    if (!name || isExample(name) || (String(r?.[0] ?? '').trim() === '' && String(r?.[2] ?? '').trim() === '')) return;
    weighings.push({ source_row: h + 2 + i, ingName: name, weigh_date: parseDate(r[0]), before_g: Number(num(r[2])),
      after_trim_g: num(r[3]), after_cook_g: num(r[4]) });
  });
  return { weighings, warnings };
}

export async function readNormFile(buf: ArrayBuffer, category: Category) {
  const empty = { dishes: [] as NormDish[], prices: [] as PriceRow[], weighings: [] as WeighRow[], warnings: [] as string[], errors: [] as string[] };
  if (buf.byteLength > MAX_FILE_BYTES) return { ...empty, errors: ['File quá 5 MB'] };
  const XLSX = await import('xlsx');
  const wb = XLSX.read(buf, { type: 'array', cellDates: true });
  const rows = (n: string) => XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[n], { header: 1, defval: '' });
  const out = { ...empty };
  if (wb.Sheets['NHAP_CONG_THUC']) { const r = parseNormSheet(rows('NHAP_CONG_THUC'), category); out.dishes = r.dishes; out.warnings.push(...r.warnings); out.errors.push(...r.errors); }
  else out.warnings.push('Không có sheet NHAP_CONG_THUC: bỏ qua phần công thức (có thể nhập sau khi các bếp điền xong).');
  if (wb.Sheets['GIA']) { const r = parsePriceSheet(rows('GIA')); out.prices = r.prices; out.warnings.push(...r.warnings); }
  else out.warnings.push('Không có sheet GIA: bỏ qua phần giá.');
  if (wb.Sheets['CAN_THU']) { const r = parseWeighSheet(rows('CAN_THU')); out.weighings = r.weighings; out.warnings.push(...r.warnings); }
  else out.warnings.push('Không có sheet CAN_THU: bỏ qua phần cân thử.');
  if (!out.errors.length && !out.dishes.length && !out.prices.length && !out.weighings.length) out.errors.push(`File không có dòng dữ liệu nào để nhập (các sheet đọc được: ${wb.SheetNames.join(', ')}).`);
  return out;
}

export function allNames(dishes: NormDish[], prices: PriceRow[], weighings: WeighRow[]) {
  return [...new Set([...dishes.flatMap((d) => d.rows.map((r) => r.ingName)), ...prices.map((p) => p.ingName), ...weighings.map((w) => w.ingName)])];
}

export function buildPayload(dishes: NormDish[], idByName: Record<string, string>, prices: PriceRow[] = [], weighings: WeighRow[] = []) {
  const id = (n: string) => idByName[n] ?? '';
  const mappings = Object.entries(idByName).filter(([, v]) => v).map(([k, v]) => ({ temp_name: k, ingredient_id: v }));
  const recipes = dishes.map((d) => ({ ...d, rows: d.rows.map((r) => ({ ...r, ingredient_id: id(r.ingName) })) }));
  return {
    recipes, mappings,
    prices: prices.map((p) => ({ ...p, ingredient_id: id(p.ingName) })),
    weighings: weighings.map((w) => ({ ...w, ingredient_id: id(w.ingName) })),
  };
}
