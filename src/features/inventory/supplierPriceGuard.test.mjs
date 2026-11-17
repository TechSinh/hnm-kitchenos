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
test('các thao tác ghi giá hiện có đều kiểm tra khóa trước khi gọi Supabase', async () => {
    const history = await readFile(new URL('./PriceHistoryManager.jsx', import.meta.url), 'utf8');
    const contracts = await readFile(new URL('../po/PurchaseOrderManager.jsx', import.meta.url), 'utf8');
    const historySave = history.slice(history.indexOf('const handleSave ='), history.indexOf('const COLORS ='));
    const contractSave = contracts.slice(contracts.indexOf('const handleSaveContract ='), contracts.indexOf('const handleSaveContract =') + 4000);
    assert.ok(historySave.indexOf('assertSupplierPriceWriteAvailable(supabase)') >= 0);
    assert.ok(historySave.indexOf('assertSupplierPriceWriteAvailable(supabase)') < historySave.indexOf(".from('supplier_prices').insert"));
    assert.ok(contractSave.indexOf('assertSupplierPriceWriteAvailable(supabase)') >= 0);
    assert.ok(contractSave.indexOf('assertSupplierPriceWriteAvailable(supabase)') < contractSave.indexOf("supabase.rpc('fn_create_supplier_contract'"));
});
