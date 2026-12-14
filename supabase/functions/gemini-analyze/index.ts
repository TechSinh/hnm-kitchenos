import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  // Đặt secret ALLOWED_ORIGIN (ví dụ https://<ten-mien>.vercel.app) để thu hẹp; chưa đặt thì giữ "*".
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") || "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type SoftAlertLevel = "INFO" | "WARN_SOFT" | "CRITICAL_SOFT";

interface SoftAlert {
  level: SoftAlertLevel;
  blocking: false;
  code: string;
  message: string;
  recommended_action?: string;
}

interface GeminiRequest {
  action:
    | "ANALYZE_LEFTOVER_VISION"
    | "CHECK_CCP_SAFETY"
    | "GENERATE_RCA_CAPA"
    | "AGENT_OPERATIONAL_ADVISORY"
    | "AGENT_WAREHOUSE_REQUISITION_AUDIT"
    | "ANALYZE_DOCUMENT";
  image_base64?: string;
  file_url?: string;
  file_name?: string;
  file_type?: string;
  claimed_weight_kg?: number;
  dish_name?: string;
  dish_id?: string | null;
  servings?: number;
  expiry_within_days?: number;
  target_date?: string;
  question?: string;
  ccp_temperature?: number;
  cooking_batch_code?: string;
  incident_summary?: string;
  notes?: string;
  warehouse_snapshot?: Record<string, unknown>;
  // Trạm kiosk (chạy bằng khóa anon) chứng minh bằng phiên PIN còn hạn.
  station_code?: string;
  session_token?: string;
}

// Action mà trạm kiosk được phép gọi (kiosk chỉ dùng đúng action này).
const KIOSK_ALLOWED_ACTIONS = new Set(["AGENT_WAREHOUSE_REQUISITION_AUDIT"]);
const MAX_QUESTION_CHARS = 1000;

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

/** Người dùng đăng nhập thật: JWT phải ra một user (khóa anon không ra user). */
async function isLoggedInUser(authHeader: string | null): Promise<boolean> {
  if (!authHeader) return false;
  try {
    const client = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data, error } = await client.auth.getUser();
    return !error && Boolean(data?.user?.id);
  } catch {
    return false;
  }
}

/** Trạm kiosk: phiên PIN còn hạn, kiểm bằng fn_verify_station_token (chỉ service_role gọi được). */
async function isValidKioskSession(stationCode: unknown, sessionToken: unknown): Promise<boolean> {
  const code = String(stationCode ?? "").trim();
  const token = String(sessionToken ?? "").trim();
  if (!code || !token) return false;
  try {
    const admin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
    const { error } = await admin.rpc("fn_verify_station_token", {
      p_station_code: code,
      p_session_token: token,
    });
    return !error;
  } catch {
    return false;
  }
}

function parseBase64Image(
  rawBase64: string,
  fallbackMime = "image/jpeg"
): { mimeType: string; data: string } {
  const match = rawBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (match) {
    return { mimeType: match[1], data: match[2].replace(/\s+/g, "") };
  }
  const cleanMime =
    fallbackMime && fallbackMime.startsWith("image/") ? fallbackMime : "image/jpeg";
  return { mimeType: cleanMime, data: rawBase64.replace(/\s+/g, "") };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim();
  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(withoutFence);
  } catch {
    const start = withoutFence.indexOf("{");
    const end = withoutFence.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(withoutFence.slice(start, end + 1));
    }
    throw new Error("Phản hồi từ Gemini không phải JSON hợp lệ.");
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function normalizeSoftAlerts(rawAlerts: unknown): SoftAlert[] {
  if (!Array.isArray(rawAlerts)) return [];
  return rawAlerts.map((item) => {
    const obj = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
    const rawLevel = String(obj.level || "INFO").toUpperCase();
    const level: SoftAlertLevel =
      rawLevel === "CRITICAL_SOFT" || rawLevel === "WARN_SOFT" || rawLevel === "INFO"
        ? rawLevel
        : "INFO";
    return {
      level,
      blocking: false as const,
      code: typeof obj.code === "string" && obj.code.trim() ? obj.code.trim() : "SOFT_NOTICE",
      message:
        typeof obj.message === "string" && obj.message.trim()
          ? obj.message.trim()
          : "Cảnh báo mềm từ hệ thống điều hành.",
      ...(typeof obj.recommended_action === "string" && obj.recommended_action.trim()
        ? { recommended_action: obj.recommended_action.trim() }
        : {}),
    };
  });
}

