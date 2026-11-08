import test from 'node:test';
import assert from 'node:assert/strict';
import { checkStorage } from './storageSafetyRules.mjs';

test('kho khô và kho lạnh xét đúng ranh giới', () => {
  const base = { location: 'Kho', date: '2026-01-01', shift: 'SHIFT_MORNING' };
  const dry = { ...base, kind: 'DRY_STORAGE', temperature: 24.9, floor: 15, wall: 20 };
  assert.deepEqual(checkStorage(dry), []);
  assert.equal(checkStorage({ ...dry, temperature: 25 }).length, 1);
  assert.equal(checkStorage({ ...dry, floor: 14.9 }).length, 1);
  assert.equal(checkStorage({ ...dry, wall: 19.9 }).length, 1);
  const chill = { ...base, kind: 'CHILLER', temperature: 5, range: 'STANDARD_0_5', shelf: 'COOKED_VEGETABLE_RAW' };
  assert.deepEqual(checkStorage(chill), []);
  assert.equal(checkStorage({ ...chill, temperature: 5.1 }).length, 1);
  assert.throws(() => checkStorage({ ...chill, shelf: 'OTHER' }), /Ngăn trên/);
  const freeze = { ...base, kind: 'FREEZER', temperature: -18, itemName: 'Cá', frozenDate: '2026-01-01', expiryDate: '2026-02-01' };
  assert.deepEqual(checkStorage(freeze), []);
  assert.equal(checkStorage({ ...freeze, temperature: -17.9 }).length, 1);
  assert.throws(() => checkStorage({ ...freeze, itemName: '' }), /C.5.02/);
});
