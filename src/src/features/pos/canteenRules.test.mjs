import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canteenMilestones, milestoneLate, reconcileShift } from './canteenRules.mjs';

test('Có đủ 15 mục và 7 mốc bắt buộc, xét ranh giới giờ Việt Nam', () => {
  assert.equal(canteenMilestones.length, 15);
  assert.deepEqual(canteenMilestones.filter(item => item[2]).map(item => item[0]), ['06:00','08:00','09:45','10:20','10:30','10:50','11:00']);
  assert.equal(milestoneLate('2026-01-01','06:00','2025-12-31T23:00:00Z'), false);
  assert.equal(milestoneLate('2026-01-01','06:00','2025-12-31T23:00:01Z'), true);
});

test('Đối soát đúng công thức và từ chối tiền không hợp lệ', () => {
  assert.equal(reconcileShift({ opening:'100',cash:'800',transfer:'200',revenue:'1000' }),-100);
  assert.throws(() => reconcileShift({ opening:'',cash:'800',transfer:'200',revenue:'1000' }),/số tiền/);
  assert.throws(() => reconcileShift({ opening:'-1',cash:'800',transfer:'200',revenue:'1000' }),/số tiền/);
});