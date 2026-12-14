import { test as setup, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Đầy đủ toàn bộ 10 phân quyền UAT của hệ thống HNM-KitchenOS
// Mật khẩu chỉ đọc từ biến môi trường (tệp .env.e2e.local, không commit).
const roles = [
  { name: 'admin', email: 'admin@hnm.vn', passEnv: 'E2E_ADMIN_PASS' },
  { name: 'chef', email: 'bep@hnm.vn', passEnv: 'E2E_BEP_PASS' },
  { name: 'qa', email: 'qa@hnm.vn', passEnv: 'E2E_QA_PASS' },
  { name: 'ketoan', email: 'ketoan@hnm.vn', passEnv: 'E2E_KETOAN_PASS' },
  { name: 'manager', email: 'manager@hnm.vn', passEnv: 'E2E_MANAGER_PASS' },
  { name: 'finance', email: 'finance@hnm.vn', passEnv: 'E2E_FINANCE_PASS' },
  { name: 'kho', email: 'kho@hnm.vn', passEnv: 'E2E_KHO_PASS' },
  { name: 'thungan', email: 'thungan@hnm.vn', passEnv: 'E2E_THUNGAN_PASS' },
  { name: 'viewer', email: 'viewer@hnm.vn', passEnv: 'E2E_VIEWER_PASS' },
  { name: 'chutich', email: 'chutich@hnm.vn', passEnv: 'E2E_CHUTICH_PASS' },
];

for (const role of roles) {
  setup(`authenticate as ${role.name}`, async ({ page }) => {
    const pass = process.env[role.passEnv];
    if (!pass) {
      throw new Error(`Thiếu biến ${role.passEnv} trong .env.e2e.local cho tài khoản ${role.email}.`);
    }

    // 1. Mở trang đăng nhập
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    
    // 2. Điền thông tin tài khoản
    await page.fill('input[type="email"]', role.email);
    await page.fill('input[type="password"]', pass);
    
    // 3. Click nút đăng nhập và chờ chuyển hướng; không rời /login nghĩa là đăng nhập thất bại
    await Promise.all([
      page.waitForURL(url => !url.pathname.includes('/login'), { timeout: 15000 }).catch(() => {
        throw new Error(`Đăng nhập thất bại cho ${role.email} (vẫn ở /login). Kiểm tra ${role.passEnv} trong .env.e2e.local.`);
      }),
      page.click('button[type="submit"]')
    ]);

    // 4. Đảm bảo thư mục .auth tồn tại trước khi lưu session state
    const authDir = path.join(__dirname, '../.auth');
    await page.context().storageState({ 
      path: path.join(authDir, `${role.name}.json`) 
    });
  });
}