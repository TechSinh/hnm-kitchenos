import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  // Đặt secret ALLOWED_ORIGIN (ví dụ https://<ten-mien>.vercel.app) để thu hẹp; chưa đặt thì giữ '*'.
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') || '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const DEFAULT_FOLDER_BY_STREAM: Record<string, string> = {
  INGREDIENT_ORDER: 'Đặt hàng Nguyên vật liệu các tổ',
  QA_COUNTER: 'Trạm cân & đối soát thức ăn thừa',
  MEAL_SAMPLE: 'Suất ăn mẫu & Định lượng suất cơm',
  KITCHEN_DIET: 'Bếp nấu bệnh lý',
  DELIVERY_HANDOVER: 'Tổ giao nhận khoa',
};

const DEFAULT_FOLDER = 'Trạm cân & đối soát thức ăn thừa';
const MAX_FOLDER_CHARS = 120;
const MAX_FILE_NAME_CHARS = 200;
const MAX_LABEL_CHARS = 120;

// Chỉ nhận ảnh, bảng tính xlsx và pdf (đúng những gì các màn hình đang tải lên).
const ALLOWED_MIME = /^(image\/(jpeg|jpg|png|webp|heic|heif|gif)|application\/pdf|application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet)$/i;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

/** Bỏ ký tự điều khiển, dấu gạch chéo (tránh tên thư mục/tệp kiểu đường dẫn) và cắt độ dài. */
function sanitizeName(raw: unknown, maxChars: number): string {
  return String(raw ?? '')
    // deno-lint-ignore no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/[\\/]+/g, '-')
    .replace(/\.\.+/g, '.')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxChars);
}

function resolveDriveFolderName(payload: Record<string, unknown>): string {
  const explicit = sanitizeName(payload?.driveFolderName, MAX_FOLDER_CHARS);
  if (explicit) return explicit;

  const streamType = String(payload?.streamType || '').trim().toUpperCase();
  if (streamType && DEFAULT_FOLDER_BY_STREAM[streamType]) {
    return DEFAULT_FOLDER_BY_STREAM[streamType];
  }

  const streamLabel = sanitizeName(payload?.streamLabel, MAX_FOLDER_CHARS);
  if (streamLabel) return streamLabel;

  return DEFAULT_FOLDER;
}

/** Lấy mime từ trường mimeType, nếu thiếu thì lấy từ tiền tố data URI. */
function resolveMime(payload: Record<string, unknown>, base64Data: string): string {
  const declared = String(payload?.mimeType ?? '').trim();
  if (declared) return declared;
  const m = base64Data.match(/^data:([^;,]+)[;,]/);
  return m ? m[1] : '';
}

/** Người dùng đăng nhập thật: JWT phải ra một user (khóa anon không ra user). */
async function getLoggedInUser(authHeader: string | null): Promise<{ id: string; email: string } | null> {
  if (!authHeader) return null;
  try {
    const client = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data, error } = await client.auth.getUser();
    if (error || !data?.user?.id) return null;
    return { id: data.user.id, email: data.user.email || '' };
  } catch {
    return null;
  }
}

