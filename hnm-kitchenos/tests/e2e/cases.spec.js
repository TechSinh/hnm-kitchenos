import { test, expect } from '@playwright/test';
import { login, logout, expectRoleAccess } from './helpers.js';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Production Smoke Test — Kiểm tra phân quyền & vận hành (Read-Only)', () => {
  test('1. ADMIN — Truy cập toàn hệ thống & Cài đặt', async ({ page }) => {
    await login(page, 'admin@hnm.vn');
    await expectRoleAccess(page, '/pos-device-registry', true, 'ADMIN → /pos-device-registry');
    await expectRoleAccess(page, '/payroll', true, 'ADMIN → /payroll');
    await expectRoleAccess(page, '/clinical-meals', true, 'ADMIN → /clinical-meals');
    await logout(page);
  });

  test('2. MANAGER & CHUTICH — Điều hành tổng hợp & Giám sát thiết bị POS', async ({ page }) => {
    await login(page, 'chutich@hnm.vn');
    await expectRoleAccess(page, '/finance', true, 'CHUTICH → /finance');
    await expectRoleAccess(page, '/kitchen-production', true, 'CHUTICH → /kitchen-production');
    await expectRoleAccess(page, '/pos-device-registry', true, 'CHUTICH → /pos-device-registry');
    await logout(page);
  });

  test('3. QA — Nghiệp vụ ATTP + Quyền mở rộng Dinh dưỡng & Bệnh nhân', async ({ page }) => {
    await login(page, 'qa@hnm.vn');
    // Quyền ATTP gốc
    await expectRoleAccess(page, '/qa-three-step', true, 'QA → /qa-three-step');
    await expectRoleAccess(page, '/qa-haccp-samples', true, 'QA → /qa-haccp-samples');
    // Quyền mở rộng Dinh dưỡng & Bệnh nhân
    await expectRoleAccess(page, '/clinical-meals', true, 'QA → /clinical-meals (Y lệnh suất ăn)');
    await expectRoleAccess(page, '/patients', true, 'QA → /patients (Hồ sơ bệnh nhân)');
    await expectRoleAccess(page, '/meal-adjustment', true, 'QA → /meal-adjustment (Điều chỉnh suất ăn)');
    await expectRoleAccess(page, '/diets', true, 'QA → /diets (Chế độ ăn)');
    // Quyền bị chặn
    await expectRoleAccess(page, '/payroll', false, 'QA → /payroll');
    await logout(page);
  });

  test('4. BEP — Sản xuất, BOM & Dinh dưỡng bệnh nhân', async ({ page }) => {
    await login(page, 'bep@hnm.vn');
    await expectRoleAccess(page, '/kitchen-production', true, 'BEP → /kitchen-production');
    await expectRoleAccess(page, '/clinical-meals', true, 'BEP → /clinical-meals');
    await expectRoleAccess(page, '/finance', false, 'BEP → /finance');
    await logout(page);
  });

  test('5. KHO — Quản lý kho, Điều chuyển & Mua hàng', async ({ page }) => {
    await login(page, 'kho@hnm.vn');
    await expectRoleAccess(page, '/inventory', true, 'KHO → /inventory');
    await expectRoleAccess(page, '/transfer', true, 'KHO → /transfer');
    await expectRoleAccess(page, '/payroll', false, 'KHO → /payroll');
    await logout(page);
  });

  test('6. KETOAN & FINANCE — Phân tách quyền Lương & Kho', async ({ page }) => {
    await login(page, 'ketoan@hnm.vn');
    await expectRoleAccess(page, '/finance', true, 'KETOAN → /finance');
    await expectRoleAccess(page, '/payroll', true, 'KETOAN → /payroll');
    await expectRoleAccess(page, '/kitchen-production', false, 'KETOAN → /kitchen-production');
    await logout(page);

    await login(page, 'finance@hnm.vn');
    await expectRoleAccess(page, '/finance', true, 'FINANCE → /finance');
    await expectRoleAccess(page, '/payroll', false, 'FINANCE → /payroll (phải bị chặn)');
    await logout(page);
  });

  test('7. CASHIER (thungan) — Truy cập POS & Ca làm việc, chặn nghiệp vụ nội bộ', async ({ page }) => {
    await login(page, 'thungan@hnm.vn');
    await expectRoleAccess(page, '/pos-canteen', true, 'CASHIER → /pos-canteen');
    await expectRoleAccess(page, '/canteen-shift', true, 'CASHIER → /canteen-shift');
    await expectRoleAccess(page, '/qa-three-step', false, 'CASHIER → /qa-three-step');
    await expectRoleAccess(page, '/payroll', false, 'CASHIER → /payroll');
    await logout(page);
  });

  test('8. VIEWER — Chỉ xem màn hình chung, chặn toàn bộ phân hệ nghiệp vụ', async ({ page }) => {
    await login(page, 'viewer@hnm.vn');
    await expectRoleAccess(page, '/', true, 'VIEWER → /');
    await expectRoleAccess(page, '/payroll', false, 'VIEWER → /payroll');
    await expectRoleAccess(page, '/kitchen-production', false, 'VIEWER → /kitchen-production');
    await expectRoleAccess(page, '/qa-three-step', false, 'VIEWER → /qa-three-step');
    await logout(page);
  });
});