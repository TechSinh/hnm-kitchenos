import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { assertSupplierPriceWriteAvailable, supplierPriceWriteBlockedMessage } from './supplierPriceGuard.mjs';

test('kiểm tra quyền đơn giá từ máy chủ và chặn thiếu quyền', async () => {
  await assertSupplierPriceWriteAvailable({ rpc: async () => ({ data: true, error: null }) });
  await assert.rejects(assertSupplierPriceWriteAvailable({ rpc: async () => ({ data: false, error: null }) }), error => {
    assert.equal(error.message, supplierPriceWriteBlockedMessage);
    return true;
  });
  await assert.rejects(assertSupplierPriceWriteAvailable({ rpc: async () => ({ data: null, error: { message: 'lỗi máy chủ' } }) }), /lỗi máy chủ/);
});

// PriceHistoryManager.jsx đã bị xóa khỏi repo — chỉ còn PurchaseOrderManager.jsx là nơi ghi giá NCC thực tế.
test('màn hình ghi giá NCC kiểm tra khóa trước khi gọi Supabase', async () => {
  const contracts = await readFile(new URL('./PurchaseOrderManager.jsx', import.meta.url), 'utf8');
  const start = contracts.indexOf('const handleSaveContract =');
  assert.ok(start >= 0, 'Không tìm thấy handleSaveContract trong PurchaseOrderManager.jsx');
  const contractSave = contracts.slice(start, start + 4000);
  const guardIdx = contractSave.indexOf('assertSupplierPriceWriteAvailable(supabase)');
  const writeIdx = contractSave.indexOf("supabase.rpc('fn_create_supplier_contract'");
  assert.ok(guardIdx >= 0, 'handleSaveContract phải gọi assertSupplierPriceWriteAvailable(supabase)');
  assert.ok(guardIdx < writeIdx, 'Kiểm tra khóa giá phải đứng trước lệnh ghi hợp đồng NCC');
});
