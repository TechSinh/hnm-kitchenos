import assert from 'node:assert/strict';
import { test } from 'node:test';
import { executeExport, recoverExport } from './exportRecovery.mjs';

const id = n => `10000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const request = { key: id(1), code: 'PX-01', date: '2026-11-08', type: 'INTERNAL_B1',
  notes: '', warehouses: ['B1'], items: [{ ingredient_id: 'RICE', quantity: 2.5 }] };
const storage = () => {
  const data = new Map();
  return { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k) };
};
const execute = (store, send, isRetry = false, payload = request) =>
  executeExport({ storage: store, storageKey: 'actor', request: payload, isRetry, send });

test('xuất FEFO giữ nguyên yêu cầu khi mất phản hồi và khôi phục khi tải lại', async () => {
  const store = storage();
  await assert.rejects(execute(store, async () => { throw new Error('mất mạng'); }), /mất mạng/);
  assert.deepEqual(recoverExport(store, 'actor'), request);
  await assert.rejects(execute(store, async () => ({}), true, { ...request, warehouses: ['T4'] }), /đã thay đổi/);
  await execute(store, async saved => { assert.deepEqual(saved, request); return { data: id(2), error: null }; }, true);
  assert.equal(recoverExport(store, 'actor'), null);
});

test('xuất FEFO phân biệt lỗi chắc chắn và lỗi không rõ kết quả', async () => {
  const store = storage();
  await assert.rejects(execute(store, async () => ({ error: { code: 'P0001' } })));
  assert.equal(recoverExport(store, 'actor'), null);
  await assert.rejects(execute(store, async () => ({ data: null, error: null })), /mã phiếu/);
  await assert.rejects(execute(store, async () => ({ error: { code: 'P0001' } }), true));
  assert.deepEqual(recoverExport(store, 'actor'), request);
});

test('xuất FEFO chặn dữ liệu sai và lỗi lưu trữ trước khi gửi', async () => {
  let called = false;
  const broken = { getItem: () => null, setItem: () => { throw new Error('storage'); } };
  await assert.rejects(execute(broken, async () => { called = true; }), /storage/);
  assert.equal(called, false);
  await assert.rejects(execute(storage(), async () => ({}), false, { ...request, warehouses: [] }), /không hợp lệ/);
  await assert.rejects(execute(storage(), async () => ({}), false, { ...request, items: [{ ingredient_id: 'RICE', quantity: 0.0001 }] }), /không hợp lệ/);
  const store = storage();
  store.setItem('actor', '{');
  assert.throws(() => recoverExport(store, 'actor'));
  assert.equal(store.getItem('actor'), '{');
});

test('xuất FEFO không mất yêu cầu nếu xóa bản lưu sau thành công thất bại', async () => {
  const store = storage();
  const failedRemoval = { ...store, removeItem: () => { throw new Error('xóa thất bại'); } };
  await assert.rejects(execute(failedRemoval, async () => ({ data: id(2), error: null })), /xóa thất bại/);
  assert.deepEqual(recoverExport(store, 'actor'), request);
  await execute(store, async () => ({ data: id(2), error: null }), true);
  assert.equal(recoverExport(store, 'actor'), null);
});
