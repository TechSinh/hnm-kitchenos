import test from 'node:test';
import assert from 'node:assert/strict';
import { groupTherapeuticOrders } from './therapeuticGroups.mjs';

const order = (id, batchId, status) => ({
  id,
  production_batch_id: batchId,
  status,
  meal_session: 'Trưa',
  diet_code: 'Cháo',
});

test('separates batch revisions and unlinked orders with the same meal and diet', () => {
  const groups = groupTherapeuticOrders([
    order('1', 'batch-1', 'Delivered'),
    order('2', 'batch-1', 'PACKAGED'),
    order('3', 'batch-2', 'Pending'),
    order('4', null, 'Pending'),
    order('5', 'batch-2', 'Cancelled'),
  ]);
  assert.equal(groups.length, 3);
  const byBatch = new Map(groups.map((group) => [group.productionBatchId, group]));
  assert.equal(byBatch.get('batch-1').status, 'PACKAGED');
  assert.deepEqual(byBatch.get('batch-1').orders.map((item) => item.id), ['1', '2']);
  assert.equal(byBatch.get('batch-2').status, 'PENDING');
  assert.deepEqual(byBatch.get('batch-2').orders.map((item) => item.id), ['3']);
  assert.equal(byBatch.get(null).status, 'PENDING');
});

test('uses the earliest unfinished status and only completes when all orders are delivered', () => {
  const [mixed] = groupTherapeuticOrders([
    order('1', 'batch', 'Delivered'),
    order('2', 'batch', 'PACKAGED'),
    order('3', 'batch', 'Processing'),
  ]);
  assert.equal(mixed.status, 'PREPARING');
  const [done] = groupTherapeuticOrders([order('1', 'batch', 'Delivered')]);
  assert.equal(done.status, 'DELIVERED');
  assert.deepEqual(groupTherapeuticOrders([order('1', 'batch', 'CANCELED')]), []);
});
