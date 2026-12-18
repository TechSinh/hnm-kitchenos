import { describe, it, expect } from 'vitest';
import { formatKitchenSummary, summarizeWardMealCounts } from './wardCountSummary.mjs';

describe('summarizeWardMealCounts', () => {
  const rows = [
    { department: 'A', meal_session: 'SESSION_01', diet_code: 'EBT-01', qty: 10, qty_after_cutoff: 2 },
    { department: 'B', meal_session: 'SESSION_01', diet_code: 'EBT-01', qty: 5, qty_after_cutoff: 0 },
    { department: 'B', meal_session: 'SESSION_03', diet_code: 'TN03', qty: 7, qty_after_cutoff: -1 },
    { department: 'C', meal_session: 'SESSION_03', diet_code: 'DN2A', qty: 0, qty_after_cutoff: 0 },
  ];
  it('cộng theo mã và theo khung giờ, tách phần báo sau chốt', () => {
    const s = summarizeWardMealCounts(rows);
    expect(s.total).toBe(22);
    expect(s.afterCutoff).toBe(1);
    expect(s.byDiet).toEqual([
      { diet_code: 'EBT-01', qty: 15, afterCutoff: 2 },
      { diet_code: 'TN03', qty: 7, afterCutoff: -1 },
    ]);
    expect(s.bySession.map((x) => [x.meal_session, x.qty])).toEqual([['SESSION_01', 15], ['SESSION_03', 7]]);
  });
  it('rỗng hoặc null không lỗi', () => {
    expect(summarizeWardMealCounts(null)).toEqual({ total: 0, afterCutoff: 0, byDiet: [], bySession: [] });
  });
});

describe('formatKitchenSummary', () => {
  it('ghi tổng, khung giờ, mã và phần sau chốt', () => {
    const t = formatKitchenSummary('2026-12-19', [
      { meal_session: 'SESSION_01', diet_code: 'EBT-01', qty: 15, qty_after_cutoff: 2 },
      { meal_session: 'SESSION_03', diet_code: 'TN03', qty: 7, qty_after_cutoff: 0 },
    ], { SESSION_01: 'Sáng' });
    expect(t).toBe('SỐ SUẤT BỆNH LÝ ngày 2026-12-19: 22 (sau chốt +2)\n- Sáng: 15 (sau chốt +2)\n- SESSION_03: 7\nTheo mã: EBT-01 15 (sau chốt +2), TN03 7');
  });
  it('chưa có số liệu', () => {
    expect(formatKitchenSummary('2026-12-19', [])).toBe('SỐ SUẤT BỆNH LÝ ngày 2026-12-19: 0\nTheo mã: chưa có');
  });
});
