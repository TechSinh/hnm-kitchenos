import { describe, it, expect, vi, afterEach } from 'vitest';
import { getTelegramConfig, sendTelegramMessage } from './telegramNotifier.mjs';

describe('telegramNotifier', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('hỗ trợ cả VITE_TELEGRAM_CHAT_ID và VITE_TELEGRAM_KITCHEN_CHAT_ID', () => {
    const cfg1 = getTelegramConfig({
      VITE_TELEGRAM_CHAT_ID: '-1001',
    });
    expect(cfg1.isConfigured).toBe(true);
    expect(cfg1.chatId).toBe('-1001');

    const cfg2 = getTelegramConfig({
      VITE_TELEGRAM_KITCHEN_CHAT_ID: '-1002',
    });
    expect(cfg2.isConfigured).toBe(true);
    expect(cfg2.chatId).toBe('-1002');
  });

  it('không bao giờ trả bot token ra trình duyệt dù env có khai báo', () => {
    const cfg = getTelegramConfig({
      VITE_TELEGRAM_BOT_TOKEN: '123:abc',
      VITE_TELEGRAM_CHAT_ID: '-1001',
    });
    expect(cfg).not.toHaveProperty('token');
    expect(JSON.stringify(cfg)).not.toContain('123:abc');
  });

  it('bỏ qua gửi tin khi VITE_ENABLE_TELEGRAM_NOTIFY=false', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const res = await sendTelegramMessage('Test msg', {
      env: {
        VITE_TELEGRAM_CHAT_ID: '-1001',
        VITE_ENABLE_TELEGRAM_NOTIFY: 'false',
      },
    });
    expect(res.skipped).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});