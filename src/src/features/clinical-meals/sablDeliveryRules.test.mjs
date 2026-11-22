import test from 'node:test';
import assert from 'node:assert/strict';
import { getHandoffBreach, validateSablAction } from './sablDeliveryRules.mjs';

const order = {
  patient_name: 'Nguyen Van A',
  room_bed: 'G.12',
  diet_code: 'DD01-06'
};

test('blocks dispatch below 60°C', () => {
  assert.match(
    validateSablAction('DISPATCH', {
      dispatchTemp: 59,
      vehicleCode: 'XE_03',
      vehicleType: 'CLEAN_SABL',
      dietCode: 'DD01-06'
    }, order),
    /dưới 60°C/
  );
});

test('handoff at 50°C triggers recall', () => {
  const result = getHandoffBreach(50, '2026-11-07T08:00:00Z', '2026-11-07T09:00:00Z');
  assert.equal(result.recalled, true);
  assert.match(result.reason, /trên 50°C/);
});

test('rejects dirty tray collection with a clean vehicle', () => {
  assert.match(
    validateSablAction('COLLECT', { vehicleType: 'DIRTY_TRAY', vehicleCode: 'XE_03' }, order),
    /Không được dùng xe SABL/
  );
});

test('requires exact bedside identity match', () => {
  assert.match(
    validateSablAction('BEDSIDE', {
      isPatientPresent: true,
      patientName: 'Nguyen Van A',
      roomBedNumber: 'G.13',
      dietCode: 'DD01-06'
    }, order),
    /khớp 100%/
  );
});
