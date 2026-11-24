import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildReconciliationAudit,
  auditPurchaseMaterials,
  buildSuggestedBatchCode,
  buildStrictLabelPrintHtml,
} from './kitchenosGovernance.mjs';

test('buildReconciliationAudit calculates baseline, +/- adjustments, delivered and pending meals without double counting synced PDFs', () => {
  const orders = [
    { id: '1', order_date: '2026-11-24', status: 'DELIVERED', quantity: 20 },
    { id: '2', order_date: '2026-11-24', status: 'PENDING', quantity: 15 },
    { id: '3', order_date: '2026-11-24', status: 'CANCELLED', quantity: 5 },
  ];
  const adjustments = [
    { adjustment_date: '2026-11-24', quantity: 3, reason: '[BỔ SUNG DD] BN A' },
    { adjustment_date: '2026-11-24', quantity: 10, reason: '[PHIẾU THÊM PDF] · [ĐÃ ĐỒNG BỘ Y LỆNH]' },
    { adjustment_date: '2026-11-24', quantity: -2, reason: '[TIN NHẮN DD] BN B' },
  ];
  const res = buildReconciliationAudit({ orders, adjustments, orderDate: '2026-11-24' });
  assert.equal(res.currentOrderMeals, 35);
  assert.equal(res.deliveredMeals, 20);
  assert.equal(res.pendingDeliveryMeals, 15);
  assert.equal(res.plusMeals, 3);
  assert.equal(res.minusMeals, 2);
  assert.equal(res.netAdjustment, 1);
  assert.equal(res.baselineBeforeNet, 34);
});

test('auditPurchaseMaterials flags missing supplier, missing price, and non-standard NL codes', () => {
  const report = auditPurchaseMaterials([
    { ingredient_id: 'BT162', item_name: 'Thịt vai', supplier_name: 'Meatdeli', standard_price: 121000 },
    { ingredient_id: 'NL041', item_name: 'Thịt lợn nạc', supplier_name: '', standard_price: 0 },
  ]);
  assert.equal(report.missingSupplier.length, 1);
  assert.equal(report.missingPrice.length, 1);
  assert.equal(report.nonStandardCode.length, 1);
});

test('buildSuggestedBatchCode formats ingredient code, date, and session tag cleanly', () => {
  assert.equal(buildSuggestedBatchCode('bt162', '2026-11-24', 'SESSION_01'), 'BT162-20261124-06H-01');
});

test('buildStrictLabelPrintHtml enforces 75mm x 50mm page size and page-break rules', () => {
  const html = buildStrictLabelPrintHtml({
    title: 'Test Label',
    cardsHtml: '<div class="label-card">Tem 1</div><div class="label-card">Tem 2</div>',
  });
  assert.match(html, /@page\s*\{\s*size:\s*75mm\s+50mm;\s*margin:\s*0;\s*\}/);
  assert.match(html, /page-break-after:\s*always/);
});
