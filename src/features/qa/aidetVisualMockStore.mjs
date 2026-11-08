import { scoreVisualA1, validateAidet } from './aidetVisualRules.mjs';
import { mockAssessmentStaff } from './sopAssessmentMockStore.mjs';

const catalog = [];
const evaluations = [];
const quizzes = [];
export { mockAssessmentStaff };

export function listTrainingMock() {
  return structuredClone({ catalog, evaluations, quizzes });
}

function saveUnique(list, key, payload, item) {
  if (!key) throw new Error('Thiếu khóa chống trùng.');
  const existing = list.find(record => record.id === key);
  if (existing) {
    if (JSON.stringify(existing.payload) !== JSON.stringify(payload)) throw new Error('Khóa chống trùng đã được dùng cho dữ liệu khác.');
    return structuredClone(existing);
  }
  const record = { id: key, ...item, payload: structuredClone(payload), created_at: new Date().toISOString() };
  list.unshift(record);
  return structuredClone(record);
}

export function addTrainingCatalogMock(key, kind, code, title, description) {
  code = code.trim(); title = title.trim(); description = description.trim();
  if (!['SCENARIO', 'POSTER'].includes(kind) || !code || !title || !description || code.length > 50 || title.length > 200 || description.length > 4000) {
    throw new Error('Danh mục cần loại, mã, tên và nội dung hợp lệ.');
  }
  const payload = { kind, code, title, description };
  const previous = catalog.find(item => item.id === key);
  if (!previous && catalog.some(item => item.kind === kind && item.code === code)) throw new Error('Mã danh mục đã tồn tại.');
  return saveUnique(catalog, key, payload, payload);
}

export function recordAidetMock(key, staffCode, scenarioId, steps) {
  validateAidet(steps);
  if (!mockAssessmentStaff.some(item => item.staff_code === staffCode)) throw new Error('Chọn nhân sự trong danh mục.');
  if (!catalog.some(item => item.id === scenarioId && item.kind === 'SCENARIO')) throw new Error('Chọn tình huống AIDET trong danh mục.');
  const payload = { staffCode, scenarioId, steps };
  return saveUnique(evaluations, key, payload, { staff_code: staffCode, scenario_id: scenarioId, steps: [...steps] });
}

export function recordVisualScoreMock(key, staffCode, correct) {
  const result = scoreVisualA1(correct);
  if (!mockAssessmentStaff.some(item => item.staff_code === staffCode)) throw new Error('Chọn nhân sự trong danh mục.');
  return saveUnique(quizzes, key, { staffCode, correct }, { staff_code: staffCode, correct_answers: correct, result });
}
