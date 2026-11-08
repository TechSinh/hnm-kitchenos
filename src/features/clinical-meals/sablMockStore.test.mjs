import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getMockSablDelivery,
  getMockSablIncidents,
  listMockTherapeuticOrders,
  recordMockSablAction
} from './sablMockStore.mjs';

const now = () => new Date().toISOString();
const dispatch = (order) => ({
  dispatchTemp: 60,
  vehicleCode: 'XE_03',
  vehicleType: 'CLEAN_SABL',
  cookingEndTime: now(),
  dietCode: order.diet_code
});

test('Mock Data blocks dispatch at 59°C and accepts a safe 60°C retry', () => {
  const [order] = listMockTherapeuticOrders();
  assert.throws(() => recordMockSablAction(order.id, 'DISPATCH', {
    ...dispatch(order),
    dispatchTemp: 59
  }), /dưới 60°C/);

  const result = recordMockSablAction(order.id, 'DISPATCH', dispatch(order));
  assert.equal(result.status, 'DISPATCHED');
});

test('Mock Data recalls the batch and records NCR at 50°C handoff', () => {
  const order = listMockTherapeuticOrders().find(item => item.id === 'mock-sabl-handoff');
  recordMockSablAction(order.id, 'DISPATCH', dispatch(order));
  recordMockSablAction(order.id, 'IN_TRANSIT', { route: 'Tầng 2 - Tim Mạch' });
  const result = recordMockSablAction(order.id, 'HANDOFF', {
    handoffTemp: 50,
    nurseSignature: 'Dieu duong truc'
  });

  assert.equal(result.ok, false);
  assert.equal(result.status, 'RECALLED');
  assert.equal(getMockSablDelivery(order.id).status, 'RECALLED');
  assert.ok(getMockSablIncidents().some(incident =>
    incident.order_id === order.id && incident.form_code === 'C.5.01-BM'
  ));
});
