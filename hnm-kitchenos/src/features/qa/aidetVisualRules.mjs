export const aidetSteps = [
  'A — Chào hỏi lễ phép, tươi cười',
  'I — Giới thiệu nhân viên HNM',
  'D — Thông báo thời gian phục vụ hoặc chờ',
  'E — Giải thích chế độ ăn, món ăn hoặc quy trình',
  'T — Cảm ơn chân thành',
];

export function scoreVisualA1(correct) {
  if (!Number.isInteger(correct) || correct < 0 || correct > 10) {
    throw new Error('Số câu đúng phải là số nguyên từ 0 đến 10.');
  }
  return correct >= 8 ? 'PASSED' : correct >= 5 ? 'REMINDER_NEEDED' : 'FAILED_RETRAIN';
}

export function validateAidet(steps) {
  if (!Array.isArray(steps) || steps.length !== 5 || steps.some(value => typeof value !== 'boolean')) {
    throw new Error('Checklist AIDET phải có đủ 5 bước.');
  }
}
