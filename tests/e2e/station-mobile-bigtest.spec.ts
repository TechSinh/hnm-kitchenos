import { expect, test } from '@playwright/test';

const URL = process.env.STATION_MOBILE_URL || 'https://hnm-kitchenos-mbis-pham-tuan-sinh.vercel.app/kiosk';
const ITEMS = ['Kế toán / TQL • Đối soát & Kiểm soát 5 mục','Kế toán Kho & Thu mua • Tổng hợp Đặt hàng NVL','1. Tổ bếp đặt hàng Nguyên vật liệu (~10 tổ)','2. Trạm cân thức ăn thừa & Kiểm soát định lượng','3. Suất ăn mẫu & Định lượng suất cơm','4. Bếp nấu bệnh lý','5. Tổ giao nhận khoa'];

test('Kiosk 7 muc', async ({ page }) => {
  await page.goto(URL, { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: /HNM KitchenOS [·•] Trạm Di Động/i })).toBeVisible();
  for (const label of ITEMS) {
    const btn = page.getByRole('button', { name: label }).first();
    await expect(btn).toBeVisible();
    await btn.click();
    const pin = page.locator('input[type="password"], input[inputmode="numeric"], input[placeholder*="PIN" i]').first();
    await expect(pin).toBeVisible();
    await pin.fill('000000');
    const sub = page.getByRole('button', { name: /xác thực|đăng nhập|mở khóa|tiếp tục/i }).first();
    if (await sub.isVisible()) await sub.click();
    const back = page.getByRole('button', { name: /đổi trạm|quay lại|danh sách trạm|hủy|đóng/i }).first();
    if (await back.isVisible()) await back.click();
  }
});
