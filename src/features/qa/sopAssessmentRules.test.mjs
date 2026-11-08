import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateSopAssessment } from './sopAssessmentRules.mjs';

test('SOP đạt 80% và 6/6; vi phạm lệnh cấm loại trực tiếp', () => {
  const good = { correct: 12, total: 15, checklist: Array(6).fill(true), knockout: false };
  assert.equal(evaluateSopAssessment(good).result, 'PASSED');
  assert.equal(evaluateSopAssessment({ ...good, correct: 11 }).result, 'FAILED');
  assert.equal(evaluateSopAssessment({ ...good, checklist: [true, true, true, true, true, false] }).result, 'FAILED');
  assert.equal(evaluateSopAssessment({ ...good, knockout: true }).result, 'FAILED');
  assert.equal(evaluateSopAssessment({ ...good, correct: 16, total: 20 }).certification, 'NOT_CERTIFIED');
  assert.throws(() => evaluateSopAssessment({ ...good, total: 14 }), /15–20/);
});
