import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { chromium } from '@playwright/test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const productionUrl = 'https://hnm-kitchenos-mbis-oi2ofngyf-pham-tuan-sinh.vercel.app';
const authOrigin = 'https://kbdiptqwriexfdmepofr.supabase.co';
const roleFunctionBody = `select coalesce(
  (select upper(btrim(ur.role)) from public.user_roles ur
   where ur.id = coalesce(user_id, auth.uid())),
  'VIEWER'
);`;

const normalizeSql = text => text.replace(/\s+/g, ' ').replace(/\s*([(),;])\s*/g, '$1').trim();

export function isVerifiedRoleFunction(rows) {
  return rows.length === 1
    && rows[0].provolatile === 's'
    && rows[0].lanname === 'sql'
    && rows[0].args === 'user_id uuid'
    && Array.isArray(rows[0].proconfig)
    && rows[0].proconfig.length === 1
    && rows[0].proconfig[0] === 'search_path=public'
    && typeof rows[0].prosrc === 'string'
    && normalizeSql(rows[0].prosrc) === normalizeSql(roleFunctionBody);
}

function verifyRoleFunction() {
  const query = `select p.prosrc, p.provolatile, l.lanname, pg_get_function_identity_arguments(p.oid) as args, p.proconfig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace join pg_language l on l.oid = p.prolang
    where n.nspname = 'public' and p.proname = 'get_user_role'`;
  const result = spawnSync(process.execPath, [
    resolve(root, 'node_modules', 'supabase', 'dist', 'supabase.js'),
    'db', 'query', '--read-only', '--remote=kbdiptqwriexfdmepofr', query,
  ], {
    cwd: root,
    encoding: 'utf8',
    timeout: 60_000,
  });
  if (result.error || result.status !== 0) {
    throw new Error('Không xác minh được RPC phân quyền trên production bằng Supabase CLI; dừng để bảo đảm chỉ đọc.');
  }
  let data;
  try {
    data = JSON.parse(result.stdout);
  } catch {
    throw new Error('Không đọc được kết quả xác minh RPC phân quyền; dừng để bảo đảm chỉ đọc.');
  }
  if (!Array.isArray(data.rows) || !isVerifiedRoleFunction(data.rows)) {
    throw new Error('RPC phân quyền trên production khác định nghĩa đã kiểm chứng; dừng để bảo đảm chỉ đọc.');
  }
}

export function getAppRoutes(source) {
  const paths = [...source.matchAll(/<Route\s+path="(\/[^"]*)"/g)]
    .map(match => match[1])
    .filter(path => !path.includes(':') && !path.includes('*') && path !== '/login');
  return ['/', ...new Set(paths)];
}

export async function installReadOnlyGuard(context, appOrigin, supabaseOrigin, recordBlocked) {
  await context.routeWebSocket('**/*', socket => {
    recordBlocked('WEBSOCKET');
    socket.close({ code: 1008, reason: 'Chế độ kiểm thử chỉ đọc' });
  });
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const isAuthToken = method === 'POST'
      && url.origin === supabaseOrigin
      && url.pathname === '/auth/v1/token'
      && ['password', 'refresh_token'].includes(url.searchParams.get('grant_type'));
    const isSafeMethod = method === 'GET' || method === 'HEAD';
    const isRpc = url.origin === supabaseOrigin && url.pathname.startsWith('/rest/v1/rpc/');
    let isRoleRead = false;
    if (method === 'POST' && url.origin === supabaseOrigin && url.pathname === '/rest/v1/rpc/get_user_role') {
      try {
        const body = request.postDataJSON();
        isRoleRead = body !== null && typeof body === 'object' && !Array.isArray(body) && Object.keys(body).length === 0;
      } catch {
        isRoleRead = false;
      }
    }
    const isExternalNavigation = request.isNavigationRequest()
      && request.frame() === request.frame().page().mainFrame()
      && url.origin !== appOrigin;

    if ((!isSafeMethod && !isAuthToken && !isRoleRead) || (isRpc && !isRoleRead) || isExternalNavigation) {
      recordBlocked(method, request);
      await route.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"Kiểm thử chỉ đọc: yêu cầu bị chặn"}' });
      return;
    }
    await route.continue();
  });
}