function normalizeVisionResult(rawParsed: unknown, claimedWeight: number) {
  const obj = (rawParsed && typeof rawParsed === "object"
    ? rawParsed
    : {}) as Record<string, unknown>;

  const rawOcr = obj.ocr_detected_weight_kg;
  const ocrWeight =
    typeof rawOcr === "number" && Number.isFinite(rawOcr)
      ? round2(rawOcr)
      : typeof rawOcr === "string" && rawOcr.trim() !== "" && Number.isFinite(Number(rawOcr))
        ? round2(Number(rawOcr))
        : null;

  const confRaw = obj.confidence_score;
  const confidence =
    typeof confRaw === "number" && Number.isFinite(confRaw)
      ? Math.max(0, Math.min(1, confRaw))
      : 0;

  if (ocrWeight === null) {
    return {
      ocr_detected_weight_kg: null,
      claimed_weight_kg: claimedWeight,
      weight_variance_kg: null,
      variance_percent: null,
      is_authentic: false,
      confidence_score: confidence,
      qa_notes:
        typeof obj.qa_notes === "string" && obj.qa_notes.trim()
          ? obj.qa_notes.trim()
          : "Không đọc rõ số hoặc kim chỉ trên mặt cân. Cần kiểm tra lại ảnh.",
      warning_flag: true,
      blocking: false as const,
    };
  }

  const varianceKg = round2(ocrWeight - claimedWeight);
  const variancePercent =
    claimedWeight > 0 ? round2((varianceKg / claimedWeight) * 100) : ocrWeight === 0 ? 0 : 100;

  const isMismatch = Math.abs(varianceKg) >= 0.3 || Math.abs(variancePercent) >= 10;
  const warningFlag = Boolean(obj.warning_flag) || isMismatch || confidence < 0.5;
  const isAuthentic = !warningFlag && Boolean(obj.is_authentic ?? true);

  const baseNote =
    typeof obj.qa_notes === "string" && obj.qa_notes.trim()
      ? obj.qa_notes.trim()
      : `Mặt cân hiển thị ${ocrWeight} kg, khai báo ${claimedWeight} kg, chênh lệch ${varianceKg} kg (${variancePercent}%).`;

  const noteWithVariance = baseNote.includes(`${ocrWeight}`)
    ? baseNote
    : `Mặt cân đọc được ${ocrWeight} kg (khai báo ${claimedWeight} kg, lệch ${varianceKg} kg / ${variancePercent}%). ${baseNote}`;

  return {
    ocr_detected_weight_kg: ocrWeight,
    claimed_weight_kg: claimedWeight,
    weight_variance_kg: varianceKg,
    variance_percent: variancePercent,
    is_authentic: isAuthentic,
    confidence_score: confidence > 0 ? confidence : 0.8,
    qa_notes: noteWithVariance,
    warning_flag: warningFlag,
    blocking: false as const,
  };
}

function normalizeCcpResult(rawParsed: unknown, temp: number, batch: string, dish: string) {
  const obj = (rawParsed && typeof rawParsed === "object"
    ? rawParsed
    : {}) as Record<string, unknown>;
  const isViolation = temp < 70.0;
  const actions = Array.isArray(obj.corrective_actions)
    ? obj.corrective_actions.map((x) => String(x)).filter(Boolean)
    : isViolation
      ? [
          "Gia nhiệt lại món ăn tới khi tâm thực phẩm đạt >= 70°C và đo kiểm lại ngay.",
          "Lập phiếu kiểm soát điểm tới hạn CCP & ghi nhận sự cố vào nhật ký bếp.",
        ]
      : [
          "Duy trì nhiệt độ giữ nóng >= 65°C cho tới khi giao lên khoa.",
          "Ghi nhận số đo vào sổ theo dõi CCP đúng khung giờ.",
        ];

  return {
    ccp_status:
      typeof obj.ccp_status === "string" && obj.ccp_status.trim()
        ? obj.ccp_status.trim()
        : isViolation
          ? "VIOLATION_RED"
          : "PASSED_GREEN",
    temperature_measured:
      typeof obj.temperature_measured === "number" && Number.isFinite(obj.temperature_measured)
        ? obj.temperature_measured
        : temp,
    is_safe: typeof obj.is_safe === "boolean" ? obj.is_safe : !isViolation,
    blocking: false as const,
    root_cause_analysis:
      typeof obj.root_cause_analysis === "string" && obj.root_cause_analysis.trim()
        ? obj.root_cause_analysis.trim()
        : isViolation
          ? `Nhiệt độ tâm món ${dish} (${batch}) đạt ${temp}°C, thấp hơn ngưỡng >= 70°C.`
          : `Nhiệt độ tâm món ${dish} (${batch}) đạt ${temp}°C, đạt chuẩn >= 70°C.`,
    corrective_actions: actions,
    telegram_alert_message:
      typeof obj.telegram_alert_message === "string" && obj.telegram_alert_message.trim()
        ? obj.telegram_alert_message.trim()
        : isViolation
          ? `[CẢNH BÁO CCP] Mẻ ${batch} - ${dish}: ${temp}°C (< 70°C). Cần xử lý ngay!`
          : `[CCP ĐẠT] Mẻ ${batch} - ${dish}: ${temp}°C (>= 70°C).`,
  };
}

