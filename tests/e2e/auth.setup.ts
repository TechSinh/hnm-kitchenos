import { test as setup, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Đầy đủ toàn bộ 10 phân quyền UAT của hệ thống HNM-KitchenOS
const roles = [
  { name: 'admin', email: 'admin@hnm.vn', pass: '111111' },
  { name: 'chef', email: 'bep@hnm.vn', pass: '123456' },
  { name: 'qa', email: 'qa@hnm.vn', pass: '123456' },
  { name: 'ketoan', email: 'ketoan@hnm.vn', pass: '111111' },
  { name: 'manager', email: 'manager@hnm.vn', pass: 'Hnm@2026#02' },
  { name: 'finance', email: 'finance@hnm.vn', pass: 'Hnm@2026#03' },
  { name: 'kho', email: 'kho@hnm.vn', pass: 'Hnm@2026#04' },
  { name: 'thungan', email: 'thungan@hnm.vn', pass: 'Hnm@2026#05' },
  { name: 'viewer', email: 'viewer@hnm.vn', pass: 'Hnm@2026#06' },
  { name: 'chutich', email: 'chutich@hnm.vn', pass: 'Hnm@2026#07' },
];

for (const role of roles) {
  setup(`authenticate as ${role.name}`, async ({ page }) => {
    // 1. Mở trang đăng nhập
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    
    // 2. Điền thông tin tài khoản
    await page.fill('input[type="email"]', role.email);
    await page.fill('input[type="password"]', role.pass);
    
    // 3. Click nút đăng nhập và đồng thời chờ chuyển hướng an toàn (không bị treo)
    await Promise.all([
      page.waitForURL(url => !url.pathname.includes('/login'), { timeout: 15000 }).catch(() => {}),
      page.click('button[type="submit"]')
    ]);

    // 4. Đảm bảo thư mục .auth tồn tại trước khi lưu session state
    const authDir = path.join(__dirname, '../.auth');
    await page.context().storageState({ 
      path: path.join(authDir, `${role.name}.json`) 
    });
  });
}