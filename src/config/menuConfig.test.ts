import { describe, it, expect } from 'vitest';
import { MENU_GROUPS, MENU_LEAVES, MENU_BY_PATH } from '../config/menuConfig';
import { canAccessMenuItem } from '../lib/access';
import { ROLES } from '../lib/roles';

describe('menuConfig v2 — cấu trúc tinh gọn', () => {
  it('có đúng 10 nhóm theo quy trình', () => {
    expect(MENU_GROUPS).toHaveLength(10);
  });

  it('không có path trùng lặp', () => {
    const paths = MENU_LEAVES.map((l) => l.path);
    const dup = paths.filter((p, i) => paths.indexOf(p) !== i);
    expect(dup).toEqual([]);
  });

  it('mọi mục đều có path và name hợp lệ', () => {
    for (const leaf of MENU_LEAVES) {
      expect(leaf.path).toMatch(/^\//);
      expect(leaf.name.trim().length).toBeGreaterThan(0);
    }
  });

  it('MENU_BY_PATH tra cứu đúng mọi leaf', () => {
    for (const leaf of MENU_LEAVES) {
      expect(MENU_BY_PATH[leaf.path]).toBeDefined();
      expect(MENU_BY_PATH[leaf.path].name).toBe(leaf.name);
    }
  });

  it('giữ đủ 7 quầy POS (không mất điểm bán)', () => {
    const CUA_HANG = [
      '/pos-mart', '/pos-canteen', '/pos-beverage-t2', '/pos-teabreak-t2',
      '/pos-canteen-t4', '/pos-vegan-t4', '/pos-doctor-yb',
    ];
    for (const p of CUA_HANG) {
      expect(MENU_BY_PATH[p], `thiếu quầy ${p}`).toBeDefined();
    }
    expect(CUA_HANG).toHaveLength(7);
  });

  it('/hr/kpi-bonus tồn tại trong cấu hình (không còn trỏ /hr/khp-bonus)', () => {
    expect(MENU_BY_PATH['/hr/kpi-bonus']).toBeDefined();
    expect(MENU_BY_PATH['/hr/khp-bonus']).toBeUndefined();
  });

  it('Trung tâm điều hành nằm trong nhóm Hôm nay (mục cha Việc hôm nay)', () => {
    expect(MENU_BY_PATH['/command-center']).toBeDefined();
    const g = MENU_GROUPS[0];
    expect(g.group).toContain('HÔM NAY');
    const chaDieuHanh = g.items.find((e) => !('path' in e) && e.name === 'Việc hôm nay');
    expect(chaDieuHanh, 'thiếu mục cha Việc hôm nay').toBeDefined();
    expect(
      chaDieuHanh && 'children' in chaDieuHanh
        ? chaDieuHanh.children.some((c) => c.path === '/command-center')
        : false
    ).toBe(true);
  });
});

describe('phân quyền menu — lọc theo vai trò', () => {
  const countVisible = (role: string) =>
    MENU_LEAVES.filter((l) => canAccessMenuItem(l, role)).length;

  it('ADMIN thấy toàn bộ menu', () => {
    expect(countVisible(ROLES.ADMIN)).toBe(MENU_LEAVES.length);
  });

  it('CASHIER không thấy mục lương và nhân sự', () => {
    expect(canAccessMenuItem(MENU_BY_PATH['/payroll'], ROLES.CASHIER)).toBe(false);
    expect(canAccessMenuItem(MENU_BY_PATH['/hr/overtime'], ROLES.CASHIER)).toBe(false);
    expect(canAccessMenuItem(MENU_BY_PATH['/staff'], ROLES.CASHIER)).toBe(false);
  });

  it('CASHIER thấy đúng các quầy POS được cấp', () => {
    expect(canAccessMenuItem(MENU_BY_PATH['/pos-canteen'], ROLES.CASHIER)).toBe(true);
    expect(canAccessMenuItem(MENU_BY_PATH['/canteen-shift'], ROLES.CASHIER)).toBe(true);
  });

  it('CASHIER không thấy quản trị hệ thống', () => {
    expect(canAccessMenuItem(MENU_BY_PATH['/settings'], ROLES.CASHIER)).toBe(false);
    expect(canAccessMenuItem(MENU_BY_PATH['/audit-logs'], ROLES.CASHIER)).toBe(false);
  });

  it('COURIER không thấy sản xuất/BOM/thực đơn, vẫn thấy giao nhận và y lệnh', () => {
    for (const p of ['/kitchen-production', '/waste', '/menu-manager', '/dishes-bom', '/drinks', '/menu-plan', '/food-preparation']) {
      expect(canAccessMenuItem(MENU_BY_PATH[p], ROLES.COURIER), p).toBe(false);
    }
    for (const p of ['/ward-delivery', '/meal-distribution', '/clinical-meals']) {
      expect(canAccessMenuItem(MENU_BY_PATH[p], ROLES.COURIER), p).toBe(true);
    }
  });

  it('/qa-traceability không còn trong menu (route giữ nguyên, còn link từ Y lệnh)', () => {
    expect(MENU_BY_PATH['/qa-traceability']).toBeUndefined();
    expect(MENU_BY_PATH['/traceability']).toBeDefined();
  });

  it('mỗi vai trò đều thấy ít hơn ADMIN (trừ chính ADMIN)', () => {
    const admin = countVisible(ROLES.ADMIN);
    for (const r of [ROLES.CASHIER, ROLES.WAREHOUSE, ROLES.CHEF, ROLES.QA, ROLES.COURIER]) {
      const n = countVisible(r);
      expect(n, `vai trò ${r} phải thấy ít hơn ADMIN`).toBeLessThan(admin);
      expect(n, `vai trò ${r} phải thấy > 0 mục`).toBeGreaterThan(0);
    }
  });
});
