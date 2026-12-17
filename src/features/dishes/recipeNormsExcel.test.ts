import { describe, expect, it } from 'vitest';
import { parseNormSheet, parseWeekdays, buildPayload } from './recipeNormsExcel';

describe('recipeNormsExcel', () => {
  it('đổi nhãn thứ, không đoán nhãn lạ', () => {
    expect(parseWeekdays('Thứ 2+6')).toEqual([1, 5]);
    expect(parseWeekdays('Chủ Nhật')).toEqual([7]);
    expect(parseWeekdays('Thứ 2-3-4-5-6-7-CN')).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(parseWeekdays('TĐ1')).toBeNull();
  });
  it('bỏ dòng ví dụ, gom theo món, giữ số dòng', () => {
    const sheet = [['x'], ['Suất', 'Nguyên liệu', 'g', 'lúc nào', '', '', 'tên', 'ĐV'],
      ['TN01-11 (ví dụ)', 'A', 5, 'Đã sơ chế', '', '', '', 'Kg'],
      ['BT10-06', 'Gạo', 21, 'Sống chưa sơ chế', 1, '', 'Cháo (thực đơn Thứ 2+6)', 'Kg'],
      ['BT10-06', 'Hành', 3, '', 1, '', 'Cháo (thực đơn Thứ 2+6)', 'Kg']];
    const r = parseNormSheet(sheet, 'Bệnh lý');
    expect(r.dishes).toHaveLength(1);
    expect(r.dishes[0]).toMatchObject({ dish_name: 'BT10-06 (Thứ 2+6)', weekdays: [1, 5] });
    expect(r.dishes[0].rows.map((x) => [x.source_row, x.unit, x.weigh_state])).toEqual([[4, 'g', 'RAW'], [5, 'g', '']]);
    expect(buildPayload(r.dishes, { Gạo: 'BR001' }).recipes[0].rows[1].ingredient_id).toBe('');
  });
});