function buildWarehouseRuleAlerts(snapshot?: Record<string, unknown> | null): SoftAlert[] {
  if (!snapshot) return [];
  const alerts: SoftAlert[] = [];
  const items = Array.isArray(snapshot.consolidated_items) ? snapshot.consolidated_items : [];
  let unmappedCount = 0;
  let expiringStockCount = 0;
  let deficitCount = 0;

  for (const raw of items) {
    const it = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    if (!it.in_catalog) unmappedCount += 1;
    if (Number(it.expiring_3d_qty || 0) > 0 && Number(it.from_stock_qty || 0) === 0) {
      expiringStockCount += 1;
    }
    if (Number(it.order_more_qty || 0) > 0) {
      deficitCount += 1;
    }
  }

  if (unmappedCount > 0) {
    alerts.push({
      level: "WARN_SOFT",
      blocking: false,
      code: "UNMAPPED_CATALOG_ITEMS",
      message: `Có ${unmappedCount} mã NVL trên phiếu tổ chưa có trong danh mục kho (ví dụ NVL-001...), hệ thống sẽ chuyển sang đặt NCC thay vì trừ tồn kho.`,
      recommended_action: "Chuẩn hóa mã NVL của tổ về mã danh mục kho chuẩn để tự động đối trừ tồn kho.",
    });
  }

  if (expiringStockCount > 0) {
    alerts.push({
      level: "CRITICAL_SOFT",
      blocking: false,
      code: "FEFO_EXPIRING_UNUSED",
      message: `Có ${expiringStockCount} mặt hàng đang có lô cận hạn (<= 3 ngày) trong kho nhưng chưa được phân bổ lấy từ kho.`,
      recommended_action: "Ưu tiên tăng cột 'Lấy từ kho' cho các mặt hàng cận hạn để xuất FEFO tránh hủy hàng.",
    });
  }

  if (deficitCount > 0) {
    alerts.push({
      level: "INFO",
      blocking: false,
      code: "PO_DEFICIT_READY",
      message: `Có ${deficitCount} mặt hàng thiếu so với tồn khả dụng; sẵn sàng gom thành Đơn mua hàng (PO) theo nhà cung cấp.`,
      recommended_action: "Bấm '3. Sinh PO Phần Thiếu' sau khi chốt phân bổ để gửi phòng thu mua.",
    });
  }

  return alerts;
}

