import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load biến môi trường từ file .env.production
dotenv.config({ path: path.resolve(__dirname, '.env.production') });
// Mật khẩu tài khoản kiểm thử E2E (tệp cục bộ, không commit)
dotenv.config({ path: path.resolve(__dirname, '.env.e2e.local') });

// Khóa cứng tuyệt đối cổng 5173 theo ý sếp
const PORT = '5173';
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30 * 1000,
  expect: {
    timeout: 5000,
  },
  fullyParallel: false, // Chạy tuần tự từng test case
  workers: 1,           // Mở đúng 1 tab duy nhất để dễ theo dõi
  retries: 0,
  reporter: [['html', { outputFolder: 'playwright-report' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'on',
    video: 'on',
    screenshot: 'on',
    // Làm chậm các thao tác click/gõ đi 0.5 giây để nhìn rõ màn hình
    launchOptions: {
      slowMo: 500, 
    },
  },
  // Tự động bật server ứng dụng tại cổng 5173 nếu chưa chạy
  webServer: {
    command: 'npm run dev',
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  },
  projects: [
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    {
      name: 'chromium-uats',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
    },
  ],
});