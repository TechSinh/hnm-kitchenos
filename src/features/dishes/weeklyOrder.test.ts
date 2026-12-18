import { describe, expect, it } from 'vitest';
import { bomUnit, computeWeeklyOrder, normName, qtyDiv } from './weeklyOrder';
import { parseDinhLuong, findMissingCodes, MAX_ROWS } from './weeklyMenuExcel';
import fx from './weeklyOrder.fixture.json';

const head = ['Tên Món Ăn', 'Mã NVL', 'Tên Nguyên Vật Liệu', 'ĐVT', 'Định Lượng Mới (g/quả)'];
const sheet = (...rows: unknown[][]) => [['BẢNG ĐỊNH LƯỢNG'], head, ...rows];

describe('computeWeeklyOrder', () => {
  it('1. khớp 5 mã trong sheet Goi_Do_Tu_Dong của Excel', () => {
    const r = computeWeeklyOrder(fx.menus, fx.days, fx.bomByDish as any, fx.ings as any);
    for (const [code, exp] of Object.entries(fx.expected as Record<string, number[]>)) {
      const row = r.rows.find((x) => x.ingredient_id === code)!;
      [...row.perDay, row.total].forEach((v, i) => expect(Math.abs(v - exp[i])).toBeLessThan(0.001));
    }
    expect(Object.keys(fx.expected)).toHaveLength(5);
  });
  it('2. tuần rỗng hoặc chưa nhập suất: không có dòng, đếm ô thiếu suất', () => {
    const r = computeWeeklyOrder([{ menu_date: '2026-11-23', dish_id: 'a', servings: null }], fx.days, { a: [{ ingredient_id: 'X', quantity_per_serving: 10 }] }, { X: { name: 'X', unit: 'Kg', price: 1 } });
    expect(r.rows).toEqual([]);
    expect(r.noServings).toBe(1);
    expect(computeWeeklyOrder([], fx.days, {}, {}).rows).toEqual([]);
  });
  it('3. món lặp trong một ngày: cộng suất', () => {
    const m = { menu_date: '2026-11-23', dish_id: 'a', servings: 100 };
    const r = computeWeeklyOrder([m, m], fx.days, { a: [{ ingredient_id: 'X', quantity_per_serving: 50 }] }, { X: { name: 'X', unit: 'Kg', price: 10 } });
    expect(r.rows[0].perDay[0]).toBeCloseTo(10);
    expect(r.rows[0].cost).toBeCloseTo(100);
  });
  it('8. Kg chia 1000, quả giữ nguyên (trứng cút 30 quả × 200 suất = 6000)', () => {
    const menus = [{ menu_date: '2026-11-23', dish_id: 'a', servings: 200 }];
    const bom = { a: [{ ingredient_id: 'K', quantity_per_serving: 30 }, { ingredient_id: 'Q', quantity_per_serving: 30 }] };
    const r = computeWeeklyOrder(menus, fx.days, bom, { K: { name: 'K', unit: 'Kg', price: 1 }, Q: { name: 'Q', unit: 'Quả', price: 1 } });
    expect(r.rows.find((x) => x.ingredient_id === 'K')!.total).toBeCloseTo(6);
    expect(r.rows.find((x) => x.ingredient_id === 'Q')!.total).toBe(6000);
  });
  it('món chưa có định mức đã duyệt và mã lạ được báo, không tính', () => {
    const r = computeWeeklyOrder([{ menu_date: '2026-11-23', dish_id: 'a', servings: 5 }, { menu_date: '2026-11-23', dish_id: 'b', servings: 5 }], fx.days, { a: [{ ingredient_id: 'Z', quantity_per_serving: 1 }] }, {});
    expect(r.noBom).toEqual(['b']);
    expect(r.unknownIngredients).toEqual(['Z']);
  });
});

