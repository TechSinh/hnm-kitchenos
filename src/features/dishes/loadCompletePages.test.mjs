import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadCompletePages } from './loadCompletePages.mjs';

const rowKey = row => row.id;
const data = Array.from({ length: 1201 }, (_, index) => ({ id: String(index) }));

test('loads all 1201 rows even when the server caps each response at 200', async () => {
  const ranges = [];
  const result = await loadCompletePages(async (from, to) => {
    ranges.push([from, to]);
    return { data: data.slice(from, Math.min(to + 1, from + 200)), count: data.length, error: null };
  }, rowKey);
  assert.deepEqual(result, data);
  assert.equal(ranges.length, 7);
  assert.equal(ranges[1][0], 200);
});

test('accepts empty results and exact page boundaries', async () => {
  for (const length of [0, 500, 1000]) {
    const result = await loadCompletePages(async (from, to) => ({
      data: data.slice(from, Math.min(to + 1, length)), count: length, error: null
    }), rowKey);
    assert.equal(result.length, length);
  }
});

test('rejects missing counts, missing data, partial pages and inconsistent totals', async () => {
  const bad = [
    { data: [], count: null, error: null },
    { data: null, count: 1, error: null },
    { data: [], count: 1, error: null },
    { data: [{ id: 'a' }, { id: 'b' }], count: 1, error: null },
    { data: [], count: 100001, error: null }
  ];
  for (const page of bad) await assert.rejects(loadCompletePages(async () => page, rowKey));
  let call = 0;
  await assert.rejects(loadCompletePages(async () => ({
    data: [{ id: String(call) }], count: call++ === 0 ? 2 : 3, error: null
  }), rowKey), /thay đổi/);
});

test('rejects duplicates, missing keys and server errors instead of showing partial results', async () => {
  let call = 0;
  await assert.rejects(loadCompletePages(async () => ({
    data: [{ id: 'same' }], count: 2, error: null
  }), rowKey), /không ổn định/);
  await assert.rejects(loadCompletePages(async () => ({
    data: [{ id: '' }], count: 1, error: null
  }), rowKey), /không ổn định/);
  await assert.rejects(loadCompletePages(async () => {
    call++;
    return call === 1
      ? { data: [{ id: 'first' }], count: 2, error: null }
      : { data: null, count: null, error: new Error('network') };
  }, rowKey), /network/);
});
