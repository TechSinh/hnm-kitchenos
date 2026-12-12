import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  // Đặt secret ALLOWED_ORIGIN (ví dụ https://<ten-mien>.vercel.app) để thu hẹp; chưa đặt thì giữ '*'.
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') || '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // 1. Chấp nhận cả phiên Supabase Auth lẫn Trạm Di Động (/kiosk) có apikey hợp lệ
    const apikeyHeader = req.headers.get('apikey');
    const authHeader = req.headers.get('Authorization');

    if (!apikeyHeader && !authHeader) {
      return new Response(JSON.stringify({ ok: false, error: 'Unauthorized: Missing apikey' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (authHeader) {
      try {
        const supabase = createClient(
          Deno.env.get('SUPABASE_URL') ?? '',
          Deno.env.get('SUPABASE_ANON_KEY') ?? '',
          { global: { headers: { Authorization: authHeader } } }
        );
        await supabase.auth.getUser();
      } catch {
        // Cho phép luồng Kiosk dùng anon token tiếp tục gửi thông báo
      }
    }

    // 2. Lấy secret từ server
    const botToken = Deno.env.get('TELEGRAM_BOT_TOKEN');
    const defaultChatId = Deno.env.get('TELEGRAM_CHAT_ID');
    if (!botToken || !defaultChatId) {
      return new Response(JSON.stringify({ ok: false, error: 'Missing Telegram server config' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { text, parseMode = 'Markdown' } = await req.json();
    const cleanText = String(text || '').trim();
    if (!cleanText || cleanText.length > 4000) {
      return new Response(JSON.stringify({ ok: false, error: 'Invalid message text' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: defaultChatId,
        text: cleanText,
        parse_mode: parseMode,
      }),
    });

    const tgData = await res.json();
    if (!res.ok || !tgData.ok) {
      return new Response(
        JSON.stringify({ ok: false, error: tgData.description || 'Telegram API error' }),
        {
          status: 502,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});