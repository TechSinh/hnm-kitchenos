import { expect, test, type Page } from '@playwright/test';

const TARGET_KIOSK_URL =
  process.env.STATION_MOBILE_URL ||
  'https://hnm-kitchenos-mbis-pham-tuan-sinh.vercel.app/kiosk';

const PIN_CHUNG = process.env.TEST_PIN || '121212';

const SEVEN_KIOSK_ITEMS = [
  'Kế toán / TQL • Đối soát & Kiểm soát 5 mục',
  'Kế toán Kho & Thu mua • Tổng hợp Đặt hàng NVL',
  '1. Tổ bếp đặt hàng Nguyên vật liệu (~10 tổ)',
  '2. Trạm cân thức ăn thừa & Kiểm soát định lượng',
  '3. Suất ăn mẫu & Định lượng suất cơm',
  '4. Bếp nấu bệnh lý',
  '5. Tổ giao nhận khoa',
];

async function verifySingleKioskItem(page: Page, label: string): Promise<void> {
  await page.goto(TARGET_KIOSK_URL, { waitUntil: 'domcontentloaded' });

  const kioskHeading = page.getByRole('heading', {
    name: /HNM KitchenOS [·•] Trạm Di Động/i,
  });
  await expect(kioskHeading).toBeVisible();

  const stationBtn = page.getByRole('button', { name: label }).first();
  await expect(stationBtn).toBeVisible();
  await stationBtn.click();

  const pinInput = page
    .locator('input[type="password"], input[inputmode="numeric"], input[placeholder*="PIN" i]')
    .first();
  await expect(pinInput).toBeVisible();

  await pinInput.fill('');
  await pinInput.fill(PIN_CHUNG);

  const submitBtn = page
    .getByRole('button', { name: /xác thực|đăng nhập|mở khóa|tiếp tục/i })
    .first();
  if (await submitBtn.isVisible()) {
    await submitBtn.click();
  }

  const lockShiftBtn = page
    .getByRole('button', { name: /khóa ca|đổi trạm|quay lại|danh sách trạm|hủy|đóng/i })
    .first();
  if (await lockShiftBtn.isVisible()) {
    await lockShiftBtn.click();
  }
}

test.describe('HNM KitchenOS • Trạm Di Động (/kiosk) - Big Test 7 mục PIN chung', () => {
  for (const [index, label] of SEVEN_KIOSK_ITEMS.entries()) {
    test(`Mục ${index + 1}/7 (${label}) - PIN chung 121212`, async ({ page }) => {
      await verifySingleKioskItem(page, label);
    });
  }
});