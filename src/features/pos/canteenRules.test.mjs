import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canteenMilestones, milestoneLate, reconcileShift } from './canteenRules.mjs';
import { completeCanteenMilestone, getMockPosSummary, listCanteenMilestones, listMockReconciliations, recordMockReconciliation } from './canteenMockStore.mjs';

test('Có đủ 15 mục và 7 mốc bắt buộc, xét ranh giới giờ Việt Nam', () => {
  assert.equal(canteenMilestones.length, 15);
  assert.deepEqual(canteenMilestones.filter(item => item[2]).map(item => item[0]), ['06:00','08:00','09:45','10:20','10:30','10:50','11:00']);
  assert.equal(milestoneLate('2026-01-01','06:00','2025-12-31T23:00:00Z'), false);
  assert.equal(milestoneLate('2026-01-01','06:00','2025-12-31T23:00:01Z'), true);
  completeCanteenMilestone('a','2026-01-01',0,new Date('2025-12-31T23:00:01Z'));
  completeCanteenMilestone('a','2026-01-01',0,new Date('2025-12-31T23:00:01Z'));
  assert.equal(listCanteenMilestones('2026-01-01').length,1);
  assert.throws(() => completeCanteenMilestone('b','2026-01-01',0), /đã được ghi/);
});
test('Lưu đối soát theo tầng sau 13 giờ, giữ nguyên ảnh chụp và chống trùng', () => {
  const form = { opening:'100', cash:'8000', transfer:'2000' };
  assert.equal(getMockPosSummary(2).revenue,'10000');
  assert.throws(() => recordMockReconciliation('early','2026-01-01',2,form,new Date('2026-01-01T05:59:59Z')), /13:00/);
  const item = recordMockReconciliation('reconcile','2026-01-01',2,form,new Date('2026-01-01T06:00:00Z'));
  assert.equal(item.variance_amount,-100);
  assert.equal(recordMockReconciliation('reconcile','2026-01-01',2,form).id,item.id);
  assert.throws(() => recordMockReconciliation('reconcile','2026-01-01',2,{...form,cash:'9000'}), /chống trùng/);
  assert.equal(listMockReconciliations('2026-01-01',2).length,1);
  assert.equal(listMockReconciliations('2026-01-01',4).length,0);
});
test('Đối soát đúng công thức và từ chối tiền không hợp lệ', () => {
  assert.equal(reconcileShift({ opening:'100',cash:'800',transfer:'200',revenue:'1000' }),-100);
  assert.throws(() => reconcileShift({ opening:'',cash:'800',transfer:'200',revenue:'1000' }),/số tiền/);
  assert.throws(() => reconcileShift({ opening:'-1',cash:'800',transfer:'200',revenue:'1000' }),/số tiền/);
});
