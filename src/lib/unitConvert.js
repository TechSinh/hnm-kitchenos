// Quy đổi lượng sang đơn vị kho. shortcut: chỉ cặp kg <-> g (khớp fn_normalize_alloc_units ở server); đơn vị khác giữ nguyên, thêm cặp khi có nhu cầu thật.
const norm = (u) => String(u ?? '').trim().toLowerCase();

export function toStockQty(qty, fromUnit, stockUnit) {
  const n = Number(qty) || 0;
  const f = norm(fromUnit);
  const s = norm(stockUnit);
  if (f === 'kg' && s === 'g') return Math.round(n * 1000 * 1000) / 1000;
  if (f === 'g' && s === 'kg') return Math.round(n) / 1000;
  return n;
}
