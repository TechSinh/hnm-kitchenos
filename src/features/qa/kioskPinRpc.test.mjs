import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

// T-0006: trạm kiosk (anon) phải đi qua RPC có session token; người dùng đăng nhập dùng RPC gốc.
test('duyệt thức ăn thừa bằng PIN dùng RPC kiosk có session token khi chạy ở trạm', async () => {
  const source = await readFile(new URL('./LeftoverMealsTracker.jsx', import.meta.url), 'utf8');
  assert.match(source, /hasKioskToken\(kioskSession\)/);
  assert.match(source, /rpc\('fn_kiosk_approve_leftover_meal'/);
  assert.match(source, /p_session_token: kioskSession\.session_token/);
  assert.match(source, /rpc\('fn_approve_leftover_meal_with_pin', approveArgs\)/);
});

test('xác nhận suất ăn mẫu bằng PIN dùng RPC kiosk có session token khi chạy ở trạm', async () => {
  const source = await readFile(new URL('./MealSampleMobileStandalone.jsx', import.meta.url), 'utf8');
  assert.match(source, /hasKioskToken\(kioskSession\)/);
  assert.match(source, /rpc\('fn_kiosk_verify_meal_sample_stage'/);
  assert.match(source, /p_session_token: kioskSession\.session_token/);
  assert.match(source, /rpc\('fn_verify_meal_sample_stage', verifyArgs\)/);
});
