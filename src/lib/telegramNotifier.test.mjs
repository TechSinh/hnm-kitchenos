import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { getSession, invoke } = vi.hoisted(() => ({
  getSession: vi.fn(),
  invoke: vi.fn(),
}));

vi.mock('./supabase', () => ({
  supabase: { auth: { getSession }, functions: { invoke } },
}));

import { getTelegramConfig, sendTelegramMessage } from './telegramNotifier.mjs';

describe('telegramNotifier', () => {
  beforeEach(() => {
    getSession.mockReset();
    invoke.mockReset();
    invoke.mockResolvedValue({ data: { ok: true }, error: null });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('không bao giờ trả bot token hay chat id ra trình duyệt dù env có khai báo', () => {
    const cfg = getTelegramConfig({
      VITE_TELEGRAM_BOT_TOKEN: '123:abc',
      VITE_TELEGRAM_CHAT_ID: '-1001',
    });
    expect(cfg).not.toHaveProperty('token');
    expect(cfg).not.toHaveProperty('chatId');
    expect(JSON.stringify(cfg)).not.toContain('123:abc');
    expect(JSON.stringify(cfg)).not.toContain('-1001');
  });

  it('bỏ qua gửi tin khi VITE_ENABLE_TELEGRAM_NOTIFY=false', async () => {
    const res = await sendTelegramMessage('Test msg', {
      env: { VITE_ENABLE_TELEGRAM_NOTIFY: 'false' },
    });
    expect(res.skipped).toBe(true);
    expect(invoke).not.toHaveBeenCalled();
  });

  it('người dùng đăng nhập: gửi qua edge function, không kèm thông tin kiosk', async () => {
    getSession.mockResolvedValue({ data: { session: { user: { id: 'u1' } } } });
    const res = await sendTelegramMessage('Xin chào', {
      kioskSession: { station_code: 'B1', session_token: 'tok' },
    });
    expect(res).toEqual({ ok: true });
    expect(invoke).toHaveBeenCalledTimes(1);
    const [name, opts] = invoke.mock.calls[0];
    expect(name).toBe('send-telegram');
    expect(opts.body).toEqual({ text: 'Xin chào', parseMode: 'Markdown' });
  });

  it('trạm kiosk (không có user): gửi kèm station_code và session_token', async () => {
    getSession.mockResolvedValue({ data: { session: null } });
    const res = await sendTelegramMessage('Tin từ kiosk', {
      kioskSession: { station_code: 'B1', session_token: 'tok' },
    });
    expect(res).toEqual({ ok: true });
    expect(invoke.mock.calls[0][1].body).toMatchObject({
      text: 'Tin từ kiosk',
      station_code: 'B1',
      session_token: 'tok',
    });
  });

  it('không có user lẫn phiên kiosk: không gọi mạng', async () => {
    getSession.mockResolvedValue({ data: { session: null } });
    const res = await sendTelegramMessage('Không ai đăng nhập');
    expect(res).toMatchObject({ ok: false, skipped: true, reason: 'NOT_AUTHENTICATED' });
    expect(invoke).not.toHaveBeenCalled();
  });
});