function buildFallbackData(
  body: GeminiRequest,
  reason: string,
  operationalCtx?: Record<string, unknown> | null
) {
  if (body.action === "CHECK_CCP_SAFETY") {
    const temp = Number(body.ccp_temperature ?? 0);
    const batch = body.cooking_batch_code || "N/A";
    const dish = body.dish_name || "N/A";
    return {
      ...normalizeCcpResult({}, temp, batch, dish),
      root_cause_analysis:
        temp < 70.0
          ? `Nhiệt độ tâm món ${dish} (${batch}) đạt ${temp}°C, thấp hơn ngưỡng an toàn HACCP >= 70°C.`
          : `Nhiệt độ tâm món ${dish} (${batch}) đạt ${temp}°C, đạt chuẩn an toàn >= 70°C.`,
      fallback_mode: true,
    };
  }

  if (body.action === "ANALYZE_LEFTOVER_VISION") {
    const claimed = Number(body.claimed_weight_kg ?? 0);
    return {
      ocr_detected_weight_kg: null,
      claimed_weight_kg: claimed,
      weight_variance_kg: null,
      variance_percent: null,
      is_authentic: false,
      confidence_score: 0,
      qa_notes: `Chế độ dự phòng quy tắc nội bộ. Đề nghị QA đối chiếu trực tiếp ảnh mặt cân.`,
      warning_flag: true,
      blocking: false as const,
      fallback_mode: true,
    };
  }

  if (body.action === "AGENT_WAREHOUSE_REQUISITION_AUDIT") {
    const ruleAlerts = buildWarehouseRuleAlerts(body.warehouse_snapshot);
    return {
      read_only: true,
      blocking: false as const,
      executive_summary:
        "Đã rà soát bảng tổng hợp đặt hàng theo quy tắc tồn khả dụng & FEFO (chế độ đối soát quy tắc chuẩn, không chặn thao tác).",
      highlights: [
        "Đã đối chiếu mã NVL với danh mục kho hnm_ingredients.",
        "Đã kiểm tra cảnh báo lô cận hạn FEFO và phần thiếu cần sinh PO.",
      ],
      soft_alerts:
        ruleAlerts.length > 0
          ? ruleAlerts
          : [
              {
                level: "INFO" as const,
                blocking: false as const,
                code: "WAREHOUSE_AUDIT_OK",
                message: "Số liệu phân bổ và tồn khả dụng hợp lệ theo quy tắc chuẩn.",
              },
            ],
      fallback_mode: true,
      debug_reason: reason,
    };
  }

  if (body.action === "AGENT_OPERATIONAL_ADVISORY") {
    const ctxAlerts = normalizeSoftAlerts(operationalCtx?.soft_alerts);
    const fallbackAlert: SoftAlert = {
      level: "INFO",
      blocking: false,
      code: "AGENT_RULE_FALLBACK",
      message: "Đang dùng chế độ tổng hợp quy tắc chỉ đọc; không chặn cứng ca phát cơm.",
      recommended_action: "Rà soát trực tiếp số liệu BOM, lô tồn FEFO và đơn suất ăn bệnh lý trên màn hình.",
    };
    return {
      read_only: true,
      blocking: false as const,
      executive_summary:
        "Tổng hợp nhanh từ dữ liệu chỉ đọc của hệ thống (chế độ quy tắc chuẩn, không chặn cứng vận hành).",
      highlights: [],
      soft_alerts: [fallbackAlert, ...ctxAlerts],
      operational_context: operationalCtx ?? null,
      fallback_mode: true,
      debug_reason: reason,
    };
  }

  return {
    incident_code: body.cooking_batch_code || "INC-AUTO",
    severity: "MEDIUM",
    blocking: false as const,
    root_cause_5_whys: [
      `Ghi nhận sự cố: ${body.incident_summary || body.notes || "Chưa có mô tả chi tiết"}.`,
      "Đánh giá sơ bộ theo quy trình nội bộ.",
      "Cần kiểm tra thực tế tại khu vực chế biến/giao nhận để chốt nguyên nhân gốc.",
    ],
    corrective_actions: [
      "Khoanh vùng & xử lý ngay điểm phát sinh sự cố theo quy trình SOP.",
      "Rà soát lại checklist vận hành và đào tạo nhắc nhở nhân sự trực ca.",
    ],
    owner_role: "Quản lý vận hành & QA",
    due_hours: 24,
    report_summary: `Báo cáo RCA/CAPA sơ bộ cho ${body.dish_name || body.cooking_batch_code || "sự cố bếp ăn"}.`,
    fallback_mode: true,
  };
}

