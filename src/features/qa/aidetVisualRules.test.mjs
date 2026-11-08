import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreVisualA1, validateAidet } from './aidetVisualRules.mjs';
import { addTrainingCatalogMock, listTrainingMock, recordAidetMock, recordVisualScoreMock } from './aidetVisualMockStore.mjs';

test('Visual A1 chấm đúng ngưỡng và từ chối điểm không hợp lệ', () => {
  for (const [score, result] of [[0,'FAILED_RETRAIN'],[4,'FAILED_RETRAIN'],[5,'REMINDER_NEEDED'],[7,'REMINDER_NEEDED'],[8,'PASSED'],[10,'PASSED']]) assert.equal(scoreVisualA1(score), result);
  for (const value of [-1,11,1.5,NaN,'8']) assert.throws(() => scoreVisualA1(value));
});

test('Danh mục, checklist và kết quả mock có validation và chống trùng', () => {
  assert.throws(() => validateAidet([true]));
  assert.throws(() => addTrainingCatalogMock('a','SCENARIO','','Tên','Nội dung'));
  addTrainingCatalogMock('a','SCENARIO','S01','Tình huống','Mô tả');
  addTrainingCatalogMock('a','SCENARIO','S01','Tình huống','Mô tả');
  assert.throws(() => addTrainingCatalogMock('b','SCENARIO','S01','Khác','Mô tả'));
  const steps = [true,false,true,false,true];
  recordAidetMock('e','MOCK-01','a',steps);
  recordAidetMock('e','MOCK-01','a',steps);
  assert.throws(() => recordAidetMock('e','MOCK-01','a',[true,true,true,true,true]), /chống trùng/);
  assert.throws(() => recordAidetMock('f','MOCK-01','missing',steps));
  assert.equal(recordVisualScoreMock('q','MOCK-01',4).result, 'FAILED_RETRAIN');
  assert.throws(() => recordVisualScoreMock('bad','NO',8));
  assert.equal(listTrainingMock().evaluations.length, 1);
});
