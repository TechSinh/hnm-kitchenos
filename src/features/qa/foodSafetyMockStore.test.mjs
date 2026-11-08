import test from 'node:test';
import assert from 'node:assert/strict';
import { disposeMockInspection, getMockInspections, getMockLogs, saveMockInspection, saveMockLog } from './foodSafetyMockStore.mjs';

test('mock lưu nhật ký có chống trùng và không cho sửa dữ liệu từ bên ngoài', () => {
  const data = { ingredient: 'Thịt', method: 'REFRIGERATOR_0_5C', start: '2026-01-01T00:00Z', end: '2026-01-01T12:00Z', temperature: 4, bottomShelf: true, sealedContainer: true, bansConfirmed: true, roomTemp: false, unsealedWater: false, mixedCooked: false, refrozen: false, indefiniteWait: false };
  const input = { id: 'log-test', type: 'THAW', data, note: 'Rã đông Tủ mát: 07:00 - 19:00' };
  saveMockLog(input);
  saveMockLog(input);
  assert.equal(getMockLogs().filter(log => log.id === input.id).length, 1);
  assert.throws(() => saveMockLog({ ...input, data: { ...data, ingredient: 'Cá' } }), /chống trùng/);
  getMockLogs()[0].data.ingredient = 'Đã sửa';
  assert.equal(getMockLogs()[0].data.ingredient, 'Thịt');
  assert.throws(() => saveMockLog({ ...input, id: 'bad-log', data: { ...data, refrozen: true } }), /5 lệnh cấm/);
});

test('mock kiểm thực chặn vi phạm, chống trùng và giữ mẫu 24 giờ', () => {
  const details = { step: 2, foodType: 'MEAT_FISH', coreTemp: 75, sampleType: 'SOLID', sampleAmount: 100, storageTemp: 4, sealed: true, thawLogId: 'log-test' };
  const payload = { p_key: 'inspection-test', p_step: 2, p_dish: 'Món', p_batch: 'batch', p_box: null, p_amount: 100, p_storage: 4, p_signature: 'QA', p_details: details };
  assert.throws(() => saveMockInspection({ ...payload, p_amount: 99 }), /100g/);
  assert.throws(() => saveMockInspection({ ...payload, p_details: { ...details, coreTemp: 74 } }), /75°C/);
  const record = saveMockInspection(payload);
  saveMockInspection(payload);
  assert.equal(getMockInspections().length, 1);
  assert.throws(() => saveMockInspection({ ...payload, p_details: { ...details, coreTemp: 76 } }), /chống trùng/);
  const expiry = Date.parse(record.expiry_time);
  assert.throws(() => disposeMockInspection(record.id, 'dispose-test', expiry - 1), /24 giờ/);
  assert.equal(disposeMockInspection(record.id, 'dispose-test', expiry).status, 'Disposed');
  assert.equal(disposeMockInspection(record.id, 'dispose-test', expiry).status, 'Disposed');
  assert.throws(() => disposeMockInspection(record.id, 'other-key', expiry), /đã được hủy/);
});