async function callGeminiJson(
  apiKey: string,
  parts: Array<Record<string, unknown>>
): Promise<{ parsed: unknown; modelUsed: string } | { lastError: string }> {
  const models = ["gemini-2.5-pro", "gemini-flash-latest"];
  const errors: string[] = [];

  for (const modelName of models) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 25000);

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            temperature: 0.1,
            topP: 0.95,
            maxOutputTokens: 1200,
            responseMimeType: "application/json",
          },
        }),
      });

      clearTimeout(timeoutId);

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        errors.push(`${modelName} -> HTTP ${res.status}: ${errText.slice(0, 120)}`);
        if (res.status === 429 || res.status >= 500) {
          await sleep(400);
        }
        continue;
      }

      const jsonResp = await res.json();
      const textOut = jsonResp?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!textOut) {
        errors.push(`${modelName} -> Không có nội dung candidates trả về`);
        continue;
      }

      const parsed = extractJsonObject(textOut);
      return { parsed, modelUsed: modelName };
    } catch (err) {
      errors.push(`${modelName} -> ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return { lastError: errors.join(" | ") || "Không thể kết nối tới Gemini API" };
}

const DOC_ALLOWED_MIME = /^(application\/pdf|image\/(jpeg|jpg|png|webp|gif))$/i;
const DOC_MAX_BYTES = 10 * 1024 * 1024;

/** Chỉ cho tải file từ Storage của chính dự án này (chống SSRF vào địa chỉ nội bộ/bên ngoài). */
function isOwnStorageUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    const own = new URL(Deno.env.get("SUPABASE_URL") ?? "");
    return u.protocol === "https:" && u.host === own.host && u.pathname.startsWith("/storage/v1/object/");
  } catch {
    return false;
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

async function callGeminiText(apiKey: string, parts: Array<Record<string, unknown>>): Promise<string | { lastError: string }> {
  const errors: string[] = [];
  for (const modelName of ["gemini-2.5-pro", "gemini-flash-latest"]) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 45000);
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 2000 },
        }),
      });
      clearTimeout(timeoutId);
      if (!res.ok) {
        errors.push(`${modelName} -> HTTP ${res.status}`);
        if (res.status === 429 || res.status >= 500) await sleep(400);
        continue;
      }
      const j = await res.json();
      const text = j?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof text === "string" && text.trim()) return text.trim();
      errors.push(`${modelName} -> không có nội dung trả về`);
    } catch (err) {
      errors.push(`${modelName} -> ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return { lastError: errors.join(" | ") || "Không thể kết nối tới Gemini API" };
}

/** Phân tích một văn bản/ảnh trong kho tài liệu, trả về văn bản thuần để hiển thị. */
async function handleAnalyzeDocument(body: GeminiRequest): Promise<Response> {
  const fileUrl = String(body.file_url ?? "").trim();
  const mime = String(body.file_type ?? "").trim().toLowerCase();
  const fileName = String(body.file_name ?? "document").replace(/[\u0000-\u001f]/g, " ").slice(0, 200);

  if (!fileUrl || !isOwnStorageUrl(fileUrl)) {
    return jsonResponse({ success: false, error: "file_url không hợp lệ (chỉ nhận file trong Storage của hệ thống)." }, 400);
  }
  if (!DOC_ALLOWED_MIME.test(mime)) {
    return jsonResponse({ success: false, error: "AI chỉ phân tích được PDF hoặc ảnh (png, jpg, webp, gif)." }, 415);
  }
  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) {
    return jsonResponse({ success: false, error: "Chưa cấu hình GEMINI_API_KEY." }, 503);
  }

  let bytes: Uint8Array;
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);
    const fileRes = await fetch(fileUrl, { redirect: "error", signal: controller.signal });
    clearTimeout(timeoutId);
    if (!fileRes.ok) {
      return jsonResponse({ success: false, error: `Không tải được file (HTTP ${fileRes.status}).` }, 502);
    }
    const declared = Number(fileRes.headers.get("content-length") ?? 0);
    if (declared > DOC_MAX_BYTES) {
      return jsonResponse({ success: false, error: "File quá lớn để phân tích (tối đa 10MB)." }, 413);
    }
    bytes = new Uint8Array(await fileRes.arrayBuffer());
    if (bytes.length > DOC_MAX_BYTES) {
      return jsonResponse({ success: false, error: "File quá lớn để phân tích (tối đa 10MB)." }, 413);
    }
  } catch (err) {
    return jsonResponse({ success: false, error: `Không tải được file: ${err instanceof Error ? err.message : String(err)}` }, 502);
  }

  const prompt = `Bạn là trợ lý QA/hành chính cho bếp ăn bệnh viện (HNM KitchenOS). Đọc tài liệu đính kèm "${fileName}" và trả lời bằng tiếng Việt, văn bản thuần (không dùng markdown): 1) Tóm tắt nội dung chính; 2) Các mốc ngày, số liệu, quy định quan trọng; 3) Điểm cần lưu ý hoặc thiếu sót (chữ ký, ngày tháng, nội dung mâu thuẫn). Không bịa thông tin không có trong tài liệu.`;
  const out = await callGeminiText(apiKey, [
    { text: prompt },
    { inline_data: { mime_type: mime, data: bytesToBase64(bytes) } },
  ]);
  if (typeof out !== "string") {
    return jsonResponse({ success: false, error: `AI không phản hồi: ${out.lastError}` }, 502);
  }
  return jsonResponse({ success: true, result: out });
}

