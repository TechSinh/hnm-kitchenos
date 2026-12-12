// src/lib/telegramNotifier.mjs
import { supabase } from './supabase';

/** Đọc biến môi trường của Vite; an toàn khi chạy ngoài Vite (Node thuần). */
function readEnv() {
  try {
    return (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : {};
  } catch {
    return {};
  }
}

/**
 * Đọc cấu hình Telegram từ object env (mặc định là import.meta.env).
 * KHÔNG đọc bot token ở trình duyệt: token chỉ nằm ở secret của edge function `send-telegram`
 * (biến VITE_* bị nhúng vào bundle nên ai cũng lấy được).
 * Hỗ trợ 2 tên biến chat id: VITE_TELEGRAM_CHAT_ID và VITE_TELEGRAM_KITCHEN_CHAT_ID.
 * Cờ VITE_ENABLE_TELEGRAM_NOTIFY: chỉ khi bằng 'false' mới tắt; không khai báo = bật.
 */
export function getTelegramConfig(env = readEnv()) {
  const chatId = String(
    (env && (env.VITE_TELEGRAM_CHAT_ID || env.VITE_TELEGRAM_KITCHEN_CHAT_ID)) || '',
  ).trim();
  const flag = env && env.VITE_ENABLE_TELEGRAM_NOTIFY;
  const enabled = flag === undefined ? true : String(flag).toLowerCase() !== 'false';

  return { chatId, enabled, isConfigured: Boolean(chatId) };
}

export async function sendTelegramMessage(text, options = {}) {
  const cleanText = String(text || '').trim();
  if (!cleanText) return { ok: false, skipped: true, reason: 'EMPTY_TEXT' };

  // Cờ tắt thông báo: chỉ chặn khi được khai báo rõ ràng là 'false'.
  const env = options.env || readEnv();
  const flag = env && env.VITE_ENABLE_TELEGRAM_NOTIFY;
  if (flag !== undefined && String(flag).toLowerCase() === 'false') {
    return { ok: false, skipped: true, reason: 'DISABLED_BY_FLAG' };
  }

  try {
    const { data, error } = await supabase.functions.invoke('send-telegram', {
      body: {
        text: cleanText,
        parseMode: options.parseMode || 'Markdown',
      },
    });
    if (error) {
      console.error('[TelegramNotifier] Edge Function error:', error);
      return { ok: false, error: error.message };
    }
    if (!data?.ok) {
      return { ok: false, error: data?.error || 'Telegram send failed' };
    }
    return { ok: true };
  } catch (err) {
    console.error('[TelegramNotifier] Exception:', err);
    return { ok: false, error: err?.message || String(err) };
  }
}