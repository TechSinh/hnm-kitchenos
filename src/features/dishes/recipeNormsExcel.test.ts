import { describe, expect, it } from 'vitest';
import { parseNormSheet, parseWeekdays, buildPayload, parsePriceSheet, parseWeighSheet, parseDate } from './recipeNormsExcel';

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
  it('đọc ngày dd/mm/yyyy, serial Excel và Date', () => {
    expect(parseDate('01/12/2026')).toBe('2026-12-01');
    expect(parseDate(46372)).toBe('2026-12-16');
    expect(parseDate('xyz')).toBe('');
  });
  it('GIA: chỉ nhận giá NCC mới có ngày, bỏ ví dụ và giá tạm', () => {
    const sheet = [['Nguyên liệu', 'x', 'tạm', 'mới', 'NCC', 'hàng', 'Từ ngày', 'lưu ý'],
      ['Bò (ví dụ)', 'Kg', 1, 2, 'a', '', '01/12/2026', ''],
      ['Gà', 'Kg', 69000, '', '', '', '', ''],
      ['Vịt', 'Kg', 1, 90000, 'Meat', '', '02/12/2026', ''],
      ['Ngan', 'Kg', 1, 80000, 'Meat', '', '', '']];
    const r = parsePriceSheet(sheet);
    expect(r.prices).toEqual([{ source_row: 4, ingName: 'Vịt', price: 90000, effective_date: '2026-12-02', supplier_id: 'Meat', note: null }]);
    expect(r.warnings).toHaveLength(1);
  });
  it('CAN_THU: dòng chưa cân bị bỏ, ô trống không thành 0', () => {
    const sheet = [['Ngày cân', 'Nguyên liệu', 'trước', 'sau sơ', 'sau nấu'],
      ['', 'Đùi gà', '', '', ''], ['16/12/2026', 'Gà', 1000, 900, '']];
    const r = parseWeighSheet(sheet);
    expect(r.weighings).toEqual([{ source_row: 3, ingName: 'Gà', weigh_date: '2026-12-16', before_g: 1000, after_trim_g: 900, after_cook_g: null }]);
  });
});
