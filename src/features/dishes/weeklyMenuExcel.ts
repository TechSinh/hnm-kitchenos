// Đọc sheet Dinh_Luong của file "Thực đơn tuần và gọi đồ" thành các dòng định lượng; không ghi gì lên server.
import { normName } from './weeklyOrder';

export const MAX_FILE_BYTES = 2 * 1024 * 1024;
export const MAX_ROWS = 500;
export const MAX_QTY = 100000;

// Kg lưu theo gram (định lượng g/suất); đơn vị đếm giữ nguyên. Đơn vị khác bị từ chối.
const UNIT_MAP: Record<string, string> = { kg: 'g', 'quả': 'quả', 'cái': 'cái', 'gói': 'gói' };

export interface ImportRow { dish_name: string; ingredient_id: string; quantity_per_serving: number; unit: string }

export function parseDinhLuong(sheet: unknown[][]) {
  const items: ImportRow[] = [];
  const errors: string[] = [];
  const h = sheet.findIndex((r) => normName(r?.[0]) === 'tên món ăn');
  if (h < 0) return { items, errors: ['Thiếu dòng tiêu đề "Tên Món Ăn"'] };
  const head = (sheet[h] as unknown[]).map(normName);
  const col = (prefix: string) => head.findIndex((c) => c.startsWith(prefix));
  const [cDish, cCode, cUnit, cQty] = [col('tên món ăn'), col('mã nvl'), col('đvt'), col('định lượng mới')];
  if ([cDish, cCode, cUnit, cQty].some((c) => c < 0)) {
    return { items, errors: ['Thiếu cột: cần Tên Món Ăn, Mã NVL, ĐVT, Định Lượng Mới'] };
  }
  const data = sheet.slice(h + 1).filter((r) => r?.some((c) => String(c ?? '').trim() !== ''));
  if (data.length > MAX_ROWS) return { items, errors: [`Quá ${MAX_ROWS} dòng (có ${data.length})`] };
  const seen = new Set<string>();
  data.forEach((r, i) => {
    const line = h + 2 + i;
    const dish = String(r[cDish] ?? '').replace(/\s+/g, ' ').trim();
    const code = String(r[cCode] ?? '').trim();
    const qty = Number(r[cQty]);
    const unit = UNIT_MAP[String(r[cUnit] ?? '').trim().toLowerCase()];
    if (!dish) return errors.push(`Dòng ${line}: thiếu tên món`);
    if (!code) return errors.push(`Dòng ${line}: thiếu mã nguyên liệu`);
    if (!Number.isFinite(qty) || qty <= 0 || qty > MAX_QTY) return errors.push(`Dòng ${line}: định lượng không hợp lệ`);
    if (!unit) return errors.push(`Dòng ${line}: đơn vị "${r[cUnit]}" chưa hỗ trợ (Kg, quả, cái, gói)`);
    const key = `${normName(dish)}|${code}`;
    if (seen.has(key)) return errors.push(`Dòng ${line}: trùng món "${dish}" với mã ${code}`);
    seen.add(key);
    items.push({ dish_name: dish, ingredient_id: code, quantity_per_serving: qty, unit });
  });
  return { items, errors };
}

export const findMissingCodes = (items: ImportRow[], known: Set<string>) =>
  [...new Set(items.map((i) => i.ingredient_id).filter((c) => !known.has(c)))].sort();

export async function readDinhLuong(buf: ArrayBuffer) {
  if (buf.byteLength > MAX_FILE_BYTES) return { items: [], errors: ['File quá 2 MB'] };
  const XLSX = await import('xlsx');
  const wb = XLSX.read(buf, { type: 'array' });
  const ws = wb.Sheets['Dinh_Luong'];
  if (!ws) return { items: [], errors: ['Thiếu sheet Dinh_Luong'] };
  return parseDinhLuong(XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' }));
}
