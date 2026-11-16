import { expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

const POS_DEVICE_FILE = 'tests/e2e/.pos-device.json';

export function readTestDevice() {
  try {
    if (!fs.existsSync(POS_DEVICE_FILE)) return null;
    return JSON.parse(fs.readFileSync(POS_DEVICE_FILE, 'utf8'));
  } catch { return null; }
}

export function writeTestDevice(device) {
  try {
    fs.mkdirSync(path.dirname(POS_DEVICE_FILE), { recursive: true });
    fs.writeFileSync(POS_DEVICE_FILE, JSON.stringify(device, null, 2));
  } catch (e) { console.warn('Cannot write test device file:', e.message); }
}

const PASS = {
  'admin@hnm.vn':   process.env.VITE_ADMIN_PASS,
  'bep@hnm.vn':     process.env.VITE_BEP_PASS,
  'qa@hnm.vn':      process.env.VITE_QA_PASS,
  'ketoan@hnm.vn':  process.env.VITE_KETOAN_PASS,
  'manager@hnm.vn': process.env.E2E_MANAGER_PASS || 'Hnm@2026#02',
  'finance@hnm.vn': process.env.E2E_FINANCE_PASS || 'Hnm@2026#03',
  'kho@hnm.vn':     process.env.E2E_KHO_PASS     || 'Hnm@2026#04',
  'thungan@hnm.vn': process.env.E2E_THUNGAN_PASS || 'Hnm@2026#05',
  'viewer@hnm.vn':  process.env.E2E_VIEWER_PASS  || 'Hnm@2026#06',
  'chutich@hnm.vn': process.env.E2E_CHUTICH_PASS || 'Hnm@2026#07',
};

export async function login(page, email, password) {
  const pwd = password || PASS[email];
  if (!pwd) throw new Error(`Không có password cho ${email}. Kiểm tra .env.local.`);
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await page.locator('input[type="email"], input[name="email"]').first().fill(email);
  await page.locator('input[type="password"], input[name="password"]').first().fill(pwd);
  await page.locator('button[type="submit"], button:has-text("đăng nhập")').first().click();
  await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 45_000 });
}

export async function logout(page) {
  const sbKey = await page.evaluate(() => {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) return k;
    }
    return null;
  });
  if (sbKey) await page.evaluate((k) => localStorage.removeItem(k), sbKey);
  await page.context().clearCookies();
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
}

export async function expectRoleAccess(page, path, shouldAllow, label) {
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  const url = new URL(page.url());
  const bodyText = await page.locator('body').innerText();
  const blocked =
    url.pathname === '/login' ||
    bodyText.includes('Truy cập bị từ chối') ||
    bodyText.includes('không có quyền truy cập') ||
    bodyText.includes('không có quyền');

  if (shouldAllow) {
    expect(blocked, `${label}: phải mở được ${path}, nhưng bị chặn.\nURL: ${url.pathname}\nBody (300): ${bodyText.slice(0, 300)}`).toBe(false);
  } else {
    expect(blocked, `${label}: phải bị chặn khỏi ${path}, nhưng vẫn vào được.\nURL: ${url.pathname}\nBody (300): ${bodyText.slice(0, 300)}`).toBe(true);
  }
}

export const sb = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

export async function count(table, filters = {}) {
  let q = sb.from(table).select('*', { count: 'exact', head: true });
  for (const [k, v] of Object.entries(filters)) q = q.eq(k, v);
  const { count: c, error } = await q;
  if (error) throw new Error(`count(${table}): ${error.message}`);
  return c ?? 0;
}

export async function countToday(table) {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const { count: c, error } = await sb.from(table)
    .select('*', { count: 'exact', head: true })
    .gte('created_at', startOfDay.toISOString());
  if (error) throw new Error(`countToday(${table}): ${error.message}`);
  return c ?? 0;
}

export async function sumQtyByWarehouse(ingredient_id, warehouse) {
  const { data, error } = await sb.from('hnm_inventory_batches')
    .select('qty')
    .eq('ingredient_id', ingredient_id)
    .eq('warehouse', warehouse);
  if (error) throw new Error(`sumQtyByWarehouse(${ingredient_id}, ${warehouse}): ${error.message}`);
  return (data || []).reduce((s, r) => s + Number(r.qty || 0), 0);
}