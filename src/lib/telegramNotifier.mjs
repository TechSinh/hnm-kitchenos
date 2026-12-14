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
 * Cấu hình Telegram ở trình duyệt: chỉ còn cờ bật/tắt.
 * Bot token VÀ chat id đều nằm ở secret của edge function `send-telegram`
 * (biến VITE_* bị nhúng vào bundle nên ai cũng lấy được).
 * Cờ VITE_ENABLE_TELEGRAM_NOTIFY: chỉ khi bằng 'false' mới tắt; không khai báo = bật.
 */
export function getTelegramConfig(env = readEnv()) {
  const flag = env && env.VITE_ENABLE_TELEGRAM_NOTIFY;
  const enabled = flag === undefined ? true : String(flag).toLowerCase() !== 'false';
  return { enabled };
}

/** Có người dùng đăng nhập Supabase Auth thật (không tính khóa anon). */
async function hasUserSession() {
  try {
    const { data } = await supabase.auth.getSession();
    return Boolean(data?.session?.user?.id);
  } catch {
    return false;
  }
}

/**
 * Gửi tin Telegram qua edge function `send-telegram`.
 * - Người dùng đăng nhập: gửi bình thường (JWT đi kèm trong header).
 * - Trạm kiosk (chỉ có khóa anon): truyền options.kioskSession = { station_code, session_token };
 *   server kiểm phiên PIN còn hạn.
 * - Không có cả hai: không gọi mạng, trả skipped.
 */
export async function sendTelegramMessage(text, options = {}) {
  const cleanText = String(text || '').trim();
  if (!cleanText) return { ok: false, skipped: true, reason: 'EMPTY_TEXT' };

  // Cờ tắt thông báo: chỉ chặn khi được khai báo rõ ràng là 'false'.
  const env = options.env || readEnv();
  const flag = env && env.VITE_ENABLE_TELEGRAM_NOTIFY;
  if (flag !== undefined && String(flag).toLowerCase() === 'false') {
    return { ok: false, skipped: true, reason: 'DISABLED_BY_FLAG' };
  }

  const body = {
    text: cleanText,
    parseMode: options.parseMode || 'Markdown',
  };

  const loggedIn = await hasUserSession();
  const kiosk = options.kioskSession;
  if (!loggedIn) {
    if (!(kiosk?.station_code && kiosk?.session_token)) {
      return { ok: false, skipped: true, reason: 'NOT_AUTHENTICATED' };
    }
    body.station_code = kiosk.station_code;
    body.session_token = kiosk.session_token;
  }

  try {
    const { data, error } = await supabase.functions.invoke('send-telegram', { body });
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
