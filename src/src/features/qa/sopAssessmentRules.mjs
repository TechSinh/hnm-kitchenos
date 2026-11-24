export function evaluateSopAssessment({ correct, total, checklist, knockout }) {
  const score = Number(correct);
  const count = Number(total);
  if (correct === '' || total === '' || !Number.isInteger(score) || !Number.isInteger(count) ||
      count < 15 || count > 20 || score < 0 || score > count ||
      !Array.isArray(checklist) || checklist.length !== 6 || checklist.some(value => typeof value !== 'boolean') ||
      typeof knockout !== 'boolean') {
    throw new Error('Sát hạch SOP: nhập số câu hợp lệ (15–20) và đủ 6 tiêu chí thực hành.');
  }
  const passed = !knockout && score * 5 >= count * 4 && checklist.every(Boolean);
  return { result: passed ? 'PASSED' : 'FAILED', certification: 'NOT_CERTIFIED' };
}
