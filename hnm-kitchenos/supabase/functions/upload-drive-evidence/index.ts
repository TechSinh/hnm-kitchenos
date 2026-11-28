import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const DEFAULT_FOLDER_BY_STREAM: Record<string, string> = {
  INGREDIENT_ORDER: 'Đặt hàng Nguyên vật liệu các tổ',
  QA_COUNTER: 'Trạm cân & đối soát thức ăn thừa',
  MEAL_SAMPLE: 'Suất ăn mẫu & Định lượng suất cơm',
  KITCHEN_DIET: 'Bếp nấu bệnh lý',
  DELIVERY_HANDOVER: 'Tổ giao nhận khoa',
};

function resolveDriveFolderName(payload: Record<string, unknown>): string {
  const explicit = String(payload?.driveFolderName || '').trim();
  if (explicit) return explicit;

  const streamType = String(payload?.streamType || '').trim().toUpperCase();
  if (streamType && DEFAULT_FOLDER_BY_STREAM[streamType]) {
    return DEFAULT_FOLDER_BY_STREAM[streamType];
  }

  const streamLabel = String(payload?.streamLabel || '').trim();
  if (streamLabel) return streamLabel;

  return 'Trạm cân & đối soát thức ăn thừa';
}

interface WebhookDispatchResult {
  target: 'personal' | 'company';
  ok: boolean;
  status?: number;
  error?: string;
  result?: unknown;
}

async function postToGasWebhook(
  target: 'personal' | 'company',
  webhookUrl: string,
  bodyObj: Record<string, unknown>
): Promise<WebhookDispatchResult> {
  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow',
      body: JSON.stringify({
        ...bodyObj,
        driveTarget: target,
      }),
    });

    const responseText = await response.text();
    let parsedBody: unknown = null;
    try {
      parsedBody = JSON.parse(responseText);
    } catch {
      parsedBody = { raw: responseText.slice(0, 400) };
    }

    if (!response.ok) {
      return {
        target,
        ok: false,
        status: response.status,
        error: `Google Drive Web App (${target}) trả về HTTP ${response.status}`,
        result: parsedBody,
      };
    }

    return {
      target,
      ok: true,
      status: response.status,
      result: parsedBody,
    };
  } catch (err) {
    return {
      target,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const apikeyHeader = req.headers.get('apikey');
    if (!apikeyHeader) {
      return new Response(JSON.stringify({ ok: false, error: 'Missing apikey header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let actorId = 'kiosk-station';
    let actorEmail = 'kiosk@hnm-kitchenos.local';

    const authHeader = req.headers.get('Authorization');
    if (authHeader) {
      try {
        const supabase = createClient(
          Deno.env.get('SUPABASE_URL') ?? '',
          Deno.env.get('SUPABASE_ANON_KEY') ?? '',
          { global: { headers: { Authorization: authHeader } } }
        );
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          actorId = user.id;
          actorEmail = user.email || actorEmail;
        }
      } catch {
        // Cho phép luồng Kiosk dùng anon apikey đi tiếp
      }
    }

    const personalWebhookUrl = Deno.env.get('GOOGLE_DRIVE_WEBHOOK_URL') || '';
    const companyWebhookUrl =
      Deno.env.get('COMPANY_GOOGLE_DRIVE_WEBHOOK_URL') ||
      Deno.env.get('GOOGLE_DRIVE_COMPANY_WEBHOOK_URL') ||
      '';

    if (!personalWebhookUrl && !companyWebhookUrl) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'Missing GOOGLE_DRIVE_WEBHOOK_URL / COMPANY_GOOGLE_DRIVE_WEBHOOK_URL secret',
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const rawBodyText = await req.text();
    if (!rawBodyText || !rawBodyText.trim()) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Request body rỗng khi gửi lên upload-drive-evidence' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawBodyText);
    } catch (parseErr) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: `JSON body không hợp lệ: ${parseErr instanceof Error ? parseErr.message : String(parseErr)}`,
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const base64Data = typeof payload?.base64Data === 'string' ? payload.base64Data : '';
    const fileName = typeof payload?.fileName === 'string' ? payload.fileName.trim() : '';

    if (!base64Data || !fileName) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: `Thiếu dữ liệu bắt buộc (hasBase64=${Boolean(base64Data)}, hasFileName=${Boolean(fileName)})`,
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (base64Data.length > 14_000_000) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Dung lượng tệp vượt quá giới hạn cho phép (14MB)' }),
        {
          status: 413,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const resolvedFolder = resolveDriveFolderName(payload);
    const requestedTargets: string[] = Array.isArray(payload.driveTargets)
      ? payload.driveTargets.map((t: unknown) => String(t).toUpperCase())
      : ['PERSONAL', 'COMPANY'];

    const wantPersonal = requestedTargets.includes('PERSONAL') && Boolean(personalWebhookUrl);
    const wantCompany = requestedTargets.includes('COMPANY') && Boolean(companyWebhookUrl);

    const baseGasBody: Record<string, unknown> = {
      ...payload,
      driveFolderName: resolvedFolder,
      fileName,
      uploadedByUserId: actorId,
      uploadedByEmail: payload?.reportedBy ? `${payload.reportedBy} (${actorEmail})` : actorEmail,
    };

    const tasks: Array<Promise<WebhookDispatchResult>> = [];
    if (wantPersonal) {
      tasks.push(postToGasWebhook('personal', personalWebhookUrl, baseGasBody));
    }
    if (wantCompany) {
      tasks.push(postToGasWebhook('company', companyWebhookUrl, baseGasBody));
    }

    const settled = await Promise.all(tasks);
    const personalRes = settled.find((r) => r.target === 'personal') || null;
    const companyRes = settled.find((r) => r.target === 'company') || null;

    const syncedPersonal = Boolean(personalRes?.ok);
    const syncedCompany = Boolean(companyRes?.ok);
    const anySynced = syncedPersonal || syncedCompany;

    if (!anySynced) {
      const firstErr =
        companyRes?.error || personalRes?.error || 'Không đồng bộ được tới Google Drive';
      return new Response(
        JSON.stringify({
          ok: false,
          synced: false,
          folderName: resolvedFolder,
          error: firstErr,
          targets: { personal: syncedPersonal, company: syncedCompany },
          detail: { personal: personalRes, company: companyRes },
        }),
        {
          status: 502,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(
      JSON.stringify({
        ok: true,
        synced: anySynced,
        folderName: resolvedFolder,
        targets: {
          personal: syncedPersonal,
          company: syncedCompany,
        },
        result: {
          personal: personalRes?.result ?? null,
          company: companyRes?.result ?? null,
        },
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
