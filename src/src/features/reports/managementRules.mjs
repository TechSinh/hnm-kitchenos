export const aiCriteria = [
  ['plan', 'Tuân thủ kế hoạch', 15], ['tasks', 'Số nhiệm vụ AI', 15],
  ['quality', 'Chất lượng đầu ra', 20], ['efficiency', 'Hiệu quả công việc', 15],
  ['risk', 'Kiểm soát rủi ro dữ liệu', 15], ['improvement', 'Chủ động cải tiến', 10],
  ['sustainability', 'Duy trì', 10],
];

export function scoreAi(values) {
  if (!Array.isArray(values) || values.length !== 7 || values.some((value, i) => typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > aiCriteria[i][2])) {
    throw new Error('Điểm AI phải đủ 7 tiêu chí và không vượt trọng số.');
  }
  return values.reduce((sum, value) => sum + value, 0);
}
export function otChange(current, previous) {
  if (![current, previous].every(value => typeof value === 'number' && Number.isFinite(value) && value >= 0)) throw new Error('Giờ OT phải là số không âm.');
  return previous === 0 ? null : (current - previous) / previous * 100;
}
export function portionVariance(planned, actual) {
  if (![planned, actual].every(value => Number.isSafeInteger(value) && value >= 0)) throw new Error('Số suất phải là số nguyên không âm.');
  return actual - planned;
}
export function advice({ otCurrent, otPrevious, leftoverKg, planned, actual, ncrCount, repeatedCount }) {
  const variance = portionVariance(planned, actual);
  const delta = otChange(otCurrent, otPrevious);
  const messages = [];
  if (delta === null) messages.push('Không tính được % biến động OT vì tuần trước bằng 0; đối chiếu số giờ thực tế.');
  else if (delta > 0) messages.push('OT tăng so với tuần trước; rà soát nguyên nhân và kế hoạch ca.');
  if (leftoverKg > 0) messages.push('Có thức ăn dư sau ca; đối chiếu định lượng và kế hoạch suất.');
  if (variance !== 0) messages.push(`Lệch ${variance} suất so với kế hoạch; kiểm tra dự báo.`);
  if (ncrCount > 0) messages.push('Có NCR nhà cung cấp; kiểm tra biện pháp khắc phục.');
  if (repeatedCount > 0) messages.push('Có loại sự cố lặp lại; rà soát RCA và phương án hỗ trợ.');
  return messages.length ? messages : ['Chưa phát hiện cảnh báo theo các quy tắc được cấu hình; cần người phụ trách kiểm tra dữ liệu.'];
}
