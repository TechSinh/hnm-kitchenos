import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // 1. Bắt buộc người gọi đã đăng nhập Supabase Auth
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ ok: false, error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );
    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser();

    if (userErr || !user) {
      return new Response(JSON.stringify({ ok: false, error: 'Invalid session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 2. Đọc URL Google Apps Script từ Supabase Secrets (chỉ tồn tại trên server)
    const webhookUrl = Deno.env.get('GOOGLE_DRIVE_WEBHOOK_URL');
    if (!webhookUrl) {
      return new Response(
        JSON.stringify({ ok: false, skipped: true, error: 'Missing GOOGLE_DRIVE_WEBHOOK_URL' }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const payload = await req.json();
    if (!payload?.base64Data || !payload?.fileName) {
      return new Response(JSON.stringify({ ok: false, error: 'Missing file data' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Giới hạn kích thước payload ~8MB để tránh treo Edge Function
    if (String(payload.base64Data).length > 10_500_000) {
      return new Response(JSON.stringify({ ok: false, error: 'File too large' }), {
        status: 413,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 3. Gửi sang Google Apps Script từ server (hỗ trợ follow redirect của Google)
    const driveRes = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow',
      body: JSON.stringify({
        ...payload,
        uploadedByUid: user.id,
        uploadedByEmail: user.email || '',
      }),
    });

    const rawText = await driveRes.text();
    if (!driveRes.ok) {
      return new Response(
        JSON.stringify({ ok: false, status: driveRes.status, error: rawText.slice(0, 300) }),
        {
          status: 502,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(JSON.stringify({ ok: true, synced: true }), {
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