/** Trạm kiosk: phiên PIN còn hạn, kiểm bằng fn_verify_station_token (chỉ service_role gọi được). */
async function isValidKioskSession(stationCode: string, sessionToken: string): Promise<boolean> {
  if (!stationCode || !sessionToken) return false;
  try {
    const admin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
    const { error } = await admin.rpc('fn_verify_station_token', {
      p_station_code: stationCode,
      p_session_token: sessionToken,
    });
    return !error;
  } catch {
    return false;
  }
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
  if (req.method !== 'POST') {
    return json({ ok: false, error: 'Method not allowed' }, 405);
  }

  try {
    const rawBodyText = await req.text();
    if (!rawBodyText || !rawBodyText.trim()) {
      return json({ ok: false, error: 'Request body rỗng khi gửi lên upload-drive-evidence' }, 400);
    }

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawBodyText);
    } catch (parseErr) {
      return json(
        {
          ok: false,
          error: `JSON body không hợp lệ: ${parseErr instanceof Error ? parseErr.message : String(parseErr)}`,
        },
        400
      );
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return json({ ok: false, error: 'JSON body phải là một object' }, 400);
    }

    // Xác thực: user đăng nhập HOẶC phiên PIN kiosk. Khóa anon (hay một chuỗi apikey bất kỳ) không đủ.
    const user = await getLoggedInUser(req.headers.get('Authorization'));
    const stationCode = String(payload.station_code ?? '').trim().toUpperCase();
    const sessionToken = String(payload.session_token ?? '').trim();

    let actorId: string;
    let actorEmail: string;
    if (user) {
      actorId = user.id;
      actorEmail = user.email || `${user.id}@hnm-kitchenos.local`;
    } else if (await isValidKioskSession(stationCode, sessionToken)) {
      actorId = `kiosk:${stationCode}`;
      actorEmail = `kiosk-${stationCode.toLowerCase()}@hnm-kitchenos.local`;
    } else {
      return json({ ok: false, error: 'Unauthorized' }, 401);
    }

    const personalWebhookUrl = Deno.env.get('GOOGLE_DRIVE_WEBHOOK_URL') || '';
    const companyWebhookUrl =
      Deno.env.get('COMPANY_GOOGLE_DRIVE_WEBHOOK_URL') ||
      Deno.env.get('GOOGLE_DRIVE_COMPANY_WEBHOOK_URL') ||
      '';

    if (!personalWebhookUrl && !companyWebhookUrl) {
      return json(
        { ok: false, error: 'Missing GOOGLE_DRIVE_WEBHOOK_URL / COMPANY_GOOGLE_DRIVE_WEBHOOK_URL secret' },
        500
      );
    }

    const base64Data = typeof payload?.base64Data === 'string' ? payload.base64Data : '';
    const fileName = sanitizeName(payload?.fileName, MAX_FILE_NAME_CHARS);

    if (!base64Data || !fileName) {
      return json(
        {
          ok: false,
          error: `Thiếu dữ liệu bắt buộc (hasBase64=${Boolean(base64Data)}, hasFileName=${Boolean(fileName)})`,
        },
        400
      );
    }

    if (base64Data.length > 14_000_000) {
      return json({ ok: false, error: 'Dung lượng tệp vượt quá giới hạn cho phép (14MB)' }, 413);
    }

    const mime = resolveMime(payload, base64Data);
    if (!ALLOWED_MIME.test(mime)) {
      return json({ ok: false, error: 'Loại tệp không được phép (chỉ ảnh, xlsx, pdf).' }, 415);
    }

    const resolvedFolder = resolveDriveFolderName(payload);
    const requestedTargets: string[] = Array.isArray(payload.driveTargets)
      ? payload.driveTargets.map((t: unknown) => String(t).toUpperCase())
      : ['PERSONAL', 'COMPANY'];

    const wantPersonal = requestedTargets.includes('PERSONAL') && Boolean(personalWebhookUrl);
    const wantCompany = requestedTargets.includes('COMPANY') && Boolean(companyWebhookUrl);

    // Không chuyển token phiên kiosk sang Google; danh tính do server ghi đè sau cùng.
    const { session_token: _dropToken, station_code: _dropStation, ...forwardable } = payload;
    const reportedBy = sanitizeName(payload?.reportedBy, MAX_LABEL_CHARS);

    const baseGasBody: Record<string, unknown> = {
      ...forwardable,
      mimeType: mime,
      driveFolderName: resolvedFolder,
      fileName,
      reportedBy,
      uploadedByUserId: actorId,
      uploadedByEmail: reportedBy ? `${reportedBy} (${actorEmail})` : actorEmail,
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
      return json(
        {
          ok: false,
          synced: false,
          folderName: resolvedFolder,
          error: firstErr,
          targets: { personal: syncedPersonal, company: syncedCompany },
          detail: { personal: personalRes, company: companyRes },
        },
        502
      );
    }

    return json({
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
    });
  } catch (err) {
    return json({ ok: false, error: String(err) }, 500);
  }
});
