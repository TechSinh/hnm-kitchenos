import { describe, it, expect, vi } from 'vitest';

vi.mock('./supabase', () => ({ supabase: { marker: 'real-client' } }));

const { createKioskDb, parseOrFilter, hasKioskToken } = await import('./kioskDb.js');

const session = { station_code: 'BEP_BENH_LY', session_token: 'tok' };
const makeClient = (response) => ({ rpc: vi.fn().mockResolvedValue(response) });

describe('kioskDb', () => {
  it('không có phiên trạm thì dùng nguyên client supabase', () => {
    const client = { from: vi.fn() };
    expect(createKioskDb(null, client)).toBe(client);
    expect(createKioskDb({ station_code: 'X' }, client)).toBe(client);
    expect(hasKioskToken(session)).toBe(true);
  });

  it('dựng yêu cầu select đầy đủ qua fn_kiosk_gateway', async () => {
    const client = makeClient({ data: { success: true, data: [{ id: 1 }] }, error: null });
    const db = createKioskDb(session, client);
    const { data, error } = await db
      .from('hnm_therapeutic_orders')
      .select('id, status')
      .eq('order_date', '2026-12-01')
      .neq('status', 'CANCELLED')
      .in('meal_session', ['SESSION_01', 'SESSION_02'])
      .order('department', { ascending: false, nullsFirst: false })
      .limit(50);
    expect(error).toBeNull();
    expect(data).toEqual([{ id: 1 }]);
    expect(client.rpc).toHaveBeenCalledWith('fn_kiosk_gateway', {
      p_station_code: 'BEP_BENH_LY',
      p_session_token: 'tok',
      p_request: {
        table: 'hnm_therapeutic_orders',
        action: 'select',
        columns: 'id, status',
        filters: [
          { col: 'order_date', op: 'eq', val: '2026-12-01' },
          { col: 'status', op: 'neq', val: 'CANCELLED' },
          { col: 'meal_session', op: 'in', val: ['SESSION_01', 'SESSION_02'] },
        ],
        or: [],
        order: [{ col: 'department', asc: false, nulls_first: false }],
        limit: 50,
      },
    });
  });

  it('phân tích chuỗi .or() kiểu PostgREST', () => {
    expect(parseOrFilter('requisition_id.in.(a,b),id.in.(c),status.is.null,name.eq."x,y"')).toEqual([
      { col: 'requisition_id', op: 'in', val: ['a', 'b'] },
      { col: 'id', op: 'in', val: ['c'] },
      { col: 'status', op: 'is', val: null },
      { col: 'name', op: 'eq', val: 'x,y' },
    ]);
    expect(() => parseOrFilter('khonghople')).toThrow();
  });

  it('single / maybeSingle xử lý đúng số dòng', async () => {
    const empty = createKioskDb(session, makeClient({ data: { success: true, data: [] }, error: null }));
    expect((await empty.from('t').select('*').maybeSingle()).data).toBeNull();
    expect((await empty.from('t').select('*').single()).error.code).toBe('PGRST116');
    const one = createKioskDb(session, makeClient({ data: { success: true, data: [{ id: 9 }] }, error: null }));
    expect((await one.from('t').insert([{ a: 1 }]).select('*').single()).data).toEqual({ id: 9 });
  });

  it('insert/update gửi values và khóa chống trùng; xóa bị chặn tại client', async () => {
    const client = makeClient({ data: { success: true, data: [] }, error: null });
    const db = createKioskDb(session, client);
    await db.from('hnm_meal_samples').insert([{ chef_name: 'A' }]).idempotent('k-1');
    expect(client.rpc.mock.calls[0][1].p_request).toMatchObject({
      action: 'insert',
      values: [{ chef_name: 'A' }],
      client_request_id: 'k-1',
    });
    await db.from('hnm_ingredient_requisitions').update({ drive_company_synced: true }).eq('id', 'r1');
    expect(client.rpc.mock.calls[1][1].p_request).toMatchObject({
      action: 'update',
      values: { drive_company_synced: true },
      filters: [{ col: 'id', op: 'eq', val: 'r1' }],
    });
    const del = await db.from('hnm_leftover_meals').delete().eq('id', 'x');
    expect(del.error.code).toBe('KIOSK_FORBIDDEN');
    expect(client.rpc).toHaveBeenCalledTimes(2);
  });

  it('chuyển tiếp lỗi phiên hết hạn từ server', async () => {
    const db = createKioskDb(session, makeClient({ data: null, error: { message: 'Phiên làm việc hết hạn' } }));
    const { data, error } = await db.from('t').select('*');
    expect(data).toBeNull();
    expect(error.message).toMatch(/Phiên làm việc/);
  });
});
