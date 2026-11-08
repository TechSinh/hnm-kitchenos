import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addSafetyUpdate, closeSafetyIncident, listSafetyIncidents, recordSafetyIncident, submitSafetyRca } from './foodSafetyIncidentMockStore.mjs';

test('ATTP báo trễ, tái diễn theo tháng, RCA và nhật ký trước khi kết thúc', () => {
  const now = new Date('2026-01-03T03:00:00Z');
  const form = { type: 'SPOILED_FOOD', location: 'Kho', description: 'Biến chất', detectedAt: '2026-01-03T02:45:00Z' };
  assert.equal(recordSafetyIncident('one', form, now).initial_late, false);
  const second = recordSafetyIncident('two', { ...form, detectedAt: '2026-01-03T02:44:59Z' }, now);
  assert.equal(second.initial_late, true);
  assert.equal(second.rca_required, true);
  assert.throws(() => closeSafetyIncident('two'), /RCA/);
  submitSafetyRca('two', 'Nguyên nhân');
  assert.throws(() => closeSafetyIncident('two'), /nhật ký/);
  addSafetyUpdate('log', 'two', 'Cách ly thực phẩm', now);
  addSafetyUpdate('log', 'two', 'Cách ly thực phẩm', now);
  assert.throws(() => addSafetyUpdate('log', 'two', 'Khác', now), /chống trùng/);
  closeSafetyIncident('two');
  assert.equal(listSafetyIncidents()[0].status, 'CLOSED');
});
