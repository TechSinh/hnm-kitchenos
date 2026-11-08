import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateMaster02 } from './master02Rules.mjs';

test('Master 02 làm tròn theo quy cách và không sai do số dấu phẩy động', () => {
  assert.equal(calculateMaster02({ cleanNormPerServing: '0.2', estimatedServings: '100', recoveryRate: '0.8', approvedBufferRate: '0.1', packageSize: '5' }), 30);
  assert.equal(calculateMaster02({ cleanNormPerServing: '0.1', estimatedServings: '3', recoveryRate: '1', approvedBufferRate: '0', packageSize: '0.1' }), 0.3);
  assert.equal(calculateMaster02({ cleanNormPerServing: '0.30000001', estimatedServings: '1', recoveryRate: '1', approvedBufferRate: '0', packageSize: '0.1' }), 0.4);
});
test('Master 02 chặn thiếu đầu vào lõi và các tham số sai', () => {
  const base = { cleanNormPerServing: '1', estimatedServings: '10', recoveryRate: '0.8', approvedBufferRate: '0', packageSize: '1' };
  for (const key of ['cleanNormPerServing', 'estimatedServings', 'recoveryRate']) assert.throws(() => calculateMaster02({ ...base, [key]: '' }), /MISSING_CORE_PO_DATA/);
  assert.throws(() => calculateMaster02({ ...base, recoveryRate: '0' }), /MISSING_CORE_PO_DATA/);
  assert.throws(() => calculateMaster02({ ...base, recoveryRate: '1.1' }), /không âm/);
  assert.throws(() => calculateMaster02({ ...base, packageSize: '0' }), /đóng gói/);
});
