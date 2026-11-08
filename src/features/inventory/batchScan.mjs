export function resolveScannedBatch(batches, warehouse, scanned) {
  const code = scanned.trim();
  if (!warehouse) throw new Error('Chọn kho xuất trước khi quét lô.');
  if (!code) throw new Error('Nhập hoặc quét mã lô.');
  const matches = batches.filter(batch => batch.warehouse === warehouse
    && (batch.id === code || batch.batch_code === code));
  if (matches.length === 0) throw new Error('Không tìm thấy lô còn tồn tại kho đã chọn.');
  if (matches.length > 1) throw new Error('Mã lô không duy nhất; quét UUID của lô.');
  if (!matches[0].ingredient_id) throw new Error('Lô không có mã nguyên liệu.');
  return matches[0];
}
