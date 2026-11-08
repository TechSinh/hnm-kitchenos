import { evaluateSopAssessment } from './sopAssessmentRules.mjs';

const assessments = [];
const approvals = [];
export const mockAssessmentStaff = [{ staff_code: 'MOCK-01', full_name: 'Nhân sự mẫu' }];
export function listSopAssessments() { return structuredClone(assessments); }
export function listSopApprovals() { return structuredClone(approvals); }
export function approveSopProvisional(id) {
  const assessment = assessments.find(item => item.id === id);
  if (!assessment || assessment.result !== 'PASSED') throw new Error('Không thể phê duyệt sát hạch không đạt.');
  const existing = approvals.find(item => item.assessment_id === id);
  if (existing) return structuredClone(existing);
  const approval = { assessment_id: id, approved_by: 'mock-admin', approved_at: new Date().toISOString() };
  approvals.push(approval);
  return structuredClone(approval);
}
export function recordSopAssessment(key, form) {
  const { result } = evaluateSopAssessment(form);
  if (!key || !mockAssessmentStaff.some(item => item.staff_code === form.staffCode)) throw new Error('Chọn nhân sự có trong danh mục mẫu.');
  const payload = structuredClone(form);
  const existing = assessments.find(item => item.id === key);
  if (existing) {
    if (JSON.stringify(existing.payload) !== JSON.stringify(payload)) throw new Error('Khóa chống trùng đã được dùng cho sát hạch khác.');
    return structuredClone(existing);
  }
  const item = { id: key, staff_code: form.staffCode, total_questions: Number(form.total), correct_answers: Number(form.correct), practical_checklist: [...form.checklist], knockout: form.knockout, result, created_at: new Date().toISOString(), payload };
  assessments.unshift(item);
  return structuredClone(item);
}
