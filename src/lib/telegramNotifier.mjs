/**
 * @file telegramNotifier.mjs
 * @description Helper gửi thông báo Telegram tập trung qua biến môi trường Vite (VITE_TELEGRAM_*)
 */

const readViteEnv = () => {
  try {
    return (import.meta && import.meta.env) || {};
  } catch {
    return {};
  }
};

export function getTelegramConfig(overrideEnv = null) {
  const env = overrideEnv || readViteEnv();
  const botToken = String(env.VITE_TELEGRAM_BOT_TOKEN || '').trim();
  const chatId = String(
    env.VITE_TELEGRAM_CHAT_ID || env.VITE_TELEGRAM_KITCHEN_CHAT_ID || ''
  ).trim();
  const enabledFlag = String(env.VITE_ENABLE_TELEGRAM_NOTIFY ?? 'true')
    .trim()
    .toLowerCase();
  const isEnabled = enabledFlag !== 'false' && enabledFlag !== '0' && enabledFlag !== 'off';

  return {
    botToken,
    chatId,
    isEnabled,
    isConfigured: Boolean(botToken && chatId && isEnabled),
  };
}

export async function sendTelegramMessage(text, options = {}) {
  const cleanText = String(text || '').trim();
  if (!cleanText) return { ok: false, skipped: true, reason: 'EMPTY_TEXT' };

  const cfg = getTelegramConfig(options.env || null);
  const botToken = String(options.botToken || cfg.botToken).trim();
  const chatId = String(options.chatId || cfg.chatId).trim();

  if (!cfg.isEnabled) {
    return { ok: false, skipped: true, reason: 'DISABLED_BY_ENV' };
  }
  if (!botToken || !chatId) {
    console.warn('[TelegramNotifier] Thiếu VITE_TELEGRAM_BOT_TOKEN hoặc VITE_TELEGRAM_CHAT_ID.');
    return { ok: false, skipped: true, reason: 'MISSING_CONFIG' };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: cleanText,
        parse_mode: options.parseMode || 'Markdown',
      }),
    });
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      console.error('[TelegramNotifier] HTTP error:', res.status, errBody);
      return { ok: false, status: res.status, error: errBody };
    }
    return { ok: true };
  } catch (err) {
    console.error('[TelegramNotifier] Lỗi gửi Telegram:', err);
    return { ok: false, error: err?.message || String(err) };
  }
}