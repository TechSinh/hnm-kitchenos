import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validatePosSyncStatus } from './syncStatus.mjs';

test('trạng thái POS không mở chốt khi không có thiết bị hoặc chưa xác minh', () => {
  assert.deepEqual(validatePosSyncStatus({ devices: 0, synced: 0, close_available: false }), { devices: 0, synced: 0, close_available: false });
  assert.deepEqual(validatePosSyncStatus({ devices: 2, synced: 0, close_available: false }), { devices: 2, synced: 0, close_available: false });
  for (const value of [null, {}, { devices: 0, synced: 0, close_available: true }, { devices: 1, synced: 2, close_available: false }, { devices: 1, synced: 0 }]) {
    assert.throws(() => validatePosSyncStatus(value), /chốt sổ vẫn khóa/);
  }
});
