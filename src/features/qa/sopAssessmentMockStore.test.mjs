import { test } from 'node:test';
import assert from 'node:assert/strict';
import { approveSopProvisional, listSopApprovals, listSopAssessments, recordSopAssessment } from './sopAssessmentMockStore.mjs';

test('Lưu sát hạch theo nhân sự mẫu, không tạo trùng hoặc cấp chứng nhận', () => {
  const data = { staffCode: 'MOCK-01', correct: '12', total: '15', checklist: Array(6).fill(true), knockout: false };
  assert.equal(recordSopAssessment('assessment', data).result, 'PASSED');
  recordSopAssessment('assessment', data);
  assert.equal(listSopAssessments().length, 1);
  approveSopProvisional('assessment'); approveSopProvisional('assessment');
  assert.equal(listSopApprovals().length, 1);
  recordSopAssessment('failed', { ...data, knockout: true });
  assert.throws(() => approveSopProvisional('failed'), /không đạt/);
  assert.throws(() => recordSopAssessment('assessment', { ...data, knockout: true }), /chống trùng/);
  assert.throws(() => recordSopAssessment('other', { ...data, staffCode: 'unknown' }), /nhân sự/);
});
