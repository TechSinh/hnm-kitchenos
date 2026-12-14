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

// T-0082: mẫu .xlsx trong docs/biểu-mẫu phải đọc được bằng bộ đọc thật (sheet đầu tiên, như PayrollManager.tsx).
import fs from 'node:fs';
import XLSX from 'xlsx';

const formPath = name => new URL(`../../../docs/biểu-mẫu/${name}`, import.meta.url);
const firstSheetRows = name => {
  const wb = XLSX.read(fs.readFileSync(formPath(name)), { type: 'buffer' });
  return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '', raw: true });
};

test('Mẫu bậc lương .xlsx: tiêu đề khớp bộ đọc, điền 1 dòng thì đọc đúng, để trống thì báo rõ', () => {
  const rows = firstSheetRows('04_NHANSU_BAC_LUONG.xlsx');
  assert.deepEqual(rows[0].slice(0, 4), salaryScaleHeaders);
  assert.throws(() => parseSalaryScaleRows(rows), /Tệp không có bậc lương hợp lệ/);
  const filled = [rows[0], ['Bếp chính', 10000000, 500000, 10.5]];
  assert.deepEqual(parseSalaryScaleRows(filled), [
    { job_title: 'Bếp chính', base_salary: 10000000, allowance: 500000, insurance_rate: 10.5 },
  ]);
});

test('Mẫu bảng lương tháng .xlsx: 2 dòng tiêu đề, cột A trống, TT là số từ dòng 3, không có dòng ví dụ', () => {
  const rows = firstSheetRows('05_NHANSU_BANG_LUONG_THANG.xlsx');
  const header = rows[0].map(v => String(v).toLowerCase().trim());
  for (const key of ['mã nv', 'họ và tên', 'chức danh', 'tổng thu nhập', 'công tính lương', 'ngày thường', 'tổng tiền thêm giờ', 'tổng các khoản pc', 'tn thực lĩnh']) {
    assert.ok(header.some(v => v.includes(key)), `thiếu cột ${key}`);
  }
  assert.equal(rows[0][0], '');
  assert.equal(header.indexOf('tt'), 1);
  assert.equal(rows[2][1], 1);
  assert.ok(rows.slice(2).every(r => !String(r[2]).trim() && !String(r[3]).trim()), 'dòng dữ liệu phải trống mã NV và họ tên');
});
