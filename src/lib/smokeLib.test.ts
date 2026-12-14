import { describe, it, expect } from 'vitest';
import { classifyRequest, classifyRoute, clampWorkers, diffMenu, isRoleGateError } from './smokeLib';
import { MENU_LEAVES } from '../config/menuConfig';
import { canAccessMenuItem } from './access';

const READ = new Set(['fn_get_finance_overview']);
const paths = (role: string) => MENU_LEAVES.filter((l) => canAccessMenuItem(l, role)).map((l) => l.path);

describe('smoke-lib: chặn ghi', () => {
  it('GET tới REST được qua', () => {
    expect(classifyRequest('GET', 'https://x.supabase.co/rest/v1/hnm_dishes?select=*', READ).verdict).toBe('allow');
  });
  it('PATCH/DELETE/POST bảng bị chặn', () => {
    for (const m of ['PATCH', 'PUT', 'DELETE', 'POST']) {
      expect(classifyRequest(m, 'https://x.supabase.co/rest/v1/hnm_dishes', READ).verdict).toBe('block-write');
    }
  });
  it('RPC đọc trong allowlist được qua, RPC lạ bị chặn và nêu tên', () => {
    expect(classifyRequest('POST', 'https://x.supabase.co/rest/v1/rpc/fn_get_finance_overview', READ).verdict).toBe('allow');
    expect(classifyRequest('POST', 'https://x.supabase.co/rest/v1/rpc/fn_record_waste', READ)).toEqual({ verdict: 'block-rpc', rpc: 'fn_record_waste' });
  });
  it('Edge function bị chặn, đăng nhập/làm mới token được qua', () => {
    expect(classifyRequest('POST', 'https://x.supabase.co/functions/v1/send', READ).verdict).toBe('block-write');
    expect(classifyRequest('POST', 'https://x.supabase.co/auth/v1/token?grant_type=refresh_token', READ).verdict).toBe('allow');
  });
});

describe('smoke-lib: đối chiếu menu và lỗi cổng quyền', () => {
  it('đủ và đúng thì không lệch', () => {
    expect(diffMenu(['/a', '/b'], ['/b', '/a'])).toEqual({ missing: [], extra: [] });
  });
  it('báo thiếu và thừa', () => {
    expect(diffMenu(['/a', '/b'], ['/b', '/c'])).toEqual({ missing: ['/a'], extra: ['/c'] });
  });
  it('nhận ra lỗi cổng quyền có dấu', () => {
    expect(isRoleGateError('{"message":"Không đủ quyền thực hiện"}')).toBe(true);
    expect(isRoleGateError('{"message":"Chỉ ADMIN hoặc QA được xem"}')).toBe(true);
    expect(isRoleGateError('permission denied for table x')).toBe(false);
  });
});

describe('menu theo role dùng cho smoke test', () => {
  it('tên role cũ trong DB (BEP, KETOAN, KHO) thấy đúng như role chuẩn', () => {
    expect(paths('BEP')).toEqual(paths('CHEF'));
    expect(paths('KETOAN')).toEqual(paths('FINANCE'));
    expect(paths('KHO')).toEqual(paths('WAREHOUSE'));
  });
  it('ADMIN thấy nhiều hơn CASHIER', () => {
    expect(paths('ADMIN').length).toBeGreaterThan(paths('CASHIER').length);
  });
});

describe('smoke-lib: phân loại kết quả mở route', () => {
  const base = { route: '/settings', finalPath: '/settings', denied: false, inMenu: false, hasMenuItem: true };
  it('menu ẩn, AdminRoute chuyển về "/" thì KHÔNG phải "route vẫn mở"', () => {
    expect(classifyRoute({ ...base, finalPath: '/' })).toEqual({});
  });
  it('menu ẩn mà route mở thật thì cảnh báo', () => {
    expect(classifyRoute(base).warn).toMatch(/vẫn mở/);
  });
  it('menu hiện mà bị chuyển hướng đi chỗ khác thì LỖI', () => {
    expect(classifyRoute({ ...base, inMenu: true, finalPath: '/' }).err).toMatch(/chuyển hướng sang \//);
  });
  it('menu hiện mà bị chặn chữ thì LỖI', () => {
    expect(classifyRoute({ ...base, inMenu: true, denied: true }).err).toMatch(/từ chối/);
  });
  it('menu hiện, mở đúng route (kể cả dấu / cuối) thì sạch', () => {
    expect(classifyRoute({ ...base, inMenu: true, finalPath: '/settings/' })).toEqual({});
  });
  it('bị đẩy về /login luôn là lỗi', () => {
    expect(classifyRoute({ ...base, finalPath: '/login' }).err).toMatch(/login/);
  });
});

describe('smoke-lib: giới hạn tải', () => {
  it('hạ về trần 4 khi xin quá nhiều, trừ khi force', () => {
    expect(clampWorkers(6)).toBe(4);
    expect(clampWorkers(6, true)).toBe(6);
  });
  it('giá trị sai hoặc âm về 1, số lẻ làm tròn xuống', () => {
    expect(clampWorkers(NaN)).toBe(1);
    expect(clampWorkers(0)).toBe(1);
    expect(clampWorkers(-3)).toBe(1);
    expect(clampWorkers(2.9)).toBe(2);
  });
});
