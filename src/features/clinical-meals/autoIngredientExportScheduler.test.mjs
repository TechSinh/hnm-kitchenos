import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysToDateStr,
  buildDailyIngredientWorkbook,
  classifyIngredientControlStatus,
  evaluateScheduleDue,
  executeScheduledIngredientExport,
  loadWorkspaceState,
  resetWorkspaceState,
  saveWorkspaceState,
} from './autoIngredientExportScheduler.mjs';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

test('addDaysToDateStr cộng ngày chính xác qua cuối tháng', () => {
  const next = addDaysToDateStr('2025-02-28', 1);
  assert.equal(next.dateStr, '2025-03-01');
  assert.equal(next.dayLabelVi, 'Thứ 7');
});

test('classifyIngredientControlStatus phân biệt mã NL001-NL056, NL_... và thiếu NCC', () => {
  const tempRange = classifyIngredientControlStatus({
    ingredient_code: 'NL015',
    supplier_name: 'Công ty Thực phẩm A',
  });
  assert.equal(tempRange.isTempOrGroupCode, true);
  assert.equal(tempRange.isMissingSupplier, false);

  const tempPrefix = classifyIngredientControlStatus({
    ingredient_code: 'NL_RAU_GIA_VI',
    supplier_id: 12,
  });
  assert.equal(tempPrefix.isTempOrGroupCode, true);
  assert.equal(tempPrefix.isMissingSupplier, false);

  const standardNoSupplier = classifyIngredientControlStatus({
    ingredient_code: 'NL108',
    supplier_name: '',
  });
  assert.equal(standardNoSupplier.isTempOrGroupCode, false);
  assert.equal(standardNoSupplier.isMissingSupplier, true);

  const valid = classifyIngredientControlStatus({
    ingredient_code: 'NL108',
    supplier_name: 'NCC Thực phẩm Sạch Ninh Bình',
  });
  assert.equal(valid.hasWarning, false);
  assert.equal(valid.codeCategory, 'Mã chuẩn');
});

test('evaluateScheduleDue kích hoạt đúng hạn và chống chạy lặp trong cùng runKey', () => {
  const config = {
    enabled: true,
    targetDayOffset: 1,
    scheduleTimes: ['05:30', '14:00'],
    activeWeekdays: [1, 2, 3, 4, 5, 6, 0],
    graceWindowMinutes: 20,
  };

  const now = new Date('2025-05-12T07:10:00Z');
  const firstEval = evaluateScheduleDue(config, [], now);
  assert.equal(firstEval.due, true);
  assert.equal(firstEval.dueSlot.slotTime, '14:00');
  assert.equal(firstEval.dueSlot.targetDate, '2025-05-13');

  const secondEval = evaluateScheduleDue(
    config,
    [{ runKey: firstEval.dueSlot.runKey, status: 'success' }],
    now
  );
  assert.equal(secondEval.due, false);
});

test('buildDailyIngredientWorkbook xuất bảng sạch không gộp ô dọc và có công thức ROUND/SUM', () => {
  const { workbook, warningSummary } = buildDailyIngredientWorkbook({
    targetDate: '2025-05-13',
    targetDayLabelVi: 'Thứ 3',
    items: [
      {
        ingredient_code: 'NL108',
        ingredient_name: 'Thịt thăn bò',
        unit: 'kg',
        category: 'Thịt tươi',
        supplier_name: 'NCC Bò Sạch',
        dishes: ['Phở bò BT01-06'],
        raw_quantity: 12.345,
        conversion_factor: 1.05,
        unit_price: 240000,
      },
      {
        ingredient_code: 'NL022',
        ingredient_name: 'Hành lá, mùi tàu, chanh',
        unit: 'kg',
        category: 'Rau gia vị',
        supplier_name: '',
        dishes: ['Phở bò BT01-06'],
        raw_quantity: 2.5,
        conversion_factor: 1,
        unit_price: 35000,
      },
    ],
    dishBreakdowns: [
      {
        menu_date: '2025-05-13',
        window_code: '06h',
        diet_code: 'BT01-06',
        dish_name: 'Phở bò',
        servings: 100,
        ingredient_code: 'NL108',
        ingredient_name: 'Thịt thăn bò',
        component_role: 'Món chính',
        bom_qty: 0.12345,
        divide_factor: 1,
        unit: 'kg',
      },
    ],
  });

  assert.deepEqual(workbook.SheetNames, [
    'Du_Tru_NL_Ngay',
    'Chi_Tiet_Theo_Mon',
    'Canh_Bao_Ma_NCC',
  ]);
  assert.equal(warningSummary.tempCodeCount, 1);
  assert.equal(warningSummary.missingSupplierCount, 1);

  const ws1 = workbook.Sheets.Du_Tru_NL_Ngay;
  assert.equal(ws1['!merges'], undefined);
  assert.equal(ws1.K5.f, 'ROUND(I5*J5,3)');
  assert.equal(ws1.M5.f, 'ROUND(K5*L5,0)');
  assert.equal(ws1.K7.f, 'SUM(K5:K6)');
  assert.equal(ws1.M7.f, 'SUM(M5:M6)');
});

test('executeScheduledIngredientExport kiểm soát cảnh báo và skipIfEmpty', async () => {
  const skippedRes = await executeScheduledIngredientExport({
    config: { skipIfEmpty: true, autoDownloadInBrowser: false },
    triggerType: 'scheduled',
    now: new Date('2025-05-12T07:05:00Z'),
    fetchDemandData: async () => ({ items: [], dishBreakdowns: [] }),
  });
  assert.equal(skippedRes.status, 'skipped');

  const mockItems = [
    {
      ingredient_code: 'NL_TAM_01',
      ingredient_name: 'Xương ống hầm nước dùng',
      unit: 'kg',
      total_quantity: 15,
    },
  ];

  const blockedRes = await executeScheduledIngredientExport({
    config: { blockOnCriticalWarnings: true, autoDownloadInBrowser: false },
    triggerType: 'scheduled',
    now: new Date('2025-05-12T07:05:00Z'),
    fetchDemandData: async () => ({ items: mockItems, dishBreakdowns: [] }),
  });
  assert.equal(blockedRes.status, 'blocked');

  const allowedRes = await executeScheduledIngredientExport({
    config: { blockOnCriticalWarnings: false, autoDownloadInBrowser: false },
    triggerType: 'scheduled',
    now: new Date('2025-05-12T07:05:00Z'),
    fetchDemandData: async () => ({ items: mockItems, dishBreakdowns: [] }),
  });
  assert.equal(allowedRes.status, 'success');
  assert.match(allowedRes.fileName, /_CAN_RA_SOAT_MA_NCC\.xlsx$/);
  assert.ok(allowedRes.arrayBuffer.byteLength > 0);
});

test('lưu, khôi phục và đặt lại trạng thái cửa sổ làm việc', () => {
  const mem = createMemoryStorage();
  saveWorkspaceState(
    {
      isPanelCollapsed: false,
      openSections: { schedule: false, rules: true, history: true },
      draftTimeInput: '17:15',
      historyFilter: 'blocked',
    },
    'ws_test',
    mem
  );

  const loaded = loadWorkspaceState('ws_test', mem);
  assert.equal(loaded.isPanelCollapsed, false);
  assert.equal(loaded.openSections.rules, true);
  assert.equal(loaded.draftTimeInput, '17:15');
  assert.equal(loaded.historyFilter, 'blocked');

  const reset = resetWorkspaceState('ws_test', mem);
  assert.equal(reset.isPanelCollapsed, true);
  assert.equal(reset.historyFilter, 'all');
});