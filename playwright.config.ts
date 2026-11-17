import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load biến môi trường từ file .env.production
dotenv.config({ path: path.resolve(__dirname, '.env.production') });

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30 * 1000,
  expect: {
    timeout: 5000,
  },
  fullyParallel: false, // Chạy tuần tự từng test case
  workers: 1,          // Mở đúng 1 tab duy nhất để dễ theo dõi
  retries: 0,
  reporter: [['html', { outputFolder: 'playwright-report' }]],
  use: {
    baseURL: process.env.VITE_BASE_URL || 'http://localhost:5177',
    trace: 'on',
    video: 'on',
    screenshot: 'on',
    // Làm chậm các thao tác click/gõ đi 0.5 giây để nhìn rõ màn hình
    launchOptions: {
      slowMo: 500, 
    },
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