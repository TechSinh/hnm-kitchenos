// src/lib/telegramNotifier.mjs
import { supabase } from './supabase';

export async function sendTelegramMessage(text, options = {}) {
  const cleanText = String(text || '').trim();
  if (!cleanText) return { ok: false, skipped: true, reason: 'EMPTY_TEXT' };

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