export const MAX_REVENUE_ROWS = 20000;
export const REVENUE_BATCH_SIZE = 500;

const norm = v => String(v ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
const COLS = {
  file: 'file nguồn', day: 'ngày (theo tên file)', counted: 'tính vào tổng hợp?', row: 'dòng trong file gốc',
  code: 'mã hàng hóa', name: 'tên hàng hóa', group: 'nhóm hàng hóa (gốc)', block: 'khối kinh doanh (quy ước)',
  unit: 'đvt', qty: 'sl bán', price: 'đơn giá sau thuế', amount: 'thành tiền sau thuế',
};

const num = (v, label, line) => {
  const n = typeof v === 'number' ? v : Number(String(v ?? '').trim());
  if (v === '' || v === null || v === undefined || !Number.isFinite(n)) throw new Error(`Dòng ${line}: ${label} không phải số.`);
  return n;
};

// titleText: ô Tổng quan!A1 (lấy tháng/năm); sheetRows: sheet "Dữ liệu gộp" dạng mảng các mảng.
export function parseRevenueRows(titleText, sheetRows) {
  const m = /THÁNG\s*(\d{1,2})\s*\/\s*(\d{4})/i.exec(String(titleText ?? '').normalize('NFC'));
  if (!m) throw new Error('Không đọc được tháng/năm từ tiêu đề sheet "Tổng quan".');
  const month = Number(m[1]); const year = Number(m[2]);
  if (!Array.isArray(sheetRows) || sheetRows.length === 0) throw new Error('Sheet "Dữ liệu gộp" trống.');

  const hIdx = sheetRows.slice(0, 5).findIndex(r => Array.isArray(r) && r.some(c => norm(c) === COLS.file));
  if (hIdx < 0) throw new Error('Không tìm thấy dòng tiêu đề (cột "File nguồn").');
  const header = sheetRows[hIdx].map(norm);
  const at = {}; const missing = [];
  for (const [k, label] of Object.entries(COLS)) { at[k] = header.indexOf(label); if (at[k] < 0) missing.push(label); }
  if (missing.length) throw new Error(`Thiếu cột: ${missing.join(', ')}.`);

  const data = sheetRows.slice(hIdx + 1).filter(r => Array.isArray(r) && r.some(c => String(c ?? '').trim() !== ''));
  if (data.length === 0) throw new Error('Sheet "Dữ liệu gộp" không có dòng dữ liệu.');
  if (data.length > MAX_REVENUE_ROWS) throw new Error(`File quá lớn: ${data.length} dòng (tối đa ${MAX_REVENUE_ROWS}).`);

  const rows = data.map((r, i) => {
    const line = hIdx + 2 + i;
    const dm = /^(\d{1,2})-(\d{1,2})$/.exec(String(r[at.day] ?? '').trim());
    if (!dm) throw new Error(`Dòng ${line}: ngày "${r[at.day]}" không đúng dạng dd-mm.`);
    const d = Number(dm[1]); const mo = Number(dm[2]);
    const iso = `${year}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const t = new Date(`${iso}T00:00:00Z`);
    if (mo !== month || !Number.isFinite(t.getTime()) || t.toISOString().slice(0, 10) !== iso) {
      throw new Error(`Dòng ${line}: ngày ${dm[0]} không thuộc tháng ${month}/${year} hoặc không hợp lệ.`);
    }
    const flag = norm(r[at.counted]);
    if (flag !== 'có' && flag !== 'không') throw new Error(`Dòng ${line}: "Tính vào tổng hợp?" phải là Có hoặc Không.`);
    const source_file = String(r[at.file] ?? '').trim();
    const item_code = String(r[at.code] ?? '').trim();
    if (!source_file || !item_code) throw new Error(`Dòng ${line}: thiếu tên file nguồn hoặc mã hàng.`);
    const source_row = num(r[at.row], 'Dòng trong file gốc', line);
    if (!Number.isInteger(source_row) || source_row <= 0) throw new Error(`Dòng ${line}: "Dòng trong file gốc" phải là số nguyên dương.`);
    const qty = num(r[at.qty], 'SL bán', line);
    const unit_price = num(r[at.price], 'Đơn giá sau thuế', line);
    const amount = num(r[at.amount], 'Thành tiền sau thuế', line);
    if (Math.abs(qty * unit_price - amount) > 1) throw new Error(`Dòng ${line}: thành tiền lệch SL × đơn giá.`);
    return {
      source_file, source_row, sale_date: iso, counted: flag === 'có', item_code,
      item_name: String(r[at.name] ?? '').trim(), raw_group: String(r[at.group] ?? '').trim(),
      business_block: String(r[at.block] ?? '').trim(), unit: String(r[at.unit] ?? '').trim(),
      qty, unit_price, amount,
    };
  });
  return rows;
}

export function toBatches(rows, size = REVENUE_BATCH_SIZE) {
  const out = [];
  for (let i = 0; i < rows.length; i += size) out.push(rows.slice(i, i + size));
  return out;
}
