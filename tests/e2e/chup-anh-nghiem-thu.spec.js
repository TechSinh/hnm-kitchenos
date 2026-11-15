import { test } from '@playwright/test';
import fs from 'fs';

const EV_DIR = 'C:\\Users\\ANH SINH RAU\\Downloads\\Documents\\Desktop\\HNM_Evidence';
if (!fs.existsSync(EV_DIR)) fs.mkdirSync(EV_DIR, { recursive: true });

const shot = async (page, name) => {
  const file = `${EV_DIR}\\${name}.png`;
  await page.screenshot({ path: file, fullPage: true });
  console.log(`✅ Đã chụp: ${file}`);
};

test('CHỤP ẢNH BẰNG CHỨNG TỰ ĐỘNG', async ({ page }) => {
  // 1. Trang chủ
  await page.goto('/', { waitUntil: 'networkidle' });
  await shot(page, '01_GiaoDien_TongQuan');

  // 2. Sidebar Menu
  await shot(page, '02_DanhMuc_Sidebar');

  // 3. Trang Kho (Inventory)
  await page.goto('/inventory', { waitUntil: 'networkidle' });
  await shot(page, '03_Kho_Inventory');

  // 4. Màn hình Sản xuất
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.getByText('Sản xuất & Nấu ăn', { exact: false }).first().click();
  await page.waitForTimeout(2000);
  await shot(page, '04_SanXuat_NauAn');

  // 5. Màn hình Phân phối
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.getByText('Cấp phát Suất ăn', { exact: false }).first().click();
  await page.waitForTimeout(2000);
  await shot(page, '05_PhanPhoi_SuatAn');

  // 6. Truy xuất nguồn gốc
  await page.goto('/qa-traceability', { waitUntil: 'networkidle' });
  const input = page.locator('input[type="text"], input[type="search"]').first();
  await input.fill('LOT-2026-11-001');
  await page.locator('button[type="submit"], button:has-text("Truy xuất"), button:has-text("Tìm")').first().click();
  await page.waitForTimeout(3000);
  await shot(page, '06_TruyXuat_3Buoc');
});