async function main() {
  const allRoutes = getAppRoutes(await readFile(resolve(root, 'src', 'App.tsx'), 'utf8'));
  if (allRoutes.length < 2) throw new Error('Không đọc được danh sách màn hình từ src/App.tsx.');
  const routeOption = process.argv.slice(2);
  if (routeOption.length > 1 || (routeOption.length === 1 && !routeOption[0].startsWith('--route='))) {
    throw new Error('Tham số không hợp lệ. Dùng --route=/duong-dan để kiểm tra một màn hình.');
  }
  const selectedRoute = routeOption[0]?.slice('--route='.length);
  if (selectedRoute !== undefined && !allRoutes.includes(selectedRoute)) {
    throw new Error('Đường dẫn yêu cầu không có trong danh sách route tĩnh.');
  }
  const routes = selectedRoute === undefined ? allRoutes : [selectedRoute];
  verifyRoleFunction();

  console.log('Kiểm thử production CHỈ ĐỌC: chặn thao tác ghi và WebSocket; không lưu ảnh, video hay phiên đăng nhập.');
  console.log('Hãy đăng nhập thủ công trong cửa sổ trình duyệt mới. Test sẽ tự chạy sau khi đăng nhập.');
  console.log('Chỉ cho phép RPC lấy vai trò đã xác minh; RPC khác bị chặn và báo CHƯA KIỂM TRA.');

  const browser = await chromium.launch({ headless: false, slowMo: 250 });
  let closed = false;
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1440, height: 900 } });
  let blocked = 0;
  const blockedRequests = new WeakSet();
  await installReadOnlyGuard(context, productionUrl, authOrigin, (_method, request) => {
    blocked += 1;
    if (request) blockedRequests.add(request);
  });
  const page = await context.newPage();
  const events = { errors: 0, responses: [] };
  page.on('pageerror', () => { events.errors += 1; });
  page.on('response', response => {
    const url = new URL(response.url());
    if (response.status() >= 400 && url.origin === authOrigin && !blockedRequests.has(response.request())) {
      const resource = /^\/rest\/v1\/([a-zA-Z0-9_]+)$/.exec(url.pathname);
      events.responses.push(`${response.status()}${resource ? ` /rest/v1/${resource[1]}` : ''}`);
    }
  });
  browser.on('disconnected', () => { closed = true; });

  try {
    await page.goto(`${productionUrl}/login`, { waitUntil: 'domcontentloaded', timeout: 45_000 });
    await page.waitForURL(url => url.origin === productionUrl && url.pathname !== '/login', { timeout: 180_000 });
    console.log(`Đã đăng nhập. Bắt đầu kiểm tra ${routes.length} đường dẫn; chỉ kiểm tra theo quyền tài khoản hiện tại.`);

    let passed = 0;
    let incomplete = 0;
    let failed = 0;
    for (const path of routes) {
      const before = { blocked, errors: events.errors, responses: events.responses.length };
      try {
        const response = await page.goto(`${productionUrl}${path}`, { waitUntil: 'domcontentloaded', timeout: 45_000 });
        await page.waitForTimeout(1500);
        const current = new URL(page.url());
        if (current.origin !== productionUrl || current.pathname === '/login') {
          throw new Error('Phiên đăng nhập không còn hợp lệ hoặc đã chuyển ra ngoài ứng dụng.');
        }
        const denied = await page.getByText('Truy cập bị từ chối!', { exact: true }).count();
        const boundary = await page.getByText('Đã xảy ra lỗi giao diện', { exact: true }).count();
        const textLength = (await page.locator('body').innerText()).trim().length;
        const httpError = response && response.status() >= 400;
        const errorCount = events.errors - before.errors;
        const responseStatuses = events.responses.slice(before.responses);
        const hadError = errorCount > 0 || responseStatuses.length > 0;
        const hadBlocked = blocked > before.blocked;
        const redirected = current.pathname !== path;

        if (boundary || httpError || hadError || textLength === 0) {
          failed += 1;
          const reasons = [];
          if (boundary) reasons.push('ErrorBoundary');
          if (httpError) reasons.push(`HTTP trang ${response.status()}`);
          if (errorCount) reasons.push(`${errorCount} lỗi JavaScript`);
          if (responseStatuses.length) reasons.push(`HTTP Supabase ${responseStatuses.join(',')}`);
          if (textLength === 0) reasons.push('nội dung rỗng');
          if (hadBlocked) reasons.push('có yêu cầu bị hàng rào chặn, cần kiểm tra lại nguyên nhân');
          console.log(`CẦN KIỂM TRA LỖI ${path}: ${reasons.join('; ')}.`);
        } else if (denied || redirected || hadBlocked) {
          incomplete += 1;
          console.log(`CHƯA KIỂM TRA ${path}: ${denied ? 'không đủ quyền' : redirected ? 'chuyển hướng' : 'có yêu cầu bị chặn'}`);
        } else {
          passed += 1;
          console.log(`ĐẠT HIỂN THỊ ${path}`);
        }
      } catch (error) {
        failed += 1;
        console.error(`LỖI ${path}: không hoàn thành kiểm tra màn hình.`);
        if (closed || page.isClosed() || new URL(page.url()).pathname === '/login') {
          console.error('Dừng: trình duyệt đã đóng hoặc phiên đăng nhập hết hạn.');
          break;
        }
      }
    }
    console.log(`Kết quả: ${passed} đạt hiển thị, ${incomplete} chưa kiểm tra, ${failed} lỗi; tổng ${routes.length} đường dẫn dự kiến.`);
    console.log('Kết quả chỉ phản ánh tải màn hình với một tài khoản; không kiểm tra ghi dữ liệu, tính đúng nghiệp vụ hoặc mọi vai trò.');
    if (failed || incomplete || passed !== routes.length) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    console.error(`Không thể hoàn thành kiểm thử: ${error.message}`);
    process.exitCode = 1;
  });
}
