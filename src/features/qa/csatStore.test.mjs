import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advanceCsatMock, listCsatMock, recordCsatMock, validateCsat } from './csatStore.mjs';
test('CSAT kiểm tra đủ điểm, tạo ticket và chỉ chuyển tuần tự', () => {
  assert.throws(() => validateCsat('CHANNEL_SABL',[1,2,3]),/6 tiêu chí/);
  assert.throws(() => validateCsat('CHANNEL_SABL',[1,2,3,4,4,5]),/6 tiêu chí/);
  recordCsatMock('one','CHANNEL_SABL',[1,2,3,4,3,4]);
  recordCsatMock('one','CHANNEL_SABL',[1,2,3,4,3,4]);
  recordCsatMock('two','CHANNEL_CANTEEN_T4',[2,2,3,4,3,4]);
  assert.equal(listCsatMock().actions.length,1);
  assert.throws(() => advanceCsatMock('one',2),/thay đổi/);
  for (let state=1;state<5;state++) advanceCsatMock('one',state);
  assert.equal(listCsatMock().actions[0].state,5);
  assert.throws(() => advanceCsatMock('one',5),/thay đổi/);
  assert.throws(() => recordCsatMock('one','CHANNEL_SABL',[2,2,3,4,3,4]),/chống trùng/);
});
