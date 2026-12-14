// Smoke test nhanh mọi menu theo từng role. Chỉ ĐỌC: mở trang, đọc sidebar, bấm mở/đóng nhóm menu.
// Dùng: npm run dev (cổng 5173), rồi
//   npm run smoke:menus                      # admin
//   npm run smoke:menus -- --role=all        # mọi role có session trong tests/.auth/
//   npm run smoke:menus -- --role=kho --workers=3
// GIỚI HẠN TẢI (chạy trên production thật, pool kết nối API nhỏ; từng làm cạn pool, PGRST003 + 504):
//   mặc định 2 tab, trần 4 tab (--force-load để bỏ trần), nghỉ --delay=300ms sau mỗi trang, nghỉ 5s giữa các role.
// Tạo session: npx playwright test --project=setup -g "authenticate as <role>"
// Không tạo/sửa tài khoản. Mọi request ghi tới Supabase bị chặn (xem src/lib/smokeLib.ts).
import { chromium, type Page } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import { MENU_LEAVES } from '../src/config/menuConfig';
import { canAccessMenuItem } from '../src/lib/access';
import { classifyRequest, classifyRoute, clampWorkers, diffMenu, isRoleGateError, MAX_WORKERS } from '../src/lib/smokeLib';

const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d;
const FORCE = process.argv.includes('--force-load');
const REQUESTED = Number(arg('workers', '2'));
const WORKERS = clampWorkers(REQUESTED, FORCE);
if (WORKERS !== REQUESTED) console.warn(`⚠️  --workers=${REQUESTED} bị hạ xuống ${WORKERS} (trần ${MAX_WORKERS}, bỏ trần bằng --force-load)`);
const DELAY = Math.max(0, Number(arg('delay', '300')) || 0);
const ROLE_PAUSE_MS = 5000;
const BASE = arg('base', 'http://localhost:5173');
const WANT = arg('role', 'admin');

// Tên file session -> vai trò chuẩn (theo src/lib/roles.ts). role lấy từ bảng user_roles (chutich@ là MANAGER).
const ROLE_OF: Record<string, string> = {
  admin: 'ADMIN', manager: 'MANAGER', finance: 'FINANCE', ketoan: 'FINANCE', kho: 'WAREHOUSE',
  chef: 'CHEF', thungan: 'CASHIER', qa: 'QA', viewer: 'VIEWER', chutich: 'MANAGER',
};
const names = WANT === 'all' ? Object.keys(ROLE_OF) : [WANT];

