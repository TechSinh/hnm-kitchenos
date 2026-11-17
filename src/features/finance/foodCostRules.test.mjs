// src/features/finance/foodCostRules.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateFoodCost } from './foodCostRules.mjs';

test('Food Cost xét ngưỡng đầy đủ và hiển thị hai chữ số', () => {
  assert.deepEqual(calculateFoodCost('6845', '10000'), { percent: 68.45, display: '68.45', status: 'WARNING' });
  assert.equal(calculateFoodCost('679999', '1000000').status, 'SAFE');
  assert.equal(calculateFoodCost('680000', '1000000').status, 'WARNING');
  assert.equal(calculateFoodCost('729999', '1000000').display, '72.99');
  assert.equal(calculateFoodCost('729999', '1000000').status, 'WARNING');
  assert.equal(calculateFoodCost('730000', '1000000').status, 'CRITICAL_VIOLATION');
  assert.throws(() => calculateFoodCost('0', '0'), /doanh thu/);
});