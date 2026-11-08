import { calculateFoodCost } from './foodCostRules.mjs';
const reports = [];
const submissions = [];
export function listMockReports() { return structuredClone(reports); }
export function listMockRca() { return structuredClone(submissions); }
export function recordMockFoodCost(key, form) {
  const result = calculateFoodCost(form.cost, form.revenue);
  if (!key || !form.kitchen?.trim() || !form.period) throw new Error('Thông tin báo cáo không hợp lệ.');
  const payload = structuredClone(form);
  const prior = reports.find(item => item.id === key);
  if (prior) {
    if (JSON.stringify(prior.payload) !== JSON.stringify(payload)) throw new Error('Khóa chống trùng đã được dùng cho báo cáo khác.');
    return prior;
  }
  const report = { id: key, kitchen: form.kitchen.trim(), report_date: form.period, actual_cost: form.cost, revenue: form.revenue, status: result.status, payload };
  reports.unshift(report);
  return structuredClone(report);
}
export function submitMockRca(key, reportId, data) {
  if (!key || !data.root?.trim() || !data.corrective?.trim() || !data.preventive?.trim()) throw new Error('Cần nhập nguyên nhân gốc, hành động khắc phục và phòng ngừa.');
  const payload = { reportId, root: data.root.trim(), corrective: data.corrective.trim(), preventive: data.preventive.trim() };
  const prior = submissions.find(item => item.idempotency_key === key);
  if (prior) {
    if (JSON.stringify(prior.payload) !== JSON.stringify(payload)) throw new Error('Khóa chống trùng đã được dùng cho báo cáo khác.');
    return structuredClone(prior);
  }
  if (!reports.some(report => report.id === reportId && report.status === 'CRITICAL_VIOLATION') || submissions.some(item => item.report_id === reportId)) throw new Error('Yêu cầu RCA/CAPA không tồn tại hoặc đã trình.');
  const item = { id: key, idempotency_key: key, report_id: reportId, recipient_group: 'ADMIN_BOD', root_cause: payload.root, corrective_action: payload.corrective, preventive_action: payload.preventive, submitted_at: new Date().toISOString(), payload };
  submissions.unshift(item);
  return structuredClone(item);
}
