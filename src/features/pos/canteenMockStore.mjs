import { canteenMilestones, milestoneLate, reconcileShift } from './canteenRules.mjs';
const records = [];
const reconciliations = [];
export function getMockPosSummary(floor) {
  if (![2,4].includes(Number(floor))) throw new Error('Tầng đối soát không hợp lệ.');
  return Number(floor) === 2 ? { revenue: '10000', transaction_count: 2, unassigned_count: 1 } : { revenue: '4000', transaction_count: 1, unassigned_count: 1 };
}
export function listMockReconciliations(date, floor) {
  return structuredClone(reconciliations.filter(item => item.shift_date === date && item.floor === Number(floor)));
}
export function recordMockReconciliation(key, date, floor, form, now = new Date()) {
  if (!key || !/^\d{4}-\d{2}-\d{2}$/.test(date) || ![2,4].includes(Number(floor)) || !Number.isFinite(now.getTime())) throw new Error('Thông tin đối soát không hợp lệ.');
  const payload = { date, floor: Number(floor), opening: form.opening, cash: form.cash, transfer: form.transfer };
  const previous = reconciliations.find(item => item.id === key);
  if (previous) {
    if (JSON.stringify(previous.payload) !== JSON.stringify(payload)) throw new Error('Khóa chống trùng đã được dùng cho phiếu khác.');
    return structuredClone(previous);
  }
  if (now.getTime() < Date.parse(`${date}T13:00:00+07:00`)) throw new Error('Chỉ ghi đối soát sau khi kết thúc ca trưa 13:00.');
  const summary = getMockPosSummary(floor);
  const variance = reconcileShift({ ...form, revenue: summary.revenue });
  const item = { id:key, shift_date:date, floor:Number(floor), opening_cash:form.opening, counted_cash:form.cash, transfer_amount:form.transfer, pos_revenue:summary.revenue, transaction_count:summary.transaction_count, unassigned_count:summary.unassigned_count, variance_amount:variance, created_at:now.toISOString(), payload };
  reconciliations.unshift(item);
  return structuredClone(item);
}
export function listCanteenMilestones(date) { return structuredClone(records.filter(item => item.shift_date === date)); }
export function completeCanteenMilestone(key, date, index, now = new Date()) {
  if (!key || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !canteenMilestones[index] || !Number.isFinite(now.getTime())) throw new Error('Thông tin mốc ca không hợp lệ.');
  const existing = records.find(item => item.id === key);
  if (existing) {
    if (existing.shift_date !== date || existing.milestone !== index + 1) throw new Error('Khóa chống trùng đã được dùng cho mốc khác.');
    return structuredClone(existing);
  }
  if (records.some(item => item.shift_date === date && item.milestone === index + 1)) throw new Error('Mốc này đã được ghi hoàn thành.');
  const item = { id:key, shift_date:date, milestone:index + 1, completed_at:now.toISOString(), late:milestoneLate(date,canteenMilestones[index][0],now.toISOString()) };
  records.push(item);
  return structuredClone(item);
}
