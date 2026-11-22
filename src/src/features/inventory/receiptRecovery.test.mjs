import assert from 'node:assert/strict';
import { test } from 'node:test';
import { executeReceipt, recoverReceipt } from './receiptRecovery.mjs';

const id = (n) => `10000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const request = { key: id(1), ingredientId: 'RICE-01', batchCode: null, quantity: 2.5, expiryDate: '2027-01-01', unitCost: 25, receivedAt: '2026-11-07T10:00:00.000Z' };
const storage = () => {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };
};
const execute = (store, send, isRetry = false, payload = request) =>
  executeReceipt({ storage: store, storageKey: 'actor', request: payload, isRetry, send });

test('lost receipt response is retried with original key and payload', async () => {
  const store = storage();
  await assert.rejects(execute(store, async () => { throw new Error('network'); }), /network/);
  assert.deepEqual(recoverReceipt(store, 'actor'), request);
  assert.equal(recoverReceipt(store, 'other'), null);
  await assert.rejects(execute(store, async () => ({}), true, { ...request, quantity: 3 }), /đã thay đổi/);
  await execute(store, async (saved) => {
    assert.deepEqual(saved, request);
    return { data: id(3), error: null };
  }, true);
  assert.equal(recoverReceipt(store, 'actor'), null);
});

test('initial definite rejection clears; ambiguous and retry errors retain request', async () => {
  const store = storage();
  await assert.rejects(execute(store, async () => ({ error: { code: 'P0001' } })));
  assert.equal(recoverReceipt(store, 'actor'), null);
  await assert.rejects(execute(store, async () => ({ data: null, error: null })), /mã lô/);
  await assert.rejects(execute(store, async () => ({ error: { code: 'P0001' } }), true));
  assert.deepEqual(recoverReceipt(store, 'actor'), request);
});

test('storage failure blocks sending and malformed pending data is preserved', async () => {
  let called = false;
  const store = { getItem: () => null, setItem: () => { throw new Error('storage'); } };
  await assert.rejects(execute(store, async () => { called = true; }), /storage/);
  assert.equal(called, false);
  const invalid = storage();
  invalid.setItem('actor', '{');
  assert.throws(() => recoverReceipt(invalid, 'actor'));
  assert.equal(invalid.getItem('actor'), '{');
  await assert.rejects(execute(storage(), async () => ({}), false, { ...request, ingredientId: '  ' }), /không hợp lệ/);
});
