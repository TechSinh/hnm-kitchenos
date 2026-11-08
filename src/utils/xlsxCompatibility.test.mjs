import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';

test('SheetJS giữ dữ liệu tiếng Việt và số khi xuất và nhập XLSX/XLS', () => {
  const rows = [
    { 'Mã nhân sự': 'NV-001', 'Họ và tên': 'Nhân sự thử', 'Số suất': 25 },
    { 'Mã nhân sự': 'NV-002', 'Họ và tên': 'Nguyễn An', 'Số suất': 0 },
  ];
  for (const bookType of ['xlsx', 'xls']) {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), 'Danh sách');
    const bytes = XLSX.write(workbook, { type: 'buffer', bookType });
    const restored = XLSX.read(bytes, { type: 'buffer' });
    assert.deepEqual(XLSX.utils.sheet_to_json(restored.Sheets['Danh sách'], { defval: '' }), rows);
  }
});
