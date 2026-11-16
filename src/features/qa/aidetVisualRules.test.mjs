import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreVisualA1, validateAidet } from './aidetVisualRules.mjs';

test('Visual A1 chấm đúng ngưỡng và từ chối điểm không hợp lệ', () => {
  for (const [score, result] of [[0,'FAILED_RETRAIN'],[4,'FAILED_RETRAIN'],[5,'REMINDER_NEEDED'],[7,'REMINDER_NEEDED'],[8,'PASSED'],[10,'PASSED']]) assert.equal(scoreVisualA1(score), result);
  for (const value of [-1,11,1.5,NaN,'8']) assert.throws(() => scoreVisualA1(value));
});

test('validateAidet từ chối checklist không hợp lệ', () => {
  assert.throws(() => validateAidet([true]));
});