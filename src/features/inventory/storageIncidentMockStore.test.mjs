import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assignStorageIncident, listStorageAssignments, listStorageIncidents, recordStorageIncident } from './storageIncidentMockStore.mjs';

test('C.5.01-BM phân biệt đúng mốc 30 phút và giữ lại báo cáo trễ', () => {
  const now = new Date('2026-01-01T04:30:00Z');
  const base = { location: 'Kho lạnh', description: 'Thực phẩm biến chất', detectedAt: '2026-01-01T04:00:00Z' };
  assert.equal(recordStorageIncident('in-time', base, now).late, false);
  assert.equal(recordStorageIncident('late', { ...base, detectedAt: '2026-01-01T03:59:59Z' }, now).late, true);
  assert.equal(recordStorageIncident('in-time', base, now).id, 'in-time');
  assert.throws(() => recordStorageIncident('in-time', { ...base, description: 'Khác' }, now), /chống trùng/);
  assert.throws(() => recordStorageIncident('future', { ...base, detectedAt: '2026-01-01T04:31:00Z' }, now), /tương lai/);
  assert.equal(listStorageIncidents().length, 2);
  assignStorageIncident('assignment', 'late', 'MOCK-01');
  assignStorageIncident('assignment', 'late', 'MOCK-01');
  assert.equal(listStorageAssignments().length, 1);
  assert.throws(() => assignStorageIncident('assignment', 'in-time', 'MOCK-01'), /chống trùng/);
});
