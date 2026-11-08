import test from 'node:test';
import assert from 'node:assert/strict';
import { assertSupplierPoAllowed, getSupplierScore, listSupplierNcrs, recordSupplierAssessment, recordSupplierNcr } from './supplierMockStore.mjs';

test('NCR cùng sổ kho ảnh hưởng điểm NCC và khóa PO trong mock', () => {
  const supplier = 'mock-supplier';
  const assessment = { supplier, start: '2026-01-01', end: '2026-01-31', quality: '20', delivery: '20', cooperation: '9' };
  recordSupplierAssessment('assessment', assessment);
  assert.equal(getSupplierScore(supplier).total_score, 59);
  assertSupplierPoAllowed(supplier);
  const ncr = { supplier, code: 'NCR-01', date: '2026-01-10', location: 'Kho B1', description: 'Bao bì rách' };
  recordSupplierNcr('n1', ncr); recordSupplierNcr('n1', ncr);
  assert.equal(getSupplierScore(supplier).total_score, 54);
  assert.equal(listSupplierNcrs()[0].location, 'Kho B1');
  assert.throws(() => recordSupplierNcr('n1', { ...ncr, location: 'Khác' }), /chống trùng/);
  recordSupplierNcr('n2', { ...ncr, code: 'NCR-02' });
  assert.equal(getSupplierScore(supplier).grade, 'HANG_D');
  assert.throws(() => assertSupplierPoAllowed(supplier), /hạng D/);
  assert.throws(() => recordSupplierAssessment('invalid', { ...assessment, quality: '41' }), /không hợp lệ/);
});
