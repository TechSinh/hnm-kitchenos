import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { chromium } from '@playwright/test';
import { getAppRoutes, installReadOnlyGuard, isVerifiedRoleFunction } from './production-readonly-check.mjs';

test('danh sách màn hình không bao gồm login, wildcard và route động', () => {
  const source = '<Route path="/login" /><Route path="/debt" /><Route path="/debt" /><Route path="/users/:id" /><Route path="*" />';
  assert.deepEqual(getAppRoutes(source), ['/', '/debt']);
});

test('chỉ chấp nhận đúng định nghĩa SQL đọc vai trò đã kiểm chứng', () => {
  const row = {
    provolatile: 's',
    lanname: 'sql',
    args: 'user_id uuid',
    proconfig: ['search_path=public'],
    prosrc: "select coalesce((select upper(btrim(ur.role)) from public.user_roles ur where ur.id = coalesce(user_id, auth.uid())), 'VIEWER');",
  };
  assert.equal(isVerifiedRoleFunction([row]), true);
  assert.equal(isVerifiedRoleFunction([{ ...row, provolatile: 'v' }]), false);
  assert.equal(isVerifiedRoleFunction([{ ...row, prosrc: 'delete from public.user_roles returning role;' }]), false);
  assert.equal(isVerifiedRoleFunction([row, row]), false);
});

test('chặn ghi HTTP và WebSocket, chỉ cho phép đọc, xác thực và RPC vai trò không tham số', async () => {
  const seen = [];
  const server = http.createServer((request, response) => {
    seen.push(`${request.method} ${request.url}`);
    response.writeHead(200, { 'Content-Type': 'text/html' });
    response.end('<!doctype html><title>Local test</title>');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const blocked = [];
  try {
    await installReadOnlyGuard(context, origin, origin, method => blocked.push(method));
    const page = await context.newPage();
    await page.goto(origin);
    const statuses = await page.evaluate(async () => {
      const requests = [
        ['/read', 'GET'],
        ['/rest/v1/payments', 'POST'],
        ['/rest/v1/payments', 'PATCH'],
        ['/rest/v1/payments', 'DELETE'],
        ['/rest/v1/rpc/unsafe', 'GET'],
        ['/rest/v1/rpc/get_user_role', 'POST', '{}'],
        ['/rest/v1/rpc/get_user_role', 'POST', '{"user_id":"x"}'],
        ['/auth/v1/token?grant_type=password', 'POST'],
        ['/auth/v1/token?grant_type=refresh_token', 'POST'],
        ['/auth/v1/token?grant_type=other', 'POST'],
      ];
      return Promise.all(requests.map(async ([path, method, body]) => (await fetch(path, { method, body })).status));
    });
    assert.deepEqual(statuses, [200, 403, 403, 403, 403, 200, 403, 200, 200, 403]);
    assert.equal(seen.filter(item => item.includes('/rest/v1/payments')).length, 0);
    assert.equal(seen.filter(item => item.includes('/rest/v1/rpc/unsafe')).length, 0);
    assert.equal(seen.filter(item => item.includes('/rest/v1/rpc/get_user_role')).length, 1);
    assert.equal(seen.filter(item => item.includes('/auth/v1/token')).length, 2);
    await page.evaluate(() => new Promise(resolve => {
      const ws = new WebSocket(`ws://${location.host}/socket`);
      ws.addEventListener('close', resolve);
      ws.addEventListener('error', resolve);
    }));
    assert.deepEqual(blocked.sort(), ['DELETE', 'GET', 'PATCH', 'POST', 'POST', 'POST', 'WEBSOCKET']);
  } finally {
    await browser.close();
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
