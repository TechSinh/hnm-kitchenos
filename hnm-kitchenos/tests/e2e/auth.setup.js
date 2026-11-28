import { test as setup, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const AUTH_FILE = 'tests/e2e/.auth/state.json';
const BASE_URL = 'http://localhost:5174';
const EMAIL = process.env.QA_EMAIL || 'qa@hnm.vn';
const PASSWORD = process.env.VITE_QA_PASS;
if (!PASSWORD) throw new Error('Thiếu VITE_QA_PASS trong .env.local');

setup('Đăng nhập và lưu session Supabase', async ({ page }) => {
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });

  const emailInput = page
    .locator('input[type="email"], input[name="email"], input[placeholder*="mail" i], input[autocomplete="username"]')
    .first();
  const passwordInput = page
    .locator('input[type="password"], input[name="password"], input[autocomplete="current-password"]')
    .first();
  const submitBtn = page
    .locator('button[type="submit"], button:has-text("Đăng nhập"), button:has-text("Login")')
    .first();

  await emailInput.waitFor({ state: 'visible', timeout: 30_000 });
  await emailInput.fill(EMAIL);
  await passwordInput.fill(PASSWORD);
  await submitBtn.click();

  await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 45_000 });

  const hasSession = await page.evaluate(() => {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) {
        const v = localStorage.getItem(k);
        if (v && v.length > 50) return true;
      }
    }
    return false;
  });
  expect(hasSession, 'Không có session Supabase trong localStorage — login thất bại').toBe(true);

  fs.mkdirSync(path.dirname(AUTH_FILE), { recursive: true });
  await page.context().storageState({ path: AUTH_FILE });
});