import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { debtExportRows } from './debtExport.mjs';

test('Xuất công nợ ghi rõ số tạm tính và lưu tên, số tiền đúng kiểu Excel', () => {
  const rows = debtExportRows([{ name: '=NCC', phone: '0123', totalPurchase: 100, totalPaid: 20, currentDebt: 80, overdueDays: 2 }]);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), 'Công nợ tạm tính');
  const restored = XLSX.read(XLSX.write(book, { type: 'buffer', bookType: 'xlsx' }), { type: 'buffer' });
  const sheet = restored.Sheets['Công nợ tạm tính'];
  assert.match(sheet.A1.v, /TẠM TÍNH/);
  assert.equal(sheet.A3.v, '=NCC');
  assert.equal(sheet.A3.f, undefined);
  assert.equal(sheet.E3.v, 80);
  assert.equal(sheet.E3.t, 'n');
});
