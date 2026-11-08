import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveScannedBatch } from './batchScan.mjs';

test('quét mã hoặc UUID nhận diện nguyên liệu đúng kho, không chọn lô xuất', () => {
  const batches = [
    { id: 'id-1', batch_code: 'LOT-1', warehouse: 'Hầm B1', ingredient_id: 'ing-1' },
    { id: 'id-2', batch_code: 'LOT-1', warehouse: 'Kho SOP', ingredient_id: 'ing-2' },
  ];
  assert.equal(resolveScannedBatch(batches, 'Hầm B1', ' LOT-1 ').ingredient_id, 'ing-1');
  assert.equal(resolveScannedBatch(batches, 'Kho SOP', 'id-2').ingredient_id, 'ing-2');
  assert.throws(() => resolveScannedBatch(batches, '', 'LOT-1'), /Chọn kho/);
  assert.throws(() => resolveScannedBatch(batches, 'Kho SOP', 'id-1'), /Không tìm thấy/);
  assert.throws(() => resolveScannedBatch([...batches, { ...batches[0], id: 'id-3' }], 'Hầm B1', 'LOT-1'), /không duy nhất/);
});
