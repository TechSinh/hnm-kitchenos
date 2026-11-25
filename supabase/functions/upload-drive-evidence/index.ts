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

    const webhookUrl = Deno.env.get('GOOGLE_DRIVE_WEBHOOK_URL');
    if (!webhookUrl) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Missing GOOGLE_DRIVE_WEBHOOK_URL secret' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const payload = await req.json();
    if (!payload?.base64Data || !payload?.fileName) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Thiếu dữ liệu ảnh hoặc tên file' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (String(payload.base64Data).length > 14_000_000) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Dung lượng ảnh vượt quá giới hạn cho phép' }),
        {
          status: 413,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Gửi sang Google Apps Script kèm thông tin user
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow', // Bắt buộc để tự động theo dõi redirect 302 của Google
      body: JSON.stringify({
        ...payload,
        uploadedByUserId: user.id,
        uploadedByEmail: user.email || '',
      }),
    });

    const responseText = await response.text();
    let parsedBody: any = null;
    try {
      parsedBody = JSON.parse(responseText);
    } catch {
      parsedBody = { raw: responseText.slice(0, 400) };
    }

    if (!response.ok) {
      console.error('[DriveEdge] GAS HTTP Error:', response.status, responseText);
      return new Response(
        JSON.stringify({
          ok: false,
          error: `Google Drive Web App trả về HTTP ${response.status}`,
          detail: parsedBody,
        }),
        {
          status: 502,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(JSON.stringify({ ok: true, synced: true, result: parsedBody }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[DriveEdge] Exception:', err);
    return new Response(JSON.stringify({ ok: false, error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});