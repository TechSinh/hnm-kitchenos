import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateCsat } from './csatStore.mjs';

test('CSAT kiểm tra đủ 6 điểm và giới hạn điểm hợp lệ', () => {
  assert.throws(() => validateCsat('CHANNEL_SABL',[1,2,3]),/6 tiêu chí/);
  assert.throws(() => validateCsat('CHANNEL_SABL',[1,2,3,4,4,5]),/6 tiêu chí/);
  assert.doesNotThrow(() => validateCsat('CHANNEL_SABL',[1,2,3,4,3,4]));
});