const src = readFileSync('src/App.tsx', 'utf8');
const SKIP = new Set(['/login', '/survey', '/kiosk', '*']);
const routes = [...new Set([...src.matchAll(/path="([^"]+)"/g)].map((m) => m[1]))].filter(
  (p) => !SKIP.has(p) && !p.includes(':'),
);
const readRpc = new Set<string>(JSON.parse(readFileSync('scripts/smoke-read-rpc.json', 'utf8')));
const IGNORE = [/favicon/i, /ResizeObserver/i, /net::ERR_FAILED/i];
const DENIED = /Truy cập bị từ chối/;

type Result = { route: string; errs: string[]; warns: string[]; ms: number };

/** Mở mọi nhóm/mục cha của sidebar (chỉ đổi trạng thái giao diện) rồi lấy các path link. */
async function sidebarPaths(page: Page): Promise<string[]> {
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForSelector('nav[aria-label="Điều hướng chính"] a', { timeout: 10000 });
  for (let i = 0; i < 2; i++) {
    await page.evaluate(() => {
      document.querySelectorAll('nav[aria-label="Điều hướng chính"] button:not([aria-label])').forEach((b) => {
        const last = b.querySelector('svg:last-of-type');
        if (last?.getAttribute('class')?.includes('chevron-right')) (b as HTMLElement).click();
      });
    });
    await page.waitForTimeout(150);
  }
  return page.evaluate(() => [
    ...new Set(
      [...document.querySelectorAll('nav[aria-label="Điều hướng chính"] a[href]')].map((a) => new URL((a as HTMLAnchorElement).href).pathname),
    ),
  ]);
}

async function runRole(name: string, browser: Awaited<ReturnType<typeof chromium.launch>>) {
  const role = ROLE_OF[name];
  const state = `tests/.auth/${name}.json`;
  if (!existsSync(state)) return { name, role, missing: true as const };

  const ctx = await browser.newContext({ storageState: state, viewport: { width: 1440, height: 900 } });
  const blocked: { write: number; rpc: Set<string> } = { write: 0, rpc: new Set() };
  let curBlocked = 0;
  await ctx.route(/\/(rest|functions|storage)\/v1\//, (route) => {
    const r = route.request();
    const { verdict, rpc } = classifyRequest(r.method(), r.url(), readRpc);
    if (verdict === 'allow') return route.continue();
    curBlocked++;
    if (verdict === 'block-rpc' && rpc) blocked.rpc.add(rpc);
    else blocked.write++;
    return route.abort('failed');
  });

  const visible = new Set(MENU_LEAVES.filter((l) => canAccessMenuItem(l, role)).map((l) => l.path));
  const results: Result[] = [];
  const sideErrs: string[] = [];

  // 1) Sidebar thật phải khớp cấu hình theo role
  const p0 = await ctx.newPage();
  try {
    const { missing, extra } = diffMenu([...visible], await sidebarPaths(p0));
    if (missing.length) sideErrs.push(`sidebar thiếu: ${missing.join(' ')}`);
    if (extra.length) sideErrs.push(`sidebar thừa: ${extra.join(' ')}`);
  } catch (e) {
    sideErrs.push(`không đọc được sidebar: ${(e as Error).message.split('\n')[0]}`);
  }
  await p0.close();

  // 2) Mở từng route
  const queue = [...routes];
  async function worker() {
    const page = await ctx.newPage();
    while (queue.length) {
      const route = queue.shift()!;
      const errs: string[] = [];
      const warns: string[] = [];
      const consoleErrs: string[] = [];
      const before = curBlocked;
      const onConsole = (m: import('@playwright/test').ConsoleMessage) =>
        m.type() === 'error' && !IGNORE.some((r) => r.test(m.text())) && consoleErrs.push(`console: ${m.text().slice(0, 200)}`);
      const onPageErr = (e: Error) => errs.push(`crash: ${e.message.slice(0, 200)}`);
      const onResp = async (r: import('@playwright/test').Response) => {
        if (r.status() < 400 || !r.url().includes('/rest/v1/')) return;
        const tag = r.url().split('?')[0].split('/rest/v1/')[1];
        const body = await r.text().catch(() => '');
        errs.push(isRoleGateError(body) ? `CỔNG QUYỀN chặn ${tag} (HTTP ${r.status()})` : `http ${r.status()}: ${tag}`);
      };
      page.on('console', onConsole); page.on('pageerror', onPageErr); page.on('response', onResp);
      const t0 = Date.now();
      try {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
        // Guard đang tải vai trò hiện "Đang kiểm tra quyền truy cập..." (chưa chặn, chưa chuyển hướng): chờ xong rồi mới phân loại.
        const settled = await page
          .waitForFunction(() => !document.body.innerText.includes('Đang kiểm tra quyền truy cập'), undefined, { timeout: 12000 })
          .then(() => true, () => false);
        if (!settled) errs.push('kẹt ở "Đang kiểm tra quyền truy cập" quá 12s (app tự bỏ cuộc sau 10s: vai trò không tải được)');
        const body = (await page.locator('body').innerText()).trim();
        const denied = DENIED.test(body);
        const { err, warn } = classifyRoute({
          route,
          finalPath: new URL(page.url()).pathname,
          denied,
          inMenu: visible.has(route),
          hasMenuItem: MENU_LEAVES.some((l) => l.path === route),
        });
        if (err) errs.push(err);
        if (warn) warns.push(warn);
        if (!denied && body.length < 20) errs.push('trang trống');
        if (/something went wrong|đã xảy ra lỗi|Application error/i.test(body)) errs.push('ErrorBoundary hiện lỗi');
      } catch (e) {
        errs.push(`không tải được: ${(e as Error).message.split('\n')[0]}`);
      }
      page.off('console', onConsole); page.off('pageerror', onPageErr); page.off('response', onResp);
      // Trang bị chặn request ghi/RPC lạ thì lỗi console có thể do chính việc chặn: hạ xuống cảnh báo.
      (curBlocked > before ? warns : errs).push(...consoleErrs);
      results.push({ route, errs, warns, ms: Date.now() - t0 });
      await page.waitForTimeout(DELAY);
    }
    await page.close();
  }
  await Promise.all(Array.from({ length: WORKERS }, worker));
  await ctx.close();
  return { name, role, missing: false as const, results, sideErrs, blocked, visible: visible.size };
}

const browser = await chromium.launch();
const t = Date.now();
let bad = 0, missingRoles = 0;
for (const [i, name] of names.entries()) {
  if (i > 0) await new Promise((r) => setTimeout(r, ROLE_PAUSE_MS));
  if (!ROLE_OF[name]) { console.error(`Role lạ: ${name}. Có: ${Object.keys(ROLE_OF).join(', ')}`); process.exit(2); }
  const r = await runRole(name, browser);
  if (r.missing) {
    missingRoles++;
    console.log(`\n⛔ ${name}: chưa có session (tests/.auth/${name}.json). Chạy: npx playwright test --project=setup -g "authenticate as ${name}"`);
    continue;
  }
  const fails = r.results.filter((x) => x.errs.length);
  const warns = r.results.filter((x) => x.warns.length);
  bad += fails.length + (r.sideErrs.length ? 1 : 0);
  console.log(`\n=== ${name} (${r.role}): menu thấy ${r.visible}, ${r.results.length} route, ${fails.length} lỗi, ${r.sideErrs.length ? 'sidebar LỆCH' : 'sidebar khớp'} ===`);
  r.sideErrs.forEach((e) => console.log(`  ❌ ${e}`));
  for (const f of fails) { console.log(`  ❌ ${f.route}`); f.errs.slice(0, 4).forEach((e) => console.log(`       - ${e}`)); }
  for (const w of warns) { console.log(`  ⚠️  ${w.route}`); w.warns.slice(0, 2).forEach((e) => console.log(`       - ${e}`)); }
  if (r.blocked.write) console.log(`  🛡️  đã chặn ${r.blocked.write} request ghi`);
  if (r.blocked.rpc.size) console.log(`  🛡️  RPC chưa phân loại (bị chặn, thêm vào scripts/smoke-read-rpc.json nếu là hàm đọc): ${[...r.blocked.rpc].join(', ')}`);
}
await browser.close();
console.log(`\n${names.length} role, ${bad} lỗi, ${missingRoles} thiếu session, ${((Date.now() - t) / 1000).toFixed(1)}s`);
process.exit(bad ? 1 : missingRoles ? 2 : 0);