describe('parseDinhLuong', () => {
  it('đọc dòng hợp lệ, Kg đổi thành g', () => {
    const r = parseDinhLuong(sheet(['Bò xào', 'BT023', 'Thịt bò', 'Kg', 40], ['Thịt kho trứng cút', 'BT039', 'Trứng cút', 'quả', '30']));
    expect(r.errors).toEqual([]);
    expect(r.items.map((i) => [i.unit, i.quantity_per_serving])).toEqual([['g', 40], ['quả', 30]]);
  });
  it('5. quá số dòng cho phép', () => {
    const rows = Array.from({ length: MAX_ROWS + 1 }, (_, i) => [`Món ${i}`, 'A', 'x', 'Kg', 1]);
    expect(parseDinhLuong(sheet(...rows)).errors[0]).toMatch(/Quá/);
  });
  it('5. định lượng quá lớn bị từ chối', () => {
    expect(parseDinhLuong(sheet(['A', 'B', 'x', 'Kg', 100001])).errors).toHaveLength(1);
  });
  it('6. thiếu cột, định lượng chữ, mã rỗng', () => {
    expect(parseDinhLuong([['a', 'b']]).errors).toHaveLength(1);
    expect(parseDinhLuong([['Tên Món Ăn', 'Mã NVL']]).errors[0]).toMatch(/Thiếu cột/);
    const r = parseDinhLuong(sheet(['A', 'B', 'x', 'Kg', 'abc'], ['A', '', 'x', 'Kg', 5]));
    expect(r.errors).toHaveLength(2);
  });
  it('9. đơn vị lít / lạ bị báo lỗi', () => {
    expect(parseDinhLuong(sheet(['A', 'B', 'x', 'lít', 5], ['A', 'C', 'x', 'xyz', 5])).errors).toHaveLength(2);
  });
  it('3. dòng trùng món + mã (kể cả khác dạng dấu) bị báo', () => {
    const nfd = 'Cá ba sa'.normalize('NFD');
    expect(parseDinhLuong(sheet(['Cá ba sa', 'B', 'x', 'Kg', 5], [`  ${nfd} `, 'B', 'x', 'Kg', 5])).errors).toHaveLength(1);
  });
  it('7. so tên món theo NFC, khoảng trắng, hoa thường', () => {
    expect(normName('  CÁ  ba sa'.normalize('NFD'))).toBe(normName('cá ba sa'));
  });
  it('10. mã không có trên hệ thống nằm trong danh sách thiếu', () => {
    const items = [{ dish_name: 'A', ingredient_id: 'BBA032', quantity_per_serving: 1, unit: 'g' }, { dish_name: 'A', ingredient_id: 'BB006', quantity_per_serving: 1, unit: 'g' }];
    expect(findMissingCodes(items, new Set(['BB006']))).toEqual(['BBA032']);
  });
});

describe('qtyDiv (giá vốn món, gia vị tính g)', () => {
  it('kho tính kg chia 1000, kho tính g giữ nguyên', () => {
    expect(qtyDiv('Kg')).toBe(1000);
    expect(qtyDiv('g')).toBe(1);
    expect(qtyDiv(undefined)).toBe(1);
  });
  it('0,3 g muối giá 20 đ/g x 100 suất = 600 đ, không bị chia 1000', () => {
    expect((0.3 * 20 * 100) / qtyDiv('g')).toBeCloseTo(600);
  });
});

describe('bomUnit (BOM nhập tay khớp BOM Excel: gam)', () => {
  it('nguyên liệu kg lưu unit g; g và đơn vị đếm giữ nguyên', () => {
    expect(bomUnit('kg')).toBe('g');
    expect(bomUnit('Kg')).toBe('g');
    expect(bomUnit('g')).toBe('g');
    expect(bomUnit('quả')).toBe('quả');
  });
  it('150 g nhập tay cho nguyên liệu kg ra 0,15 kg ở màn thực đơn', () => {
    expect(150 / qtyDiv('kg')).toBeCloseTo(0.15);
  });
});
