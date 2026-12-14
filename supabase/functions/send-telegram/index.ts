import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  // Đặt secret ALLOWED_ORIGIN (ví dụ https://<ten-mien>.vercel.app) để thu hẹp; chưa đặt thì giữ '*'.
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') || '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const ALLOWED_PARSE_MODES = new Set(['Markdown', 'MarkdownV2', 'HTML']);

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

/** Người dùng đăng nhập thật: JWT phải ra một user (token anon không ra user). */
async function isLoggedInUser(authHeader: string | null): Promise<boolean> {
  if (!authHeader) return false;
  try {
    const client = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data, error } = await client.auth.getUser();
    return !error && Boolean(data?.user?.id);
  } catch {
    return false;
  }
}

/** Trạm kiosk: phiên PIN còn hạn, kiểm bằng fn_verify_station_token (chỉ service_role gọi được). */
async function isValidKioskSession(stationCode: unknown, sessionToken: unknown): Promise<boolean> {
  const code = String(stationCode ?? '').trim();
  const token = String(sessionToken ?? '').trim();
  if (!code || !token) return false;
  try {
    const admin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const { error } = await admin.rpc('fn_verify_station_token', {
      p_station_code: code,
      p_session_token: token,
    });
    return !error;
  } catch {
    return false;
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return json({ ok: false, error: 'Method not allowed' }, 405);
  }

  try {
    let payload: Record<string, unknown>;
    try {
      payload = await req.json();
    } catch {
      return json({ ok: false, error: 'Invalid JSON body' }, 400);
    }

    // 1. Xác thực: user đăng nhập HOẶC phiên PIN của trạm kiosk. Khóa anon một mình không đủ.
    const authorized =
      (await isLoggedInUser(req.headers.get('Authorization'))) ||
      (await isValidKioskSession(payload.station_code, payload.session_token));
    if (!authorized) {
      return json({ ok: false, error: 'Unauthorized' }, 401);
    }

    // 2. Lấy secret từ server; chat_id không bao giờ nhận từ client
    const botToken = Deno.env.get('TELEGRAM_BOT_TOKEN');
    const defaultChatId = Deno.env.get('TELEGRAM_CHAT_ID');
    if (!botToken || !defaultChatId) {
      return json({ ok: false, error: 'Missing Telegram server config' }, 500);
    }

    const cleanText = String(payload.text ?? '').trim();
    if (!cleanText || cleanText.length > 4000) {
      return json({ ok: false, error: 'Invalid message text' }, 400);
    }
    const requestedMode = String(payload.parseMode ?? 'Markdown');
    if (!ALLOWED_PARSE_MODES.has(requestedMode)) {
      return json({ ok: false, error: 'Invalid parse mode' }, 400);
    }

    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: defaultChatId,
        text: cleanText,
        parse_mode: requestedMode,
      }),
    });

    const tgData = await res.json().catch(() => ({}));
    if (!res.ok || !tgData.ok) {
      return json({ ok: false, error: tgData.description || 'Telegram API error' }, 502);
    }

    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: String(err) }, 500);
  }
});
