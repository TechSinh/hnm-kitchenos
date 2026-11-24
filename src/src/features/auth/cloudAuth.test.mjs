import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCloudRole, signInWithSupabase } from './cloudAuth.mjs';

test('đăng nhập dùng Supabase và trả về phiên thật', async () => {
  const session = { access_token: 'test-token' };
  const user = { id: 'test-user' };
  let submitted;
  const client = { auth: { signInWithPassword: async credentials => { submitted = credentials; return { data: { session, user }, error: null }; } } };
  assert.deepEqual(await signInWithSupabase(client, true, 'admin@example.test', 'test-password'), { session, user });
  assert.deepEqual(submitted, { email: 'admin@example.test', password: 'test-password' });
  await assert.rejects(signInWithSupabase(client, false, '', ''), /Thiếu cấu hình/);
});

test('không xác nhận đăng nhập khi Supabase từ chối hoặc không trả về phiên', async () => {
  const error = new Error('Invalid login credentials');
  await assert.rejects(signInWithSupabase({ auth: { signInWithPassword: async () => ({ error }) } }, true, '', ''), /Invalid login credentials/);
  await assert.rejects(signInWithSupabase({ auth: { signInWithPassword: async () => ({ data: { user: {}, session: null }, error: null }) } }, true, '', ''), /phiên đăng nhập/);
});

test('phân quyền lấy từ RPC và báo lỗi nếu dữ liệu sai hoặc quá hạn', async () => {
  assert.equal(await loadCloudRole({ rpc: async name => { assert.equal(name, 'get_user_role'); return { data: 'ADMIN', error: null }; } }), 'ADMIN');
  await assert.rejects(loadCloudRole({ rpc: async () => ({ data: null, error: new Error('RLS') }) }), /RLS/);
  await assert.rejects(loadCloudRole({ rpc: async () => ({ data: '', error: null }) }), /vai trò hợp lệ/);
  await assert.rejects(loadCloudRole({ rpc: () => new Promise(() => {}) }, 5), /Hết thời gian/);
});
