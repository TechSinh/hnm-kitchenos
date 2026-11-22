import { test } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { createPosDevice, readPosDevice, requirePosDevice, savePosDevice } from './posDevice.mjs';

function storage() {
  const data = new Map();
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
}

test('Thiết bị POS chặn chưa liên kết và sai tầng, khôi phục cùng thông tin', () => {
  const store = storage();
  assert.throws(() => requirePosDevice(store), /chưa được ADMIN/);
  const pending = createPosDevice(webcrypto, 'Quầy T2', 2);
  savePosDevice(store, pending);
  assert.deepEqual(readPosDevice(store), pending);
  assert.throws(() => requirePosDevice(store, 2), /chưa được ADMIN/);
  savePosDevice(store, { ...pending, confirmed: true });
  assert.equal(requirePosDevice(store, 2).id, pending.id);
  assert.throws(() => requirePosDevice(store, 4), /không khớp/);
});
