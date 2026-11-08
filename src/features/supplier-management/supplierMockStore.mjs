export const mockSuppliers = [{ supplier_id: 'mock-supplier', supplier_name: 'Nhà cung cấp mẫu', status: 'ACTIVE' }];
const assessments = [];
const ncrs = [];

const supplierExists = id => mockSuppliers.some(item => item.supplier_id === id);
const validDate = date => /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(`${date}T00:00:00Z`)) && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;
const findRetry = (records, key, payload) => {
  const record = records.find(item => item.key === key);
  if (record && JSON.stringify(record.payload) !== JSON.stringify(payload)) throw new Error('Khóa chống trùng đã được dùng cho nội dung khác.');
  return record;
};
export function getSupplierScore(supplier) {
  const assessment = assessments.find(item => item.payload.supplier === supplier);
  if (!assessment) return null;
  const { start, end, quality, delivery, cooperation } = assessment.payload;
  const count = ncrs.filter(item => item.payload.supplier === supplier && item.payload.date >= start && item.payload.date <= end).length;
  const total = Number(quality) + Number(delivery) + Number(cooperation) + Math.max(0, 10 - 5 * count);
  return { total_score: total, grade: total >= 85 ? 'HANG_A' : total >= 70 ? 'HANG_B' : total >= 50 ? 'HANG_C' : 'HANG_D', ncr_count: count };
}
export function recordSupplierAssessment(key, payload) {
  if (!key || !supplierExists(payload.supplier) || !validDate(payload.start) || !validDate(payload.end) || payload.start > payload.end ||
      [['quality', 40], ['delivery', 30], ['cooperation', 20]].some(([field, max]) => payload[field] === '' || !Number.isFinite(Number(payload[field])) || Number(payload[field]) < 0 || Number(payload[field]) > max)) {
    throw new Error('Điểm hoặc kỳ đánh giá NCC không hợp lệ.');
  }
  if (findRetry(assessments, key, payload)) return;
  assessments.unshift({ key, payload: structuredClone(payload) });
}
export function recordSupplierNcr(key, payload) {
  if (!key || !supplierExists(payload.supplier) || !payload.code?.trim() || !validDate(payload.date) || !payload.location?.trim() || !payload.description?.trim()) throw new Error('Nhập NCC, mã, ngày, kho và nội dung NCR.');
  if (findRetry(ncrs, key, payload)) return;
  if (ncrs.some(item => item.payload.supplier === payload.supplier && item.payload.code.trim() === payload.code.trim())) throw new Error('Mã NCR đã tồn tại cho nhà cung cấp.');
  ncrs.unshift({ key, payload: structuredClone(payload), created_at: new Date().toISOString() });
}
export function listSupplierNcrs() {
  return ncrs.map(({ key, payload, created_at }) => ({ id: key, supplier_id: payload.supplier, report_code: payload.code, incident_date: payload.date, location: payload.location, description: payload.description, created_at }));
}
export function assertSupplierPoAllowed(supplier) {
  if (!supplierExists(supplier)) throw new Error('Nhà cung cấp không tồn tại.');
  if (getSupplierScore(supplier)?.grade === 'HANG_D') throw new Error('NCC hạng D bị khóa tạo hoặc phát hành PO.');
}
