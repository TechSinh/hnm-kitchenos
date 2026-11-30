import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('không báo chốt ca hoặc đồng bộ giả, không chấm ứng viên ngẫu nhiên', async () => {
  const hub = await readFile(new URL('./PosAndKitchenHub.jsx', import.meta.url), 'utf8');
  const hr = await readFile(new URL('../hr/RecruitmentManager.jsx', import.meta.url), 'utf8');
  const document = await readFile(new URL('../documents/DocumentManager.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(hub, /Đã chốt ca máy|Đồng bộ hoàn tất|8\/10 Online/);
  assert.match(hub, /chưa xác minh đồng bộ toàn ca/);
  assert.doesNotMatch(hr, /Math\.random|AI đã phân tích xong/);
  assert.match(hr, /Đánh giá AI chưa được kết nối/);
  assert.doesNotMatch(document, /KẾT QUẢ PHÂN TÍCH TỪ GEMINI AI - MẪU/);
});

test('không cho ghi thanh toán và tính lương chưa đối chiếu', async () => {
  const debt = await readFile(new URL('../debt/DebtReconciliation.jsx', import.meta.url), 'utf8');
  const debtData = await readFile(new URL('../debt/useDebtData.js', import.meta.url), 'utf8');
  const payroll = await readFile(new URL('../payroll/PayrollManager.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(debt, /from\('supplier_payments'\)\.insert/);
  assert.doesNotMatch(debtData, /from\('supplier_payments'\)\.insert/);
  assert.match(debtData, /rpc\('fn_record_po_supplier_payment'/);
  assert.doesNotMatch(payroll, /base_salary: 6000000/);
  assert.match(payroll, /Tính lương tự động — chưa khả dụng/);
});