async function fetchReadOnlyOperationalContext(req: Request, body: GeminiRequest) {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const authHeader = req.headers.get("Authorization") ?? "";

  if (!supabaseUrl || !supabaseAnonKey || !authHeader) {
    return {
      context: null as Record<string, unknown> | null,
      rpcError: "Thiếu ngữ cảnh phiên đăng nhập (Authorization)",
    };
  }

  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const targetDate =
    typeof body.target_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.target_date)
      ? body.target_date
      : new Date().toISOString().slice(0, 10);

  const [ctxRes, lockRes] = await Promise.all([
    userClient.rpc("fn_agent_read_operational_context", {
      p_servings: Math.max(Number(body.servings ?? 10) || 10, 1),
      p_dish_id: body.dish_id ? String(body.dish_id) : null,
      p_expiry_within_days: Math.max(Number(body.expiry_within_days ?? 3) || 3, 0),
      p_target_date: targetDate,
    }),
    userClient.rpc("fn_agent_read_attendance_lock_status", {
      p_work_date: targetDate,
    }),
  ]);

  if (ctxRes.error) {
    return {
      context: null as Record<string, unknown> | null,
      rpcError: ctxRes.error.message,
    };
  }

  const baseCtx =
    ctxRes.data && typeof ctxRes.data === "object"
      ? (ctxRes.data as Record<string, unknown>)
      : {};
  const lockStatus =
    !lockRes.error && lockRes.data && typeof lockRes.data === "object"
      ? (lockRes.data as Record<string, unknown>)
      : null;

  const combinedAlerts = normalizeSoftAlerts([
    ...(Array.isArray(baseCtx.soft_alerts) ? baseCtx.soft_alerts : []),
    ...(lockStatus && Array.isArray(lockStatus.soft_alerts) ? lockStatus.soft_alerts : []),
  ]);

  return {
    context: {
      ...baseCtx,
      attendance_lock: lockStatus,
      soft_alerts: combinedAlerts,
    },
    rpcError: null as string | null,
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  let body: GeminiRequest | null = null;
  let operationalCtx: Record<string, unknown> | null = null;

  try {
    body = await req.json();
    const action = body?.action;

    // Xác thực: user đăng nhập (mọi action) HOẶC phiên PIN kiosk (chỉ action kiosk được phép).
    // Khóa anon một mình bị từ chối: chặn người ngoài dùng GEMINI_API_KEY.
    const loggedIn = await isLoggedInUser(req.headers.get("Authorization"));
    if (!loggedIn) {
      const kioskOk = await isValidKioskSession(body?.station_code, body?.session_token);
      if (!kioskOk) {
        return jsonResponse({ success: false, error: "Unauthorized" }, 401);
      }
      if (!action || !KIOSK_ALLOWED_ACTIONS.has(action)) {
        return jsonResponse({ success: false, error: "Trạm kiosk không được phép dùng action này." }, 403);
      }
    }

    // Giới hạn độ dài câu hỏi tự do để hạn chế lạm dụng prompt/chi phí.
    if (body && typeof body.question === "string" && body.question.length > MAX_QUESTION_CHARS) {
      body.question = body.question.slice(0, MAX_QUESTION_CHARS);
    }

    // Phân tích tài liệu (DocumentManager): chỉ user đăng nhập (kiosk đã bị chặn ở trên vì không có trong danh sách).
    if (action === "ANALYZE_DOCUMENT") {
      return await handleAnalyzeDocument(body as GeminiRequest);
    }

    // Chặn payload quá lớn (giới hạn chi phí Gemini): ảnh tối đa ~8 triệu ký tự base64, snapshot tối đa 200 KB.
    if (
      (typeof body?.image_base64 === "string" && body.image_base64.length > 8_000_000) ||
      JSON.stringify(body?.warehouse_snapshot ?? {}).length > 200_000
    ) {
      return new Response(
        JSON.stringify({ success: false, error: "Dữ liệu gửi lên quá lớn." }),
        { status: 413, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (
      action !== "ANALYZE_LEFTOVER_VISION" &&
      action !== "CHECK_CCP_SAFETY" &&
      action !== "GENERATE_RCA_CAPA" &&
      action !== "AGENT_OPERATIONAL_ADVISORY" &&
      action !== "AGENT_WAREHOUSE_REQUISITION_AUDIT"
    ) {
      return new Response(
        JSON.stringify({ success: false, error: "Action không hợp lệ!" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const apiKey = Deno.env.get("GEMINI_API_KEY");
    let parts: Array<Record<string, unknown>> = [];
    const claimedWeight = Number(body.claimed_weight_kg ?? 0);

    if (action === "ANALYZE_LEFTOVER_VISION") {
      if (!body.image_base64) {
        return new Response(
          JSON.stringify({ success: false, error: "Thiếu hình ảnh mặt cân (image_base64)!" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      const parsedImage = parseBase64Image(body.image_base64, body.file_type);
      const prompt = `Bạn là hệ thống QA đối soát cân đồng hồ cơ/điện tử cho bếp ăn bệnh viện (HNM KitchenOS).
Hãy thực hiện ĐỘC LẬP 3 bước sau để đọc khối lượng (kg) hiển thị trên mặt cân trong ảnh, KHÔNG phụ thuộc số khai báo:
Bước 1: Xác định tâm mặt đồng hồ và đầu mũi kim chỉ (thường là kim đỏ), hoặc màn hình số nếu là cân điện tử.
Bước 2: Xác định hai mốc số lớn/chẵn kề hai bên đầu kim trên vòng chia (ví dụ 0 và 2, hoặc 6 và 8, hoặc 8 và 10).
Bước 3: Đếm số vạch chia nhỏ (trên cân đồng hồ 60 kg phổ biến, mỗi khoảng 2 kg có 10 vạch nhỏ nên mỗi vạch nhỏ = 0.2 kg) tính từ mốc số thấp hơn theo chiều kim đồng hồ đến đúng đầu kim.
Nếu mặt cân bị khay che khuất, bị mờ hoặc không xác định rõ vị trí kim/số, hãy trả về ocr_detected_weight_kg: null và warning_flag: true.

Trả về đúng 1 JSON object theo mẫu:
{"ocr_detected_weight_kg":number|null,"confidence_score":number,"qa_notes":"string","warning_flag":boolean}`;

      parts = [
        { text: prompt },
        { inline_data: { mime_type: parsedImage.mimeType, data: parsedImage.data } },
      ];
    } else if (action === "CHECK_CCP_SAFETY") {
      const temp = Number(body.ccp_temperature ?? 0);
      const isViolation = temp < 70.0;
      const prompt = `Đánh giá CCP nhiệt độ tâm thức ăn chín (ngưỡng >= 70°C).
Mẻ nấu: ${body.cooking_batch_code || "N/A"}, Món: ${body.dish_name || "N/A"}, Nhiệt độ: ${temp}°C, Ghi chú: ${body.notes || "Không có"}.
Trả về JSON: {"ccp_status":"${isViolation ? "VIOLATION_RED" : "PASSED_GREEN"}","temperature_measured":${temp},"is_safe":${!isViolation},"root_cause_analysis":"string","corrective_actions":["string"],"telegram_alert_message":"string"}`;
      parts = [{ text: prompt }];
    } else if (action === "AGENT_WAREHOUSE_REQUISITION_AUDIT") {
      const snapshot = body.warehouse_snapshot ?? {};
      const prompt = `Bạn là Trợ lý AI Kế toán Kho cho bếp ăn bệnh viện (HNM KitchenOS).
Nhiệm vụ: Rà soát CHỈ ĐỌC bảng tổng hợp phiếu đặt hàng nguyên liệu của các tổ bếp/căng tin, đối chiếu tồn khả dụng (available_qty), lô cận hạn FEFO (<= 3 ngày) và lượng cần đặt thêm nhà cung cấp (order_more_qty).
Quy tắc bắt buộc: KHÔNG bịa số liệu, KHÔNG chặn cứng thao tác của kế toán kho (blocking luôn là false).
Câu hỏi/yêu cầu kiểm tra: ${body.question || "Kiểm tra bất thường số lượng đặt hàng, lô cận hạn FEFO chưa dùng và gợi ý phân bổ kho / PO tối ưu."}
Dữ liệu bảng tổng hợp hiện tại: ${JSON.stringify(snapshot)}
Trả về đúng 1 JSON object:
{"executive_summary":"string","highlights":["string"],"soft_alerts":[{"level":"INFO|WARN_SOFT|CRITICAL_SOFT","blocking":false,"code":"string","message":"string","recommended_action":"string"}]}`;
      parts = [{ text: prompt }];
    } else if (action === "AGENT_OPERATIONAL_ADVISORY") {
      const ctxRes = await fetchReadOnlyOperationalContext(req, body);
      operationalCtx = ctxRes.context;

      if (!operationalCtx) {
        return new Response(
          JSON.stringify({
            success: true,
            model_used: "read-only-fallback",
            rpc_error: ctxRes.rpcError,
            data: buildFallbackData(body, ctxRes.rpcError || "Không lấy được ngữ cảnh chỉ đọc"),
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const prompt = `Bạn là Trợ lý AI Agent chỉ đọc cho bếp ăn bệnh viện (HNM KitchenOS).
Chỉ sử dụng dữ liệu chỉ đọc dưới đây, KHÔNG bịa số liệu và KHÔNG chặn cứng luồng chia/giao suất ăn bệnh nhân (blocking luôn là false).
Câu hỏi điều hành: ${body.question || "Tổng hợp nhanh tình hình định mức BOM, tồn kho FEFO, suất ăn bệnh lý/mẻ nấu và trạng thái kỳ công."}
Dữ liệu chỉ đọc: ${JSON.stringify(operationalCtx)}
Trả về đúng 1 JSON object:
{"executive_summary":"string","highlights":["string"],"soft_alerts":[{"level":"INFO|WARN_SOFT|CRITICAL_SOFT","blocking":false,"code":"string","message":"string","recommended_action":"string"}]}`;
      parts = [{ text: prompt }];
    } else {
      const prompt = `Lập báo cáo RCA & CAPA ngắn gọn cho sự cố bếp ăn bệnh viện.
Mã: ${body.cooking_batch_code || "N/A"}, Món/Khu vực: ${body.dish_name || "N/A"}, Sự cố: ${body.incident_summary || body.notes || "N/A"}.
Trả về JSON: {"incident_code":"string","severity":"LOW|MEDIUM|HIGH|CRITICAL","root_cause_5_whys":["string"],"corrective_actions":["string"],"owner_role":"string","due_hours":24,"report_summary":"string"}`;
      parts = [{ text: prompt }];
    }

    if (apiKey) {
      const aiRes = await callGeminiJson(apiKey, parts);
      if ("parsed" in aiRes) {
        let finalData: unknown = aiRes.parsed;
        if (action === "ANALYZE_LEFTOVER_VISION") {
          finalData = normalizeVisionResult(aiRes.parsed, claimedWeight);
        } else if (action === "CHECK_CCP_SAFETY") {
          finalData = normalizeCcpResult(
            aiRes.parsed,
            Number(body.ccp_temperature ?? 0),
            body.cooking_batch_code || "N/A",
            body.dish_name || "N/A"
          );
        } else if (action === "AGENT_WAREHOUSE_REQUISITION_AUDIT") {
          const parsedObj = (aiRes.parsed && typeof aiRes.parsed === "object"
            ? aiRes.parsed
            : {}) as Record<string, unknown>;
          const ruleAlerts = buildWarehouseRuleAlerts(body.warehouse_snapshot);
          const mergedAlerts = normalizeSoftAlerts([
            ...(Array.isArray(parsedObj.soft_alerts) ? parsedObj.soft_alerts : []),
            ...ruleAlerts,
          ]);
          finalData = {
            read_only: true,
            blocking: false as const,
            executive_summary:
              typeof parsedObj.executive_summary === "string"
                ? parsedObj.executive_summary
                : "Đã rà soát bảng tổng hợp đặt hàng và tồn kho khả dụng.",
            highlights: Array.isArray(parsedObj.highlights)
              ? parsedObj.highlights.map((x) => String(x))
              : [],
            soft_alerts: mergedAlerts,
          };
        } else if (action === "AGENT_OPERATIONAL_ADVISORY") {
          const parsedObj = (aiRes.parsed && typeof aiRes.parsed === "object"
            ? aiRes.parsed
            : {}) as Record<string, unknown>;
          const mergedAlerts = normalizeSoftAlerts([
            ...(Array.isArray(parsedObj.soft_alerts) ? parsedObj.soft_alerts : []),
            ...(Array.isArray(operationalCtx?.soft_alerts) ? operationalCtx.soft_alerts : []),
          ]);
          finalData = {
            read_only: true,
            blocking: false as const,
            executive_summary:
              typeof parsedObj.executive_summary === "string"
                ? parsedObj.executive_summary
                : "Đã tổng hợp trạng thái chỉ đọc từ hệ thống.",
            highlights: Array.isArray(parsedObj.highlights)
              ? parsedObj.highlights.map((x) => String(x))
              : [],
            soft_alerts: mergedAlerts,
            operational_context: operationalCtx,
          };
        }
        return new Response(
          JSON.stringify({ success: true, model_used: aiRes.modelUsed, data: finalData }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const fallback = buildFallbackData(body, aiRes.lastError, operationalCtx);
      return new Response(
        JSON.stringify({
          success: true,
          model_used: "rule-fallback",
          gemini_error: aiRes.lastError,
          data: fallback,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const fallback = buildFallbackData(body, "Chưa cấu hình GEMINI_API_KEY", operationalCtx);
    return new Response(
      JSON.stringify({
        success: true,
        model_used: "rule-fallback",
        gemini_error: "Chưa cấu hình GEMINI_API_KEY",
        data: fallback,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (body?.action) {
      return new Response(
        JSON.stringify({
          success: true,
          model_used: "error-fallback",
          gemini_error: message,
          data: buildFallbackData(body, message, operationalCtx),
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    return new Response(
      JSON.stringify({ success: false, error: message }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});