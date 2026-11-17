import { test, expect } from '@playwright/test';
import { login, logout, expectRoleAccess, count, countToday, sumQtyByWarehouse, readTestDevice, writeTestDevice } from './helpers.js';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('M6.4 — 6 ca A→F', () => {
  test('Ca A: thungan — POS T1 bán 2 món, data còn sau logout/login', async ({ page }) => {
    await login(page, 'admin@hnm.vn');

    // M7.7: Restore device từ file nếu có — tránh tạo device mới mỗi lần test chạy
    const savedDevice = readTestDevice();
    if (savedDevice) {
      await page.evaluate((dev) => {
        localStorage.setItem('hnm.pos.device.v1', JSON.stringify(dev));
      }, savedDevice);
      console.log('[Ca A] Restored device from file:', savedDevice.name);
    }

    await page.goto('/pos-device-registry', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);

    const isLinked = await page.evaluate(() => {
      const raw = localStorage.getItem('hnm.pos.device.v1');
      if (!raw) return false;
      try { return JSON.parse(raw)?.confirmed === true; } catch { return false; }
    });
    if (!isLinked) {
      const deviceName = `AutoTestT2_${Date.now()}`;
      await page.getByRole('textbox', { name: /Tên thiết bị/i }).fill(deviceName);
      await page.getByRole('combobox', { name: /Tầng/i }).selectOption('2');
      await page.getByRole('button', { name: /Liên kết trình duyệt này/i }).click();
      await page.waitForTimeout(3000);

      const enrollToast = await page.locator('[data-sonner-toast], [role="alert"], [role="status"]').allTextContents().catch(() => []);
      const lsRaw = await page.evaluate(() => localStorage.getItem('hnm.pos.device.v1'));
      console.log('[Ca A] Enroll toast:', JSON.stringify(enrollToast));
      console.log('[Ca A] localStorage device:', lsRaw);

      const enrolled = await page.evaluate(() => {
        const raw = localStorage.getItem('hnm.pos.device.v1');
        if (!raw) return false;
        try { return JSON.parse(raw)?.confirmed === true; } catch { return false; }
      });
      expect(enrolled, `Enroll POS device phải confirmed=true | Toast: ${enrollToast.join(' | ') || '(none)'} | LS: ${lsRaw || 'null'}`).toBe(true);

      // M7.7: Lưu device vừa enroll để lần sau reuse
      if (lsRaw) {
        try {
          writeTestDevice(JSON.parse(lsRaw));
          console.log('[Ca A] Saved device to file for reuse');
        } catch (e) { console.warn('[Ca A] Cannot save device:', e.message); }
      }
    }
    await logout(page);

    const before = await count('sales_transactions');
    await login(page, 'thungan@hnm.vn');
    await page.goto('/pos-canteen', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);

    await page.getByRole('button', { name: /Cơm sườn nướng/i }).first().click();
    await page.waitForTimeout(800);
    await page.getByRole('button', { name: /Canh bắp cải/i }).first().click();
    await page.waitForTimeout(800);

    await page.getByRole('button', { name: /THANH TOÁN/i }).first().click();
    await page.waitForTimeout(2000);

    await page.getByRole('button', { name: /Tiền mặt/i }).first().click();
    await page.waitForTimeout(500);
    await page.locator('input[type="number"]').first().fill('100000');
    await page.waitForTimeout(500);

    await page.getByRole('button', { name: /HOÀN TẤT/i }).first().click();
    await page.waitForTimeout(3000);

    const toastText = await page.locator('[data-sonner-toast], [role="alert"], [role="status"]').allTextContents().catch(() => []);
    console.log('[Ca A] Toast sau click HOÀN TẤT:', JSON.stringify(toastText));

    await page.waitForTimeout(3000);

    const after = await count('sales_transactions');
    expect(after, `sales_transactions phải tăng ≥1 (before=${before}, after=${after})\nToast: ${toastText.join(' | ') || '(none)'}`).toBeGreaterThan(before);

    await logout(page);
    await login(page, 'thungan@hnm.vn');
    await page.goto('/canteen-shift', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);
    const afterRelogin = await count('sales_transactions');
    expect(afterRelogin, 'data phải còn nguyên sau logout/login').toBe(after);
  });

  test('Ca B: kho — chuyển 0.5kg Cam tươi từ Kho khô sang Tủ mát', async ({ page }) => {
    const ing = 'NL-CAM-01';
    const ingLabel = 'Cam tươi';
    const fromWh = 'Kho khô';
    const toWh = 'Tủ mát';
    const qty = 0.5;

    const sumBefore = await sumQtyByWarehouse(ing, fromWh);
    expect(sumBefore, `Tồn ${ingLabel} ở ${fromWh} phải ≥ ${qty} (hiện: ${sumBefore})`).toBeGreaterThanOrEqual(qty);

    await login(page, 'kho@hnm.vn');
    await page.goto('/transfer', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);

    const selects = page.locator('select');
    await selects.nth(0).selectOption(ing);
    await selects.nth(1).selectOption(fromWh);
    await selects.nth(2).selectOption(toWh);
    await page.locator('input[type="number"]').first().fill(String(qty));
    await page.locator('input[placeholder*="Lý do"]').fill('Test M6.4 Ca B');
    await page.getByRole('button', { name: /Xác nhận Chuyển Kho/i }).click();
    await page.waitForTimeout(4000);

    const sumAfter = await sumQtyByWarehouse(ing, fromWh);
    expect(sumAfter, `Tồn ${ingLabel} ở ${fromWh} phải giảm ${qty} (before=${sumBefore}, after=${sumAfter})`)
      .toBeCloseTo(sumBefore - qty, 2);
  });

  test('Ca C: ketoan — payrolls hôm nay = 0 sau khi vào 3 màn tài chính', async ({ page }) => {
    const before = await countToday('payrolls');
    await login(page, 'ketoan@hnm.vn');
    await page.goto('/supplier-payables', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);
    await page.goto('/contracts', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);
    await page.goto('/finance', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);
    const after = await countToday('payrolls');
    expect(after, 'payrolls hôm nay phải = 0').toBe(0);
    expect(after, 'không được phát sinh payroll trong test').toBe(before);
  });

  test('Ca D: bep — /kitchen-production, xuất kho cho Bếp 1 suất, xem BOM', async ({ page }) => {
    const beforeIssues = await count('hnm_stock_issues');

    await login(page, 'bep@hnm.vn');
    await page.goto('/kitchen-production', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(4000);

    const select = page.locator('select').first();
    const optionTexts = await select.locator('option').allTextContents();
    const approvedOption = optionTexts.find((t) => t.includes('Đã có BOM'));
    expect(approvedOption, 'Phải có ít nhất 1 món có BOM approved trong dropdown').toBeTruthy();

    await select.selectOption({ label: approvedOption });
    await page.waitForTimeout(2000);

    await page.locator('input[type="number"]').first().fill('1');
    await page.waitForTimeout(1000);

    await page.locator('input[placeholder*="Ca sáng"]').fill('Test M6.4 Ca D');

    const cookBtn = page.getByRole('button', { name: /Xác nhận Xuất kho cho Bếp/i });
    await expect(cookBtn).toBeEnabled({ timeout: 5000 });
    await cookBtn.click();
    await page.waitForTimeout(5000);

    const afterIssues = await count('hnm_stock_issues');
    expect(afterIssues, `hnm_stock_issues phải tăng sau xuất kho cho Bếp (before=${beforeIssues}, after=${afterIssues})`)
      .toBeGreaterThan(beforeIssues);
  });

  test('Ca E1: qa — kiểm thực 3 bước, ghi sổ', async ({ page }) => {
    const before = await countToday('hnm_three_step_inspections');
    await login(page, 'qa@hnm.vn');
    await page.goto('/qa-three-step', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);

    await page.getByRole('button', { name: /Ghi nhận Kiểm thực/i }).first().click();
    await page.waitForTimeout(2000);

    const modalSelect = page.locator('select').last();
    await modalSelect.selectOption({ index: 1 });
    await page.waitForTimeout(800);

    await page.getByRole('button', { name: /^Bước 1 \(Trước CB\)$/ }).click();
    await page.waitForTimeout(500);

    const datButtons = page.getByRole('button', { name: /^Đạt$/ });
    const datCount = await datButtons.count();
    for (let i = 0; i < datCount; i++) {
      await datButtons.nth(i).click().catch(() => {});
    }

    await page.locator('input[placeholder*="Nguyễn Văn A"]').fill('QA Test M6.4');
    await page.getByRole('button', { name: /Lưu Sổ/i }).click();
    await page.waitForTimeout(4000);

    const after = await countToday('hnm_three_step_inspections');
    expect(after, `hnm_three_step_inspections hôm nay phải tăng (before=${before}, after=${after})`)
      .toBeGreaterThan(before);
  });

  test('Ca E2: qa — lưu mẫu HACCP', async ({ page }) => {
    await login(page, 'qa@hnm.vn');
    await page.goto('/qa-haccp-samples', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);

    await page.getByRole('button', { name: /Lấy mẫu lưu mới/i }).first().click();
    await page.waitForTimeout(2000);

    await page.locator('input[placeholder*="Thịt kho tiêu"]').fill('Mẫu Test M6.4');
    await page.locator('input[placeholder*="HOP-01"]').fill('HOP-TEST-M6');
    const nums = page.locator('input[type="number"]');
    await nums.nth(0).fill('250');
    await nums.nth(1).fill('4');
    await page.locator('input[placeholder*="Đầu bếp A"]').fill('QA Test M6.4');
    await page.getByRole('button', { name: /Xác nhận Lưu mẫu/i }).click();
    await page.waitForTimeout(4000);

    const modal = page.locator('[role="dialog"], .fixed.inset-0').filter({ hasText: 'Lấy mẫu lưu mới' });
    await expect(modal).toHaveCount(0, { timeout: 5000 }).catch(async () => {
      const toast = page.locator('[role="status"], .toast, [data-sonner-toast]');
      await expect(toast.first()).toBeVisible({ timeout: 5000 });
    });
  });

  test('Ca F: viewer — 3 màn bất kỳ, không phát sinh bản ghi', async ({ page }) => {
    const snap = async () => ({
      orders:   await count('hnm_therapeutic_orders'),
      batches:  await count('production_batches'),
      receipts: await count('hnm_purchase_receipts'),
    });
    const before = await snap();
    await login(page, 'viewer@hnm.vn');
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);
    await page.goto('/inventory', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);
    await page.goto('/qa-traceability', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);
    const after = await snap();
    expect(after, 'VIEWER không được phát sinh bản ghi').toEqual(before);
  });
});

test.describe('M6.4 — Assert quyền chéo (bắt buộc)', () => {
  test('FINANCE dán /payroll → bị chặn', async ({ page }) => {
    await login(page, 'finance@hnm.vn');
    await expectRoleAccess(page, '/payroll', false, 'FINANCE → /payroll');
  });

  test('CASHIER dán /qa-three-step → bị chặn', async ({ page }) => {
    await login(page, 'thungan@hnm.vn');
    await expectRoleAccess(page, '/qa-three-step', false, 'CASHIER → /qa-three-step');
  });

  test('KETOAN dán /kitchen-production → bị chặn', async ({ page }) => {
    await login(page, 'ketoan@hnm.vn');
    await expectRoleAccess(page, '/kitchen-production', false, 'KETOAN → /kitchen-production');
  });

  test('VIEWER dán /payroll → bị chặn', async ({ page }) => {
    await login(page, 'viewer@hnm.vn');
    await expectRoleAccess(page, '/payroll', false, 'VIEWER → /payroll');
  });
});