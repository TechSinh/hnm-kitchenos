import test from 'node:test';
import assert from 'node:assert/strict';
import { listMockRca, recordMockFoodCost, submitMockRca } from './foodCostMockStore.mjs';
test('chỉ báo cáo vi phạm mới được trình RCA/CAPA, có chống trùng', () => {
  const form = { kitchen: 'Bếp 1', period: '2026-01-01', cost: '7300', revenue: '10000' };
  recordMockFoodCost('critical', form);
  recordMockFoodCost('safe', { ...form, cost: '6700' });
  const data = { root: 'Nguyên nhân', corrective: 'Khắc phục', preventive: 'Phòng ngừa' };
  assert.throws(() => submitMockRca('bad', 'safe', data), /không tồn tại/);
  assert.throws(() => submitMockRca('bad', 'critical', { ...data, root: '' }), /nguyên nhân/);
  submitMockRca('send', 'critical', data); submitMockRca('send', 'critical', data);
  assert.equal(listMockRca().length, 1);
  assert.throws(() => submitMockRca('send', 'critical', { ...data, root: 'Khác' }), /chống trùng/);
  assert.throws(() => submitMockRca('other', 'critical', data), /đã trình/);
});
