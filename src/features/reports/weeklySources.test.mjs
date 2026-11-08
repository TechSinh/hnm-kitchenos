import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weeklyPeriod, validateWeeklySources } from './weeklySources.mjs';

test('kỳ báo cáo tuần đủ 7 ngày qua tháng, năm và từ chối ngày sai', () => {
  assert.deepEqual(weeklyPeriod('2026-12-29'), { start: '2026-12-29', end: '2027-01-04' });
  assert.deepEqual(weeklyPeriod('2024-02-26'), { start: '2024-02-26', end: '2024-03-03' });
  assert.throws(() => weeklyPeriod('2026-02-29'), /hợp lệ/);
  assert.throws(() => weeklyPeriod(''), /hợp lệ/);
});

test('nguồn tuần giữ rõ số dòng loại và từ chối dữ liệu thiếu hoặc không nhất quán', () => {
  const sources = { ncr: [{}], incidents: [{}, {}] };
  const waste = { total_records: 3, converted_records: 2, excluded_records: 1, converted_kg: '2.5' };
  assert.deepEqual(validateWeeklySources(sources, waste), { ncr: 1, incidents: 2, ...waste });
  assert.throws(() => validateWeeklySources(sources, { ...waste, excluded_records: 0 }), /không hợp lệ/);
  assert.throws(() => validateWeeklySources(null, waste), /không hợp lệ/);
  assert.throws(() => validateWeeklySources(sources, { ...waste, converted_kg: null }), /không hợp lệ/);
});
