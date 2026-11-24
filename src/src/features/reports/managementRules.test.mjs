import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aiCriteria, scoreAi, otChange, portionVariance, advice } from './managementRules.mjs';
import { checklistReview } from './checklistReview.mjs';

test('Điểm AI đủ bảy trọng số, giới hạn và không chấp nhận thiếu điểm', () => {
  assert.equal(scoreAi(aiCriteria.map(([, , max]) => max)), 100);
  assert.equal(scoreAi([0,0,0,0,0,0,0]), 0);
  for (const invalid of [[16,0,0,0,0,0,0],[0,0],[0,0,0,0,0,0,NaN]]) assert.throws(() => scoreAi(invalid));
});
test('Đủ 9 checklist theo danh mục được cung cấp và chưa xác nhận PCCC', () => {
  assert.equal(checklistReview.length, 9);
  assert.equal(new Set(checklistReview.map(item => item.title)).size, 9);
  assert.equal(checklistReview[7].path, null);
});
test('OT bằng 0 không chia và độ lệch suất theo quy ước', () => {
  assert.equal(otChange(10,0), null); assert.equal(otChange(15,10), 50);
  assert.equal(portionVariance(100, 95), -5); assert.throws(() => portionVariance(1.5, 2));
  assert.match(advice({ otCurrent: 1, otPrevious: 0, leftoverKg: 0, planned: 1, actual: 1, ncrCount: 0, repeatedCount: 0 })[0], /bằng 0/);
});
