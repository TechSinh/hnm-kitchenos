// CHỈ LOCAL (cổng 5174, Supabase local qua Docker): npm run dev:local rồi node tests/e2e/_verify_staff_pin_local.mjs
// Kiểm đăng nhập ca bếp/giao hàng qua RPC: đổi MK, đặt lại (chef bị từ chối, admin được). Tự nạp tài khoản thử vào DB local.
import { chromium } from 'playwright-core';
import { execSync } from 'node:child_process';
import { tmpdir } from 'node:os';
const SP = process.argv[2] || tmpdir();
execSync('docker exec -i supabase_db_hnm-kitchenos psql -U postgres -q', { input: "delete from public.hnm_kitchen_staff_accounts; insert into public.hnm_kitchen_staff_accounts(staff_code,phone,password_hash) values ('GNBL01','0912345678', encode(extensions.digest('GNBL01::HNM_DELIVERY_B1::1234','sha256'),'hex')), ('BBL01','0987654321', encode(extensions.digest('BBL01::HNM_B1::abcd','sha256'),'hex'));" });
const b = await chromium.launch();
const mk = async (email) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  p.on('pageerror', e => console.log('  PAGEERROR', e.message.slice(0, 200)));
  await p.goto('http://localhost:5174/login'); await p.fill('input[type="email"]', email); await p.fill('input[type="password"]', 'Local#Preview1');
  await p.keyboard.press('Enter'); await p.waitForURL(u => !u.pathname.includes('/login'), { timeout: 20000 }); return p; };
const seen = async (p, re, ms = 4000) => p.getByText(re).first().waitFor({ timeout: ms }).then(() => true, () => false);
const check = (name, ok) => console.log((ok ? 'ĐẠT  ' : 'LỖI  ') + name);
async function run(label, path, c, ph, pw, resetTab, kitchen) {
  console.log('== ' + label);
  const submit = (p) => p.locator('form:visible button[type=submit]').last().click();
  const pwds = (p) => p.locator('input[type=password]:visible');
  // 1) chef vào ca → đổi MK
  let p = await mk('chef@local.test'); await p.goto('http://localhost:5174/' + path); await p.waitForTimeout(2500);
  await p.getByRole('button', { name: /^Vào ca$/ }).first().click(); await p.waitForTimeout(400);
  await p.locator(kitchen ? 'input[placeholder^="Mã NV"]' : 'input[placeholder="VD: GNBL01"]').fill(c); await p.locator('input[type=tel]').fill(ph); await pwds(p).first().fill(pw);
  await p.getByRole('button', { name: /Xác nhận vào ca/ }).click(); await seen(p, /Đã vào ca/); await p.waitForTimeout(1000);
  await p.getByRole('button', { name: new RegExp(c) }).first().click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: /^Đổi MK$/ }).first().click(); await p.waitForTimeout(300);
  const pw3 = pwds(p); await pw3.nth(0).fill('sai99'); await pw3.nth(1).fill('moi5678'); await pw3.nth(2).fill('moi5678'); await submit(p);
  check('đổi MK sai mật khẩu cũ → báo lỗi', await seen(p, /Mật khẩu không đúng/));
  await pw3.nth(0).fill(pw); await submit(p);
  check('đổi MK đúng → thành công', await seen(p, /Đã đổi mật khẩu/)); await p.waitForTimeout(800);
  // 2) chef đặt lại → bị từ chối
  await p.getByRole('button', { name: new RegExp(c) }).first().click().catch(() => {}); await p.waitForTimeout(400);
  await p.getByRole('button', { name: resetTab }).first().click(); await p.waitForTimeout(300);
  await p.locator('input[type=text]:visible').first().fill(c); const q = pwds(p); await q.nth(0).fill('reset123'); await q.nth(1).fill('reset123'); await submit(p);
  check('chef đặt lại → bị từ chối (chỉ Quản lý)', await seen(p, /Chỉ Quản lý\/Admin/));
  await p.context().close();
  // 3) admin đặt lại → được
  p = await mk('admin@hnm.vn'); await p.goto('http://localhost:5174/' + path); await p.waitForTimeout(2500);
  await p.getByRole('button', { name: /^Vào ca$/ }).first().click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: resetTab }).first().click(); await p.waitForTimeout(300);
  await p.locator('input[type=text]:visible').first().fill(c); const r = pwds(p); await r.nth(0).fill('reset123'); await r.nth(1).fill('reset123'); await submit(p);
  check('admin đặt lại → thành công', await seen(p, /Đã đặt lại mật khẩu/));
  await p.screenshot({ path: `${SP}/${label}-admin-reset.png` }); await p.context().close();
}
await run('bep', 'clinical-kitchen-mobile', 'BBL01', '0987654321', 'abcd', /^SĐT$/, true);
await run('giaohang', 'ward-delivery-mobile', 'GNBL01', '0912345678', '1234', /Quên MK/, false);
await b.close();
