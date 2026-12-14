// Smoke test nhanh mọi menu: headless, chạy song song, dùng session admin có sẵn.
// Dùng: npm run dev (cổng 5173) rồi `node scripts/smoke-menus.mjs [--workers=4] [--role=admin]`
// Chỉ ĐỌC (mở trang), không click/ghi dữ liệu. Cần chạy `npx playwright test --project=setup` một lần để có session.
import { chromium } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';

const arg = (k, d) => process.argv.find(a => a.startsWith(`--${k}=`))?.split('=')[1] ?? d;
const WORKERS = Number(arg('workers', 4));
const ROLE = arg('role', 'admin');
const BASE = arg('base', 'http://localhost:5173');
const state = `tests/.auth/${ROLE}.json`;
if (!existsSync(state)) {
  console.error(`Thiếu ${state}. Chạy: npx playwright test --project=setup`);
  process.exit(2);
}

// Lấy route từ App.tsx, bỏ route đăng nhập/công khai và wildcard.
const src = readFileSync('src/App.tsx', 'utf8');
const SKIP = new Set(['/login', '/survey', '/kiosk', '*']);
const routes = [...new Set([...src.matchAll(/path="([^"]+)"/g)].map(m => m[1]))]
  .filter(p => !SKIP.has(p) && !p.includes(':'));

// Lỗi mạng/console đã biết là nhiễu có thể thêm vào đây.
const IGNORE = [/favicon/i, /ResizeObserver/i];

const browser = await chromium.launch();
const ctx = await browser.newContext({ storageState: state, viewport: { width: 1440, height: 900 } });
const results = [];
const queue = [...routes];

async function worker() {
  const page = await ctx.newPage();
  while (queue.length) {
    const route = queue.shift();
    const errs = [];
    const onConsole = m => m.type() === 'error' && !IGNORE.some(r => r.test(m.text())) && errs.push(`console: ${m.text().slice(0, 200)}`);
    const onPageErr = e => errs.push(`crash: ${e.message.slice(0, 200)}`);
    const onResp = r => r.status() >= 400 && r.url().includes('/rest/v1/') && errs.push(`http ${r.status()}: ${r.url().split('?')[0].split('/rest/v1/')[1]}`);
    page.on('console', onConsole); page.on('pageerror', onPageErr); page.on('response', onResp);
    const t0 = Date.now();
    try {
      await page.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: 15000 });
      await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
      if (new URL(page.url()).pathname.startsWith('/login')) errs.push('bị đẩy về /login (mất session hoặc không có quyền)');
      const body = (await page.locator('body').innerText()).trim();
      if (body.length < 20) errs.push('trang trống');
      if (/something went wrong|đã xảy ra lỗi|Application error/i.test(body)) errs.push('ErrorBoundary hiện lỗi');
    } catch (e) {
      errs.push(`không tải được: ${e.message.split('\n')[0]}`);
    }
    page.off('console', onConsole); page.off('pageerror', onPageErr); page.off('response', onResp);
    results.push({ route, errs, ms: Date.now() - t0 });
    console.log(`${errs.length ? '❌' : '✅'} ${route} (${Date.now() - t0}ms)`);
  }
  await page.close();
}

const t = Date.now();
await Promise.all(Array.from({ length: WORKERS }, worker));
await browser.close();

const bad = results.filter(r => r.errs.length);
console.log(`\n${routes.length} menu, ${bad.length} lỗi, ${((Date.now() - t) / 1000).toFixed(1)}s`);
for (const r of bad) { console.log(`\n${r.route}`); r.errs.slice(0, 5).forEach(e => console.log(`  - ${e}`)); }
process.exit(bad.length ? 1 : 0);
