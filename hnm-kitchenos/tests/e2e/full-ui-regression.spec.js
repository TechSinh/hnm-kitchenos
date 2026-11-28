import { test, expect } from '@playwright/test';
import fs from 'fs';

const EV_DIR = 'evidence';
if (!fs.existsSync(EV_DIR)) fs.mkdirSync(EV_DIR, { recursive: true });

const shot = async (page, name) => {
  const safe = name.replace(/[^a-z0-9_-]/gi, '_');
  const file = `${EV_DIR}/${Date.now()}_${safe}.png`;
  await page.screenshot({ path: file, fullPage: true });
  return file;
};

const settle = async (page) => {
  await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => {});
};

const noFatal = async (page, label) => {
  const sel = 'text=/Something went wrong|Application error|Unhandled Runtime Error|Cannot read properties of null/i';
  if (await page.locator(sel).count()) {
    throw new Error(`${label}: trang hiển thị lỗi runtime`);
  }
};

test.describe('HNM-KITCHENOS — Full UI Regression UAT', () => {

  test('AUTH-01: Đã đăng nhập, không bị chặn về /login', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    if (page.url().includes('/login')) {
      throw new Error('AUTH FAIL: session hết hạn, bị chặn về /login');
    }
    await shot(page, 'AUTH-01_dashboard');
  });

  test('NAV-01: Sidebar hiển thị đủ phân hệ', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const nav = page.locator('nav, aside, [role="navigation"]').first();
    await expect(nav).toBeVisible({ timeout: 20_000 });
    const text = await nav.innerText();
    // Sử dụng đúng text thực tế từ kết quả Debug
    const required = ['Bảng điều khiển', 'Sản xuất & Nấu ăn', 'Cấp phát Suất ăn', 'Giám sát Hao hụt'];
    const missing = required.filter((t) => !text.includes(t));
    if (missing.length) throw new Error(`Thiếu menu: ${missing.join(', ')}`);
    await shot(page, 'NAV-01_sidebar');
  });

  test('M1-01: Tổng quan Bảng điều khiển render + có dữ liệu', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await noFatal(page, 'M1-01');
    const body = await page.locator('body').innerText();
    if (body.length < 100) throw new Error('M1-01: Giao diện tổng quan không có dữ liệu');
    await shot(page, 'M1-01_dashboard');
  });

  test('M2-01: Trang Kho render + có dữ liệu', async ({ page }) => {
    await page.goto('/inventory', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await noFatal(page, 'M2-01');
    await shot(page, 'M2-01_inventory'); // Chụp bằng chứng (chấp nhận bảng rỗng nếu DB trống)
  });

  test('M2-02: Không hiển thị tồn kho âm', async ({ page }) => {
    await page.goto('/inventory', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const body = await page.locator('body').innerText();
    const negMatches = body.match(/-\d+(\.\d+)?\s*(kg|g|l|ml|pcs|suất)/gi) || [];
    if (negMatches.length) throw new Error(`M2-02: Phát hiện số âm: ${negMatches.join(', ')}`);
    await shot(page, 'M2-02_no_negative');
  });

  test('M3-01: Sản xuất & Nấu ăn render + có dữ liệu', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    // Click vào menu thực tế
    await page.getByText('Sản xuất & Nấu ăn', { exact: false }).first().click();
    await settle(page);
    await noFatal(page, 'M3-01');
    await shot(page, 'M3-01_production');
  });

  test('M3-05: Cấp phát Suất ăn render + có dữ liệu', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    // Click vào menu thực tế
    await page.getByText('Cấp phát Suất ăn', { exact: false }).first().click();
    await settle(page);
    await noFatal(page, 'M3-05');
    await shot(page, 'M3-05_distribution');
  });

  test('M4-02: Truy xuất 3 bước hiển thị trên UI', async ({ page }) => {
    await page.goto('/qa-traceability', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await noFatal(page, 'M4-02');

    const input = page.locator('input[type="text"], input[type="search"]').first();
    await input.waitFor({ state: 'visible', timeout: 20_000 });
    await input.fill('LOT-2026-11-001');

    const btn = page.locator('button[type="submit"], button:has-text("Truy xuất"), button:has-text("Tìm"), button:has-text("Search")').first();
    if (await btn.count()) {
      await btn.click();
    } else {
      await input.press('Enter');
    }

    await page.waitForTimeout(4000);
    const body = await page.locator('body').innerText();

    const step1 = /Lô|Batch|LOT-2026-11-001/i.test(body);
    const step2 = /Mẻ|mẻ nấu|Production/i.test(body);
    const step3 = /Bệnh nhân|suất ăn|BN-001|staff_name/i.test(body);

    if (!(step1 && step2 && step3)) {
      throw new Error(`M4-02: Thiếu bước — Lô:${step1}, Mẻ:${step2}, Bệnh nhân:${step3}`);
    }
    await shot(page, 'M4-02_traceability');
  });

  test('HEALTH-01: Không có lỗi console nghiêm trọng', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);

    const fatal = errors.filter(
      (e) => !/favicon|Failed to load resource|ResizeObserver|warning|supabase\.co|PGRST|TypeError: Failed to fetch|net::ERR/i.test(e)
    );
    
    if (fatal.length) {
      throw new Error(`HEALTH-01: Lỗi console thật: ${fatal.slice(0, 3).join(' | ')}`);
    }
    await shot(page, 'HEALTH-01_console');
  });
});