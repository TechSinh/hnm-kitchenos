import assert from 'node:assert/strict';
import { test } from 'node:test';
import { executeStatusRequest, recoverStatusRequest, statusResponseMatches } from './therapeuticStatusRecovery.mjs';

const id = (n) => `10000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const request = { batchId: id(1), key: id(2), status: 'PREPARING', orderIds: [id(3), id(4)] };
const storage = () => {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
};
const execute = (store, send, isRetry = false) => executeStatusRequest({
  storage: store, storageKey: 'actor', request, isRetry, send,
});

test('persists before sending, recovers after reload and retries exact payload', async () => {
  const store = storage();
  await assert.rejects(execute(store, async (sent) => {
    assert.deepEqual(recoverStatusRequest(store, 'actor'), sent);
    throw new Error('network');
  }), /network/);
  assert.deepEqual(recoverStatusRequest(store, 'actor'), request);
  assert.equal(recoverStatusRequest(store, 'different-actor'), null);
  await execute(store, async (sent) => {
    assert.deepEqual(sent, request);
    return { data: [...sent.orderIds].reverse(), error: null };
  }, true);
  assert.equal(recoverStatusRequest(store, 'actor'), null);
});

test('only initial definite database rejection clears the pending request', async () => {
  const store = storage();
  await assert.rejects(execute(store, async () => ({ error: { code: 'P0001', message: 'missing BOM' } })));
  assert.equal(recoverStatusRequest(store, 'actor'), null);
  await assert.rejects(execute(store, async () => ({ error: { code: 'PGRST301' } })));
  await assert.rejects(execute(store, async () => ({ error: { code: 'P0001' } }), true));
  assert.deepEqual(recoverStatusRequest(store, 'actor'), request);
});

test('invalid responses and failed storage operations do not silently succeed', async () => {
  const store = storage();
  await assert.rejects(execute(store, async () => ({ data: [id(3), id(3)], error: null })), /không hợp lệ/);
  assert.deepEqual(recoverStatusRequest(store, 'actor'), request);
  let sent = false;
  const unavailable = { getItem() { return null; }, setItem() { throw new Error('storage unavailable'); } };
  await assert.rejects(execute(unavailable, async () => { sent = true; }), /storage unavailable/);
  assert.equal(sent, false);
  assert.equal(statusResponseMatches(request, null), false);
});

test('never overwrites another pending request or recreates a missing retry', async () => {
  const store = storage();
  store.setItem('actor', JSON.stringify(request));
  let sent = false;
  const send = async () => { sent = true; };
  await assert.rejects(execute(store, send), /đã thay đổi/);
  await assert.rejects(executeStatusRequest({
    storage: store, storageKey: 'actor', request: { ...request, key: id(9) }, isRetry: true, send,
  }), /đã thay đổi/);
  assert.deepEqual(recoverStatusRequest(store, 'actor'), request);
  store.removeItem('actor');
  await assert.rejects(execute(store, send, true), /đã thay đổi/);
  assert.equal(sent, false);
});

test('a failed removal after success preserves the same request for retry', async () => {
  const store = storage();
  const remove = store.removeItem;
  store.removeItem = () => { throw new Error('removal failed'); };
  await assert.rejects(execute(store, async () => ({ data: request.orderIds, error: null })), /removal failed/);
  assert.deepEqual(recoverStatusRequest(store, 'actor'), request);
  store.removeItem = remove;
  await execute(store, async () => ({ data: request.orderIds, error: null }), true);
  assert.equal(recoverStatusRequest(store, 'actor'), null);
});

test('delivery survives a lost success response and replays the original order set', async () => {
  const store = storage();
  const delivery = { ...request, status: 'DELIVERED', orderIds: [id(3)] };
  let committed = false;
  const send = async (sent) => {
    assert.deepEqual(sent, delivery);
    if (!committed) {
      committed = true;
      throw new Error('response lost');
    }
    return { data: [id(3)], error: null };
  };
  const args = { storage: store, storageKey: 'actor', request: delivery, send };
  await assert.rejects(executeStatusRequest({ ...args, isRetry: false }), /response lost/);
  assert.deepEqual(recoverStatusRequest(store, 'actor'), delivery);
  await assert.rejects(executeStatusRequest({
    ...args, request: { ...delivery, orderIds: [id(4)] }, isRetry: true,
  }), /đã thay đổi/);
  await executeStatusRequest({ ...args, isRetry: true });
  assert.equal(recoverStatusRequest(store, 'actor'), null);
});

test('an initial QA gate rejection clears delivery but a rejected retry stays pending', async () => {
  const store = storage();
  const delivery = { ...request, status: 'DELIVERED' };
  const args = { storage: store, storageKey: 'actor', request: delivery };
  await assert.rejects(executeStatusRequest({
    ...args, isRetry: false, send: async () => ({ error: { code: 'P0001', message: 'QA gate' } }),
  }));
  assert.equal(recoverStatusRequest(store, 'actor'), null);
  await assert.rejects(executeStatusRequest({ ...args, isRetry: false, send: async () => { throw new Error('network'); } }));
  await assert.rejects(executeStatusRequest({
    ...args, isRetry: true, send: async () => ({ error: { code: 'P0001', message: 'QA gate' } }),
  }));
  assert.deepEqual(recoverStatusRequest(store, 'actor'), delivery);
});

test('rejects malformed or duplicate recovery data without deleting it', () => {
  const store = storage();
  store.setItem('actor', JSON.stringify({ ...request, orderIds: [id(3), id(3)] }));
  assert.throws(() => recoverStatusRequest(store, 'actor'), /không hợp lệ/);
  assert.notEqual(store.getItem('actor'), null);
  store.setItem('actor', '{');
  assert.throws(() => recoverStatusRequest(store, 'actor'));
});
