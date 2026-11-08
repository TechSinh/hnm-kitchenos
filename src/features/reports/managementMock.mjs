const entries = [];
export function listReportsMock() { return structuredClone(entries); }
export function saveReportMock(key, kind, payload) {
  if (!key) throw new Error('Thiếu khóa chống trùng.');
  const existing = entries.find(item => item.id === key);
  if (existing) {
    if (existing.kind !== kind || JSON.stringify(existing.payload) !== JSON.stringify(payload)) throw new Error('Khóa chống trùng đã được dùng cho báo cáo khác.');
    return structuredClone(existing);
  }
  const item = { id: key, kind, payload: structuredClone(payload), created_at: new Date().toISOString() };
  entries.unshift(item);
  return structuredClone(item);
}
export function reportSourcesMock(start, end) {
  const date = timestamp => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(timestamp));
  return {
    ncr: listSupplierNcrs().filter(item => item.incident_date >= start && item.incident_date <= end),
    incidents: listSafetyIncidents().filter(item => date(item.detected_at) >= start && date(item.detected_at) <= end),
  };
}
import { listSupplierNcrs } from '../supplier-management/supplierMockStore.mjs';
import { listSafetyIncidents } from '../qa/foodSafetyIncidentMockStore.mjs';
