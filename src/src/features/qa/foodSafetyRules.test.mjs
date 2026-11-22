import test from 'node:test';
import assert from 'node:assert/strict';
import { formatThawNote, validateThaw, validatePrep, validateInspection } from './foodSafetyRules.mjs';

test('rã đông kiểm tra ngưỡng và 5 lệnh cấm', () => {
  const data = { ingredient: 'Thịt', method: 'REFRIGERATOR_0_5C', start: '2026-01-01T00:00Z', end: '2026-01-01T12:00Z', temperature: 5, bottomShelf: true, sealedContainer: true, bansConfirmed: true, roomTemp: false, unsealedWater: false, mixedCooked: false, refrozen: false, indefiniteWait: false };
  assert.equal(validateThaw(data), null);
  assert.match(validateThaw({ ...data, refrozen: true }), /5 lệnh cấm/);
  assert.match(validateThaw({ ...data, temperature: 5.1 }), /0–5°C/);
});

test('sơ chế chặn dụng cụ trắng tại khu sơ chế', () => {
  assert.match(validatePrep({ ingredient: 'Món', color: 'TRANG', zone: 'ZONE_SO_CHE', handwashed: true, glovesChanged: true, waitMinutes: 0 }), /không dùng/);
});

test('kiểm thực chặn nhiệt độ và định lượng không đạt', () => {
  const base = { step: 2, foodType: 'MEAT_FISH', coreTemp: 75, sampleType: 'SOLID', sampleAmount: 100, storageTemp: 4, sealed: true };
  assert.equal(validateInspection(base), null);
  assert.match(validateInspection({ ...base, coreTemp: 74.9 }), /75°C/);
  assert.match(validateInspection({ ...base, step: 3, holdingTemp: 59.9 }), /60°C/);
  assert.match(validateInspection({ ...base, sampleAmount: 99 }), /100g/);
  assert.match(validateInspection({ ...base, sampleType: 'LIQUID', sampleAmount: 149 }), /150ml/);
});

test('ba phương pháp rã đông và từng lệnh cấm', () => {
  const base = { ingredient: 'Cá', start: '2026-01-01T00:00Z', end: '2026-01-01T02:00Z', bansConfirmed: true, roomTemp: false, unsealedWater: false, mixedCooked: false, refrozen: false, indefiniteWait: false };
  const water = { ...base, method: 'RUNNING_WATER_UNDER_21C', temperature: 20.9, sealedBag: true, cookImmediately: true };
  assert.equal(validateThaw(water), null);
  assert.ok(validateThaw({ ...water, temperature: 21 }));
  assert.ok(validateThaw({ ...water, end: '2026-01-01T02:01Z' }));
  for (const flag of ['roomTemp', 'unsealedWater', 'mixedCooked', 'refrozen', 'indefiniteWait']) assert.ok(validateThaw({ ...water, [flag]: true }));
  assert.ok(validateThaw({ ...water, bansConfirmed: false }));
  const microwave = { ...base, method: 'MICROWAVE_IMMEDIATE_COOK', cookImmediately: true, bulkBatch: false };
  assert.equal(validateThaw(microwave), null);
  assert.ok(validateThaw({ ...microwave, bulkBatch: true }));
  assert.ok(validateThaw({ ...microwave, cookImmediately: false }));
});

test('sáu màu và giới hạn hoa quả cắt', () => {
  const base = { ingredient: 'Thực phẩm', zone: 'ZONE_SO_CHE', handwashed: true, glovesChanged: true, waitMinutes: 30 };
  assert.equal(validatePrep({ ...base, color: 'XANH_LA', wash1: true, wash2: true, wash3: true }), null);
  assert.equal(validatePrep({ ...base, color: 'VANG', runningWater: true, stagnantWater: false }), null);
  assert.equal(validatePrep({ ...base, color: 'XANH_BIEN', seafoodZone: true, drained: true }), null);
  assert.equal(validatePrep({ ...base, color: 'DO', zone: 'ZONE_CHIA_SUAT', fruitStorage: 'ROOM' }), null);
  assert.ok(validatePrep({ ...base, color: 'DO', zone: 'ZONE_CHIA_SUAT', fruitStorage: 'ROOM', waitMinutes: 31 }));
  for (const color of ['TRANG', 'GHI']) {
    assert.ok(validatePrep({ ...base, color }));
    assert.equal(validatePrep({ ...base, color, zone: 'ZONE_NAU', waitMinutes: 31 }), null);
  }
  assert.ok(validatePrep({ ...base, color: 'VANG', zone: 'INVALID', runningWater: true, stagnantWater: false }));
});

test('kiểm thực kiểm tra đủ các bước và biên', () => {
  const base = { sampleType: 'SOLID', sampleAmount: 100, storageTemp: 2, sealed: true };
  assert.ok(validateInspection({ ...base, step: 0 }));
  assert.ok(validateInspection({ ...base, step: 1 }));
  assert.equal(validateInspection({ ...base, step: 1, sensory: true, coldTemperature: true, documents: true, expiry: true }), null);
  assert.equal(validateInspection({ ...base, step: 2, foodType: 'SOUP', coreTemp: 100 }), null);
  assert.ok(validateInspection({ ...base, step: 2, foodType: 'SOUP', coreTemp: 99 }));
  assert.equal(validateInspection({ ...base, step: 3, holdingTemp: 60, sampleType: 'LIQUID', sampleAmount: 150, storageTemp: 8 }), null);
  assert.ok(validateInspection({ ...base, step: 3, holdingTemp: '', sealed: true }));
  assert.ok(validateInspection({ ...base, step: 3, holdingTemp: 60, sealed: false }));
});

test('ghi chú rã đông dùng giờ Việt Nam như database', () => {
  assert.equal(formatThawNote('REFRIGERATOR_0_5C', '2026-01-01T11:00:00Z', '2026-01-01T23:00:00Z'), 'Rã đông Tủ mát: 18:00 - 06:00');
  assert.throws(() => formatThawNote('UNKNOWN', '2026-01-01T11:00:00Z', '2026-01-01T23:00:00Z'), /Không thể tạo/);
});
