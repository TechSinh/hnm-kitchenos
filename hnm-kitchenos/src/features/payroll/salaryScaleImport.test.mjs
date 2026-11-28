import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSalaryScaleRows, salaryScaleHeaders } from './salaryScaleImport.mjs';

test('Nhập bậc lương từ mẫu phải có dữ liệu rõ ràng và không trùng chức danh', () => {
  assert.deepEqual(parseSalaryScaleRows([salaryScaleHeaders, ['Bếp chính', 10000000, 500000, 10.5]]), [
    { job_title: 'Bếp chính', base_salary: 10000000, allowance: 500000, insurance_rate: 10.5 },
  ]);
  assert.throws(() => parseSalaryScaleRows([salaryScaleHeaders, ['A', '', 0, 10]]), /Dòng 2/);
  assert.throws(() => parseSalaryScaleRows([salaryScaleHeaders, ['A', 1, 0, 101]]), /Dòng 2/);
  assert.throws(() => parseSalaryScaleRows([salaryScaleHeaders, ['A', 1, 0, 10], ['a', 1, 0, 10]]), /trùng/);
  assert.throws(() => parseSalaryScaleRows([salaryScaleHeaders.slice(0, 3)]), /Thiếu cột/);
});
